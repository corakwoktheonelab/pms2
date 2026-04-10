/* mq-outbox.service.ts
 * @description: 消息队列出站服务   
 */
import { Injectable } from '@nestjs/common';
import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';

@Injectable()
export class MqOutboxService {
  constructor(private readonly prisma: CentralPrismaService) {}

  async enqueue(tx: any, data: {
    eventName: string;
    payload: any;
    requestId?: string;
    correlationId?: string;
    tenantCode?: string;
    userId?: string;
    sourceService: string;
  }) {
    const requestId = data.requestId || this.genRequestId();

    return tx.mqOutbox.create({
      data: {
        id: this.genId(),
        requestId,
        correlationId: data.correlationId || requestId,

        eventName: data.eventName,
        messageType: 'event',

        sourceService: data.sourceService,

        tenantCode: data.tenantCode,
        userId: data.userId,

        payload: data.payload,

        status: 'pending',
      },
    });
  }

  private async enqueueTenantUserProvisionOutbox(input: {
  requestId: string;
  correlationId?: string | null;
  tenantId?: string | null;
  companyCode?: string | null;
  userId?: string | null;
  requestedBy?: string | null;
  payload: Record<string, unknown>;
}): Promise<void> {
  await this.prisma.$executeRawUnsafe(
    `
      INSERT INTO mq.mq_outbox (
        id,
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
        tenant_id,
        tenant_code,
        user_id,
        business_object_id,
        headers,
        payload,
        status,
        retry_count,
        max_retry_count,
        available_at,
        created_at,
        updated_at,
        is_deleted
      )
      VALUES (
        gen_nano_id('mq_outbox'),
        $1,
        $2,
        'tenant.user.provision.requested',
        '1',
        'command',
        NULL,
        'tenant.user.provision.requested',
        'q.tenant.user.provision.request',
        'tenant-management-service',
        'login-service-backend',
        $3,
        $4,
        $5,
        $6,
        $7::jsonb,
        $8::jsonb,
        'pending',
        0,
        10,
        NOW(),
        NOW(),
        NOW(),
        FALSE
      )
      ON CONFLICT (request_id)
      DO NOTHING
    `,
    input.requestId,
    input.correlationId ?? input.requestId,
    input.tenantId ?? null,
    input.companyCode ?? null,
    input.userId ?? null,
    input.userId ?? input.requestId,
    JSON.stringify({
      'x-event-source': 'tenant-management-service',
    }),
    JSON.stringify(input.payload),
  );
}

  private genId() {
    return `mq_outbox_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  private genRequestId() {
    return `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }
}