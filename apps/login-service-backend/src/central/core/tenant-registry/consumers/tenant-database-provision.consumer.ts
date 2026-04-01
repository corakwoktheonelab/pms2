/* tenant-database-provision.consumer.ts
  * This consumer listens for tenant database provisioning requests as part of the tenant onboarding saga. 
  * It ensures idempotent processing of events, interacts with the TenantProvisionSagaService to update the saga state, and handles the actual database provisioning logic (currently mocked).
*/
import { Injectable } from '@nestjs/common';
import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';
import { TenantProvisionSagaService } from '../saga/tenant-provision-saga.service';

@Injectable()
export class TenantDatabaseProvisionConsumer {
  constructor(
    private readonly prisma: CentralPrismaService,
    private readonly sagaService: TenantProvisionSagaService,
  ) {}

  
  async handle(event: any) {
  const { correlationId: sagaId, tenantId, tenantCode, companyCode } = event;

  // 1️⃣ MQ idempotency
  const exists = await this.prisma.mqInbox.findUnique({
    where: {
      consumerService_requestId: {
        consumerService: 'db-provision',
        requestId: event.requestId,
      },
    },
  });

  if (exists) return;

  // 2️⃣ Step guard
  const state = await this.sagaService.getSagaState(sagaId);

  if (state?.currentStep !== 'database_provision') {
    return;
  }

  try {
    // 3️⃣ side effect
    await this.createDatabase(tenantCode ?? companyCode ?? tenantId);

    // 4️⃣ saga transition
    await this.sagaService.handleStepSuccess(
      sagaId,
      'database_provision',
      { tenantId },
    );

    // 5️⃣ mark processed（idempotent）
    await this.prisma.mqInbox.upsert({
      where: {
        consumerService_requestId: {
          consumerService: 'db-provision',
          requestId: event.requestId,
        },
      },
      create: {
        consumerService: 'db-provision',
        requestId: event.requestId,
        correlationId: event.correlationId,
        eventName: event.eventName,
      },
      update: {},
    });

  } catch (err) {
    const latest = await this.sagaService.getSagaState(sagaId);

    if (latest?.currentStep !== 'database_provision') {
      return;
    }

    await this.sagaService.handleStepFailure(
      sagaId,
      'database_provision',
      err,
    );
  }
}
  private async createDatabase(tenantCode: string) {
    // TODO: call infra / docker / RDS API
  }

  private async markProcessed(event: any) {
    await this.prisma.mqInbox.upsert({
      where: {
        consumerService_requestId: {
          consumerService: 'db-provision',
          requestId: event.requestId,
        },
      },
      create: {
        consumerService: 'db-provision',
        requestId: event.requestId,
        correlationId: event.correlationId,
        eventName: event.eventName,
      },
      update: {},
    });
  }
  
}
