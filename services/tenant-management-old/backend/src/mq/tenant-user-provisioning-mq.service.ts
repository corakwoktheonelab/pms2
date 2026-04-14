/*    tenant-user-provisioning-mq.service.ts
    tenant-management-service/backend/src/mq/

    Service for handling tenant user provisioning messages via RabbitMQ.
    Provides methods to send provisioning requests and handle responses, with support for timeouts and error handling.
*/
import { randomUUID } from 'node:crypto';
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  RequestTimeoutException,
} from '@nestjs/common';
import { ConsumeMessage } from 'amqplib';
import { RabbitMQService } from './rabbitmq.service';
import {
  ClaimedMqOutboxMessage,
  CentralMqMessageLogService,
} from './central-mq-message-log.service';

export type TenantUserProvisionRequestMessage = {
  requestId: string;
  tenantId: string;
  companyCode: string;
  requestedBy?: string;
  requestedByEmail?: string;
  fullName: string;
  contactEmail: string;
  phoneNumber?: string;
  roleAssignment?: string;
  permissions?: string[];
  notes?: string;
  passwordOption?: 'auto' | 'manual';
  manualPassword?: string;
};

export type TenantUserProvisionResponseMessage = {
  success: boolean;
  requestId?: string;
  companyCode?: string;
  tenantId?: string;
  centralUserId?: string | null;
  loginId?: string | null;
  email?: string;
  credentialDelivery?: string | null;
  credentialEmail?: string | null;
  fullName?: string;
  roleAssignment?: string | null;
  permissions?: string[];
  alreadyProvisioned?: boolean;
  message?: string;
  statusCode?: number;
  error?: string;
};

type PendingProvisionRequest = {
  requestId: string;
  resolve: (value: TenantUserProvisionResponseMessage) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
};

