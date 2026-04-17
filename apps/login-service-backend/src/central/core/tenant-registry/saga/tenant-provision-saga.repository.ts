/* tenant-provision-saga.repository.ts
 * This repository encapsulates all database interactions 
 * related to the tenant provisioning saga, including 
 * recording saga checkpoints, retrieving saga state, 
 * and writing audit logs. It uses raw SQL queries for 
 * efficient upsert operations and complex updates, 
 * and supports transactional operations to ensure data 
 * consistency across saga steps.
*/

import { Injectable } from '@nestjs/common';
import {
  Prisma,
  TenantProvisionSagaStatus,
  TenantProvisionSagaStepStatus,
} from '../../../../../../../packages/prisma/generated/central';
import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';

type SagaCheckpointPhase = 'started' | 'completed' | 'failed';

type RecordSagaCheckpointInput = {
  sagaId: string;
  sagaType: string;
  stepName: string;
  phase: SagaCheckpointPhase;
  tableName: string;
  entityType: string;
  entityId?: string | null;
  recordId?: string | null;
  requestId?: string | null;
  tenantId?: string | null;
  tenantCode?: string | null;
  companyCode?: string | null;
  performedBy?: string | null;
  details?: Record<string, unknown> | null;
};

type TenantProvisionSagaState = {
  sagaId: string;
  sagaType: string;
  requestId: string | null;
  tenantId: string | null;
  tenantCode: string | null;
  companyCode: string | null;
  status: string;
  currentStep: string | null;
  contextPayload: Record<string, unknown> | null;
  retryCount: number;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
};

type CompleteSagaStepInput = Omit<RecordSagaCheckpointInput, 'phase'> & {
  nextStepName?: string | null;
};

type DbClient = CentralPrismaService | Prisma.TransactionClient;

type TenantProvisionSagaStateWithSteps = TenantProvisionSagaState & {
  steps: Array<{
    stepName: string;
    status: string;
    attemptCount: number;
    startedAt: Date | null;
    completedAt: Date | null;
    failedAt: Date | null;
    errorMessage: string | null;
  }>;
};

@Injectable()
export class TenantProvisionSagaRepository {
  constructor(private readonly prisma: CentralPrismaService) {}

  createSagaId(sagaType: string): string {
    const safeSagaType = String(sagaType ?? 'tenant_workflow')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

    return `${safeSagaType || 'tenant_workflow'}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}`;
  }

  async getSagaState(
  sagaId: string,
  options?: { includeSteps?: boolean },
  tx?: Prisma.TransactionClient,
): Promise<
  TenantProvisionSagaState | TenantProvisionSagaStateWithSteps | null
> {
  const db = tx ?? this.prisma;

  const row = await db.tenantProvisionSaga.findFirst({
    where: {
      id: sagaId,
      isDeleted: false,
    },
    include: options?.includeSteps
      ? {
          steps: {
            orderBy: {
              createdAt: 'asc',
            },
          },
        }
      : undefined,
  });

  if (!row) {
    return null;
  }

  const base: TenantProvisionSagaState = {
    sagaId: row.id,
    sagaType: row.sagaType,
    requestId: row.requestId,
    tenantId: row.tenantId,
    tenantCode: row.tenantCode,
    companyCode: row.companyCode,
    status: String(row.status),
    currentStep: row.currentStep,
    contextPayload: this.asRecord(row.contextPayload),
    retryCount: Number(row.retryCount ?? 0),
    lastErrorCode: row.lastErrorCode,
    lastErrorMessage: row.lastErrorMessage,
  };

  if (!options?.includeSteps) {
    return base;
  }

  return {
    ...base,
    steps: (row.steps ?? []).map((step) => ({
      stepName: step.stepName,
      status: String(step.status),
      attemptCount: step.attemptCount,
      startedAt: step.startedAt,
      completedAt: step.completedAt,
      failedAt: step.failedAt,
      errorMessage: step.errorMessage,
    })),
  };
}

async getSagaCurrentStep(sagaId: string) {
  const saga = await this.getSagaState(sagaId);
  return saga?.currentStep ?? null;
}

async getSagaDebugView(sagaId: string) {
  return this.getSagaState(sagaId, { includeSteps: true });
}

/** Helper method to convert Prisma's JsonValue to a plain Record<string, unknown>
 *  inputPayload: Prisma.JsonValue | null | undefined
 */

private toJsonInput(
  value: Record<string, unknown> | null | undefined,
): Prisma.InputJsonValue | undefined {
  if (!value || Object.keys(value).length === 0) {
    return undefined;
  }
  return value as Prisma.InputJsonValue;
}

async lockSaga(
  sagaId: string,
  tx: Prisma.TransactionClient,
) {
  const rows = await tx.$queryRawUnsafe<
    Array<{ id: string }>
  >(
    `
    SELECT id
    FROM tenant_provision_saga
    WHERE id = $1
    FOR UPDATE
    `,
    sagaId,
  );

  return rows[0] ?? null;
}
  async recordCheckpoint(
    input: RecordSagaCheckpointInput,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    if (input.phase === 'started') {
      await this.startStep(input, tx);
      return;
    }

    if (input.phase === 'completed') {
      await this.completeStep(input, tx);
      return;
    }

    await this.failStep(input, tx);
  }

