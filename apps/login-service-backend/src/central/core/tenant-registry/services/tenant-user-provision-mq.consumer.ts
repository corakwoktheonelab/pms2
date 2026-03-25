/*
    tenant-user-provision-mq.consumer.ts
    login-service-backend/src/central/core/tenant-registry/services/

    RabbitMQ consumer for handling tenant user provisioning requests from the central admin creation service.
    Listens to a specific queue for incoming provisioning requests, processes them, and sends back responses.
*/
import { createHash } from 'node:crypto';
import {
  HttpException,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConsumeMessage } from 'amqplib';
import { RabbitMQService } from '@/shared/mq/rabbitmq.service';
import { CentralAdminCreationService } from './central-admin-creation.service';
import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';

type TenantUserProvisionRequestMessage = {
  requestId?: string;
  tenantId?: string;
  companyCode?: string;
  requestedBy?: string;
  requestedByEmail?: string;
  fullName?: string;
  contactEmail?: string;
  phoneNumber?: string;
  roleAssignment?: string;
  permissions?: string[];
  notes?: string;
  passwordOption?: 'auto' | 'manual';
  manualPassword?: string;
  requestedAt?: string;
};

type TenantUserProvisionResponseMessage = {
  success: boolean;
  requestId?: string | null;
  companyCode?: string | null;
  tenantId?: string | null;
  centralUserId?: string | null;
  loginId?: string | null;
  email?: string | null;
  credentialDelivery?: string | null;
  credentialEmail?: string | null;
  fullName?: string | null;
  roleAssignment?: string | null;
  permissions?: string[];
  alreadyProvisioned?: boolean;
  message?: string;
  statusCode?: number;
  error?: string;
  completedAt?: string;
};

type NormalizedError = {
  statusCode: number;
  message: string;
  details?: string;
};

type MqRequestLogRow = {
  requestId: string;
  status: string;
  responsePayload: TenantUserProvisionResponseMessage | null;
};

type EnterpriseMessageLogRow = {
  id: string;
  responsePayload: TenantUserProvisionResponseMessage | null;
};

type DeliveryAttemptRow = {
  attemptNo: number | bigint | string;
};

@Injectable()
export class TenantUserProvisionMqConsumer implements OnModuleInit {
  private readonly logger = new Logger(TenantUserProvisionMqConsumer.name);
  private requestLogTableAvailable: boolean | null = null;
  private enterpriseMqTablesAvailable: boolean | null = null;
  private readonly consumerServiceName = 'login-service-backend';
  private readonly consumerInstance = process.env.HOSTNAME || `login-service-${process.pid}`;

  private readonly requestQueue =
    process.env.RABBITMQ_TENANT_USER_PROVISION_REQUEST_QUEUE ||
    'q.tenant.user.provision.request';

  constructor(
    private readonly rabbitMQ: RabbitMQService,
    private readonly centralAdminCreationService: CentralAdminCreationService,
    private readonly prisma: CentralPrismaService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.rabbitMQ.assertQueue(this.requestQueue, {
      durable: true,
    });

    await this.rabbitMQ.consume(
      this.requestQueue,
      async (message: ConsumeMessage) => {
        await this.handleProvisionRequest(message);
      },
      { noAck: false },
    );
  }

