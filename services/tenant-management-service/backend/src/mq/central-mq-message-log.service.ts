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

@Injectable()
export class CentralMqMessageLogService implements OnModuleDestroy {
  private readonly logger = new Logger(CentralMqMessageLogService.name);
  private readonly centralClient?: CentralPrismaClient;
  private readonly instanceId = process.env.HOSTNAME || `tenant-management-${process.pid}`;
  private enterpriseTableAvailable: boolean | null = null;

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
      if (!(await this.isAvailable())) {
        return;
      }

      const sql = `
        INSERT INTO mq_message_log (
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
          tenant_id = COALESCE(EXCLUDED.tenant_id, mq_message_log.tenant_id),
          tenant_code = COALESCE(EXCLUDED.tenant_code, mq_message_log.tenant_code),
          company_id = COALESCE(EXCLUDED.company_id, mq_message_log.company_id),
          user_id = COALESCE(EXCLUDED.user_id, mq_message_log.user_id),
          business_object_id = COALESCE(EXCLUDED.business_object_id, mq_message_log.business_object_id),
          request_payload = COALESCE(EXCLUDED.request_payload, mq_message_log.request_payload),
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
      if (!(await this.isAvailable())) {
        return;
      }

      await this.centralClient!.$executeRawUnsafe(
        `
          UPDATE mq_message_log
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

  async markReplyReceived(input: RecordTerminalResponseInput): Promise<void> {
    await this.executeBestEffort('markReplyReceived', async () => {
      if (!(await this.isAvailable())) {
        return;
      }

      await this.centralClient!.$executeRawUnsafe(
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
        input.requestId,
        JSON.stringify(input.responsePayload ?? null),
        input.success ? 'succeeded' : 'failed',
        input.errorCode ?? null,
        input.errorMessage ?? null,
        input.errorDetail ? JSON.stringify(input.errorDetail) : null,
      );
    });
  }

  async markRequestFailed(
    requestId: string,
    errorCode: string,
    errorMessage: string,
    errorDetail?: unknown,
  ): Promise<void> {
    await this.executeBestEffort('markRequestFailed', async () => {
      if (!(await this.isAvailable())) {
        return;
      }

      await this.centralClient!.$executeRawUnsafe(
        `
          UPDATE mq_message_log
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

  private async isAvailable(): Promise<boolean> {
    if (!this.centralClient) {
      return false;
    }

    if (this.enterpriseTableAvailable !== null) {
      return this.enterpriseTableAvailable;
    }

    try {
      const rows = await this.centralClient.$queryRawUnsafe<Array<{ exists: boolean }>>(`
        SELECT EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name = 'mq_message_log'
        ) AS exists
      `);

      this.enterpriseTableAvailable = rows[0]?.exists === true;

      if (!this.enterpriseTableAvailable) {
        this.logger.warn('mq_message_log table is missing; producer-side MQ observability is disabled');
      }
    } catch (error: any) {
      this.enterpriseTableAvailable = false;
      this.logger.warn(`Failed to probe mq_message_log availability: ${error?.message || error}`);
    }

    return this.enterpriseTableAvailable;
  }

  private async executeBestEffort(
    action: string,
    operation: () => Promise<void>,
  ): Promise<void> {
    try {
      await operation();
    } catch (error: any) {
      const message = error?.message || String(error);
      if (
        message.includes('relation "mq_message_log" does not exist') ||
        message.includes('column') ||
        message.includes('constraint')
      ) {
        this.enterpriseTableAvailable = false;
      }

      this.logger.warn(`Central MQ log ${action} skipped: ${message}`);
    }
  }
}