  async startStep(
    input: Omit<RecordSagaCheckpointInput, 'phase'>,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    await this.withTransaction(tx, async (db) => {
      const requestId = this.resolveRequestId(input);
      const tenantCode = this.resolveString(
        input.tenantCode ?? input.details?.tenantCode,
      );
      const companyCode = this.resolveString(
        input.companyCode ?? input.details?.companyCode,
      );
      const mergedContext = input.details ?? null;

      const existingSaga = await db.tenantProvisionSaga.findUnique({
        where: { id: input.sagaId },
        select: {
          contextPayload: true,
          requestId: true,
          tenantId: true,
          tenantCode: true,
          companyCode: true,
        },
      });

      const sagaContextPayload = this.mergeJsonObjects(
        existingSaga?.contextPayload,
        mergedContext,
      );

      await db.tenantProvisionSaga.upsert({
        where: { id: input.sagaId },
        create: {
          id: input.sagaId,
          sagaType: input.sagaType,
          requestId,
          tenantId: input.tenantId ?? null,
          tenantCode,
          companyCode,
          status: TenantProvisionSagaStatus.running,
          currentStep: input.stepName,
          contextPayload: sagaContextPayload,
          startedAt: new Date(),
          createdBy: input.performedBy ?? null,
          updatedBy: input.performedBy ?? null,
        },
        update: {
          requestId: requestId ?? undefined,
          tenantId: input.tenantId ?? undefined,
          tenantCode: tenantCode ?? undefined,
          companyCode: companyCode ?? undefined,
          status: TenantProvisionSagaStatus.running,
          currentStep: input.stepName,
          contextPayload: sagaContextPayload,
          completedAt: null,
          failedAt: null,
          lastErrorCode: null,
          lastErrorMessage: null,
          updatedBy: input.performedBy ?? null,
        },
      });

      const existingStep = await db.tenantProvisionSagaStep.findUnique({
        where: {
          sagaId_stepName: {
            sagaId: input.sagaId,
            stepName: input.stepName,
          },
        },
        select: {
          attemptCount: true,
          inputPayload: true,
        },
      });

      const stepInputPayload = this.mergeJsonObjects(
        existingStep?.inputPayload,
        mergedContext,
      );

      await db.tenantProvisionSagaStep.upsert({
        where: {
          sagaId_stepName: {
            sagaId: input.sagaId,
            stepName: input.stepName,
          },
        },
        create: {
          sagaId: input.sagaId,
          stepName: input.stepName,
          status: TenantProvisionSagaStepStatus.in_progress,
          attemptCount: 1,
          idempotencyKey: this.buildIdempotencyKey(
            input.sagaId,
            input.stepName,
          ),
          inputPayload: stepInputPayload,
          startedAt: new Date(),
          createdBy: input.performedBy ?? null,
          updatedBy: input.performedBy ?? null,
        },
        update: {
          status: TenantProvisionSagaStepStatus.in_progress,
          attemptCount: { increment: 1 },
          inputPayload: stepInputPayload,
          errorMessage: null,
          completedAt: null,
          failedAt: null,
          updatedBy: input.performedBy ?? null,
          startedAt: existingStep ? undefined : new Date(),
        },
      });

      await this.writeAuditLog(db, {
        ...input,
        phase: 'started',
        requestId,
        tenantCode,
        companyCode,
      });
    });
  }

