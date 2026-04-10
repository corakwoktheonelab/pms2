/* central-mq-message-log.service.ts
  * Service for logging MQ messages and managing producer-side outbox in the central database.
 */

import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient as CentralPrismaClient } from '@os/prisma-tools/central';

type RecordQueuedInput = {
  requestId: string;
  correlationId: string;
  tenantId?: string;
  tenantCode?: string;
  companyId?: string | null;
  userId?: string | null;
  businessObjectId?: string | null;
  queueName?: string | null;
  payload: unknown;
  headers?: Record<string, unknown>;
};

type RecordTerminalResponseInput = {
  requestId: string;
  responsePayload: unknown;
  success: boolean;
  errorCode?: string | null;
  errorMessage?: string | null;
  errorDetail?: unknown;
};

type EnqueueOutboxInput = {
  requestId: string;
  correlationId: string;
  payload: unknown;
  headers?: Record<string, unknown>;
  tenantId?: string | null;
  tenantCode?: string | null;
  companyId?: string | null;
  userId?: string | null;
  businessObjectId?: string | null;
  queueName?: string | null;
  exchangeName?: string | null;
  routingKey?: string | null;
  eventName?: string;
  eventVersion?: string;
  messageType?: string;
  sourceService?: string;
  targetService?: string | null;
  maxRetryCount?: number;
};

type MqCentralTable = 'mq_message_log' | 'mq_outbox';

export type ClaimedMqOutboxMessage = {
  id: string;
  requestId: string;
  correlationId: string;
  queueName: string | null;
  exchangeName: string | null;
  routingKey: string | null;
  payload: unknown;
  headers: Record<string, unknown>;
};

@Injectable()
export class CentralMqMessageLogService implements OnModuleDestroy {
  private readonly logger = new Logger(CentralMqMessageLogService.name);
  private readonly centralClient?: CentralPrismaClient;
  private readonly instanceId = process.env.HOSTNAME || `tenant-management-${process.pid}`;
  private readonly mqTableCache = new Map<MqCentralTable, string | null>();
  private enterpriseTableAvailable: boolean | null = null;
  private outboxTableAvailable: boolean | null = null;
  private readonly outboxLockTimeoutMs = this.parsePositiveInt(
    process.env.RABBITMQ_OUTBOX_LOCK_TIMEOUT_MS,
    120_000,
  );