  private async handleProvisionRequest(message: ConsumeMessage): Promise<void> {
    const payload = this.parsePayload(message);
    const replyTo = String(message.properties.replyTo || '').trim();

    if (!payload) {
      await this.handleInvalidPayload(message, replyTo);
      return;
    }

    const correlationId =
      String(message.properties.correlationId || '').trim() ||
      String(payload.requestId || '').trim();

    this.logger.log(
      `[MQ] processing requestId=${payload.requestId ?? '-'} correlationId=${correlationId || '-'}`,
    );

    if (!replyTo) {
      this.logger.error(
        `Dropping tenant user provision request without replyTo queue (requestId=${payload.requestId ?? '-'}, correlationId=${correlationId || '-'})`,
      );
      this.rabbitMQ.ack(message);
      return;
    }

    const requestId = String(payload.requestId || '').trim();
    if (!requestId) {
      try {
        await this.replyWithError(replyTo, correlationId, null, {
          statusCode: 400,
          message: 'Missing requestId',
        });
        this.rabbitMQ.ack(message);
      } catch (error: any) {
        this.logger.error(
          `Failed to send missing-requestId reply: ${error?.message || error}`,
        );
        this.rabbitMQ.nack(message, false, true);
      }
      return;
    }

    await this.safeObserve(`upsertEnterpriseMessageLog requestId=${requestId}`, async () => {
      await this.upsertEnterpriseMessageLog(
        requestId,
        correlationId,
        payload,
        message,
      );
    });

    const attemptNo = await this.tryStartDeliveryAttempt(requestId, message);

    try {
      const existingEnterprise = await this.findExistingEnterpriseMessageLog(requestId);
      if (existingEnterprise?.responsePayload) {
        this.logger.warn(`Duplicate MQ request detected from enterprise log: ${requestId}`);

        await this.rabbitMQ.sendToQueue(
          replyTo,
          {
            ...existingEnterprise.responsePayload,
            alreadyProvisioned: true,
            completedAt:
              existingEnterprise.responsePayload.completedAt ?? new Date().toISOString(),
          },
          {
            correlationId,
            persistent: false,
          },
        );

        await this.safeObserve(`completeDuplicateEnterprise requestId=${requestId}`, async () => {
          await this.completeDeliveryAttempt(
            requestId,
            attemptNo,
            existingEnterprise.responsePayload.success === false ? 'failed' : 'succeeded',
            'acked',
          );
          await this.markEnterpriseAckStatus(requestId, 'acked');
        });
        this.rabbitMQ.ack(message);
        return;
      }

      const existing = await this.findExistingRequestLog(requestId);

      if (existing?.responsePayload) {
        this.logger.warn(`Duplicate MQ request detected: ${requestId}`);

        await this.rabbitMQ.sendToQueue(
          replyTo,
          {
            ...existing.responsePayload,
            alreadyProvisioned: true,
            completedAt:
              existing.responsePayload.completedAt ?? new Date().toISOString(),
          },
          {
            correlationId,
            persistent: false,
          },
        );

        await this.safeObserve(`completeDuplicateLegacy requestId=${requestId}`, async () => {
          await this.completeDeliveryAttempt(
            requestId,
            attemptNo,
            existing.responsePayload.success === false ? 'failed' : 'succeeded',
            'acked',
          );
          await this.markEnterpriseAckStatus(requestId, 'acked');
        });
        this.rabbitMQ.ack(message);
        return;
      }

      const result =
        await this.centralAdminCreationService.provisionTenantUserLogin({
          tenantId: payload.tenantId,
          companyCode: payload.companyCode,
          requestedBy: payload.requestedBy,
          requestedByEmail: payload.requestedByEmail,
          fullName: payload.fullName,
          contactEmail: payload.contactEmail,
          phoneNumber: payload.phoneNumber,
          roleAssignment: payload.roleAssignment,
          permissions: payload.permissions,
          notes: payload.notes,
          passwordOption: payload.passwordOption,
          manualPassword: payload.manualPassword,
        });

      const response: TenantUserProvisionResponseMessage = {
        success: true,
        requestId,
        companyCode: payload.companyCode ?? null,
        tenantId: payload.tenantId ?? null,
        ...result,
        message: result?.message ?? 'Tenant user provisioning completed',
        completedAt: new Date().toISOString(),
      };

      await this.safeObserve(`persistSuccessResponse requestId=${requestId}`, async () => {
        await this.saveEnterpriseTerminalResponse(requestId, response, true);
        await this.saveRequestLog(requestId, 'done', response);
      });
      await this.saveProcessedMessage(requestId, correlationId, response, 'processed');

      await this.rabbitMQ.sendToQueue(replyTo, response, {
        correlationId,
        persistent: false,
      });

      await this.safeObserve(`completeSuccessAttempt requestId=${requestId}`, async () => {
        await this.completeDeliveryAttempt(requestId, attemptNo, 'succeeded', 'acked');
        await this.markEnterpriseAckStatus(requestId, 'acked');
      });
      this.rabbitMQ.ack(message);
    } catch (error: any) {
      const normalized = this.normalizeError(error);
      const errorResponse: TenantUserProvisionResponseMessage = {
        success: false,
        requestId,
        companyCode: payload.companyCode ?? null,
        tenantId: payload.tenantId ?? null,
        statusCode: normalized.statusCode,
        message: normalized.message,
        error: normalized.details ?? normalized.message,
        completedAt: new Date().toISOString(),
      };

      try {
        await this.safeObserve(`persistFailureResponse requestId=${requestId}`, async () => {
          await this.saveEnterpriseTerminalResponse(requestId, errorResponse, false, normalized);
          await this.saveRequestLog(requestId, 'failed', errorResponse);
        });
        await this.saveProcessedMessage(requestId, correlationId, errorResponse, 'failed');
        await this.replyWithError(replyTo, correlationId, requestId, normalized, errorResponse);
        await this.safeObserve(`completeFailureAttempt requestId=${requestId}`, async () => {
          await this.completeDeliveryAttempt(requestId, attemptNo, 'failed', 'acked', normalized);
          await this.markEnterpriseAckStatus(requestId, 'acked');
        });
        this.rabbitMQ.ack(message);
      } catch (replyError: any) {
        this.logger.error(
          `Failed to send tenant user provision error reply: ${replyError?.message || replyError}`,
        );
        await this.safeObserve(`markFailureReplyRequeued requestId=${requestId}`, async () => {
          const normalizedReplyError = this.normalizeError(replyError);
          await this.completeDeliveryAttempt(
            requestId,
            attemptNo,
            'requeued',
            'nacked',
            normalizedReplyError,
          );
          await this.markEnterpriseRequeued(
            requestId,
            normalizedReplyError,
          );
        });
        this.rabbitMQ.nack(message, false, true);
      }
    }
  }