  async completeStep(
    input: CompleteSagaStepInput,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    await this.withTransaction(tx, async (db) => {
      const requestId = this.resolveRequestId(input);
      const tenantCode = this.resolveString(
        input.tenantCode ?? input.details?.tenantCode,
      );
      const companyCode = this.resolveString(
        input.companyCode ?? input.details?.companyCode,
      );
      const nextStepName = this.resolveString(input.nextStepName);

      const existingSaga = await db.tenantProvisionSaga.findUnique({
        where: { id: input.sagaId },
        select: {
          contextPayload: true,
          requestId: true,
          tenantId: true,
          tenantCode: true,
          companyCode: true,
        },
      });

      const mergedSagaContext = this.mergeJsonObjects(
        existingSaga?.contextPayload,
        input.details ?? null,
      );

      await db.tenantProvisionSagaStep.update({
        where: {
          sagaId_stepName: {
            sagaId: input.sagaId,
            stepName: input.stepName,
          },
        },
        data: {
          status: TenantProvisionSagaStepStatus.completed,
          outputPayload: this.toJsonInput(input.details),
          errorMessage: null,
          completedAt: new Date(),
          failedAt: null,
          updatedBy: input.performedBy ?? null,
        },
      });

      await db.tenantProvisionSaga.update({
        where: { id: input.sagaId },
        data: {
          requestId: requestId ?? undefined,
          tenantId: input.tenantId ?? undefined,
          tenantCode: tenantCode ?? undefined,
          companyCode: companyCode ?? undefined,
          currentStep: nextStepName,
          contextPayload: mergedSagaContext,
          status: nextStepName
            ? TenantProvisionSagaStatus.running
            : TenantProvisionSagaStatus.completed,
          completedAt: nextStepName ? null : new Date(),
          failedAt: null,
          lastErrorCode: null,
          lastErrorMessage: null,
          updatedBy: input.performedBy ?? null,
        },
      });

      if (nextStepName) {
        await db.tenantProvisionSagaStep.upsert({
          where: {
            sagaId_stepName: {
              sagaId: input.sagaId,
              stepName: nextStepName,
            },
          },
          create: {
            sagaId: input.sagaId,
            stepName: nextStepName,
            status: TenantProvisionSagaStepStatus.pending,
            attemptCount: 0,
            idempotencyKey: this.buildIdempotencyKey(
              input.sagaId,
              nextStepName,
            ),
            inputPayload: this.toJsonInput(input.details),
            createdBy: input.performedBy ?? null,
            updatedBy: input.performedBy ?? null,
          },
          update: {},
        });
      }

      await this.writeAuditLog(db, {
        ...input,
        phase: 'completed',
        requestId,
        tenantCode,
        companyCode,
      });
    });
  }

