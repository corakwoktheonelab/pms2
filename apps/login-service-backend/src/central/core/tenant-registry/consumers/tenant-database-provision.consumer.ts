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
    requestId,
    correlationId: sagaId,
    tenantId,
    tenantCode,
    companyCode,
    tenantDbName,
    eventName,
  } = event;

  // 1️⃣ Try claim using per-event requestId (not sagaId) — Requirement 2.8, 2.16
  const claimed = await this.tryClaim(requestId, eventName, sagaId);
  if (!claimed) return;

  // 2️⃣ Step guard
  const state = await this.sagaService.getSagaState(sagaId);

  if (!state || state?.currentStep !== 'database_provision') {
    return;
  }

  try {
    // 3️⃣ side effect — use event.tenantDbName from saga context (Requirement 2.9)
    await this.createDatabase(tenantDbName);

    // 4️⃣ saga transition — include tenantDbName in step output (Requirement 2.5, 2.12)
    await this.sagaService.handleStepSuccess(
      sagaId,
      'database_provision',
      {
        tenantId,
        tenantCode,
        companyCode,
        tenantDbName,
        dbHost: `${tenantDbName}_db`,
        dbPort: 5432,
      },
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
  private async createDatabase(tenantDbName: string) {
    // TODO: infra API / docker / RDS
    // Idempotency guard: ignore duplicate_database error (PostgreSQL 42P04) on retry
    try {
      console.log(`Provisioning DB for ${tenantDbName}`);
      // actual DB creation call goes here
    } catch (err: any) {
      if (err?.code === '42P04') {
        // duplicate_database — already exists, safe to ignore on retry (Requirement 2.8, 3.4)
        console.log(`DB ${tenantDbName} already exists, skipping creation`);
        return;
      }
      throw err;
    }
  }
}