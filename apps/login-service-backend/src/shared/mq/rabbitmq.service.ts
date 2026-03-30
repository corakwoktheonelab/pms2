/*
    rabbitmq.service.ts
    pms-backend/src/shared/mq/

    RabbitMQ service for message publishing
*/
import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import amqp, { Channel, ChannelModel, ConsumeMessage, Options, Replies } from "amqplib";


@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQService.name);
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private readonly deliveryChannels = new WeakMap<ConsumeMessage, Channel>();

  private readonly url =
    process.env.RABBITMQ_URL || "amqp://admin:admin123@rabbitmq:5672";

  private readonly exchange =
    process.env.RABBITMQ_AUDIT_EXCHANGE ||
    process.env.RABBITMQ_EXCHANGE ||
    "lims.topic";

  async onModuleInit() {
    await this.connect();
  }

  async onModuleDestroy() {
    await this.close();
  }

  async connect() {
    try {
      if (!this.connection) {
        const connection = await amqp.connect(this.url);
        connection.on("error", (error) => {
          this.logger.error(`RabbitMQ connection error: ${error?.message || error}`);
        });
        connection.on("close", () => {
          if (this.connection === connection) {
            this.connection = null;
            this.channel = null;
          }
          this.logger.warn("RabbitMQ connection closed. Reconnecting...");
          this.scheduleReconnect();
        });
        this.connection = connection;
      }

      if (!this.channel) {
        const channel = await this.connection.createChannel();
        channel.on("error", (error) => {
          this.logger.error(`RabbitMQ channel error: ${error?.message || error}`);
        });
        channel.on("close", () => {
          if (this.channel === channel) {
            this.channel = null;
          }
          this.logger.warn("RabbitMQ channel closed. Reconnecting...");
          this.scheduleReconnect();
        });

        await channel.assertExchange(this.exchange, "topic", {
          durable: true,
        });

        this.channel = channel;
        this.logger.log("RabbitMQ connected");
      }
    } catch (error) {
      this.logger.error(`RabbitMQ connect failed: ${String((error as Error)?.message || error)}`);
      this.scheduleReconnect();
    }
  }

  async publish(
    routingKey: string,
    payload: unknown,
    options: Options.Publish = {},
  ) {
    return this.publishToExchange(undefined, routingKey, payload, options);
  }

  async publishToExchange(
    exchangeName: string | undefined,
    routingKey: string,
    payload: unknown,
    options: Options.Publish = {},
  ) {
    const channel = await this.ensureChannel();
    const targetExchange = String(exchangeName || this.exchange).trim() || this.exchange;

    await channel.assertExchange(targetExchange, "topic", {
      durable: true,
    });

    const message = {
      timestamp: new Date().toISOString(),
      exchange: targetExchange,
      routingKey,
      payload,
    };

    return channel.publish(
      targetExchange,
      routingKey,
      Buffer.from(JSON.stringify(message)),
      {
        persistent: true,
        contentType: "application/json",
        ...options,
        headers: {
          "x-event-source": "login-service-backend",
          ...(options.headers || {}),
        },
      }
    );
  }

  async assertQueue(
    queue: string,
    options: Options.AssertQueue = {},
  ): Promise<Replies.AssertQueue> {
    const channel = await this.ensureChannel();
    return channel.assertQueue(queue, options);
  }

  async sendToQueue(
    queue: string,
    payload: unknown,
    options: Options.Publish = {},
  ): Promise<boolean> {
    const channel = await this.ensureChannel();
    return channel.sendToQueue(queue, Buffer.from(JSON.stringify(payload)), {
      persistent: true,
      contentType: "application/json",
      ...options,
      headers: {
        "x-event-source": "login-service-backend",
        ...(options.headers || {}),
      },
    });
  }

  async consume(
    queue: string,
    onMessage: (message: ConsumeMessage) => Promise<void> | void,
    options: Options.Consume = {},
  ) {
    const channel = await this.ensureChannel();
    return channel.consume(
      queue,
      (message) => {
        if (message) {
          this.deliveryChannels.set(message, channel);
          void Promise.resolve(onMessage(message)).catch((error) => {
            this.logger.error(
              `RabbitMQ consumer handler failed for ${queue}: ${String((error as Error)?.message || error)}`,
            );
            if (this.deliveryChannels.has(message)) {
              this.nack(message, false, true);
            }
          });
        }
      },
      options,
    );
  }

  ack(message: ConsumeMessage) {
    const channel = this.deliveryChannels.get(message);
    this.deliveryChannels.delete(message);
    if (!channel) {
      this.logger.warn("Skipping ack for message without a tracked delivery channel");
      return;
    }

    try {
      channel.ack(message);
    } catch (error) {
      this.logger.error(`RabbitMQ ack failed: ${String((error as Error)?.message || error)}`);
    }
  }

  nack(message: ConsumeMessage, allUpTo = false, requeue = false) {
    const channel = this.deliveryChannels.get(message);
    this.deliveryChannels.delete(message);
    if (!channel) {
      this.logger.warn("Skipping nack for message without a tracked delivery channel");
      return;
    }

    try {
      channel.nack(message, allUpTo, requeue);
    } catch (error) {
      this.logger.error(`RabbitMQ nack failed: ${String((error as Error)?.message || error)}`);
    }
  }

  async close() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
    this.channel = null;
    this.connection = null;
  }

  private async ensureChannel(): Promise<Channel> {
    if (!this.channel) {
      await this.connect();
    }

    if (!this.channel) {
      throw new Error("RabbitMQ channel not ready");
    }

    return this.channel;
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect().catch(() => undefined);
    }, 3000);
  }
}