  async failStep(
    input: Omit<RecordSagaCheckpointInput, 'phase'>,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    await this.withTransaction(tx, async (db) => {
      const requestId = this.resolveRequestId(input);
      const tenantCode = this.resolveString(
        input.tenantCode ?? input.details?.tenantCode,
      );
      const companyCode = this.resolveString(
        input.companyCode ?? input.details?.companyCode,
      );
      const errorCode = this.resolveString(input.details?.errorCode);
      const errorMessage =
        this.resolveString(input.details?.errorMessage) ?? 'Unknown saga failure';

      const existingSaga = await db.tenantProvisionSaga.findUnique({
        where: { id: input.sagaId },
        select: {
          contextPayload: true,
        },
      });

      const mergedSagaContext = this.mergeJsonObjects(
        existingSaga?.contextPayload,
        input.details ?? null,
      );

      await db.tenantProvisionSagaStep.update({
        where: {
          sagaId_stepName: {
            sagaId: input.sagaId,
            stepName: input.stepName,
          },
        },
        data: {
          status: TenantProvisionSagaStepStatus.failed,
          errorMessage,
          failedAt: new Date(),
          updatedBy: input.performedBy ?? null,
        },
      });

      await db.tenantProvisionSaga.update({
        where: { id: input.sagaId },
        data: {
          requestId: requestId ?? undefined,
          tenantId: input.tenantId ?? undefined,
          tenantCode: tenantCode ?? undefined,
          companyCode: companyCode ?? undefined,
          status: TenantProvisionSagaStatus.failed,
          currentStep: input.stepName,
          contextPayload: mergedSagaContext,
          lastErrorCode: errorCode,
          lastErrorMessage: errorMessage,
          failedAt: new Date(),
          retryCount:{increment: 1},
          updatedBy: input.performedBy ?? null,
        },
      });

      await this.writeAuditLog(db, {
        ...input,
        phase: 'failed',
        requestId,
        tenantCode,
        companyCode,
      });
    });
  }



  private async writeAuditLog(
    db: DbClient,
    input: RecordSagaCheckpointInput,
  ): Promise<void> {
    const description =
      `${input.sagaType}:${input.stepName}:${input.phase}` +
      (input.entityId ? ` (${input.entityId})` : '');
    const details = {
      sagaId: input.sagaId,
      sagaType: input.sagaType,
      stepName: input.stepName,
      phase: input.phase,
      requestId: input.requestId ?? null,
      tenantCode: input.tenantCode ?? null,
      companyCode: input.companyCode ?? null,
      ...(input.details ?? {}),
    };

    const [
      hasTenantId,
      hasUserId,
      hasAction,
      hasEntityType,
      hasEntityId,
      hasWorkflowType,
      hasTableName,
      hasRecordId,
      hasSummary,
      hasEventType,
      hasEventTime,
      hasMetadata,
      hasDetails,
      hasDescription,
      hasPerformedBy,
      hasPerformedAt,
      hasCreatedBy,
      hasCreatedAt,
      hasUpdatedBy,
      hasUpdatedAt,
      hasIsDeleted,
    ] = await Promise.all([
      this.hasColumn(db, 'central_audit_logs', 'tenant_id'),
      this.hasColumn(db, 'central_audit_logs', 'user_id'),
      this.hasColumn(db, 'central_audit_logs', 'action'),
      this.hasColumn(db, 'central_audit_logs', 'entity_type'),
      this.hasColumn(db, 'central_audit_logs', 'entity_id'),
      this.hasColumn(db, 'central_audit_logs', 'workflow_type'),
      this.hasColumn(db, 'central_audit_logs', 'table_name'),
      this.hasColumn(db, 'central_audit_logs', 'record_id'),
      this.hasColumn(db, 'central_audit_logs', 'summary'),
      this.hasColumn(db, 'central_audit_logs', 'event_type'),
      this.hasColumn(db, 'central_audit_logs', 'event_time'),
      this.hasColumn(db, 'central_audit_logs', 'metadata'),
      this.hasColumn(db, 'central_audit_logs', 'details'),
      this.hasColumn(db, 'central_audit_logs', 'description'),
      this.hasColumn(db, 'central_audit_logs', 'performed_by'),
      this.hasColumn(db, 'central_audit_logs', 'performed_at'),
      this.hasColumn(db, 'central_audit_logs', 'created_by'),
      this.hasColumn(db, 'central_audit_logs', 'created_at'),
      this.hasColumn(db, 'central_audit_logs', 'updated_by'),
      this.hasColumn(db, 'central_audit_logs', 'updated_at'),
      this.hasColumn(db, 'central_audit_logs', 'is_deleted'),
    ]);

    const metadata = {
      table: input.tableName,
      action: `saga.${input.phase}`,
      entityType: input.entityType,
      entityId: input.entityId ?? input.sagaId,
      workflowType: input.sagaType,
      details,
    };

    const columns: string[] = [];
    const placeholders: string[] = [];
    const values: unknown[] = [];
    const pushValue = (column: string, value: unknown, cast?: string) => {
      columns.push(column);
      values.push(value);
      placeholders.push(`$${values.length}${cast ? `::${cast}` : ''}`);
    };

    if (hasTenantId) pushValue('tenant_id', input.tenantId ?? null);
    if (hasUserId) pushValue('user_id', input.performedBy ?? null);
    if (hasAction) pushValue('action', `saga.${input.phase}`);
    if (hasEntityType) pushValue('entity_type', input.entityType);
    if (hasEntityId) pushValue('entity_id', input.entityId ?? input.sagaId);
    if (hasWorkflowType) pushValue('workflow_type', input.sagaType);
    if (hasTableName) pushValue('table_name', input.tableName);
    if (hasRecordId) pushValue('record_id', input.recordId ?? input.entityId ?? input.requestId ?? null);
    if (hasSummary) pushValue('summary', description);
    if (hasEventType) pushValue('event_type', `SAGA_${String(input.phase).toUpperCase()}`);
    if (hasEventTime) pushValue('event_time', new Date());
    if (hasMetadata) pushValue('metadata', JSON.stringify(metadata), 'jsonb');
    if (hasDetails) pushValue('details', JSON.stringify(details), 'jsonb');
    if (hasDescription) pushValue('description', description);
    if (hasPerformedBy) pushValue('performed_by', input.performedBy ?? null);
    if (hasPerformedAt) pushValue('performed_at', new Date());
    if (hasCreatedBy) pushValue('created_by', input.performedBy ?? null);
    if (hasCreatedAt) pushValue('created_at', new Date());
    if (hasUpdatedBy) pushValue('updated_by', input.performedBy ?? null);
    if (hasUpdatedAt) pushValue('updated_at', new Date());
    if (hasIsDeleted) pushValue('is_deleted', false);

    if (columns.length === 0) {
      return;
    }

    const sql = `
      INSERT INTO central_audit_logs (${columns.join(', ')})
      VALUES (${placeholders.join(', ')})
    `;
    await db.$executeRawUnsafe(sql, ...values);
  }

