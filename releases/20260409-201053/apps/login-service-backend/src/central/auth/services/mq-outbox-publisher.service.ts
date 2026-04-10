import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { CentralPrismaService } from '../../../lib/prisma/central.prisma.service';
import { RabbitMQService } from '@/shared/mq/rabbitmq.service';

type PendingOutboxRow = {
  id: string;
  request_id: string;
  correlation_id: string | null;
  event_name: string;
  exchange_name: string | null;
  routing_key: string | null;
  headers: Record<string, unknown> | string | null;
  payload: Record<string, unknown> | string | null;
  retry_count: number | bigint;
  max_retry_count: number | bigint;
};

@Injectable()
export class MqOutboxPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MqOutboxPublisherService.name);
  private readonly mqOutboxTable = `"mq"."mq_outbox"`;
  private readonly mqMessageLogTable = `"mq"."mq_message_log"`;
  private readonly producerInstance =
    String(process.env.HOSTNAME || '').trim() || `login-service-backend-${process.pid}`;
  private readonly pollIntervalMs = this.parsePositiveInt(
    process.env.MQ_OUTBOX_POLL_INTERVAL_MS,
    1000,
  );
  private readonly batchSize = this.parsePositiveInt(
    process.env.MQ_OUTBOX_BATCH_SIZE,
    20,
  );
  private readonly lockTimeoutMs = this.parsePositiveInt(
    process.env.MQ_OUTBOX_LOCK_TIMEOUT_MS,
    30_000,
  );
  private readonly baseRetryDelayMs = this.parsePositiveInt(
    process.env.MQ_OUTBOX_RETRY_BASE_DELAY_MS,
    1000,
  );
  private pollTimer: NodeJS.Timeout | null = null;
  private processing = false;

  constructor(
    private readonly prisma: CentralPrismaService,
    private readonly rabbitMQ: RabbitMQService,
  ) {}

  onModuleInit(): void {
    this.pollTimer = setInterval(() => {
      void this.processPendingOutboxBatch();
    }, this.pollIntervalMs);
    this.pollTimer.unref?.();

    void this.processPendingOutboxBatch();
  }

  onModuleDestroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  async processPendingOutboxBatch(): Promise<void> {
    if (this.processing) {
      return;
    }

    this.processing = true;
    try {
      while (true) {
        const rows = await this.claimNextBatch();
        if (!rows.length) {
          break;
        }

        for (const row of rows) {
          try {
            await this.publishClaimedRow(row);
          } catch (error) {
            this.logger.warn(
              `Outbox publisher failed for row ${row.id}: ${error instanceof Error ? error.message : String(error)}`,
            );
          }
        }
      }
    } catch (error) {
      this.logger.warn(
        `Outbox batch processing failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      this.processing = false;
    }
  }

  private async claimNextBatch(): Promise<PendingOutboxRow[]> {
    const staleLockedAt = new Date(Date.now() - this.lockTimeoutMs);

    return this.prisma.$queryRawUnsafe<PendingOutboxRow[]>(
      `
        WITH candidates AS (
          SELECT id
          FROM ${this.mqOutboxTable}
          WHERE is_deleted = FALSE
            AND retry_count < max_retry_count
            AND (
              (publish_status IN ('pending', 'failed') AND available_at <= NOW())
              OR (publish_status = 'publishing' AND (locked_at IS NULL OR locked_at < $2))
            )
          ORDER BY available_at ASC, created_at ASC
          LIMIT $1
          FOR UPDATE SKIP LOCKED
        )
        UPDATE ${this.mqOutboxTable} outbox
        SET
          publish_status = 'publishing',
          locked_at = NOW(),
          locked_by = $3,
          updated_at = NOW()
        FROM candidates
        WHERE outbox.id = candidates.id
        RETURNING
          outbox.id,
          outbox.request_id,
          outbox.correlation_id,
          outbox.event_name,
          outbox.exchange_name,
          outbox.routing_key,
          outbox.headers,
          outbox.payload,
          outbox.retry_count,
          outbox.max_retry_count
      `,
      this.batchSize,
      staleLockedAt,
      this.producerInstance,
    );
  }

  private async publishClaimedRow(row: PendingOutboxRow): Promise<void> {
    const requestId = row.request_id;
    const correlationId = row.correlation_id || undefined;
    const routingKey = String(row.routing_key || '').trim();
    const exchangeName = String(row.exchange_name || '').trim() || undefined;
    const headers = this.normalizeJson(row.headers);
    const payload = this.normalizeJson(row.payload);

    if (!routingKey) {
      await this.markFailed(
        row,
        new Error(`Missing routing key for mq_outbox request_id=${requestId}`),
      );
      return;
    }

    try {
      const published = await this.rabbitMQ.publishToExchange(
        exchangeName,
        routingKey,
        payload,
        {
          messageId: requestId,
          correlationId,
          type: row.event_name,
          timestamp: Date.now(),
          headers,
        },
      );

      if (!published) {
        throw new Error('RabbitMQ publish returned false');
      }

      await this.markPublished(requestId);
    } catch (error) {
      await this.markFailed(row, error);
    }
  }

  private async markPublished(requestId: string): Promise<void> {
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.$executeRawUnsafe(
        `
          UPDATE ${this.mqOutboxTable}
          SET
            publish_status = 'published',
            locked_at = NULL,
            locked_by = NULL,
            published_at = $2,
            error_code = NULL,
            error_message = NULL,
            error_detail = NULL,
            last_error_at = NULL,
            updated_at = $2
          WHERE request_id = $1
        `,
        requestId,
        now,
      ),
      this.prisma.$executeRawUnsafe(
        `
          UPDATE ${this.mqMessageLogTable}
          SET
            publish_status = 'published',
            published_at = $2,
            error_code = NULL,
            error_message = NULL,
            error_detail = NULL,
            last_error_at = NULL,
            updated_at = $2
          WHERE request_id = $1
        `,
        requestId,
        now,
      ),
    ]);
  }

  private async markFailed(row: PendingOutboxRow, error: unknown): Promise<void> {
    const requestId = row.request_id;
    const retryCount = Number(row.retry_count);
    const maxRetryCount = Number(row.max_retry_count);
    const nextRetryCount = retryCount + 1;
    const exhausted = nextRetryCount >= maxRetryCount;
    const status = exhausted ? 'dead_letter' : 'failed';
    const publishStatus = exhausted ? 'dead_letter' : 'failed';
    const now = new Date();
    const nextAvailableAt = exhausted
      ? now
      : new Date(now.getTime() + this.computeRetryDelayMs(nextRetryCount));
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorDetail = JSON.stringify({
      message: errorMessage,
      attempt: nextRetryCount,
      at: now.toISOString(),
    });

    await this.prisma.$transaction([
      this.prisma.$executeRawUnsafe(
        `
          UPDATE ${this.mqOutboxTable}
          SET
            publish_status = $2,
            retry_count = retry_count + 1,
            available_at = $3,
            locked_at = NULL,
            locked_by = NULL,
            error_code = 'PUBLISH_FAILED',
            error_message = $4,
            error_detail = $5::jsonb,
            last_error_at = $6,
            updated_at = $6
          WHERE request_id = $1
        `,
        requestId,
        status,
        nextAvailableAt,
        errorMessage,
        errorDetail,
        now,
      ),
      this.prisma.$executeRawUnsafe(
        `
          UPDATE ${this.mqMessageLogTable}
          SET
            publish_status = $2,
            retry_count = retry_count + 1,
            error_code = 'PUBLISH_FAILED',
            error_message = $3,
            error_detail = $4::jsonb,
            last_error_at = $5,
            updated_at = $5
          WHERE request_id = $1
        `,
        requestId,
        publishStatus,
        errorMessage,
        errorDetail,
        now,
      ),
    ]);

    this.logger.warn(
      `Outbox publish failed for ${requestId} (${row.event_name}); status=${status}; error=${errorMessage}`,
    );
  }

  private computeRetryDelayMs(retryCount: number): number {
    const exponent = Math.max(0, retryCount - 1);
    const delay = this.baseRetryDelayMs * Math.pow(2, exponent);
    return Math.min(delay, 60_000);
  }

  private normalizeJson(value: Record<string, unknown> | string | null): Record<string, unknown> {
    if (!value) {
      return {};
    }

    if (typeof value === 'string') {
      try {
        return JSON.parse(value) as Record<string, unknown>;
      } catch {
        return {};
      }
    }

    return value;
  }

  private parsePositiveInt(raw: string | undefined, fallback: number): number {
    const numeric = Number(raw);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return fallback;
    }
    return Math.trunc(numeric);
  }
}