@Injectable()
export class TenantUserProvisioningMqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TenantUserProvisioningMqService.name);
  private readonly requestQueue =
    process.env.RABBITMQ_TENANT_USER_PROVISION_REQUEST_QUEUE ||
    'q.tenant.user.provision.request';

  private readonly timeoutMs = this.parsePositiveInt(
    process.env.RABBITMQ_TENANT_USER_PROVISION_TIMEOUT_MS,
    30_000,
  );
  private readonly outboxPollMs = this.parsePositiveInt(
    process.env.RABBITMQ_OUTBOX_POLL_MS,
    2_000,
  );
  private readonly outboxBatchSize = this.parsePositiveInt(
    process.env.RABBITMQ_OUTBOX_BATCH_SIZE,
    10,
  );
  private readonly outboxRetryDelayMs = this.parsePositiveInt(
    process.env.RABBITMQ_OUTBOX_RETRY_DELAY_MS,
    5_000,
  );

  private readonly pending = new Map<string, PendingProvisionRequest>();

  private replyQueueName: string | null = null;
  private outboxDrainTimer: NodeJS.Timeout | null = null;
  private outboxDrainInFlight: Promise<void> | null = null;

  constructor(
    private readonly rabbitMQ: RabbitMQService,
    private readonly centralMqMessageLogService: CentralMqMessageLogService,
  ) {}

  async onModuleInit() {
    await this.rabbitMQ.assertQueue(this.requestQueue, {
      durable: true,
    });

    const replyQueue = await this.rabbitMQ.assertQueue('', {
      exclusive: true,
      durable: false,
      autoDelete: true,
    });

    this.replyQueueName = replyQueue.queue;

    await this.rabbitMQ.consume(
      this.replyQueueName,
      async (message) => {
        await this.handleReply(message);
      },
      { noAck: false },
    );

    this.startOutboxRelay();
  }

  async onModuleDestroy() {
    if (this.outboxDrainTimer) {
      clearInterval(this.outboxDrainTimer);
      this.outboxDrainTimer = null;
    }

    for (const [correlationId, pending] of this.pending.entries()) {
      clearTimeout(pending.timer);
      pending.reject(new InternalServerErrorException('Tenant user provisioning MQ stopped'));
      this.pending.delete(correlationId);
    }

    if (this.outboxDrainInFlight) {
      await this.outboxDrainInFlight.catch(() => undefined);
      this.outboxDrainInFlight = null;
    }
  }

  async provisionTenantUser(
    payload: TenantUserProvisionRequestMessage,
  ): Promise<TenantUserProvisionResponseMessage> {
    if (!this.replyQueueName) {
      throw new InternalServerErrorException('Tenant user provisioning reply queue is not ready');
    }

    const correlationId = randomUUID();
    const requestEnvelope = {
      requestedAt: new Date().toISOString(),
      ...payload,
    };
    const responsePromise = new Promise<TenantUserProvisionResponseMessage>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(correlationId);
        void this.centralMqMessageLogService.markRequestFailed(
          payload.requestId,
          'REQUEST_TIMEOUT',
          `Timed out waiting for central user provisioning result for ${payload.requestId}`,
        );
        reject(
          new RequestTimeoutException(
            `Timed out waiting for central user provisioning result for ${payload.requestId}`,
          ),
        );
      }, this.timeoutMs);

      this.pending.set(correlationId, { requestId: payload.requestId, resolve, reject, timer });
    });

    try {
      await this.centralMqMessageLogService.recordQueued({
        requestId: payload.requestId,
        correlationId,
        tenantId: payload.tenantId,
        tenantCode: payload.companyCode,
        userId: payload.requestedBy ?? null,
        businessObjectId: payload.requestId,
        queueName: this.requestQueue,
        payload: requestEnvelope,
        headers: {
          replyTo: this.replyQueueName,
        },
      });

      const outboxQueued = await this.centralMqMessageLogService.enqueueOutbox({
        requestId: payload.requestId,
        correlationId,
        tenantId: payload.tenantId,
        tenantCode: payload.companyCode,
        userId: payload.requestedBy ?? null,
        businessObjectId: payload.requestId,
        queueName: this.requestQueue,
        payload: requestEnvelope,
        headers: {
          replyTo: this.replyQueueName,
        },
      });

      if (outboxQueued) {
        try {
          await this.flushOutboxForRequest(payload.requestId);
        } catch (error: any) {
          // Keep the request open and let the relay retry from mq_outbox.
          // The durable row is already recorded in central.
          this.logger.warn(
            `Immediate mq_outbox relay failed for ${payload.requestId}: ${error?.message || error}`,
          );
        }
      } else {
        await this.publishDirect(requestEnvelope, correlationId);
        await this.centralMqMessageLogService.markPublished(payload.requestId);
      }
    } catch (error) {
      const pending = this.pending.get(correlationId);
      if (pending) {
        clearTimeout(pending.timer);
        this.pending.delete(correlationId);
      }
      await this.centralMqMessageLogService.markPublishAttemptFailed(
        payload.requestId,
        'PUBLISH_FAILED',
        error instanceof Error ? error.message : String(error),
      );
      throw error;
    }

    return responsePromise;
  }

  private async handleReply(message: ConsumeMessage) {
    const correlationId = String(message.properties.correlationId || '').trim();
    const pending = this.pending.get(correlationId);
    const rawContent = message.content.toString('utf8');

    try {
      const response = JSON.parse(rawContent) as TenantUserProvisionResponseMessage;
      const requestId = response.requestId || pending?.requestId || this.extractRequestId(rawContent);

      if (requestId) {
        if (response?.success === false) {
          await this.centralMqMessageLogService.markReplyReceived({
            requestId,
            responsePayload: response,
            success: false,
            errorCode: String(response.statusCode || 500),
            errorMessage:
              String(response.message || '').trim() ||
              String(response.error || '').trim() ||
              'Central user provisioning failed',
            errorDetail: response.error || null,
          });
        } else {
          await this.centralMqMessageLogService.markReplyReceived({
            requestId,
            responsePayload: response,
            success: true,
          });
        }
      }

      if (!pending) {
        return;
      }

      clearTimeout(pending.timer);
      this.pending.delete(correlationId);

      if (response?.success === false) {
        pending.reject(this.toException(response));
      } else {
        pending.resolve(response);
      }
    } catch (error: any) {
      const requestId = this.extractRequestId(rawContent);
      if (requestId) {
        await this.centralMqMessageLogService.markRequestFailed(
          requestId,
          'INVALID_RESPONSE_PAYLOAD',
          `Invalid tenant user provisioning response: ${error?.message || error}`,
          { raw: rawContent },
        );
      }
      if (pending) {
        clearTimeout(pending.timer);
        this.pending.delete(correlationId);
        pending.reject(
          new InternalServerErrorException(
            `Invalid tenant user provisioning response: ${error?.message || error}`,
          ),
        );
      }
    } finally {
      this.rabbitMQ.ack(message);
    }
  }

  private startOutboxRelay(): void {
    if (this.outboxDrainTimer) {
      return;
    }

    this.outboxDrainTimer = setInterval(() => {
      if (this.outboxDrainInFlight) {
        return;
      }

      this.outboxDrainInFlight = this.drainOutboxBatch().finally(() => {
        this.outboxDrainInFlight = null;
      });
    }, this.outboxPollMs);
  }

  private async flushOutboxForRequest(requestId: string): Promise<void> {
    const claimed = await this.centralMqMessageLogService.claimOutboxBatch(1, requestId);
    for (const message of claimed) {
      await this.publishClaimedOutboxMessage(message);
    }
  }

  private async drainOutboxBatch(): Promise<void> {
    const claimed = await this.centralMqMessageLogService.claimOutboxBatch(this.outboxBatchSize);
    for (const message of claimed) {
      try {
        await this.publishClaimedOutboxMessage(message);
      } catch {
        // Individual failures are already recorded in the outbox row and mq_message_log.
      }
    }
  }

  private async publishClaimedOutboxMessage(message: ClaimedMqOutboxMessage): Promise<void> {
    try {
      const publishOptions = this.buildPublishOptions(message);

      if (message.queueName) {
        await this.rabbitMQ.sendToQueue(message.queueName, message.payload, publishOptions);
      } else if (message.routingKey) {
        await this.rabbitMQ.publish(message.routingKey, message.payload, publishOptions);
      } else {
        throw new InternalServerErrorException(
          `mq_outbox message ${message.requestId} is missing both queueName and routingKey`,
        );
      }

      await this.centralMqMessageLogService.markOutboxPublished(message.id, message.requestId);
    } catch (error: any) {
      await this.centralMqMessageLogService.markOutboxFailed(
        message.id,
        message.requestId,
        'PUBLISH_FAILED',
        error?.message || String(error),
        {
          queueName: message.queueName,
          routingKey: message.routingKey,
        },
        this.nextOutboxRetryAt(),
      );
      throw error;
    }
  }

  private buildPublishOptions(message: ClaimedMqOutboxMessage) {
    const headers =
      message.headers && typeof message.headers === 'object'
        ? { ...message.headers }
        : {};
    const replyTo =
      typeof headers.replyTo === 'string' && headers.replyTo.trim().length > 0
        ? headers.replyTo.trim()
        : undefined;

    return {
      correlationId: message.correlationId,
      replyTo,
      persistent: true,
      headers,
    };
  }

  private async publishDirect(
    payload: unknown,
    correlationId: string,
  ): Promise<void> {
    await this.rabbitMQ.sendToQueue(this.requestQueue, payload, {
      correlationId,
      replyTo: this.replyQueueName ?? undefined,
      persistent: true,
    });
  }

  private nextOutboxRetryAt(): Date {
    return new Date(Date.now() + this.outboxRetryDelayMs);
  }

  private toException(response: TenantUserProvisionResponseMessage): Error {
    const statusCode = this.parsePositiveInt(response.statusCode, 500);
    const message =
      String(response.message || '').trim() ||
      String(response.error || '').trim() ||
      'Central user provisioning failed';

    return new HttpException(message, statusCode);
  }

  private parsePositiveInt(value: unknown, fallback: number): number {
    const parsed = Number.parseInt(String(value ?? fallback), 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
    return fallback;
  }

  private extractRequestId(rawJson: string): string | null {
    try {
      const parsed = JSON.parse(rawJson) as { requestId?: string };
      const requestId = String(parsed?.requestId || '').trim();
      return requestId || null;
    } catch {
      return null;
    }
  }
}