  private async handleInvalidPayload(
    message: ConsumeMessage,
    replyTo: string,
  ): Promise<void> {
    const correlationId = String(message.properties.correlationId || '').trim();

    if (!replyTo) {
      this.logger.error(
        `Dropping invalid tenant user provision request without replyTo queue (correlationId=${correlationId || '-'})`,
      );
      this.rabbitMQ.ack(message);
      return;
    }

    try {
      await this.replyWithError(replyTo, correlationId, null, {
        statusCode: 400,
        message: 'Invalid tenant user provision message payload',
      });
      this.rabbitMQ.ack(message);
    } catch (error: any) {
      this.logger.error(
        `Failed to send invalid-payload reply for tenant user provision request: ${error?.message || error}`,
      );
      this.rabbitMQ.nack(message, false, true);
    }
  }

  private parsePayload(
    message: ConsumeMessage,
  ): TenantUserProvisionRequestMessage | null {
    try {
      const parsed = JSON.parse(
        message.content.toString('utf8'),
      ) as TenantUserProvisionRequestMessage;

      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (error: any) {
      this.logger.error(
        `Failed to parse tenant user provision message: ${error?.message || error}`,
      );
      return null;
    }
  }

  private async replyWithError(
    replyTo: string,
    correlationId: string,
    requestId: string | null,
    error: NormalizedError,
    response?: TenantUserProvisionResponseMessage,
  ): Promise<void> {
    await this.rabbitMQ.sendToQueue(
      replyTo,
      response ?? {
        success: false,
        requestId,
        statusCode: error.statusCode,
        message: error.message,
        error: error.details ?? error.message,
        completedAt: new Date().toISOString(),
      },
      {
        correlationId,
        persistent: false,
      },
    );
  }

  private normalizeError(error: unknown): NormalizedError {
    if (error instanceof HttpException) {
      const response = error.getResponse();
      const statusCode = error.getStatus();
      const message =
        this.extractMessage(response) ||
        error.message ||
        'Tenant user provisioning failed';

      return {
        statusCode,
        message,
        details:
          typeof response === 'string' ? response : JSON.stringify(response),
      };
    }

    const message =
      error instanceof Error
        ? error.message
        : String(error || 'Tenant user provisioning failed');

    return {
      statusCode: 500,
      message,
      details: error instanceof Error ? error.stack : undefined,
    };
  }

  private extractMessage(response: unknown): string {
    if (!response) return '';

    if (typeof response === 'string') {
      return response;
    }

    if (typeof response === 'object' && response !== null) {
      const message = (response as Record<string, unknown>).message;

      if (Array.isArray(message)) {
        return message.map((item) => String(item)).join('; ');
      }

      if (typeof message === 'string') {
        return message;
      }
    }

    return '';
  }

  private async upsertEnterpriseMessageLog(
    requestId: string,
    correlationId: string,
    payload: TenantUserProvisionRequestMessage,
    message: ConsumeMessage,
  ): Promise<void> {
    if (!(await this.isEnterpriseMqTablesAvailable())) {
      return;
    }

    const sourceService =
      String(message.properties.headers?.['x-event-source'] || '').trim() ||
      'tenant-management-service';

    await this.prisma.$executeRawUnsafe(
      `
        INSERT INTO mq_message_log (
          request_id,
          correlation_id,
          event_name,
          event_version,
          message_type,
          exchange_name,
          routing_key,
          queue_name,
          source_service,
          target_service,
          consumer_instance,
          tenant_id,
          tenant_code,
          user_id,
          business_object_id,
          request_payload,
          headers,
          publish_status,
          process_status,
          ack_status,
          first_consumed_at,
          last_consumed_at,
          created_at,
          updated_at,
          is_deleted
        )
        VALUES (
          $1,
          $2,
          'tenant.user.provision.requested',
          '1',
          'command',
          $3,
          $4,
          $5,
          $6,
          'login-service-backend',
          $7,
          $8,
          $9,
          $10,
          $11,
          $12::jsonb,
          $13::jsonb,
          'published',
          'processing',
          'pending',
          NOW(),
          NOW(),
          NOW(),
          NOW(),
          FALSE
        )
        ON CONFLICT (request_id)
        DO UPDATE SET
          correlation_id = EXCLUDED.correlation_id,
          exchange_name = EXCLUDED.exchange_name,
          routing_key = EXCLUDED.routing_key,
          queue_name = EXCLUDED.queue_name,
          source_service = COALESCE(mq_message_log.source_service, EXCLUDED.source_service),
          target_service = COALESCE(mq_message_log.target_service, EXCLUDED.target_service),
          consumer_instance = EXCLUDED.consumer_instance,
          tenant_id = COALESCE(EXCLUDED.tenant_id, mq_message_log.tenant_id),
          tenant_code = COALESCE(EXCLUDED.tenant_code, mq_message_log.tenant_code),
          user_id = COALESCE(EXCLUDED.user_id, mq_message_log.user_id),
          business_object_id = COALESCE(EXCLUDED.business_object_id, mq_message_log.business_object_id),
          request_payload = COALESCE(mq_message_log.request_payload, EXCLUDED.request_payload),
          headers = EXCLUDED.headers,
          publish_status = CASE
            WHEN mq_message_log.publish_status = 'failed' THEN mq_message_log.publish_status
            ELSE 'published'
          END,
          process_status = CASE
            WHEN mq_message_log.process_status IN ('succeeded', 'failed', 'dead_lettered', 'cancelled')
              THEN mq_message_log.process_status
            ELSE 'processing'
          END,
          last_consumed_at = NOW(),
          first_consumed_at = COALESCE(mq_message_log.first_consumed_at, NOW()),
          updated_at = NOW(),
          deleted_at = NULL,
          is_deleted = FALSE
      `,
      requestId,
      correlationId,
      String(message.fields.exchange || '').trim() || null,
      String(message.fields.routingKey || '').trim() || null,
      this.requestQueue,
      sourceService,
      this.consumerInstance,
      payload.tenantId ?? null,
      payload.companyCode ?? null,
      payload.requestedBy ?? null,
      requestId,
      JSON.stringify(payload),
      JSON.stringify(message.properties.headers || {}),
    );
  }

  private async findExistingEnterpriseMessageLog(
    requestId: string,
  ): Promise<EnterpriseMessageLogRow | null> {
    if (!(await this.isEnterpriseMqTablesAvailable())) {
      return null;
    }

    const rows = await this.prisma.$queryRawUnsafe<EnterpriseMessageLogRow[]>(
      `
        SELECT
          id,
          response_payload AS "responsePayload"
        FROM mq_message_log
        WHERE request_id = $1
        LIMIT 1
      `,
      requestId,
    );

    return rows[0] ?? null;
  }

  private async startDeliveryAttempt(
    requestId: string,
    message: ConsumeMessage,
  ): Promise<number | null> {
    if (!(await this.isEnterpriseMqTablesAvailable())) {
      return null;
    }

    const rows = await this.prisma.$queryRawUnsafe<DeliveryAttemptRow[]>(
      `
        WITH target AS (
          SELECT id
          FROM mq_message_log
          WHERE request_id = $1
          LIMIT 1
        ),
        next_attempt AS (
          SELECT COALESCE(MAX(attempt_no), 0) + 1 AS attempt_no
          FROM mq_delivery_attempt
          WHERE message_log_id = (SELECT id FROM target)
        )
        INSERT INTO mq_delivery_attempt (
          message_log_id,
          attempt_no,
          queue_name,
          consumer_service,
          consumer_instance,
          delivery_tag,
          redelivered,
          started_at,
          result_status,
          ack_status,
          created_at
        )
        SELECT
          target.id,
          next_attempt.attempt_no,
          $2,
          $3,
          $4,
          $5,
          $6,
          NOW(),
          'processing',
          'pending',
          NOW()
        FROM target, next_attempt
        RETURNING attempt_no AS "attemptNo"
      `,
      requestId,
      this.requestQueue,
      this.consumerServiceName,
      this.consumerInstance,
      String(message.fields.deliveryTag ?? ''),
      message.fields.redelivered === true,
    );

    if (!rows?.length) {
      return null;
    }

    return Number(rows[0].attemptNo);
  }

  private async completeDeliveryAttempt(
    requestId: string,
    attemptNo: number | null,
    resultStatus: 'succeeded' | 'failed' | 'requeued',
    ackStatus: 'acked' | 'nacked',
    error?: NormalizedError,
  ): Promise<void> {
    if (!(await this.isEnterpriseMqTablesAvailable()) || attemptNo === null) {
      return;
    }

    await this.prisma.$executeRawUnsafe(
      `
        UPDATE mq_delivery_attempt mda
        SET
          finished_at = NOW(),
          result_status = $3,
          ack_status = $4,
          error_code = $5,
          error_message = $6,
          error_detail = $7::jsonb
        FROM mq_message_log mml
        WHERE mda.message_log_id = mml.id
          AND mml.request_id = $1
          AND mda.attempt_no = $2
      `,
      requestId,
      attemptNo,
      resultStatus,
      ackStatus,
      error?.statusCode ? String(error.statusCode) : null,
      error?.message ?? null,
      error?.details ? JSON.stringify({ details: error.details }) : null,
    );
  }

  private async saveEnterpriseTerminalResponse(
    requestId: string,
    response: TenantUserProvisionResponseMessage,
    success: boolean,
    error?: NormalizedError,
  ): Promise<void> {
    if (!(await this.isEnterpriseMqTablesAvailable())) {
      return;
    }

    await this.prisma.$executeRawUnsafe(
      `
        UPDATE mq_message_log
        SET
          response_payload = $2::jsonb,
          process_status = $3,
          completed_at = NOW(),
          error_code = $4::text,
          error_message = $5::text,
          error_detail = $6::jsonb,
          last_error_at = CASE
            WHEN $4::text IS NULL AND $5::text IS NULL THEN NULL
            ELSE NOW()
          END,
          updated_at = NOW()
        WHERE request_id = $1
      `,
      requestId,
      JSON.stringify(response),
      success ? 'succeeded' : 'failed',
      error?.statusCode ? String(error.statusCode) : null,
      error?.message ?? null,
      error?.details ? JSON.stringify({ details: error.details }) : null,
    );
  }

  private async saveProcessedMessage(
    requestId: string,
    correlationId: string,
    response: TenantUserProvisionResponseMessage,
    status: string,
  ): Promise<void> {
    if (!(await this.isEnterpriseMqTablesAvailable())) {
      return;
    }

    const resultHash = createHash('sha256')
      .update(JSON.stringify(response))
      .digest('hex');

    await this.prisma.$executeRawUnsafe(
      `
        INSERT INTO mq_processed_message (
          consumer_service,
          request_id,
          correlation_id,
          processed_at,
          result_hash,
          status,
          created_at
        )
        VALUES ($1, $2, $3, NOW(), $4, $5, NOW())
        ON CONFLICT (consumer_service, request_id)
        DO UPDATE SET
          correlation_id = EXCLUDED.correlation_id,
          processed_at = NOW(),
          result_hash = EXCLUDED.result_hash,
          status = EXCLUDED.status
      `,
      this.consumerServiceName,
      requestId,
      correlationId,
      resultHash,
      status,
    );
  }

  private async markEnterpriseAckStatus(
    requestId: string,
    ackStatus: 'acked' | 'requeued' | 'nacked',
  ): Promise<void> {
    if (!(await this.isEnterpriseMqTablesAvailable())) {
      return;
    }

    await this.prisma.$executeRawUnsafe(
      `
        UPDATE mq_message_log
        SET
          ack_status = $2,
          updated_at = NOW()
        WHERE request_id = $1
      `,
      requestId,
      ackStatus,
    );
  }

  private async markEnterpriseRequeued(
    requestId: string,
    error: NormalizedError,
  ): Promise<void> {
    if (!(await this.isEnterpriseMqTablesAvailable())) {
      return;
    }

    await this.prisma.$executeRawUnsafe(
      `
        UPDATE mq_message_log
        SET
          ack_status = 'requeued',
          retry_count = retry_count + 1,
          error_code = $2,
          error_message = $3,
          error_detail = $4::jsonb,
          last_error_at = NOW(),
          updated_at = NOW()
        WHERE request_id = $1
      `,
      requestId,
      String(error.statusCode),
      error.message,
      error.details ? JSON.stringify({ details: error.details }) : null,
    );
  }

  private async tryStartDeliveryAttempt(
    requestId: string,
    message: ConsumeMessage,
  ): Promise<number | null> {
    try {
      return await this.startDeliveryAttempt(requestId, message);
    } catch (error: any) {
      this.logger.warn(
        `[OBS_FAIL] startDeliveryAttempt requestId=${requestId}: ${error?.message || error}`,
      );
      return null;
    }
  }

  private async safeObserve(
    context: string,
    action: () => Promise<void>,
  ): Promise<void> {
    try {
      await action();
    } catch (error: any) {
      this.logger.warn(`[OBS_FAIL] ${context}: ${error?.message || error}`);
    }
  }

  private async isEnterpriseMqTablesAvailable(): Promise<boolean> {
    if (this.enterpriseMqTablesAvailable !== null) {
      return this.enterpriseMqTablesAvailable;
    }

    try {
      const rows = await this.prisma.$queryRawUnsafe<Array<{ exists: boolean }>>(`
        SELECT NOT EXISTS (
          SELECT 1
          FROM (
            VALUES ('mq_message_log'), ('mq_delivery_attempt'), ('mq_processed_message')
          ) AS required(table_name)
          WHERE NOT EXISTS (
            SELECT 1
            FROM information_schema.tables t
            WHERE t.table_schema = 'public'
              AND t.table_name = required.table_name
          )
        ) AS exists
      `);

      this.enterpriseMqTablesAvailable = rows[0]?.exists === true;
    } catch (error: any) {
      this.enterpriseMqTablesAvailable = false;
      this.logger.warn(`Enterprise MQ table probe failed: ${error?.message || error}`);
    }

    if (!this.enterpriseMqTablesAvailable) {
      this.logger.warn(
        'Enterprise MQ tables are missing; mq_message_log / mq_delivery_attempt / mq_processed_message are disabled',
      );
    }

    return this.enterpriseMqTablesAvailable;
  }

  private async findExistingRequestLog(
    requestId: string,
  ): Promise<MqRequestLogRow | null> {
    if (!(await this.isRequestLogTableAvailable())) {
      return null;
    }

    const sql = `
      SELECT
        request_id AS "requestId",
        status,
        response_payload AS "responsePayload"
      FROM mq_request_log
      WHERE request_id = $1
      LIMIT 1
    `;

    const rows = await this.prisma.$queryRawUnsafe<MqRequestLogRow[]>(
      sql,
      requestId,
    );

    if (!rows?.length) {
      return null;
    }

    return {
      requestId: rows[0].requestId,
      status: rows[0].status,
      responsePayload: rows[0].responsePayload ?? null,
    };
  }

  private async saveRequestLog(
    requestId: string,
    status: 'done' | 'failed',
    response: TenantUserProvisionResponseMessage,
  ): Promise<void> {
    if (!(await this.isRequestLogTableAvailable())) {
      return;
    }

    const sql = `
      INSERT INTO mq_request_log (
        request_id,
        status,
        response_payload,
        created_at,
        updated_at
      )
      VALUES (
        $1,
        $2,
        $3::jsonb,
        NOW(),
        NOW()
      )
      ON CONFLICT (request_id)
      DO UPDATE SET
        status = EXCLUDED.status,
        response_payload = EXCLUDED.response_payload,
        updated_at = NOW()
    `;

    await this.prisma.$executeRawUnsafe(
      sql,
      requestId,
      status,
      JSON.stringify(response),
    );
  }

  private async isRequestLogTableAvailable(): Promise<boolean> {
    if (this.requestLogTableAvailable !== null) {
      return this.requestLogTableAvailable;
    }

    const rows = await this.prisma.$queryRawUnsafe<Array<{ exists: boolean }>>(`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = 'mq_request_log'
      ) AS exists
    `);

    this.requestLogTableAvailable = rows[0]?.exists === true;

    if (!this.requestLogTableAvailable) {
      this.logger.warn(
        'mq_request_log table is missing; duplicate detection and request logging are disabled',
      );
    }

    return this.requestLogTableAvailable;
  }
}