  constructor() {
    const centralUrl = process.env.CENTRAL_DATABASE_URL;
    if (!centralUrl) {
      return;
    }

    this.centralClient = new CentralPrismaClient({
      adapter: new PrismaPg({ connectionString: centralUrl }),
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.centralClient?.$disconnect().catch(() => undefined);
  }

  async recordQueued(input: RecordQueuedInput): Promise<void> {
    await this.executeBestEffort('recordQueued', async () => {
      const mqMessageLogTable = await this.getMqMessageLogTable();
      if (!mqMessageLogTable) {
        return;
      }

      const sql = `
        INSERT INTO ${mqMessageLogTable} AS mml (
          request_id,
          correlation_id,
          event_name,
          event_version,
          message_type,
          queue_name,
          source_service,
          target_service,
          producer_instance,
          tenant_id,
          tenant_code,
          company_id,
          user_id,
          business_object_id,
          request_payload,
          headers,
          publish_status,
          process_status,
          ack_status,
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
          'tenant-management-service',
          'login-service-backend',
          $4,
          $5,
          $6,
          $7,
          $8,
          $9,
          $10::jsonb,
          $11::jsonb,
          'pending',
          'pending',
          'pending',
          NOW(),
          NOW(),
          FALSE
        )
        ON CONFLICT (request_id)
        DO UPDATE SET
          correlation_id = EXCLUDED.correlation_id,
          queue_name = EXCLUDED.queue_name,
          source_service = EXCLUDED.source_service,
          target_service = EXCLUDED.target_service,
          producer_instance = EXCLUDED.producer_instance,
          tenant_id = COALESCE(EXCLUDED.tenant_id, mml.tenant_id),
          tenant_code = COALESCE(EXCLUDED.tenant_code, mml.tenant_code),
          company_id = COALESCE(EXCLUDED.company_id, mml.company_id),
          user_id = COALESCE(EXCLUDED.user_id, mml.user_id),
          business_object_id = COALESCE(EXCLUDED.business_object_id, mml.business_object_id),
          request_payload = COALESCE(EXCLUDED.request_payload, mml.request_payload),
          headers = EXCLUDED.headers,
          updated_at = NOW(),
          deleted_at = NULL,
          is_deleted = FALSE
      `;

      await this.centralClient!.$executeRawUnsafe(
        sql,
        input.requestId,
        input.correlationId,
        input.queueName ?? null,
        this.instanceId,
        input.tenantId ?? null,
        input.tenantCode ?? null,
        input.companyId ?? null,
        input.userId ?? null,
        input.businessObjectId ?? input.requestId,
        JSON.stringify(input.payload ?? null),
        JSON.stringify(input.headers ?? {}),
      );
    });
  }

  async markPublished(requestId: string): Promise<void> {
    await this.executeBestEffort('markPublished', async () => {
      const mqMessageLogTable = await this.getMqMessageLogTable();
      if (!mqMessageLogTable) {
        return;
      }

      await this.centralClient!.$executeRawUnsafe(
        `
          UPDATE ${mqMessageLogTable}
          SET
            publish_status = 'published',
            published_at = COALESCE(published_at, NOW()),
            error_code = NULL,
            error_message = NULL,
            error_detail = NULL,
            last_error_at = NULL,
            updated_at = NOW()
          WHERE request_id = $1
        `,
        requestId,
      );
    });
  }

  async markPublishAttemptFailed(
    requestId: string,
    errorCode: string,
    errorMessage: string,
    errorDetail?: unknown,
  ): Promise<void> {
    await this.executeBestEffort('markPublishAttemptFailed', async () => {
      const mqMessageLogTable = await this.getMqMessageLogTable();
      if (!mqMessageLogTable) {
        return;
      }

      await this.centralClient!.$executeRawUnsafe(
        `
          UPDATE ${mqMessageLogTable}
          SET
            publish_status = 'failed',
            retry_count = retry_count + 1,
            error_code = $2,
            error_message = $3,
            error_detail = $4::jsonb,
            last_error_at = NOW(),
            updated_at = NOW()
          WHERE request_id = $1
        `,
        requestId,
        errorCode,
        errorMessage,
        errorDetail ? JSON.stringify(errorDetail) : null,
      );
    });
  }

  async markReplyReceived(input: RecordTerminalResponseInput): Promise<void> {
    await this.executeBestEffort('markReplyReceived', async () => {
      const mqMessageLogTable = await this.getMqMessageLogTable();
      if (!mqMessageLogTable) {
        return;
      }

      await this.centralClient!.$executeRawUnsafe(
        `
          UPDATE ${mqMessageLogTable}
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
        input.requestId,
        JSON.stringify(input.responsePayload ?? null),
        input.success ? 'succeeded' : 'failed',
        input.errorCode ?? null,
        input.errorMessage ?? null,
        input.errorDetail ? JSON.stringify(input.errorDetail) : null,
      );
    });
  }

  async enqueueOutbox(input: EnqueueOutboxInput): Promise<boolean> {
    const mqOutboxTable = await this.getMqOutboxTable();
    if (!mqOutboxTable) {
      return false;
    }

    await this.centralClient!.$executeRawUnsafe(
      `
        INSERT INTO ${mqOutboxTable} AS mo (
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
          producer_instance,
          tenant_id,
          tenant_code,
          company_id,
          user_id,
          business_object_id,
          headers,
          payload,
          publish_status,
          retry_count,
          max_retry_count,
          available_at,
          created_at,
          updated_at,
          is_deleted
        )
        VALUES (
          $1,
          $2,
          $3,
          $4,
          $5,
          $6,
          $7,
          $8,
          $9,
          $10,
          $11,
          $12,
          $13,
          $14,
          $15,
          $16,
          $17::jsonb,
          $18::jsonb,
          'pending',
          0,
          $19,
          NOW(),
          NOW(),
          NOW(),
          FALSE
        )
        ON CONFLICT (request_id)
        DO UPDATE SET
          correlation_id = EXCLUDED.correlation_id,
          event_name = EXCLUDED.event_name,
          event_version = EXCLUDED.event_version,
          message_type = EXCLUDED.message_type,
          exchange_name = EXCLUDED.exchange_name,
          routing_key = EXCLUDED.routing_key,
          queue_name = EXCLUDED.queue_name,
          source_service = EXCLUDED.source_service,
          target_service = EXCLUDED.target_service,
          producer_instance = EXCLUDED.producer_instance,
          tenant_id = COALESCE(EXCLUDED.tenant_id, mo.tenant_id),
          tenant_code = COALESCE(EXCLUDED.tenant_code, mo.tenant_code),
          company_id = COALESCE(EXCLUDED.company_id, mo.company_id),
          user_id = COALESCE(EXCLUDED.user_id, mo.user_id),
          business_object_id = COALESCE(EXCLUDED.business_object_id, mo.business_object_id),
          headers = EXCLUDED.headers,
          payload = EXCLUDED.payload,
          max_retry_count = EXCLUDED.max_retry_count,
          publish_status = CASE
            WHEN mo.publish_status = 'published' THEN mo.publish_status
            ELSE 'pending'
          END,
          available_at = CASE
            WHEN mo.publish_status = 'published' THEN mo.available_at
            ELSE NOW()
          END,
          locked_at = NULL,
          locked_by = NULL,
          published_at = CASE
            WHEN mo.publish_status = 'published' THEN mo.published_at
            ELSE NULL
          END,
          error_code = CASE
            WHEN mo.publish_status = 'published' THEN mo.error_code
            ELSE NULL
          END,
          error_message = CASE
            WHEN mo.publish_status = 'published' THEN mo.error_message
            ELSE NULL
          END,
          error_detail = CASE
            WHEN mo.publish_status = 'published' THEN mo.error_detail
            ELSE NULL
          END,
          last_error_at = CASE
            WHEN mo.publish_status = 'published' THEN mo.last_error_at
            ELSE NULL
          END,
          updated_at = NOW(),
          deleted_at = NULL,
          is_deleted = FALSE
      `,
      input.requestId,
      input.correlationId,
      input.eventName ?? 'tenant.user.provision.requested',
      input.eventVersion ?? '1',
      input.messageType ?? 'command',
      input.exchangeName ?? null,
      input.routingKey ?? null,
      input.queueName ?? null,
      input.sourceService ?? 'tenant-management-service',
      input.targetService ?? 'login-service-backend',
      this.instanceId,
      input.tenantId ?? null,
      input.tenantCode ?? null,
      input.companyId ?? null,
      input.userId ?? null,
      input.businessObjectId ?? input.requestId,
      JSON.stringify(input.headers ?? {}),
      JSON.stringify(input.payload ?? null),
      this.parsePositiveInt(input.maxRetryCount, 10),
    );

    return true;
  }

  async claimOutboxBatch(
    limit: number,
    requestId?: string | null,
  ): Promise<ClaimedMqOutboxMessage[]> {
    const mqOutboxTable = await this.getMqOutboxTable();
    if (!mqOutboxTable) {
      return [];
    }

    const safeLimit = Math.max(1, Math.min(this.parsePositiveInt(limit, 1), 50));
    const staleLockCutoff = new Date(Date.now() - this.outboxLockTimeoutMs).toISOString();

    const rows = await this.centralClient!.$queryRawUnsafe<
      Array<{
        id: string;
        requestId: string;
        correlationId: string;
        queueName: string | null;
        exchangeName: string | null;
        routingKey: string | null;
        payload: unknown;
        headers: unknown;
      }>
    >(
      `
        WITH candidates AS (
          SELECT id
          FROM ${mqOutboxTable}
          WHERE is_deleted = FALSE
            AND publish_status IN ('pending', 'failed')
            AND retry_count < max_retry_count
            AND available_at <= NOW()
            AND (locked_at IS NULL OR locked_at < $2::timestamptz)
            AND ($3::text IS NULL OR request_id = $3)
          ORDER BY created_at ASC
          LIMIT $1
          FOR UPDATE SKIP LOCKED
        )
        UPDATE ${mqOutboxTable} AS o
        SET
          publish_status = 'publishing',
          locked_at = NOW(),
          locked_by = $4,
          updated_at = NOW()
        FROM candidates
        WHERE o.id = candidates.id
        RETURNING
          o.id,
          o.request_id AS "requestId",
          o.correlation_id AS "correlationId",
          o.queue_name AS "queueName",
          o.exchange_name AS "exchangeName",
          o.routing_key AS "routingKey",
          o.payload AS "payload",
          o.headers AS "headers"
      `,
      safeLimit,
      staleLockCutoff,
      requestId ?? null,
      this.instanceId,
    );

    return rows.map((row) => ({
      ...row,
      headers:
        row.headers && typeof row.headers === 'object'
          ? (row.headers as Record<string, unknown>)
          : {},
    }));
  }

  async markOutboxPublished(id: string, requestId: string): Promise<void> {
    await this.executeBestEffort('markOutboxPublished', async () => {
      const mqOutboxTable = await this.getMqOutboxTable();
      if (!mqOutboxTable) {
        return;
      }

      await this.centralClient!.$executeRawUnsafe(
        `
          UPDATE ${mqOutboxTable}
          SET
            publish_status = 'published',
            published_at = COALESCE(published_at, NOW()),
            locked_at = NULL,
            locked_by = NULL,
            error_code = NULL,
            error_message = NULL,
            error_detail = NULL,
            last_error_at = NULL,
            updated_at = NOW()
          WHERE id = $1
        `,
        id,
      );
    });

    await this.markPublished(requestId);
  }

  async markOutboxFailed(
    id: string,
    requestId: string,
    errorCode: string,
    errorMessage: string,
    errorDetail?: unknown,
    nextAvailableAt?: Date,
  ): Promise<void> {
    await this.executeBestEffort('markOutboxFailed', async () => {
      const mqOutboxTable = await this.getMqOutboxTable();
      if (!mqOutboxTable) {
        return;
      }

      await this.centralClient!.$executeRawUnsafe(
        `
          UPDATE ${mqOutboxTable}
          SET
            publish_status = 'failed',
            retry_count = retry_count + 1,
            available_at = COALESCE($5::timestamptz, NOW()),
            locked_at = NULL,
            locked_by = NULL,
            error_code = $2,
            error_message = $3,
            error_detail = $4::jsonb,
            last_error_at = NOW(),
            updated_at = NOW()
          WHERE id = $1
        `,
        id,
        errorCode,
        errorMessage,
        errorDetail ? JSON.stringify(errorDetail) : null,
        nextAvailableAt?.toISOString() ?? null,
      );
    });

    await this.markPublishAttemptFailed(requestId, errorCode, errorMessage, errorDetail);
  }

  async markRequestFailed(
    requestId: string,
    errorCode: string,
    errorMessage: string,
    errorDetail?: unknown,
  ): Promise<void> {
    await this.executeBestEffort('markRequestFailed', async () => {
      const mqMessageLogTable = await this.getMqMessageLogTable();
      if (!mqMessageLogTable) {
        return;
      }

      await this.centralClient!.$executeRawUnsafe(
        `
          UPDATE ${mqMessageLogTable}
          SET
            publish_status = CASE
              WHEN publish_status = 'published' THEN publish_status
              ELSE 'failed'
            END,
            process_status = 'failed',
            retry_count = retry_count + 1,
            error_code = $2,
            error_message = $3,
            error_detail = $4::jsonb,
            last_error_at = NOW(),
            updated_at = NOW()
          WHERE request_id = $1
        `,
        requestId,
        errorCode,
        errorMessage,
        errorDetail ? JSON.stringify(errorDetail) : null,
      );
    });
  }

  private async getMqMessageLogTable(): Promise<string | null> {
    if (!(await this.isAvailable())) {
      return null;
    }

    return this.resolveMqTable('mq_message_log');
  }

  private async getMqOutboxTable(): Promise<string | null> {
    if (!(await this.isOutboxAvailable())) {
      return null;
    }

    return this.resolveMqTable('mq_outbox');
  }

  private async isOutboxAvailable(): Promise<boolean> {
    if (!this.centralClient) {
      return false;
    }

    if (this.outboxTableAvailable !== null) {
      return this.outboxTableAvailable;
    }

    const tableName = await this.resolveMqTable('mq_outbox');
    this.outboxTableAvailable = Boolean(tableName);

    if (!this.outboxTableAvailable) {
      this.logger.warn('mq_outbox table is missing; producer-side outbox relay is disabled');
    }

    return this.outboxTableAvailable;
  }

  private async isAvailable(): Promise<boolean> {
    if (!this.centralClient) {
      return false;
    }

    if (this.enterpriseTableAvailable !== null) {
      return this.enterpriseTableAvailable;
    }

    const tableName = await this.resolveMqTable('mq_message_log');
    this.enterpriseTableAvailable = Boolean(tableName);

    if (!this.enterpriseTableAvailable) {
      this.logger.warn('mq_message_log table is missing; producer-side MQ observability is disabled');
    }

    return this.enterpriseTableAvailable;
  }

  private async resolveMqTable(tableName: MqCentralTable): Promise<string | null> {
    if (!this.centralClient) {
      return null;
    }

    if (this.mqTableCache.has(tableName)) {
      return this.mqTableCache.get(tableName) ?? null;
    }

    try {
      const rows = await this.centralClient.$queryRawUnsafe<Array<{ tableSchema: string }>>(
        `
          SELECT table_schema AS "tableSchema"
          FROM information_schema.tables
          WHERE table_name = $1
            AND table_schema IN ('mq', 'public')
          ORDER BY CASE table_schema WHEN 'mq' THEN 0 ELSE 1 END
          LIMIT 1
        `,
        tableName,
      );

      const schemaName = rows[0]?.tableSchema ?? null;
      const qualified = schemaName ? this.qualifyTable(schemaName, tableName) : null;
      this.mqTableCache.set(tableName, qualified);
      return qualified;
    } catch (error: any) {
      this.logger.warn(`Failed to resolve MQ table ${tableName}: ${error?.message || error}`);
      this.mqTableCache.set(tableName, null);
      return null;
    }
  }

  private qualifyTable(schemaName: string, tableName: string): string {
    return `"${schemaName.replace(/"/g, '""')}"."${tableName.replace(/"/g, '""')}"`;
  }

  private invalidateMqTable(tableName: MqCentralTable): void {
    this.mqTableCache.delete(tableName);

    if (tableName === 'mq_message_log') {
      this.enterpriseTableAvailable = false;
      return;
    }

    if (tableName === 'mq_outbox') {
      this.outboxTableAvailable = false;
    }
  }

  private inferMissingMqTable(message: string): MqCentralTable | null {
    const normalized = String(message ?? '').toLowerCase();

    for (const tableName of ['mq_message_log', 'mq_outbox'] as const) {
      if (
        normalized.includes(`relation "${tableName}" does not exist`) ||
        normalized.includes(`relation "mq.${tableName}" does not exist`) ||
        normalized.includes(`relation "public.${tableName}" does not exist`)
      ) {
        return tableName;
      }
    }

    return null;
  }

  private async executeBestEffort(
    action: string,
    operation: () => Promise<void>,
  ): Promise<void> {
    try {
      await operation();
    } catch (error: any) {
      const message = error?.message || String(error);
      const missingTable = this.inferMissingMqTable(message);
      if (missingTable) {
        this.invalidateMqTable(missingTable);
      }

      if (message.includes('column') || message.includes('constraint')) {
        this.enterpriseTableAvailable = false;
      }

      this.logger.warn(`Central MQ log ${action} skipped: ${message}`);
    }
  }

  private parsePositiveInt(value: unknown, fallback: number): number {
    const parsed = Number.parseInt(String(value ?? fallback), 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
    return fallback;
  }
}
