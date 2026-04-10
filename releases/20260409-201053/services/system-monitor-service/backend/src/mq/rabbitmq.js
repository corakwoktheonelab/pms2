const amqp = require('amqplib');

function readBoolean(value, fallback = false) {
  if (value == null) return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

function encodePathSegment(value) {
  return encodeURIComponent(String(value == null ? '' : value).trim());
}

function buildRabbitMqUrl(env = process.env) {
  if (env.RABBITMQ_URL) return String(env.RABBITMQ_URL).trim();

  const host = String(env.RABBITMQ_HOST || 'localhost').trim() || 'localhost';
  const port = Number(env.RABBITMQ_AMQP_PORT || 5672);
  const user = encodePathSegment(env.RABBITMQ_DEFAULT_USER || 'guest');
  const pass = encodePathSegment(env.RABBITMQ_DEFAULT_PASS || 'guest');
  const vhostRaw = String(env.RABBITMQ_VHOST || '/').trim() || '/';
  const vhost = vhostRaw === '/' ? '%2F' : encodePathSegment(vhostRaw.replace(/^\//, ''));

  return `amqp://${user}:${pass}@${host}:${Number.isFinite(port) && port > 0 ? port : 5672}/${vhost}`;
}

class RabbitMqConsumer {
  constructor(options = {}) {
    this.enabled = readBoolean(options.enabled, false);
    this.url = String(options.url || '').trim();
    this.exchange = String(options.exchange || 'lims.topic').trim() || 'lims.topic';
    this.exchangeType = String(options.exchangeType || 'topic').trim() || 'topic';
    this.queue = String(options.queue || 'q.audit.login').trim() || 'q.audit.login';
    this.routingKey = String(options.routingKey || 'auth.login.*').trim() || 'auth.login.*';
    this.dlqQueue = String(options.dlqQueue || `${this.queue}.dlq`).trim() || `${this.queue}.dlq`;
    this.dlqRoutingKey = String(options.dlqRoutingKey || 'auth.login.dlq').trim() || 'auth.login.dlq';
    this.prefetch = Number.isFinite(Number(options.prefetch)) && Number(options.prefetch) > 0
      ? Number(options.prefetch)
      : 10;
    this.maxRetries = Number.isFinite(Number(options.maxRetries)) && Number(options.maxRetries) >= 0
      ? Number(options.maxRetries)
      : 3;
    this.reconnectMs = Number.isFinite(Number(options.reconnectMs)) && Number(options.reconnectMs) > 0
      ? Number(options.reconnectMs)
      : 5000;
    this.onMessage = typeof options.onMessage === 'function' ? options.onMessage : async () => {};
    this.onStatus = typeof options.onStatus === 'function' ? options.onStatus : () => {};

    this.connection = null;
    this.channel = null;
    this.consumerTag = null;
    this.reconnectTimer = null;
    this.starting = false;
    this.stopped = false;
  }

  async start() {
    if (!this.enabled) {
      this.onStatus('disabled', 'RabbitMQ consumer disabled by configuration', {
        exchange: this.exchange,
        queue: this.queue,
        routingKey: this.routingKey,
        dlqQueue: this.dlqQueue,
        dlqRoutingKey: this.dlqRoutingKey,
      });
      return false;
    }

    this.stopped = false;
    if (this.starting || this.channel) return true;

    this.starting = true;
    try {
      await this.connect();
      return true;
    } finally {
      this.starting = false;
    }
  }

  async stop() {
    this.stopped = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    try {
      if (this.channel && this.consumerTag) {
        await this.channel.cancel(this.consumerTag);
      }
    } catch (_) {
      // Ignore close-time cancel errors.
    }

    try {
      if (this.channel) await this.channel.close();
    } catch (_) {
      // Ignore close-time channel errors.
    }

    try {
      if (this.connection) await this.connection.close();
    } catch (_) {
      // Ignore close-time connection errors.
    }

    this.channel = null;
    this.connection = null;
    this.consumerTag = null;
  }

  async connect() {
    try {
      this.connection = await amqp.connect(this.url);
      this.connection.on('error', (error) => {
        if (this.stopped) return;
        this.onStatus('error', 'RabbitMQ connection error', { error: error.message || String(error) });
      });
      this.connection.on('close', () => {
        if (this.stopped) return;
        this.channel = null;
        this.connection = null;
        this.consumerTag = null;
        this.onStatus('warning', 'RabbitMQ connection closed, scheduling reconnect', {
          exchange: this.exchange,
          queue: this.queue,
          routingKey: this.routingKey,
          dlqQueue: this.dlqQueue,
          dlqRoutingKey: this.dlqRoutingKey,
        });
        this.scheduleReconnect();
      });

      this.channel = await this.connection.createChannel();
      await this.channel.prefetch(this.prefetch);
      await this.channel.assertExchange(this.exchange, this.exchangeType, { durable: true });
      const assertedQueue = await this.channel.assertQueue(this.queue, { durable: true });
      await this.channel.bindQueue(assertedQueue.queue, this.exchange, this.routingKey);
      const assertedDlq = await this.channel.assertQueue(this.dlqQueue, { durable: true });
      await this.channel.bindQueue(assertedDlq.queue, this.exchange, this.dlqRoutingKey);

      const consumeResult = await this.channel.consume(assertedQueue.queue, async (msg) => {
        if (!msg) return;

        let payload;
        try {
          payload = JSON.parse(msg.content.toString('utf8'));
        } catch (error) {
          this.onStatus('error', 'RabbitMQ payload parse failed, dropping message', {
            queue: assertedQueue.queue,
            dlqQueue: assertedDlq.queue,
            error: error.message || String(error),
          });
          await this.publishToDlq(msg, {
            reason: 'payload_parse_failed',
            error: error.message || String(error),
            rawContent: msg.content.toString('utf8'),
          });
          this.channel.ack(msg);
          return;
        }

        try {
          await this.onMessage(payload, msg);
          this.channel.ack(msg);
        } catch (error) {
          const retryCount = this.readRetryCount(msg);
          if (retryCount < this.maxRetries) {
            await this.republishForRetry(msg, retryCount + 1, error);
            this.channel.ack(msg);
            this.onStatus('warning', 'RabbitMQ handler failed, republished for retry', {
              queue: assertedQueue.queue,
              routingKey: msg.fields?.routingKey || this.routingKey,
              retryCount: retryCount + 1,
              maxRetries: this.maxRetries,
              error: error.message || String(error),
            });
            return;
          }

          await this.publishToDlq(msg, {
            reason: 'handler_failed_max_retries_exhausted',
            error: error.message || String(error),
            retryCount,
          });
          this.channel.ack(msg);
          this.onStatus('error', 'RabbitMQ handler failed, message moved to DLQ', {
            queue: assertedQueue.queue,
            dlqQueue: assertedDlq.queue,
            routingKey: msg.fields?.routingKey || this.routingKey,
            retryCount,
            maxRetries: this.maxRetries,
            error: error.message || String(error),
          });
        }
      });

      this.consumerTag = consumeResult.consumerTag;
      this.onStatus('ready', 'RabbitMQ consumer ready', {
        url: this.url,
        exchange: this.exchange,
        queue: assertedQueue.queue,
        routingKey: this.routingKey,
        dlqQueue: assertedDlq.queue,
        dlqRoutingKey: this.dlqRoutingKey,
        maxRetries: this.maxRetries,
      });
    } catch (error) {
      this.channel = null;
      this.connection = null;
      this.consumerTag = null;
      this.onStatus('error', 'RabbitMQ connect failed, scheduling reconnect', {
        url: this.url,
        exchange: this.exchange,
        queue: this.queue,
        routingKey: this.routingKey,
        dlqQueue: this.dlqQueue,
        dlqRoutingKey: this.dlqRoutingKey,
        error: error.message || String(error),
      });
      this.scheduleReconnect();
    }
  }

  readRetryCount(msg) {
    const retryHeader = msg?.properties?.headers?.['x-retry-count'];
    const retryCount = Number(retryHeader);
    return Number.isFinite(retryCount) && retryCount >= 0 ? retryCount : 0;
  }

  async republishForRetry(msg, nextRetryCount, error) {
    const headers = {
      ...(msg.properties?.headers || {}),
      'x-retry-count': nextRetryCount,
      'x-last-error': error?.message || String(error),
      'x-republished-at': new Date().toISOString(),
    };

    this.channel.publish(
      this.exchange,
      msg.fields?.routingKey || this.routingKey,
      msg.content,
      {
        persistent: true,
        contentType: msg.properties?.contentType || 'application/json',
        headers,
      }
    );
  }

  async publishToDlq(msg, detail = {}) {
    const dlqMessage = {
      failedAt: new Date().toISOString(),
      exchange: this.exchange,
      originalRoutingKey: msg?.fields?.routingKey || this.routingKey,
      originalQueue: this.queue,
      retryCount: this.readRetryCount(msg),
      properties: {
        contentType: msg?.properties?.contentType || null,
        headers: msg?.properties?.headers || {},
      },
      detail,
    };

    this.channel.publish(
      this.exchange,
      this.dlqRoutingKey,
      Buffer.from(JSON.stringify(dlqMessage)),
      {
        persistent: true,
        contentType: 'application/json',
        headers: {
          'x-original-routing-key': msg?.fields?.routingKey || this.routingKey,
          'x-dlq-reason': detail.reason || 'handler_failed',
        },
      }
    );
  }

  scheduleReconnect() {
    if (this.stopped || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = null;
      if (this.stopped) return;
      try {
        await this.start();
      } catch (_) {
        // connect() already reports and reschedules.
      }
    }, this.reconnectMs);
  }
}

module.exports = {
  RabbitMqConsumer,
  buildRabbitMqUrl,
};
