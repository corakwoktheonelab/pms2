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
  const {
    correlationId: sagaId,
    tenantId,
    tenantCode,
    companyCode,
    eventName,
  } = event;

  const requestId = event.sagaId; // ✅ 用 sagaId 做 idempotency key

  // 1️⃣ Try claim（🔥最重要）
  const claimed = await this.tryClaim(requestId, eventName, sagaId);
  if (!claimed) return;

  // 2️⃣ Step guard
  const state = await this.sagaService.getSagaState(sagaId);

  if (!state || state?.currentStep !== 'database_provision') {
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

    // 5️⃣ mark processed
    await this.markProcessed(requestId);

  } catch (err) {
    await this.markFailed(requestId, err);

    await this.sagaService.handleStepFailure(
      sagaId,
      'database_provision',
      err,
    );
  }
}
private async markFailed(requestId: string, err: any) {
  await this.prisma.mqInbox.update({
    where: {
      consumerService_requestId: {
        consumerService: 'db-provision',
        requestId,
      },
    },
    data: {
      processStatus: 'failed',
      errorMessage: String(err),
    },
  });
}

  // 🔥 claim instead of check-then-insert


private async markProcessed(requestId: string) {
  await this.prisma.mqInbox.update({
    where: {
      consumerService_requestId: {
        consumerService: 'db-provision',
        requestId,
      },
    },
    data: {
      processStatus: 'processed',
      ackStatus: 'ACKED', // optional
      updatedAt: new Date(),
    },
  });
}

private async tryClaim(
  requestId: string,
  eventName: string,
  correlationId: string,
): Promise<boolean> {
  try {
    await this.prisma.mqInbox.create({
      data: {
        consumerService: 'db-provision',
        requestId,
        eventName,
        correlationId,
        processStatus: 'processing',
        updatedAt: new Date(),
      },
    });

    return true;
  } catch (err) {
    if (err.code === 'P2002') {
    return false; // duplicate
  }
  throw err; // 真 error 要爆
  }
}
  private async createDatabase(tenantCode: string) {
    // TODO: infra API / docker / RDS
    console.log(`Provisioning DB for ${tenantCode}`);
  }
}