  private async hasColumn(db: DbClient, tableName: string, columnName: string): Promise<boolean> {
    const rows = await db.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = ${tableName}
          AND column_name = ${columnName}
      ) AS "exists"
    `;
    return Boolean(rows?.[0]?.exists);
  }

  private async withTransaction<T>(
    tx: Prisma.TransactionClient | undefined,
    operation: (db: DbClient) => Promise<T>,
  ): Promise<T> {
    if (tx) {
      return operation(tx);
    }

    return this.prisma.$transaction(async (db) => operation(db));
  }

  private buildIdempotencyKey(sagaId: string, stepName: string): string {
    return `${sagaId}:${stepName}`;
  }

  private resolveRequestId(input: {
    requestId?: string | null;
    recordId?: string | null;
    entityId?: string | null;
  }): string | null {
    return (
      this.resolveString(input.requestId) ??
      this.resolveString(input.recordId) ??
      this.resolveString(input.entityId) ??
      null
    );
  }

  private resolveString(value: unknown): string | null {
    const normalized = String(value ?? '').trim();
    return normalized || null;
  }

  private asRecord(value: Prisma.JsonValue | null): Record<string, unknown> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return null;
    }
    return value as Record<string, unknown>;
  }

  private mergeJsonObjects(
    base: Prisma.JsonValue | null | undefined,
    patch: Record<string, unknown> | null | undefined,
  ): Prisma.InputJsonValue | undefined {
    const baseObj = this.asRecord(base) ?? {};
    const patchObj = patch ?? {};

    const merged: Record<string, unknown> = { ...baseObj, ...patchObj };

    // Protect critical fields — base values must not be overwritten by patch
    const PROTECTED_KEYS = ['tenantDbName', 'tenantId', 'tenantCode', 'companyCode'] as const;
    for (const key of PROTECTED_KEYS) {
      if (baseObj[key] != null) {
        merged[key] = baseObj[key];
      }
    }

    if (Object.keys(merged).length === 0) {
      return undefined;
    }

    return merged as Prisma.InputJsonValue;
  }
}
