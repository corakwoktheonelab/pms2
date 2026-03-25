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
  OnModuleDestroy,
  OnModuleInit,
  RequestTimeoutException,
} from '@nestjs/common';
import { ConsumeMessage } from 'amqplib';
import { RabbitMQService } from './rabbitmq.service';
import { CentralMqMessageLogService } from './central-mq-message-log.service';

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
  private readonly requestQueue =
    process.env.RABBITMQ_TENANT_USER_PROVISION_REQUEST_QUEUE ||
    'q.tenant.user.provision.request';

  private readonly timeoutMs = this.parsePositiveInt(
    process.env.RABBITMQ_TENANT_USER_PROVISION_TIMEOUT_MS,
    30_000,
  );

  private readonly pending = new Map<string, PendingProvisionRequest>();

  private replyQueueName: string | null = null;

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
  }

  async onModuleDestroy() {
    for (const [correlationId, pending] of this.pending.entries()) {
      clearTimeout(pending.timer);
      pending.reject(new InternalServerErrorException('Tenant user provisioning MQ stopped'));
      this.pending.delete(correlationId);
    }
  }

  async provisionTenantUser(
    payload: TenantUserProvisionRequestMessage,
  ): Promise<TenantUserProvisionResponseMessage> {
    if (!this.replyQueueName) {
      throw new InternalServerErrorException('Tenant user provisioning reply queue is not ready');
    }

    const correlationId = randomUUID();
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
        payload: {
          requestedAt: new Date().toISOString(),
          ...payload,
        },
        headers: {
          replyTo: this.replyQueueName,
        },
      });

      await this.rabbitMQ.sendToQueue(
        this.requestQueue,
        {
          requestedAt: new Date().toISOString(),
          ...payload,
        },
        {
          correlationId,
          replyTo: this.replyQueueName,
          persistent: true,
        },
      );

      await this.centralMqMessageLogService.markPublished(payload.requestId);
    } catch (error) {
      const pending = this.pending.get(correlationId);
      if (pending) {
        clearTimeout(pending.timer);
        this.pending.delete(correlationId);
      }
      await this.centralMqMessageLogService.markRequestFailed(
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

    if (!pending) {
      this.rabbitMQ.ack(message);
      return;
    }

    clearTimeout(pending.timer);
    this.pending.delete(correlationId);

    try {
      const response = JSON.parse(message.content.toString('utf8')) as TenantUserProvisionResponseMessage;

      if (response?.success === false) {
        await this.centralMqMessageLogService.markReplyReceived({
          requestId: response.requestId || pending.requestId,
          responsePayload: response,
          success: false,
          errorCode: String(response.statusCode || 500),
          errorMessage:
            String(response.message || '').trim() ||
            String(response.error || '').trim() ||
            'Central user provisioning failed',
          errorDetail: response.error || null,
        });
        pending.reject(this.toException(response));
      } else {
        await this.centralMqMessageLogService.markReplyReceived({
          requestId: response.requestId || pending.requestId,
          responsePayload: response,
          success: true,
        });
        pending.resolve(response);
      }
    } catch (error: any) {
      const content = message.content.toString('utf8');
      const requestId = this.extractRequestId(content);
      if (requestId) {
        await this.centralMqMessageLogService.markRequestFailed(
          requestId,
          'INVALID_RESPONSE_PAYLOAD',
          `Invalid tenant user provisioning response: ${error?.message || error}`,
          { raw: content },
        );
      }
      pending.reject(
        new InternalServerErrorException(
          `Invalid tenant user provisioning response: ${error?.message || error}`,
        ),
      );
    } finally {
      this.rabbitMQ.ack(message);
    }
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
