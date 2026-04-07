/* tenant-provision-saga.service.ts
  * This service manages the tenant provisioning saga, which orchestrates the multi-step process of onboarding a new tenant. It interacts with the TenantProvisionSagaRepository to persist saga state and checkpoints, and coordinates with other services and consumers to execute each step of the saga.
*/  
import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { Prisma } from '@os/prisma-tools/central';
import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';
import { CentralAdminCreationService } from '../services/central-admin-creation.service';
import { TenantProvisionSagaRepository } from './tenant-provision-saga.repository';

@Injectable()
export class TenantProvisionSagaService {
  constructor(
    private readonly prisma: CentralPrismaService,
    @Inject(forwardRef(() => CentralAdminCreationService))
    private readonly centralAdminService: CentralAdminCreationService,
    private readonly sagaRepository: TenantProvisionSagaRepository,
  ) {}

  private toJsonInput(
    value: Record<string, unknown> | null | undefined,
  ): Prisma.InputJsonValue | undefined {
    if (!value || Object.keys(value).length === 0) {
      return undefined;
    }
    return value as Prisma.InputJsonValue;
  }
async listSagas(filter?: { status?: string }) {
  return this.prisma.tenantProvisionSaga.findMany({
    where: {
      status: filter?.status as any,
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
}

  async getSagaState(
    sagaId: string,
    options?: { includeSteps?: boolean },
  ) {
    return this.sagaRepository.getSagaState(sagaId, options);
  }
  async submitRegistration(payload: any) {
    const companyCode = String(payload?.companyCode ?? '').trim().toUpperCase() || null;
    const actorId = String(payload?.createdBy ?? '').trim() || null;
    const sagaId = this.sagaRepository.createSagaId('tenant_onboarding');

    await this.sagaRepository.recordCheckpoint({
      sagaId,
      sagaType: 'tenant_onboarding',
      stepName: 'registration_submission',
      phase: 'started',
      tableName: 'tenant_user_approval_request',
      entityType: 'tenant_registration_request',
      performedBy: actorId,
      details: {
        companyCode,
        databaseHostingType: payload?.databaseHostingType ?? null,
      },
    });

    try {
      const result = await this.centralAdminService.submit(payload);
      const registrationRequestId =
        String(result?.registrationRequest?.id ?? result?.registrationId ?? '').trim() || null;
      const tenantId = String(result?.tenant?.id ?? '').trim() || null;

      await this.sagaRepository.recordCheckpoint({
        sagaId,
        sagaType: 'tenant_onboarding',
        stepName: 'registration_submission',
        phase: 'completed',
        tableName: 'tenant_user_approval_request',
        entityType: 'tenant_registration_request',
        entityId: registrationRequestId,
        recordId: registrationRequestId,
        tenantId,
        performedBy: actorId,
        details: {
          companyCode,
          tenantId,
          registrationRequestId,
          status: result?.registrationRequest?.status ?? 'pending',
        },
      });

      return {
        ...result,
        sagaId,
      };
    } catch (error: any) {
      await this.sagaRepository.recordCheckpoint({
        sagaId,
        sagaType: 'tenant_onboarding',
        stepName: 'registration_submission',
        phase: 'failed',
        tableName: 'tenant_user_approval_request',
        entityType: 'tenant_registration_request',
        performedBy: actorId,
        details: {
          companyCode,
          errorMessage: error?.message ?? String(error),
        },
      });
      throw error;
    }
  }

  async updatePendingRegistrationRequest(
    requestId: string,
    payload: Record<string, unknown>,
    updatedBy: string | null,
  ) {
    const companyCode = String(payload?.companyCode ?? '').trim().toUpperCase() || null;
    const sagaId = this.sagaRepository.createSagaId('tenant_onboarding');

    await this.sagaRepository.recordCheckpoint({
      sagaId,
      sagaType: 'tenant_onboarding',
      stepName: 'registration_update',
      phase: 'started',
      tableName: 'tenant_user_approval_request',
      entityType: 'tenant_registration_request',
      entityId: requestId,
      recordId: requestId,
      performedBy: updatedBy,
      details: {
        companyCode,
      },
    });

    try {
      const result = await this.centralAdminService.updatePendingRegistrationRequest(
        requestId,
        payload,
        updatedBy,
      );
      const resolvedCompanyCode =
        String(result?.registrationRequest?.companyCode ?? companyCode ?? '').trim().toUpperCase() || null;
      const tenantId = String(result?.tenant?.id ?? result?.registrationRequest?.tenantId ?? '').trim() || null;

      await this.sagaRepository.recordCheckpoint({
        sagaId,
        sagaType: 'tenant_onboarding',
        stepName: 'registration_update',
        phase: 'completed',
        tableName: 'tenant_user_approval_request',
        entityType: 'tenant_registration_request',
        entityId: requestId,
        recordId: requestId,
        tenantId,
        performedBy: updatedBy,
        details: {
          companyCode: resolvedCompanyCode,
          tenantId,
          status: result?.registrationRequest?.status ?? 'pending',
        },
      });

      return {
        ...result,
        sagaId,
      };
    } catch (error: any) {
      await this.sagaRepository.recordCheckpoint({
        sagaId,
        sagaType: 'tenant_onboarding',
        stepName: 'registration_update',
        phase: 'failed',
        tableName: 'tenant_user_approval_request',
        entityType: 'tenant_registration_request',
        entityId: requestId,
        recordId: requestId,
        performedBy: updatedBy,
        details: {
          companyCode,
          errorMessage: error?.message ?? String(error),
        },
      });
      throw error;
    }
  }

  async startOnboardingSaga(input: {
    tenantId: string;
    tenantCode?: string | null;
    companyCode: string;
    tenantDbName?: string | null;
    databaseHostingType?: 'self-hosted' | 'service-provider';
    databaseConnectionDetails?: Record<string, unknown> | null;
    requestedBy?: string | null;
  }, tx?: Prisma.TransactionClient) {
    const sagaId = this.sagaRepository.createSagaId('tenant_onboarding');
    const tenantId = String(input.tenantId ?? '').trim();
    const tenantCode = String(input.tenantCode ?? '').trim() || null;
    const companyCode = String(input.companyCode ?? '').trim().toUpperCase();
    const requestedBy = String(input.requestedBy ?? '').trim() || null;
    const eventRequestId = randomUUID();
    const db = tx ?? this.prisma;

    const existingRunningSaga = await db.tenantProvisionSaga.findFirst({
      where: {
        sagaType: 'tenant_onboarding',
        tenantId,
        status: 'running',
        isDeleted: false,
      },
      orderBy: {
        startedAt: 'desc',
      },
      select: {
        id: true,
        status: true,
        currentStep: true,
      },
    });

    if (existingRunningSaga) {
      return {
        sagaId: existingRunningSaga.id,
        status: String(existingRunningSaga.status),
        currentStep: existingRunningSaga.currentStep,
      };
    }

    const payload = {
      requestId: eventRequestId,
      correlationId: sagaId,
      tenantId,
      tenantCode,
      companyCode,
      tenantDbName: input.tenantDbName ?? null,
      databaseHostingType: input.databaseHostingType ?? 'service-provider',
      databaseConnectionDetails: input.databaseConnectionDetails ?? null,
      requestedBy,
    };

    await this.sagaRepository.startStep(
      {
        sagaId,
        sagaType: 'tenant_onboarding',
        stepName: 'database_provision',
        tableName: 'tenant_provision_saga',
        entityType: 'tenant_onboarding',
        entityId: tenantId,
        recordId: tenantId,
        requestId: eventRequestId,
        tenantId,
        tenantCode,
        companyCode,
        performedBy: requestedBy,
        details: payload,
      },
      tx,
    );

    await db.mqOutbox.create({
      data: {
        requestId: eventRequestId,
        correlationId: sagaId,
        eventName: 'tenant.database.provision.requested',
        sourceService: 'tenant-provision-saga',
        tenantId,
        tenantCode: tenantCode ?? companyCode,
        payload: this.toJsonInput(payload),
        createdBy: requestedBy ?? 'system',
        updatedBy: requestedBy ?? 'system',
      },
    });

    return {
      sagaId,
      status: 'running',
      currentStep: 'database_provision',
    };
  }

  async handleStepSuccess(
    sagaId: string,
    stepName: string,
    output: Record<string, unknown> | null,
  ) {


    await this.prisma.$transaction(async (tx) => {
      await this.sagaRepository.lockSaga(sagaId, tx);
      const state = await this.sagaRepository.getSagaState(sagaId, undefined, tx);
      if (!state) {
        throw new NotFoundException(`Tenant provision saga not found: ${sagaId}`);
      }

      const nextStep = this.getNextStep(stepName);
      const mergedContext = this.mergeSagaContext(state.contextPayload, stepName, output);
      const actorId = this.readString(mergedContext.requestedBy);
      const nextRequestId = randomUUID();

      await this.sagaRepository.completeStep(
        {
          sagaId,
          sagaType: state.sagaType,
          stepName,
          nextStepName: nextStep,
          tableName: 'tenant_provision_saga',
          entityType: 'tenant_onboarding',
          entityId: state.tenantId,
          recordId: state.requestId ?? state.tenantId,
          requestId: state.requestId,
          tenantId: this.readString(mergedContext.tenantId) ?? state.tenantId,
          tenantCode: this.readString(mergedContext.tenantCode) ?? state.tenantCode,
          companyCode:
            this.readString(mergedContext.companyCode)?.toUpperCase() ?? state.companyCode,
          performedBy: actorId,
          details: mergedContext,
        },
        tx,
      );

      if (!nextStep) {
        return;
      }

      await tx.mqOutbox.create({
        data: {
          requestId: nextRequestId,
          correlationId: sagaId,
          causationId: state.requestId ?? null,
          eventName: this.mapStepToEvent(nextStep),
          sourceService: 'tenant-provision-saga',
          tenantId: this.readString(mergedContext.tenantId) ?? state.tenantId,
          tenantCode:
            this.readString(mergedContext.tenantCode) ??
            state.tenantCode ??
            state.companyCode,
          payload: this.toJsonInput(this.buildNextStepPayload(
            sagaId,
            nextRequestId,
            nextStep,
            mergedContext,
          ) ),
          createdBy: actorId ?? 'system',
          updatedBy: actorId ?? 'system',
        },
      });
    });
  }

  async handleStepFailure(
  sagaId: string,
  stepName: string,
  error: unknown,
) {
  await this.prisma.$transaction(async (tx) => {
    await this.sagaRepository.lockSaga(sagaId, tx);

    const state = await this.sagaRepository.getSagaState(sagaId, undefined, tx);

    if (!state) {
      throw new NotFoundException(
        `Tenant provision saga not found: ${sagaId}`,
      );
    }

    const mergedContext = this.mergeSagaContext(
      state.contextPayload,
      stepName,
      {
        errorMessage:
          error instanceof Error ? error.message : String(error),
      },
    );

    await this.sagaRepository.failStep(
      {
        sagaId,
        sagaType: state.sagaType,
        stepName,
        tableName: 'tenant_provision_saga',
        entityType: 'tenant_onboarding',
        entityId: state.tenantId,
        recordId: state.requestId ?? state.tenantId,
        requestId: state.requestId,
        tenantId:
          this.readString(mergedContext.tenantId) ?? state.tenantId,
        tenantCode:
          this.readString(mergedContext.tenantCode) ?? state.tenantCode,
        companyCode:
          this.readString(mergedContext.companyCode)?.toUpperCase() ??
          state.companyCode,
        performedBy: this.readString(mergedContext.requestedBy),
        details: mergedContext,
      },
      tx, // 🔥 VERY IMPORTANT
    );
    const MAX_RETRY = 3;

    if ((state.retryCount ?? 0) < MAX_RETRY) {
      // retry → re-send MQ event using buildNextStepPayload with mergedContext (carries tenantDbName)
      const retryRequestId = randomUUID();
      await tx.mqOutbox.create({
        data: {
          requestId: retryRequestId,
          correlationId: sagaId,
          eventName: this.mapStepToEvent(stepName),
          sourceService: 'tenant-provision-saga',
          tenantId: state.tenantId,
          tenantCode: state.tenantCode,
          payload: this.toJsonInput(
            this.buildNextStepPayload(sagaId, retryRequestId, stepName, mergedContext),
          ),
        },
      });
    } else {
      // 🔥 DLQ / mark failed
    }
  });
  
}
  

  async reviewTenantUserApprovalRequest(
    requestId: string,
    decision: {
      status: 'approved' | 'rejected';
      reviewedBy?: string;
      reviewedByEmail?: string;
      reviewComment?: string;
    },
  ) {
    const actorId = String(decision?.reviewedBy ?? '').trim() || null;
    const sagaId = this.sagaRepository.createSagaId('tenant_user_provision');

    await this.sagaRepository.recordCheckpoint({
      sagaId,
      sagaType: 'tenant_user_provision',
      stepName: 'approval_review',
      phase: 'started',
      tableName: 'tenant_user_approval_request',
      entityType: 'tenant_user_approval_request',
      entityId: requestId,
      recordId: requestId,
      performedBy: actorId,
      details: {
        requestedStatus: decision?.status ?? null,
      },
    });

    try {
      const result = await this.centralAdminService.reviewTenantUserApprovalRequest(
        requestId,
        decision,
      );
      const tenantId =
        'tenantId' in result ? String(result.tenantId ?? '').trim() || null : null;
      const companyCode =
        'companyCode' in result
          ? String(result.companyCode ?? '').trim().toUpperCase() || null
          : null;

      await this.sagaRepository.recordCheckpoint({
        sagaId,
        sagaType: 'tenant_user_provision',
        stepName: 'approval_review',
        phase: 'completed',
        tableName: 'tenant_user_approval_request',
        entityType: 'tenant_user_approval_request',
        entityId: requestId,
        recordId: requestId,
        tenantId,
        performedBy: actorId,
        details: {
          status: result?.status ?? decision?.status ?? null,
          tenantId,
          companyCode,
          provisioningMessage: result?.message ?? null,
        },
      });

      return {
        ...result,
        sagaId,
      };
    } catch (error: any) {
      await this.sagaRepository.recordCheckpoint({
        sagaId,
        sagaType: 'tenant_user_provision',
        stepName: 'approval_review',
        phase: 'failed',
        tableName: 'tenant_user_approval_request',
        entityType: 'tenant_user_approval_request',
        entityId: requestId,
        recordId: requestId,
        performedBy: actorId,
        details: {
          requestedStatus: decision?.status ?? null,
          errorMessage: error?.message ?? String(error),
        },
      });
      throw error;
    }
  }

  private getNextStep(stepName: string): string | null {
    switch (stepName) {
      case 'database_provision':
        return 'schema_migration';
      case 'schema_migration':
        return 'tenant_admin_provision';
      case 'tenant_admin_provision':
        return null;
      default:
        return null;
    }
  }

  private mapStepToEvent(stepName: string): string {
    const eventMap: Record<string, string> = {
      database_provision: 'tenant.database.provision.requested',
      schema_migration: 'tenant.schema.migration.requested',
      tenant_admin_provision: 'tenant.admin.provision.requested',
    };

    const eventName = eventMap[stepName];
    if (!eventName) {
      throw new Error(`Unsupported saga step: ${stepName}`);
    }

    return eventName;
  }

  private buildNextStepPayload(
    sagaId: string,
    requestId: string,
    nextStep: string,
    context: Record<string, unknown>,
  ): Record<string, unknown> {
    const basePayload = {
      correlationId: sagaId,
      tenantId: this.readString(context.tenantId),
      tenantCode: this.readString(context.tenantCode),
      companyCode: this.readString(context.companyCode),
      tenantDbName: this.readString(context.tenantDbName),
      requestedBy: this.readString(context.requestedBy),
    };

    switch (nextStep) {
      case 'schema_migration':
        return {
          requestId,
          ...basePayload,
          dbName: this.readString(context.tenantDbName), // use tenantDbName, not context.dbName
          dbHost: this.readString(context.dbHost),
        };
      case 'tenant_admin_provision':
        return {
          requestId,
          ...basePayload,
          contactEmail: this.readString(context.contactEmail),
          contactPersonName: this.readString(context.contactPersonName),
          telephoneNumber: this.readString(context.telephoneNumber),
        };
      case 'database_provision':
        return {
          requestId,
          ...basePayload,
          databaseHostingType:
            this.readString(context.databaseHostingType) ?? 'service-provider',
          databaseConnectionDetails:
            this.readRecord(context.databaseConnectionDetails) ?? null,
        };
      default:
        throw new Error(`Unsupported saga step payload: ${nextStep}`);
    }
  }

  private mergeSagaContext(
    currentContext: Record<string, unknown> | null,
    stepName: string,
    payload: Record<string, unknown> | null,
  ): Record<string, unknown> {
    const stepOutputs = this.readRecord(currentContext?.stepOutputs) ?? {};

    const merged: Record<string, unknown> = {
      ...(currentContext ?? {}),
      ...(payload ?? {}),
      lastCompletedStep: stepName,
      stepOutputs: {
        ...stepOutputs,
        [stepName]: payload ?? null,
      },
    };

    // Protect critical fields — never let step output overwrite them
    const PROTECTED_KEYS = ['tenantDbName', 'tenantId', 'tenantCode', 'companyCode'] as const;
    for (const key of PROTECTED_KEYS) {
      if (currentContext?.[key] != null) {
        merged[key] = currentContext[key];
      }
    }

    return merged;
  }

  private readRecord(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return null;
    }

    return value as Record<string, unknown>;
  }

  private readString(value: unknown): string | null {
    const normalized = String(value ?? '').trim();
    return normalized || null;
  }
}
