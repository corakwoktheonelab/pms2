import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CaseSeverity,
  CaseType,
  Prisma,
  ReportArtifactType,
  WorkflowState,
} from '@os/prisma-tools/tenant';
import { PrismaService } from '../prisma/prisma.service';
import { CraTeamService } from '../cra-team/cra-team.service';
import {
  buildCaseTitle,
  buildNextDeadlineRule,
  deriveQualificationState,
  getLaneLabel,
  getLaneSequenceOrder,
  mapCaseTypeToPathType,
  mapLaneTypeToReportArtifactType,
  mapPathTypeToCaseType,
  mapReportArtifactTypeToLaneType,
  type Article14LaneType,
  type Article14PathType,
  type Article14QualificationState,
  type Article14StatusFilter,
} from '../article14/article14.types';
import { CreateCaseIntakeDto } from './dto/create-case-intake.dto';
import { CreateSecurityCaseDto } from './dto/create-security-case.dto';
import { QualifyCasePathDto } from './dto/qualify-case-path.dto';
import { ReclassifySecurityCaseDto } from './dto/reclassify-security-case.dto';
import { SetFixAvailabilityDto } from './dto/set-fix-availability.dto';
import {
  buildClockDefinitions,
  buildReportId,
  buildReportMaterialization,
  getReportSchemaVersion,
  getReportTemplateVersion,
  isCaseReportable,
  type SecurityCaseInput,
} from '../reporting/reporting-template';

const securityCaseInclude = {
  productFamily: true,
  references: true,
  craDecision: true,
  userNotification: true,
  publicAdvisory: true,
  laneDraftStates: true,
  decisionHistory: {
    orderBy: [{ decidedAt: 'desc' }],
  },
  productLinks: {
    include: {
      productRelease: {
        include: {
          productFamily: true,
        },
      },
    },
  },
  reportingClocks: {
    orderBy: [{ dueAt: 'asc' }],
  },
  reportArtifacts: {
    include: {
      requiredFields: {
        orderBy: [{ sortOrder: 'asc' }],
      },
    },
    orderBy: [{ createdAt: 'asc' }],
  },
  submissionLogs: {
    orderBy: [{ submittedAt: 'desc' }],
  },
} satisfies Prisma.SecurityCaseInclude;

type SecurityCaseRecord = Prisma.SecurityCaseGetPayload<{
  include: typeof securityCaseInclude;
}>;

@Injectable()
export class SecurityCasesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly craTeamService: CraTeamService,
  ) {}

  async list(companyCode: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.requireTenant(prisma, companyCode);

    return prisma.securityCase.findMany({
      where: {
        tenantId: tenant.id,
      },
      include: securityCaseInclude,
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(id: string, companyCode: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    await this.requireTenant(prisma, companyCode);

    const item = await prisma.securityCase.findUnique({
      where: {
        id,
      },
      include: securityCaseInclude,
    });

    if (!item) {
      throw new NotFoundException(`Security case ${id} not found`);
    }

    return item;
  }

  async listQueue(
    companyCode: string,
    query?: {
      owner?: string;
      pathType?: string;
      search?: string;
      statusFilter?: string;
    },
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.requireTenant(prisma, companyCode);
    const items = await prisma.securityCase.findMany({
      where: {
        tenantId: tenant.id,
      },
      include: securityCaseInclude,
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    });

    const ownerFilter = this.normalizeOptional(query?.owner);
    const pathFilter = this.normalizePathType(query?.pathType);
    const statusFilter = this.normalizeStatusFilter(query?.statusFilter);
    const search = this.normalizeOptional(query?.search);
    const rows = items
      .map((item) => this.buildCaseQueueRow(item))
      .filter((row) => this.matchesQueueFilter(row, ownerFilter, pathFilter, search))
      .filter((row) => this.matchesStatusFilter(row, statusFilter))
      .sort((left, right) => this.compareQueueRows(left, right));

    return {
      rows,
      totals: this.buildQueueTotals(items.map((item) => this.buildCaseQueueRow(item))),
    };
  }

  async getCaseCard(id: string, companyCode: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    await this.requireTenant(prisma, companyCode);

    const item = await prisma.securityCase.findUnique({
      where: {
        id,
      },
      include: securityCaseInclude,
    });

    if (!item) {
      throw new NotFoundException(`Security case ${id} not found`);
    }

    return this.buildCaseCard(item);
  }

  async createIntake(companyCode: string, payload: CreateCaseIntakeDto) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.requireTenant(prisma, companyCode);
    const intakeReceivedAt = this.parseRequiredDate(
      payload.intakeReceivedAt,
      'intakeReceivedAt',
    );
    const awarenessAt = this.parseDate(payload.awarenessAt) || intakeReceivedAt;
    const severity = this.inferSeverityFromIntake(payload);
    const productReleaseIds = Array.from(
      new Set(
        (payload.productReleaseIds || [])
          .map((item) => String(item || '').trim())
          .filter(Boolean),
      ),
    );

    return prisma.$transaction(async (transaction) => {
      const productReleases = productReleaseIds.length
        ? await transaction.productRelease.findMany({
            where: {
              tenantId: tenant.id,
              id: {
                in: productReleaseIds,
              },
            },
            include: {
              productFamily: true,
            },
          })
        : [];

      if (productReleaseIds.length && productReleases.length !== productReleaseIds.length) {
        throw new BadRequestException(
          'One or more productReleaseIds do not exist in the tenant DB.',
        );
      }

      const caseKey = await this.generateCaseKey(transaction, tenant.id);
      const vulnerabilityId = await this.generateVulnerabilityId(
        transaction,
        tenant.id,
        companyCode,
        CaseType.OTHER_VULNERABILITY,
        awarenessAt,
      );
      const psirtOwner =
        (await this.craTeamService.resolveActiveMemberEmail(
          companyCode,
          this.normalizeOptional(payload.psirtOwnerUserId) || 'PSIRT Manager',
        )) || 'PSIRT Manager';
      const productOwner = await this.craTeamService.resolveActiveMemberEmail(
        companyCode,
        this.normalizeOptional(payload.productOwnerUserId) || 'Product Line Manager',
      );
      const complianceOwner =
        await this.craTeamService.resolveActiveMemberEmail(
          companyCode,
          this.normalizeOptional(payload.complianceOwnerUserId) ||
            'Compliance Manager',
        );
      const nextDueAt = new Date(awarenessAt.getTime() + 24 * 60 * 60 * 1000);
      const sourceSummary = this.normalizeOptional(payload.sourceSummary);
      const caseTitle = buildCaseTitle(vulnerabilityId, caseKey, sourceSummary);

      const securityCase = await transaction.securityCase.create({
        data: {
          tenantId: tenant.id,
          productFamilyId: productReleases[0]?.productFamilyId || null,
          caseKey,
          caseTitle,
          caseSummary: sourceSummary,
          intakeSourceType: this.normalizeOptional(payload.intakeSourceType),
          intakeReceivedAt,
          intakeReferenceId: this.normalizeOptional(payload.intakeReferenceId),
          sourceContact: this.normalizeOptional(payload.sourceContact),
          sourceSummary,
          evidenceConfidence:
            this.normalizeOptional(payload.evidenceConfidence) || 'MEDIUM',
          qualificationState: 'ASSESSMENT',
          reportingPathType: 'NONE',
          currentLaneType: null,
          currentOwnerUserId: psirtOwner,
          psirtOwnerUserId: psirtOwner,
          productOwnerUserId: productOwner,
          complianceOwnerUserId: complianceOwner,
          nextDeadlineRule: buildNextDeadlineRule('NONE'),
          vulnerabilityId,
          severity,
          status: 'TRIAGE_IN_PROGRESS',
          reportabilityStatus: 'Assessment in progress',
          awarenessAt,
          awarenessBasis:
            this.normalizeOptional(payload.awarenessBasis) ||
            'PSIRT intake created; awareness basis still needs analyst justification.',
          triageAt: intakeReceivedAt,
          nextStatutoryDeadlineText: 'Assessment review pending.',
          ownerTeam: psirtOwner,
          caseType: CaseType.OTHER_VULNERABILITY,
          discoverySource:
            this.normalizeOptional(payload.intakeSourceType) || 'Manual intake',
          reportingRoute: 'CRA_SRP',
          exploitabilitySummary:
            this.normalizeOptional(payload.awarenessBasis) ||
            'Evidence collection in progress.',
          customerImpactSummary: 'Scope still under review.',
          communicationStatus: 'Customer notice not started',
          authorityStatus: 'No CRA filing route open',
          evidenceStatus:
            this.normalizeOptional(payload.evidenceConfidence) ||
            'Evidence review pending',
          nextAction: 'Complete legal path qualification.',
          nextDueAt,
        },
      });

      if (productReleases.length > 0) {
        await transaction.caseProductRelease.createMany({
          data: productReleases.map((productRelease) => ({
            tenantId: tenant.id,
            securityCaseId: securityCase.id,
            productReleaseId: productRelease.id,
          })),
        });
      }

      if (payload.linkedSbomId || payload.linkedHbomId) {
        await transaction.caseReference.createMany({
          data: compactArray([
            payload.linkedSbomId
              ? {
                  tenantId: tenant.id,
                  securityCaseId: securityCase.id,
                  referenceText: `Linked SBOM: ${payload.linkedSbomId}`,
                }
              : null,
            payload.linkedHbomId
              ? {
                  tenantId: tenant.id,
                  securityCaseId: securityCase.id,
                  referenceText: `Linked HBOM: ${payload.linkedHbomId}`,
                }
              : null,
            payload.intakeReferenceId
              ? {
                  tenantId: tenant.id,
                  securityCaseId: securityCase.id,
                  referenceText: `Intake reference: ${payload.intakeReferenceId}`,
                }
              : null,
          ]),
        });
      }

      await this.recordBomImpactsForIntake(transaction, tenant.id, securityCase.id, {
        linkedHbomId: this.normalizeOptional(payload.linkedHbomId),
        linkedSbomId: this.normalizeOptional(payload.linkedSbomId),
        sourceReference: this.normalizeOptional(payload.intakeReferenceId),
      });

      await transaction.caseCraDecision.create({
        data: {
          tenantId: tenant.id,
          securityCaseId: securityCase.id,
          classification: 'Assessment',
          reportable: false,
          rationale:
            'Case intake created; legal path qualification is still pending.',
          evidence:
            this.normalizeOptional(payload.awarenessBasis) ||
            'Initial intake summary captured.',
          qualificationState: 'ASSESSMENT',
          reportingPathType: 'NONE',
          evidenceBasis:
            this.normalizeOptional(payload.awarenessBasis) ||
            sourceSummary ||
            'Initial intake summary captured.',
          decidedByUserId: psirtOwner,
          approvedBy: psirtOwner,
          decidedAt: intakeReceivedAt,
        },
      });

      await transaction.caseDecisionHistory.create({
        data: {
          tenantId: tenant.id,
          securityCaseId: securityCase.id,
          fromQualificationState: null,
          toQualificationState: 'ASSESSMENT',
          fromReportingPathType: null,
          toReportingPathType: 'NONE',
          reason: 'Initial intake created.',
          evidenceBasis:
            this.normalizeOptional(payload.awarenessBasis) ||
            sourceSummary ||
            'Initial intake summary captured.',
          decidedByUserId: psirtOwner,
          decidedAt: intakeReceivedAt,
        },
      });

      const created = await transaction.securityCase.findUniqueOrThrow({
        where: { id: securityCase.id },
        include: securityCaseInclude,
      });

      return this.buildCaseCard(created);
    });
  }

  async qualify(
    id: string,
    companyCode: string,
    payload: QualifyCasePathDto,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.requireTenant(prisma, companyCode);

    if (
      payload.qualificationState === 'ASSESSMENT' &&
      !this.parseDate(payload.nextReviewDueAt)
    ) {
      throw new BadRequestException(
        'nextReviewDueAt is required when qualificationState is ASSESSMENT.',
      );
    }

    if (
      payload.qualificationState === 'REPORTABLE' &&
      payload.reportingPathType === 'NONE'
    ) {
      throw new BadRequestException(
        'reportingPathType must be AEV or SEVERE_INCIDENT when qualificationState is REPORTABLE.',
      );
    }

    return prisma.$transaction(async (transaction) => {
      const current = await transaction.securityCase.findUnique({
        where: { id },
        include: {
          ...securityCaseInclude,
          productLinks: {
            include: {
              productRelease: {
                include: {
                  productFamily: true,
                },
              },
            },
          },
        },
      });

      if (!current) {
        throw new NotFoundException(`Security case ${id} not found`);
      }

      const pathType = payload.reportingPathType as Article14PathType;
      const caseType = mapPathTypeToCaseType(pathType);
      const reportable = payload.qualificationState === 'REPORTABLE';
      const awarenessAt = current.awarenessAt || current.intakeReceivedAt || new Date();
      const awarenessLockedAt = reportable
        ? this.parseDate(payload.awarenessLockedAt) || current.awarenessLockedAt || awarenessAt
        : null;
      const nextReviewDueAt = this.parseDate(payload.nextReviewDueAt);
      const psirtOwner =
        (await this.craTeamService.resolveActiveMemberEmail(
          companyCode,
          this.normalizeOptional(payload.psirtOwnerUserId) ||
            current.psirtOwnerUserId ||
            current.currentOwnerUserId ||
            current.ownerTeam ||
            'PSIRT Manager',
        )) ||
        current.psirtOwnerUserId ||
        current.ownerTeam ||
        'PSIRT Manager';
      const productOwner =
        (await this.craTeamService.resolveActiveMemberEmail(
          companyCode,
          this.normalizeOptional(payload.productOwnerUserId) ||
            current.productOwnerUserId ||
            current.ownerTeam ||
            'Product Line Manager',
        )) || current.productOwnerUserId;
      const complianceOwner =
        (await this.craTeamService.resolveActiveMemberEmail(
          companyCode,
          this.normalizeOptional(payload.complianceOwnerUserId) ||
            current.complianceOwnerUserId ||
            current.ownerTeam ||
            'Compliance Manager',
        )) || current.complianceOwnerUserId;
      const updatedCase = await transaction.securityCase.update({
        where: { id },
        data: {
          caseType,
          qualificationState: payload.qualificationState,
          reportingPathType: pathType,
          status: reportable ? 'REPORTABLE' : 'TRIAGE_IN_PROGRESS',
          reportabilityStatus: reportable
            ? 'CRA reporting required'
            : 'Assessment in progress',
          awarenessLockedAt,
          awarenessConfirmedAt: new Date(),
          awarenessConfirmedBy: psirtOwner,
          currentLaneType: reportable ? 'EARLY_WARNING_24H' : null,
          currentOwnerUserId: psirtOwner,
          psirtOwnerUserId: psirtOwner,
          productOwnerUserId: productOwner,
          complianceOwnerUserId: complianceOwner,
          nextDeadlineRule: buildNextDeadlineRule(pathType),
          nextStatutoryDeadlineText: reportable
            ? '24-hour early warning and 72-hour notification required.'
            : 'Assessment review pending.',
          nextAction: reportable
            ? 'Prepare the 24-hour early warning package.'
            : 'Continue evidence review and schedule the next assessment.',
          nextDueAt: reportable
            ? this.resolveStatutoryNextDueAt(awarenessLockedAt || awarenessAt)
            : nextReviewDueAt,
          caseSummary:
            this.normalizeOptional(payload.rationale) || current.caseSummary,
          sourceSummary:
            this.normalizeOptional(payload.rationale) || current.sourceSummary,
        },
      });

      await transaction.caseCraDecision.upsert({
        where: {
          securityCaseId: id,
        },
        update: {
          classification: reportable ? pathType : 'Assessment',
          reportable,
          rationale: payload.rationale,
          evidence: payload.evidenceBasis,
          qualificationState: payload.qualificationState,
          reportingPathType: pathType,
          evidenceBasis: payload.evidenceBasis,
          decidedByUserId: psirtOwner,
          approvedBy: psirtOwner,
          decidedAt: new Date(),
          awarenessLockedAt,
        },
        create: {
          tenantId: tenant.id,
          securityCaseId: id,
          classification: reportable ? pathType : 'Assessment',
          reportable,
          rationale: payload.rationale,
          evidence: payload.evidenceBasis,
          qualificationState: payload.qualificationState,
          reportingPathType: pathType,
          evidenceBasis: payload.evidenceBasis,
          decidedByUserId: psirtOwner,
          approvedBy: psirtOwner,
          decidedAt: new Date(),
          awarenessLockedAt,
        },
      });

      await transaction.caseDecisionHistory.create({
        data: {
          tenantId: tenant.id,
          securityCaseId: id,
          fromQualificationState: current.qualificationState,
          toQualificationState: payload.qualificationState,
          fromReportingPathType: current.reportingPathType,
          toReportingPathType: pathType,
          reason: payload.rationale,
          evidenceBasis: payload.evidenceBasis,
          decidedByUserId: psirtOwner,
          decidedAt: new Date(),
        },
      });

      if (reportable && current.reportArtifacts.length === 0) {
        await this.bootstrapReportWorkflow(
          transaction,
          companyCode,
          tenant.id,
          updatedCase,
          current.productLinks.map((item) => item.productRelease),
        );
      } else if (reportable) {
        await this.refreshWorkflowState(
          transaction,
          companyCode,
          tenant.id,
          {
            ...current,
            ...updatedCase,
            caseType,
            reportingPathType: pathType,
            qualificationState: payload.qualificationState,
            awarenessLockedAt,
            ownerTeam: psirtOwner,
          },
          current.productLinks.map((item) => item.productRelease),
        );
      }

      const refreshed = await transaction.securityCase.findUniqueOrThrow({
        where: { id },
        include: securityCaseInclude,
      });

      return this.buildCaseCard(refreshed);
    });
  }

  async create(companyCode: string, payload: CreateSecurityCaseDto) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.requireTenant(prisma, companyCode);

    const awarenessAt = this.parseDate(payload.awarenessAt) || new Date();
    const nextDueAt =
      this.parseDate(payload.nextDueAt) ||
      this.deriveNextDueAt(awarenessAt, payload.caseType, payload.severity);
    const fixAvailableAt = this.parseDate(payload.fixAvailableAt);
    const productReleaseIds = Array.from(
      new Set((payload.productReleaseIds || []).map((item) => String(item || '').trim()).filter(Boolean)),
    );

    return prisma.$transaction(async (transaction) => {
      const productReleases = productReleaseIds.length
        ? await transaction.productRelease.findMany({
            where: {
              tenantId: tenant.id,
              id: {
                in: productReleaseIds,
              },
            },
            include: {
              productFamily: true,
            },
          })
        : [];

      if (productReleaseIds.length && productReleases.length !== productReleaseIds.length) {
        throw new BadRequestException(
          'One or more productReleaseIds do not exist in the tenant DB.',
        );
      }

      const caseKey =
        this.normalizeOptional(payload.caseKey) ||
        (await this.generateCaseKey(transaction, tenant.id));
      const vulnerabilityId = await this.generateVulnerabilityId(
        transaction,
        tenant.id,
        companyCode,
        payload.caseType,
        awarenessAt,
      );
      const reportable = isCaseReportable(payload.caseType);
      const references = this.buildCaseReferences(
        payload.references,
        this.normalizeOptional(payload.vulnerabilityId),
        vulnerabilityId,
      );
      const ownerTeamInput =
        this.normalizeOptional(payload.ownerTeam) ||
        productReleases[0]?.ownerTeam ||
        productReleases[0]?.productFamily?.ownerTeam ||
        'PSIRT Manager';
      const ownerTeam =
        (await this.craTeamService.resolveActiveMemberEmail(
          companyCode,
          ownerTeamInput,
        )) ||
        ownerTeamInput;
      const pathType = mapCaseTypeToPathType(payload.caseType);
      const qualificationState = deriveQualificationState(payload.caseType);
      const caseTitle = buildCaseTitle(
        vulnerabilityId,
        caseKey,
        this.normalizeOptional(payload.awarenessBasis),
      );

      const securityCase = await transaction.securityCase.create({
        data: {
          tenantId: tenant.id,
          productFamilyId: productReleases[0]?.productFamilyId || null,
          caseKey,
          caseTitle,
          caseSummary:
            this.normalizeOptional(payload.awarenessBasis) ||
            this.normalizeOptional(payload.customerImpactSummary),
          intakeSourceType: this.normalizeOptional(payload.discoverySource),
          intakeReceivedAt: awarenessAt,
          sourceSummary:
            this.normalizeOptional(payload.awarenessBasis) ||
            this.normalizeOptional(payload.exploitabilitySummary),
          evidenceConfidence: payload.severity,
          qualificationState,
          reportingPathType: pathType,
          currentLaneType: reportable ? 'EARLY_WARNING_24H' : null,
          currentOwnerUserId: ownerTeam,
          psirtOwnerUserId: ownerTeam,
          productOwnerUserId: null,
          complianceOwnerUserId: null,
          nextDeadlineRule: buildNextDeadlineRule(pathType),
          vulnerabilityId,
          severity: payload.severity,
          status: reportable ? 'REPORTABLE' : 'TRIAGE_IN_PROGRESS',
          reportabilityStatus: reportable
            ? 'CRA reporting required'
            : 'Assessment in progress',
          awarenessAt,
          awarenessLockedAt: reportable ? awarenessAt : null,
          awarenessBasis:
            this.normalizeOptional(payload.awarenessBasis) ||
            this.defaultAwarenessBasis(reportable),
          awarenessConfirmedAt: awarenessAt,
          awarenessConfirmedBy: ownerTeam,
          triageAt: new Date(),
          nextStatutoryDeadlineText: reportable
            ? '24-hour early warning and 72-hour notification required.'
            : 'Reportability still under assessment.',
          ownerTeam,
          caseType: payload.caseType,
          discoverySource: this.normalizeOptional(payload.discoverySource),
          mainEstablishmentCountryCode:
            this.normalizeOptional(payload.mainEstablishmentCountryCode),
          coordinatingCsirtCode:
            this.normalizeOptional(payload.coordinatingCsirtCode),
          reportingRoute: 'CRA_SRP',
          exploitabilitySummary: this.normalizeOptional(
            payload.exploitabilitySummary,
          ),
          customerImpactSummary: this.normalizeOptional(
            payload.customerImpactSummary,
          ),
          mitigationPlan: this.normalizeOptional(payload.mitigationPlan),
          workaround: this.normalizeOptional(payload.workaround),
          fixAvailableAt,
          communicationStatus:
            this.normalizeOptional(payload.communicationStatus) ||
            'Communication review pending',
          authorityStatus:
            this.normalizeOptional(payload.authorityStatus) ||
            (reportable ? 'No submission recorded' : 'No report track active'),
          evidenceStatus:
            this.normalizeOptional(payload.evidenceStatus) ||
            'Evidence review in progress',
          nextAction:
            this.normalizeOptional(payload.nextAction) ||
            this.defaultNextAction(reportable),
          nextDueAt,
        },
      });

      if (productReleases.length > 0) {
        await transaction.caseProductRelease.createMany({
          data: productReleases.map((productRelease) => ({
            tenantId: tenant.id,
            securityCaseId: securityCase.id,
            productReleaseId: productRelease.id,
          })),
        });
      }

      if (references.length > 0) {
        await transaction.caseReference.createMany({
          data: references.map((referenceText) => ({
            tenantId: tenant.id,
            securityCaseId: securityCase.id,
            referenceText,
          })),
        });
      }

      await transaction.caseCraDecision.create({
        data: {
          tenantId: tenant.id,
          securityCaseId: securityCase.id,
          classification: reportable ? pathType : 'Assessment',
          reportable,
          rationale: reportable
            ? 'Legacy case creation marked this case as reportable.'
            : 'Legacy case creation left the case under assessment.',
          evidence:
            this.normalizeOptional(payload.awarenessBasis) ||
            this.normalizeOptional(payload.exploitabilitySummary) ||
            'No evidence basis recorded.',
          qualificationState,
          reportingPathType: pathType,
          evidenceBasis:
            this.normalizeOptional(payload.awarenessBasis) ||
            this.normalizeOptional(payload.exploitabilitySummary) ||
            'No evidence basis recorded.',
          decidedByUserId: ownerTeam,
          approvedBy: ownerTeam,
          decidedAt: awarenessAt,
          awarenessLockedAt: reportable ? awarenessAt : null,
        },
      });

      await transaction.caseDecisionHistory.create({
        data: {
          tenantId: tenant.id,
          securityCaseId: securityCase.id,
          fromQualificationState: null,
          toQualificationState: qualificationState,
          fromReportingPathType: null,
          toReportingPathType: pathType,
          reason: reportable
            ? 'Legacy createSecurityCase route opened a reportable CRA case.'
            : 'Legacy createSecurityCase route opened an assessment case.',
          evidenceBasis:
            this.normalizeOptional(payload.awarenessBasis) ||
            this.normalizeOptional(payload.exploitabilitySummary) ||
            'No evidence basis recorded.',
          decidedByUserId: ownerTeam,
          decidedAt: awarenessAt,
        },
      });

      if (reportable) {
        await this.bootstrapReportWorkflow(
          transaction,
          companyCode,
          tenant.id,
          securityCase,
          productReleases,
        );
      }

      return transaction.securityCase.findUniqueOrThrow({
        where: {
          id: securityCase.id,
        },
        include: securityCaseInclude,
      });
    });
  }

  async setFixAvailability(
    id: string,
    companyCode: string,
    payload: SetFixAvailabilityDto,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    await this.requireTenant(prisma, companyCode);
    const fixAvailableAt = this.parseRequiredDate(
      payload.fixAvailableAt,
      'fixAvailableAt',
    );

    return prisma.$transaction(async (transaction) => {
      const item = await transaction.securityCase.findUnique({
        where: {
          id,
        },
        include: {
          productLinks: {
            include: {
              productRelease: {
                include: {
                  productFamily: true,
                },
              },
            },
          },
        },
      });

      if (!item) {
        throw new NotFoundException(`Security case ${id} not found`);
      }

      const updated = await transaction.securityCase.update({
        where: {
          id,
        },
        data: {
          fixAvailableAt,
          currentLaneType: 'FINAL_REPORT',
          nextDeadlineRule: buildNextDeadlineRule(this.readCasePathType(item as any)),
          nextAction: 'Prepare the final CRA report package.',
        },
      });

      if (item.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY) {
        const finalDefinition = buildClockDefinitions(
          this.toReportingSecurityCaseInput(updated),
        ).find((entry) => entry.reportType === ReportArtifactType.FINAL_REPORT);

        await transaction.caseReportingClock.updateMany({
          where: {
            securityCaseId: id,
            clockType: 'FINAL_REPORT',
          },
          data: {
            startsAt: fixAvailableAt,
            dueAt: finalDefinition?.dueAt || null,
            internalTargetAt: finalDefinition?.internalTargetAt || null,
            dueText: finalDefinition?.dueText || null,
            legalBasis: finalDefinition?.legalBasis || null,
            state: finalDefinition?.state || WorkflowState.PENDING,
            laneState: finalDefinition?.state === WorkflowState.ACTIVE ? 'READY' : 'LOCKED',
            editableNow: true,
            detail: finalDefinition?.detail || 'Awaiting final report preparation.',
          },
        });

        await transaction.reportArtifact.updateMany({
          where: {
            securityCaseId: id,
            reportType: ReportArtifactType.FINAL_REPORT,
          },
          data: {
            laneType: 'FINAL_REPORT',
            deadlineAt: finalDefinition?.dueAt || null,
            deadlineText: finalDefinition?.dueText || null,
            status: 'DRAFT',
          },
        });
      }

      return transaction.securityCase.findUniqueOrThrow({
        where: {
          id,
        },
        include: securityCaseInclude,
      });
    });
  }

  async reclassify(
    id: string,
    companyCode: string,
    payload: ReclassifySecurityCaseDto,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.requireTenant(prisma, companyCode);
    const reportable = isCaseReportable(payload.caseType);

    return prisma.$transaction(async (transaction) => {
      const item = await transaction.securityCase.findUnique({
        where: { id },
        include: {
          productLinks: {
            include: {
              productRelease: {
                include: { productFamily: true },
              },
            },
          },
          reportArtifacts: true,
        },
      });

      if (!item) {
        throw new NotFoundException(`Security case ${id} not found`);
      }

      const awarenessAt = item.awarenessAt || new Date();
      const pathType = mapCaseTypeToPathType(payload.caseType);
      const qualificationState = deriveQualificationState(payload.caseType);

      await transaction.securityCase.update({
        where: { id },
        data: {
          caseType: payload.caseType,
          qualificationState,
          reportingPathType: pathType,
          status: reportable ? 'REPORTABLE' : 'TRIAGE_IN_PROGRESS',
          reportabilityStatus: reportable
            ? 'CRA reporting required'
            : 'Assessment in progress',
          awarenessLockedAt: reportable ? (item.awarenessLockedAt || awarenessAt) : item.awarenessLockedAt,
          currentLaneType: reportable ? 'EARLY_WARNING_24H' : null,
          currentOwnerUserId: item.psirtOwnerUserId || item.ownerTeam,
          nextDeadlineRule: buildNextDeadlineRule(pathType),
          reclassifiedFlag: true,
          reclassificationReason:
            this.normalizeOptional(payload.reason) ||
            'Case path was reclassified by PSIRT.',
          nextStatutoryDeadlineText: reportable
            ? '24-hour early warning and 72-hour notification required.'
            : 'Reportability still under assessment.',
          nextAction: reportable
            ? 'Prepare the 24-hour early warning package.'
            : 'Complete PSIRT reportability assessment.',
        },
      });

      await transaction.caseCraDecision.upsert({
        where: {
          securityCaseId: id,
        },
        update: {
          classification: reportable ? pathType : 'Assessment',
          reportable,
          rationale:
            this.normalizeOptional(payload.reason) ||
            'PSIRT reclassified the case path.',
          evidenceBasis:
            this.normalizeOptional(payload.evidenceBasis) || item.awarenessBasis,
          evidence:
            this.normalizeOptional(payload.evidenceBasis) || item.awarenessBasis || 'Not recorded yet',
          qualificationState,
          reportingPathType: pathType,
          reclassifiedFrom: item.reportingPathType || mapCaseTypeToPathType(item.caseType),
          reclassifiedTo: pathType,
          reclassificationReason:
            this.normalizeOptional(payload.reason) ||
            'PSIRT reclassified the case path.',
          decidedByUserId: item.psirtOwnerUserId || item.ownerTeam,
          approvedBy: item.psirtOwnerUserId || item.ownerTeam,
          decidedAt: new Date(),
          awarenessLockedAt: reportable ? item.awarenessLockedAt || awarenessAt : null,
        },
        create: {
          tenantId: tenant.id,
          securityCaseId: id,
          classification: reportable ? pathType : 'Assessment',
          reportable,
          rationale:
            this.normalizeOptional(payload.reason) ||
            'PSIRT reclassified the case path.',
          evidenceBasis:
            this.normalizeOptional(payload.evidenceBasis) || item.awarenessBasis,
          evidence:
            this.normalizeOptional(payload.evidenceBasis) || item.awarenessBasis || 'Not recorded yet',
          qualificationState,
          reportingPathType: pathType,
          reclassifiedFrom: item.reportingPathType || mapCaseTypeToPathType(item.caseType),
          reclassifiedTo: pathType,
          reclassificationReason:
            this.normalizeOptional(payload.reason) ||
            'PSIRT reclassified the case path.',
          decidedByUserId: item.psirtOwnerUserId || item.ownerTeam,
          approvedBy: item.psirtOwnerUserId || item.ownerTeam,
          decidedAt: new Date(),
          awarenessLockedAt: reportable ? item.awarenessLockedAt || awarenessAt : null,
        },
      });

      await transaction.caseDecisionHistory.create({
        data: {
          tenantId: tenant.id,
          securityCaseId: id,
          fromQualificationState: item.qualificationState,
          toQualificationState: qualificationState,
          fromReportingPathType: item.reportingPathType || mapCaseTypeToPathType(item.caseType),
          toReportingPathType: pathType,
          reason:
            this.normalizeOptional(payload.reason) ||
            'PSIRT reclassified the case path.',
          evidenceBasis:
            this.normalizeOptional(payload.evidenceBasis) || item.awarenessBasis,
          decidedByUserId: item.psirtOwnerUserId || item.ownerTeam,
          decidedAt: new Date(),
        },
      });

      // Bootstrap report artifacts if reclassified as reportable and none exist yet
      if (reportable && item.reportArtifacts.length === 0) {
        const productReleases = item.productLinks.map((link) => link.productRelease);
        await this.bootstrapReportWorkflow(
          transaction,
          companyCode,
          tenant.id,
          { ...item, caseKey: item.caseKey } as any,
          productReleases as any,
        );
      } else if (reportable) {
        await this.refreshWorkflowState(
          transaction,
          companyCode,
          tenant.id,
          {
            ...item,
            caseType: payload.caseType,
            reportingPathType: pathType,
            qualificationState,
            currentLaneType: 'EARLY_WARNING_24H',
          },
          item.productLinks.map((link) => link.productRelease) as any,
        );
      }

      return transaction.securityCase.findUniqueOrThrow({
        where: { id },
        include: securityCaseInclude,
      });
    });
  }

  private async bootstrapReportWorkflow(
    transaction: Prisma.TransactionClient,
    companyCode: string,
    tenantId: string,
    securityCase: {
      id: string;
      caseKey: string;
      caseType: CaseType;
      severity: Prisma.SecurityCaseUncheckedCreateInput['severity'];
      status: string;
      reportabilityStatus: string;
      awarenessAt: Date | null;
      awarenessLockedAt: Date | null;
      awarenessBasis: string | null;
      awarenessConfirmedAt: Date | null;
      awarenessConfirmedBy: string | null;
      vulnerabilityId: string | null;
      ownerTeam: string | null;
      discoverySource: string | null;
      mainEstablishmentCountryCode: string | null;
      coordinatingCsirtCode: string | null;
      reportingRoute: string | null;
      exploitabilitySummary: string | null;
      customerImpactSummary: string | null;
      mitigationPlan: string | null;
      workaround: string | null;
      communicationStatus: string | null;
      authorityStatus: string | null;
      evidenceStatus: string | null;
      nextAction: string | null;
      nextDueAt: Date | null;
      fixAvailableAt: Date | null;
      incidentNotificationSubmittedAt: Date | null;
    },
    productReleases: Array<
      Prisma.ProductReleaseGetPayload<{ include: { productFamily: true } }>
    >,
  ) {
    const reportingSecurityCase =
      this.toReportingSecurityCaseInput(securityCase);
    const clockDefinitions = buildClockDefinitions(reportingSecurityCase);

    if (clockDefinitions.length > 0) {
      await transaction.caseReportingClock.createMany({
        data: clockDefinitions.map((clock) => ({
          tenantId,
          securityCaseId: securityCase.id,
          clockType: clock.clockType,
          state: clock.state,
          laneState:
            clock.state === WorkflowState.ACTIVE
              ? 'READY'
              : clock.state === WorkflowState.DONE
                ? 'READ_ONLY'
                : clock.state === WorkflowState.PENDING
                  ? 'LOCKED'
                  : 'NOT_REQUIRED',
          editableNow:
            mapReportArtifactTypeToLaneType(clock.reportType) ===
            'EARLY_WARNING_24H',
          currentPackageId: null,
          sequenceOrder: getLaneSequenceOrder(
            mapReportArtifactTypeToLaneType(clock.reportType),
          ),
          owner: securityCase.ownerTeam || 'PSIRT Manager',
          startsAt: clock.startsAt,
          dueAt: clock.dueAt,
          internalTargetAt: clock.internalTargetAt,
          dueText: clock.dueText,
          legalBasis: clock.legalBasis,
          detail: clock.detail,
        })),
      });
    }

    for (const reportType of [
      ReportArtifactType.EARLY_WARNING_24H,
      ReportArtifactType.NOTIFICATION_72H,
      ReportArtifactType.FINAL_REPORT,
    ]) {
      const reportId = buildReportId(companyCode, securityCase.caseKey, reportType, 1);
      const materialization = buildReportMaterialization({
        artifact: {
          reportId,
          reportType,
          status: 'DRAFT',
        },
        companyCode,
        products: productReleases,
        securityCase: reportingSecurityCase,
      });

      const created = await transaction.reportArtifact.create({
        data: {
          tenantId,
          securityCaseId: securityCase.id,
          reportType,
          laneType: mapReportArtifactTypeToLaneType(reportType),
          packageRole: 'STATUTORY_REPORT',
          packageRevision: 1,
          isCurrentRevision: true,
          reportId,
          reportSequence: 1,
          status: 'DRAFT',
          reportLanguage: 'en',
          reportSchemaVersion: getReportSchemaVersion(),
          templateVersion: getReportTemplateVersion(),
          deadlineAt: materialization.deadlineAt,
          deadlineText: materialization.deadlineText,
          authorityScope: materialization.authorityScope,
          owner: securityCase.ownerTeam || 'PSIRT Manager',
          packageReadiness: materialization.packageReadiness,
          summary: materialization.summary,
          submissionMode: 'MANUAL_SRP',
          draftPayloadJson: materialization.canonicalPayloadJson,
          canonicalPayloadJson: materialization.canonicalPayloadJson,
        },
      });

      await transaction.reportRequiredField.createMany({
        data: materialization.requiredFields.map((field, index) => ({
          tenantId,
          reportArtifactId: created.id,
          label: field.label,
          required: field.required,
          sortOrder: index,
        })),
      });

      await transaction.reportNarrativeBlock.createMany({
        data: materialization.narrativeBlocks.map((block, index) => ({
          tenantId,
          reportArtifactId: created.id,
          title: block.title,
          body: block.body,
          sortOrder: index,
        })),
      });
    }

    const userNoticeReportId = buildReportId(
      companyCode,
      securityCase.caseKey,
      ReportArtifactType.USER_NOTIFICATION_DRAFT,
      1,
    );
    const userNoticeMaterialization = buildReportMaterialization({
      artifact: {
        reportId: userNoticeReportId,
        reportType: ReportArtifactType.USER_NOTIFICATION_DRAFT,
        status: 'DRAFT',
      },
      companyCode,
      products: productReleases,
      securityCase: reportingSecurityCase,
    });
    const userNoticeArtifact = await transaction.reportArtifact.create({
      data: {
        tenantId,
        securityCaseId: securityCase.id,
        reportType: ReportArtifactType.USER_NOTIFICATION_DRAFT,
        laneType: 'USER_NOTICE',
        packageRole: 'USER_NOTICE',
        packageRevision: 1,
        isCurrentRevision: true,
        reportId: userNoticeReportId,
        reportSequence: 1,
        status: 'DRAFT',
        reportLanguage: 'en',
        reportSchemaVersion: getReportSchemaVersion(),
        templateVersion: getReportTemplateVersion(),
        deadlineAt: null,
        deadlineText: 'Parallel user-notice track opens when customer wording is needed.',
        authorityScope: 'Affected users and operators',
        owner:
          securityCase.ownerTeam || 'Product Line Manager',
        packageReadiness: userNoticeMaterialization.packageReadiness,
        summary: userNoticeMaterialization.summary,
        submissionMode: 'MANUAL_SRP',
        draftPayloadJson: userNoticeMaterialization.canonicalPayloadJson,
        canonicalPayloadJson: userNoticeMaterialization.canonicalPayloadJson,
      },
    });
    await transaction.reportRequiredField.createMany({
      data: userNoticeMaterialization.requiredFields.map((field, index) => ({
        tenantId,
        reportArtifactId: userNoticeArtifact.id,
        label: field.label,
        required: field.required,
        sortOrder: index,
      })),
    });
    await transaction.reportNarrativeBlock.createMany({
      data: userNoticeMaterialization.narrativeBlocks.map((block, index) => ({
        tenantId,
        reportArtifactId: userNoticeArtifact.id,
        title: block.title,
        body: block.body,
        sortOrder: index,
      })),
    });
    await transaction.caseUserNotification.upsert({
      where: {
        securityCaseId: securityCase.id,
      },
      update: {
        state: WorkflowState.PENDING,
        noticePackageId: userNoticeArtifact.id,
        approvalState: 'DRAFT',
        publishState: 'DRAFT',
        ownerUserId: securityCase.ownerTeam || 'Product Line Manager',
        owner: securityCase.ownerTeam || 'Product Line Manager',
        target: 'Affected users and operators',
        channel: 'Customer advisory / direct outreach',
        dueText: 'After reportability and customer wording review',
        detail:
          securityCase.communicationStatus ||
          'Prepare customer-facing guidance in parallel with the statutory path.',
      },
      create: {
        tenantId,
        securityCaseId: securityCase.id,
        state: WorkflowState.PENDING,
        noticePackageId: userNoticeArtifact.id,
        approvalState: 'DRAFT',
        publishState: 'DRAFT',
        ownerUserId: securityCase.ownerTeam || 'Product Line Manager',
        owner: securityCase.ownerTeam || 'Product Line Manager',
        target: 'Affected users and operators',
        channel: 'Customer advisory / direct outreach',
        dueText: 'After reportability and customer wording review',
        detail:
          securityCase.communicationStatus ||
          'Prepare customer-facing guidance in parallel with the statutory path.',
      },
    });
  }

  private async requireTenant(
    prisma: Prisma.TransactionClient | Awaited<ReturnType<PrismaService['getTenantClient']>>,
    companyCode: string,
  ) {
    const tenant = await prisma.tenant.findUnique({
      where: {
        companyCode,
      },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant ${companyCode} not found`);
    }

    return tenant;
  }

  private async generateCaseKey(
    transaction: Prisma.TransactionClient,
    tenantId: string,
  ) {
    const latest = await transaction.securityCase.findFirst({
      where: {
        tenantId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        caseKey: true,
      },
    });

    const previous =
      Number(String(latest?.caseKey || '').match(/(\d+)$/)?.[1] || '0') || 0;
    return `CASE-${String(previous + 1).padStart(3, '0')}`;
  }

  private async generateVulnerabilityId(
    transaction: Prisma.TransactionClient,
    tenantId: string,
    companyCode: string,
    caseType: CaseType,
    awarenessAt: Date,
  ) {
    const prefix = [
      this.normalizeToken(companyCode),
      this.mapVulnerabilityCategoryToken(caseType),
      this.formatDateToken(awarenessAt),
    ].join('-');
    const latest = await transaction.securityCase.findFirst({
      where: {
        tenantId,
        vulnerabilityId: {
          startsWith: `${prefix}-`,
        },
      },
      orderBy: {
        vulnerabilityId: 'desc',
      },
      select: {
        vulnerabilityId: true,
      },
    });
    const previous =
      Number(
        String(latest?.vulnerabilityId || '').match(/-(\d+)$/)?.[1] || '0',
      ) || 0;

    return `${prefix}-${String(previous + 1).padStart(3, '0')}`;
  }

  private normalizeOptional(value: unknown) {
    const normalized = String(value || '').trim();
    return normalized || null;
  }

  private async recordBomImpactsForIntake(
    transaction: Prisma.TransactionClient,
    tenantId: string,
    securityCaseId: string,
    payload: {
      linkedSbomId?: string | null;
      linkedHbomId?: string | null;
      sourceReference?: string | null;
    },
  ) {
    const items: Array<{ id: string; kind: 'SBOM' | 'HBOM' }> = compactArray([
      payload.linkedSbomId ? { id: payload.linkedSbomId, kind: 'SBOM' } : null,
      payload.linkedHbomId ? { id: payload.linkedHbomId, kind: 'HBOM' } : null,
    ]);

    for (const item of items) {
      const linkedDocument = await transaction.bomDocument.findFirst({
        where: {
          tenantId,
          documentKind: item.kind,
          OR: [
            { id: item.id },
            { bomNumber: item.id },
            { logicalBomKey: item.id.toUpperCase() },
          ],
        },
        orderBy: [{ isCurrentVersion: 'desc' }, { uploadedAt: 'desc' }, { createdAt: 'desc' }],
      });
      if (!linkedDocument) {
        continue;
      }

      const activeLinks = await transaction.bomDocumentProductLink.findMany({
        where: {
          tenantId,
          bomDocumentId: linkedDocument.id,
          linkageStatus: 'ACTIVE',
        },
        select: {
          productReleaseId: true,
        },
      });
      if (activeLinks.length === 0) {
        continue;
      }

      await transaction.bomFindingImpactSnapshot.createMany({
        data: activeLinks.map((link) => ({
          tenantId,
          bomDocumentId: linkedDocument.id,
          productReleaseId: link.productReleaseId,
          securityCaseId,
          snapshotType: 'CASE_INTAKE',
          sourceReference: payload.sourceReference || item.id,
          snapshotPayload: {
            linkedBomInput: item.id,
            linkedBomKind: item.kind,
          } as Prisma.InputJsonValue,
        })),
      });
    }
  }

  private toReportingSecurityCaseInput(
    securityCase: {
      id: string;
      caseKey: string;
      severity: string;
      status: string;
      reportabilityStatus: string;
      awarenessAt: Date | null;
      awarenessLockedAt: Date | null;
      awarenessBasis: string | null;
      awarenessConfirmedAt: Date | null;
      awarenessConfirmedBy: string | null;
      vulnerabilityId: string | null;
      ownerTeam: string | null;
      caseType: CaseType;
      discoverySource: string | null;
      mainEstablishmentCountryCode: string | null;
      coordinatingCsirtCode: string | null;
      reportingRoute: string | null;
      exploitabilitySummary: string | null;
      customerImpactSummary: string | null;
      mitigationPlan: string | null;
      workaround: string | null;
      communicationStatus: string | null;
      authorityStatus: string | null;
      evidenceStatus: string | null;
      nextAction: string | null;
      nextDueAt: Date | null;
      fixAvailableAt: Date | null;
      incidentNotificationSubmittedAt: Date | null;
      references?: Array<{
        referenceText: string;
        referenceUrl: string | null;
      }>;
    },
  ): SecurityCaseInput {
    return {
      ...securityCase,
      references: Array.isArray(securityCase.references)
        ? securityCase.references.map((reference) => ({
            referenceText: reference.referenceText,
            referenceUrl: reference.referenceUrl,
          }))
        : [],
    };
  }

  private normalizeStringList(values: string[] | undefined) {
    return Array.from(
      new Set(
        (values || [])
          .map((item) => this.normalizeOptional(item))
          .filter((item): item is string => Boolean(item)),
      ),
    );
  }

  private buildCaseReferences(
    references: string[] | undefined,
    legacyReference: string | null,
    vulnerabilityId: string,
  ) {
    return Array.from(
      new Set(
        [...this.normalizeStringList(references), legacyReference]
          .filter((item): item is string => Boolean(item))
          .filter((item) => item !== vulnerabilityId),
      ),
    );
  }

  private mapVulnerabilityCategoryToken(caseType: CaseType) {
    switch (caseType) {
      case CaseType.ACTIVELY_EXPLOITED_VULNERABILITY:
        return 'AEV';
      case CaseType.SEVERE_INCIDENT:
        return 'INC';
      case CaseType.OTHER_VULNERABILITY:
      default:
        return 'VUL';
    }
  }

  private formatDateToken(value: Date) {
    return [
      value.getUTCFullYear(),
      String(value.getUTCMonth() + 1).padStart(2, '0'),
      String(value.getUTCDate()).padStart(2, '0'),
    ].join('');
  }

  private normalizeToken(value: string) {
    return String(value || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'UNKNOWN';
  }

  private defaultAwarenessBasis(reportable: boolean) {
    return reportable
      ? 'PSIRT marked the case reportable and locked CRA awareness.'
      : 'PSIRT intake created; awareness basis still needs analyst justification.';
  }

  private defaultNextAction(reportable: boolean) {
    return reportable
      ? 'Prepare the 24-hour early warning package.'
      : 'Complete PSIRT reportability assessment.';
  }

  private deriveNextDueAt(
    awarenessAt: Date,
    caseType: CaseType,
    severity: CaseSeverity,
  ) {
    const hours = this.resolveNextReviewWindowHours(caseType, severity);
    return new Date(awarenessAt.getTime() + hours * 60 * 60 * 1000);
  }

  private resolveNextReviewWindowHours(
    caseType: CaseType,
    severity: CaseSeverity,
  ) {
    if (
      caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY ||
      caseType === CaseType.SEVERE_INCIDENT ||
      severity === CaseSeverity.CRITICAL
    ) {
      return 24;
    }

    if (severity === CaseSeverity.HIGH) {
      return 72;
    }

    return 24 * 7;
  }

  private normalizePathType(value: string | undefined | null) {
    const normalized = String(value || '').trim().toUpperCase();
    if (
      normalized === 'AEV' ||
      normalized === 'SEVERE_INCIDENT' ||
      normalized === 'NONE'
    ) {
      return normalized as Article14PathType;
    }
    return undefined;
  }

  private normalizeStatusFilter(value: string | undefined | null) {
    const normalized = String(value || '').trim().toUpperCase();
    if (
      normalized === 'ALL' ||
      normalized === 'DUE_24H' ||
      normalized === 'BLOCKED' ||
      normalized === 'USER_NOTICE_OPEN' ||
      normalized === 'ASSESSMENT'
    ) {
      return normalized as Article14StatusFilter;
    }
    return 'ALL' as Article14StatusFilter;
  }

  private normalizeLaneType(value: string | null | undefined) {
    const normalized = String(value || '').trim().toUpperCase();
    if (
      normalized === 'EARLY_WARNING_24H' ||
      normalized === 'NOTIFICATION_72H' ||
      normalized === 'FINAL_REPORT' ||
      normalized === 'USER_NOTICE'
    ) {
      return normalized as Article14LaneType;
    }
    return undefined;
  }

  private inferSeverityFromIntake(payload: CreateCaseIntakeDto) {
    const source = `${payload.intakeSourceType} ${payload.sourceSummary} ${payload.awarenessBasis || ''}`
      .trim()
      .toLowerCase();
    if (
      source.includes('incident') ||
      source.includes('authority') ||
      source.includes('critical')
    ) {
      return CaseSeverity.CRITICAL;
    }
    return CaseSeverity.HIGH;
  }

  private resolveStatutoryNextDueAt(awarenessLockedAt: Date) {
    return new Date(awarenessLockedAt.getTime() + 24 * 60 * 60 * 1000);
  }

  private readCasePathType(item: SecurityCaseRecord): Article14PathType {
    const explicit = this.normalizePathType(item.reportingPathType);
    if (explicit) {
      return explicit;
    }
    return mapCaseTypeToPathType(item.caseType);
  }

  private readQualificationState(
    item: SecurityCaseRecord,
  ): Article14QualificationState {
    const normalized = String(item.qualificationState || '').trim().toUpperCase();
    if (normalized === 'REPORTABLE') {
      return 'REPORTABLE';
    }
    return deriveQualificationState(item.caseType);
  }

  private resolveCurrentLaneType(item: SecurityCaseRecord): Article14LaneType | null {
    const explicit = String(item.currentLaneType || '').trim().toUpperCase();
    if (
      explicit === 'EARLY_WARNING_24H' ||
      explicit === 'NOTIFICATION_72H' ||
      explicit === 'FINAL_REPORT' ||
      explicit === 'USER_NOTICE'
    ) {
      return explicit as Article14LaneType;
    }

    if (this.readQualificationState(item) !== 'REPORTABLE') {
      return null;
    }

    const currentArtifacts = item.reportArtifacts.filter(
      (artifact) => artifact.isCurrentRevision !== false,
    );
    const early = currentArtifacts.find(
      (artifact) =>
        this.resolveArtifactLaneType(artifact) === 'EARLY_WARNING_24H',
    );
    const notification = currentArtifacts.find(
      (artifact) => this.resolveArtifactLaneType(artifact) === 'NOTIFICATION_72H',
    );
    const finalReport = currentArtifacts.find(
      (artifact) => this.resolveArtifactLaneType(artifact) === 'FINAL_REPORT',
    );
    const userNotice = currentArtifacts.find(
      (artifact) => this.resolveArtifactLaneType(artifact) === 'USER_NOTICE',
    );

    if (!this.isSubmittedArtifact(early)) {
      return 'EARLY_WARNING_24H';
    }
    if (!this.isSubmittedArtifact(notification)) {
      return 'NOTIFICATION_72H';
    }
    if (this.isFinalReportArmed(item) && !this.isSubmittedArtifact(finalReport)) {
      return 'FINAL_REPORT';
    }
    if (this.isUserNoticeOpen(item, userNotice)) {
      return 'USER_NOTICE';
    }
    if (this.isSubmittedArtifact(finalReport) && this.isUserNoticeOpen(item, userNotice)) {
      return 'USER_NOTICE';
    }
    return this.isFinalReportArmed(item) ? 'FINAL_REPORT' : 'NOTIFICATION_72H';
  }

  private isFinalReportArmed(item: SecurityCaseRecord) {
    return item.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY
      ? Boolean(item.fixAvailableAt)
      : item.caseType === CaseType.SEVERE_INCIDENT
        ? Boolean(item.incidentNotificationSubmittedAt)
        : false;
  }

  private isUserNoticeOpen(
    item: SecurityCaseRecord,
    userNoticeArtifact?: SecurityCaseRecord['reportArtifacts'][number],
  ) {
    const publishState = String(item.userNotification?.publishState || '')
      .trim()
      .toUpperCase();
    if (publishState === 'PUBLISHED' || publishState === 'NOT_REQUIRED') {
      return false;
    }
    if (userNoticeArtifact && !this.isSubmittedArtifact(userNoticeArtifact)) {
      return true;
    }
    const communication = String(item.communicationStatus || '')
      .trim()
      .toLowerCase();
    return communication
      ? !communication.includes('not started') && !communication.includes('not needed')
      : false;
  }

  private resolveArtifactLaneType(
    artifact: SecurityCaseRecord['reportArtifacts'][number],
  ): Article14LaneType {
    const explicit = String(artifact.laneType || '').trim().toUpperCase();
    if (
      explicit === 'EARLY_WARNING_24H' ||
      explicit === 'NOTIFICATION_72H' ||
      explicit === 'FINAL_REPORT' ||
      explicit === 'USER_NOTICE'
    ) {
      return explicit as Article14LaneType;
    }
    return mapReportArtifactTypeToLaneType(artifact.reportType);
  }

  private isSubmittedArtifact(
    artifact: SecurityCaseRecord['reportArtifacts'][number] | undefined,
  ) {
    if (!artifact) {
      return false;
    }
    return Boolean(artifact.submittedAt) || String(artifact.status).toUpperCase() === 'SUBMITTED';
  }

  private isApprovedArtifact(
    artifact: SecurityCaseRecord['reportArtifacts'][number] | undefined,
  ) {
    if (!artifact) {
      return false;
    }
    return Boolean(artifact.approvedAt) || String(artifact.status).toUpperCase() === 'APPROVED';
  }

  private buildCaseQueueRow(item: SecurityCaseRecord) {
    const pathType = this.readCasePathType(item);
    const qualificationState = this.readQualificationState(item);
    const currentLaneType = this.resolveCurrentLaneType(item);
    const nextDeadlineAt =
      item.nextDueAt?.toISOString() ||
      item.reportingClocks.find((clock) => clock.editableNow)?.dueAt?.toISOString() ||
      item.reportingClocks.find((clock) => clock.state === WorkflowState.ACTIVE)?.dueAt?.toISOString() ||
      null;
    const currentArtifact = currentLaneType
      ? item.reportArtifacts.find(
          (artifact) =>
            artifact.isCurrentRevision !== false &&
            this.resolveArtifactLaneType(artifact) === currentLaneType,
        )
      : undefined;
    const currentOwner =
      item.currentOwnerUserId ||
      item.psirtOwnerUserId ||
      item.ownerTeam ||
      null;
    const productSummary = item.productLinks.length
      ? item.productLinks
          .slice(0, 2)
          .map(
            (link) =>
              `${link.productRelease.model} ${link.productRelease.releaseVersion}`,
          )
          .join(', ')
      : 'Product scope pending';
    const statusLabel = this.buildCaseStatusLabel(
      qualificationState,
      currentLaneType,
      currentArtifact,
      item,
    );
    const badges = compactArray([
      pathType === 'NONE'
        ? 'Assessment'
        : pathType === 'AEV'
          ? 'Actively exploited vulnerability'
          : 'Severe incident',
      item.severity === CaseSeverity.CRITICAL ? 'Critical' : null,
      this.isUserNoticeOpen(item) ? 'User notice open' : null,
      this.countOpenBlockers(item, currentLaneType) > 0 ? 'Blocked' : null,
    ]);

    return {
      caseId: item.id,
      caseKey: item.caseKey,
      vulnerabilityId: item.vulnerabilityId,
      caseTitle:
        item.caseTitle ||
        buildCaseTitle(item.vulnerabilityId, item.caseKey, item.sourceSummary),
      pathType,
      severity: item.severity,
      productSummary,
      currentStep:
        qualificationState === 'ASSESSMENT'
          ? 'Qualification'
          : getLaneLabel(currentLaneType || 'EARLY_WARNING_24H', pathType),
      nextDeadlineAt,
      currentOwner,
      statusLabel,
      badges,
      openBlockerCount: this.countOpenBlockers(item, currentLaneType),
    };
  }

  private buildQueueTotals(rows: ReturnType<SecurityCasesService['buildCaseQueueRow']>[]) {
    const now = Date.now();
    return {
      all: rows.length,
      aev: rows.filter((row) => row.pathType === 'AEV').length,
      severeIncident: rows.filter((row) => row.pathType === 'SEVERE_INCIDENT')
        .length,
      assessment: rows.filter((row) => row.pathType === 'NONE').length,
      due24h: rows.filter((row) => {
        if (!row.nextDeadlineAt) {
          return false;
        }
        const due = new Date(row.nextDeadlineAt).getTime();
        return due >= now && due - now <= 24 * 60 * 60 * 1000;
      }).length,
      blocked: rows.filter((row) => row.openBlockerCount > 0).length,
      userNoticeOpen: rows.filter((row) =>
        row.badges.includes('User notice open'),
      ).length,
    };
  }

  private matchesQueueFilter(
    row: ReturnType<SecurityCasesService['buildCaseQueueRow']>,
    ownerFilter: string | null,
    pathFilter: Article14PathType | undefined,
    search: string | null,
  ) {
    if (ownerFilter) {
      const owner = this.normalizeOptional(row.currentOwner);
      if (owner !== ownerFilter) {
        return false;
      }
    }

    if (pathFilter && row.pathType !== pathFilter) {
      return false;
    }

    if (search) {
      const haystack = [
        row.caseKey,
        row.vulnerabilityId || '',
        row.caseTitle,
        row.productSummary,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search)) {
        return false;
      }
    }

    return true;
  }

  private matchesStatusFilter(
    row: ReturnType<SecurityCasesService['buildCaseQueueRow']>,
    statusFilter: Article14StatusFilter,
  ) {
    if (statusFilter === 'ALL') {
      return true;
    }
    if (statusFilter === 'ASSESSMENT') {
      return row.pathType === 'NONE';
    }
    if (statusFilter === 'BLOCKED') {
      return row.openBlockerCount > 0;
    }
    if (statusFilter === 'USER_NOTICE_OPEN') {
      return row.badges.includes('User notice open');
    }
    if (statusFilter === 'DUE_24H') {
      if (!row.nextDeadlineAt) {
        return false;
      }
      const due = new Date(row.nextDeadlineAt).getTime();
      const diff = due - Date.now();
      return diff >= 0 && diff <= 24 * 60 * 60 * 1000;
    }
    return true;
  }

  private compareQueueRows(
    left: ReturnType<SecurityCasesService['buildCaseQueueRow']>,
    right: ReturnType<SecurityCasesService['buildCaseQueueRow']>,
  ) {
    const leftDue = left.nextDeadlineAt
      ? new Date(left.nextDeadlineAt).getTime()
      : Number.POSITIVE_INFINITY;
    const rightDue = right.nextDeadlineAt
      ? new Date(right.nextDeadlineAt).getTime()
      : Number.POSITIVE_INFINITY;
    if (leftDue !== rightDue) {
      return leftDue - rightDue;
    }
    return left.caseTitle.localeCompare(right.caseTitle);
  }

  private buildCaseStatusLabel(
    qualificationState: Article14QualificationState,
    currentLaneType: Article14LaneType | null,
    currentArtifact:
      | SecurityCaseRecord['reportArtifacts'][number]
      | undefined,
    item: SecurityCaseRecord,
  ) {
    if (qualificationState === 'ASSESSMENT') {
      return 'Assessment in progress';
    }
    if (currentArtifact?.submittedAt) {
      return this.isUserNoticeOpen(item)
        ? 'Submitted, user notice still open'
        : 'Submitted';
    }
    if (currentArtifact && this.isApprovedArtifact(currentArtifact)) {
      return 'Ready for compliance filing';
    }
    if (currentLaneType === 'FINAL_REPORT' && !this.isFinalReportArmed(item)) {
      return 'Waiting for final trigger';
    }
    return `Needs action on ${getLaneLabel(
      currentLaneType || 'EARLY_WARNING_24H',
      this.readCasePathType(item),
    )}`;
  }

  private countOpenBlockers(
    item: SecurityCaseRecord,
    currentLaneType: Article14LaneType | null,
  ) {
    let count = 0;
    if (this.readQualificationState(item) === 'ASSESSMENT') {
      count += 1;
    }
    if (currentLaneType === 'FINAL_REPORT' && !this.isFinalReportArmed(item)) {
      count += 1;
    }
    if (!item.productLinks.length) {
      count += 1;
    }
    return count;
  }

  private buildCaseCard(item: SecurityCaseRecord) {
    const pathType = this.readCasePathType(item);
    const qualificationState = this.readQualificationState(item);
    const currentLaneType = this.resolveCurrentLaneType(item);
    const rail = this.buildCaseRail(item, pathType, currentLaneType);
    const selectedLane = currentLaneType
      ? this.buildSelectedLane(item, currentLaneType, pathType)
      : null;
    const currentArtifact = currentLaneType
      ? item.reportArtifacts.find(
          (artifact) =>
            artifact.isCurrentRevision !== false &&
            this.resolveArtifactLaneType(artifact) === currentLaneType,
        )
      : undefined;
    const latestSubmission = item.submissionLogs[0];
    const openBlockers = this.countOpenBlockers(item, currentLaneType);
    const currentOwner =
      item.currentOwnerUserId ||
      item.psirtOwnerUserId ||
      item.ownerTeam ||
      null;

    return {
      case: {
        caseId: item.id,
        caseKey: item.caseKey,
        vulnerabilityId: item.vulnerabilityId,
        caseTitle:
          item.caseTitle ||
          buildCaseTitle(item.vulnerabilityId, item.caseKey, item.sourceSummary),
        caseSummary:
          item.caseSummary ||
          item.sourceSummary ||
          item.awarenessBasis ||
          'No case summary recorded yet.',
        pathType,
        qualificationState,
        severity: item.severity,
        fixAvailableAt: item.fixAvailableAt?.toISOString() || null,
        currentOwner,
        productSummary: item.productLinks.length
          ? item.productLinks
              .map(
                (link) =>
                  `${link.productRelease.model} ${link.productRelease.releaseVersion}`,
              )
              .join(', ')
          : 'Product scope pending',
        nextDeadlineAt: item.nextDueAt?.toISOString() || null,
        statusLabel: this.buildCaseStatusLabel(
          qualificationState,
          currentLaneType,
          currentArtifact,
          item,
        ),
      },
      qualification: {
        intakeSourceType: item.intakeSourceType || item.discoverySource,
        intakeReceivedAt: item.intakeReceivedAt?.toISOString() || null,
        awarenessAt: item.awarenessAt?.toISOString() || null,
        awarenessLockedAt: item.awarenessLockedAt?.toISOString() || null,
        rationale: item.craDecision?.rationale || item.caseSummary || null,
        evidenceBasis:
          item.craDecision?.evidenceBasis ||
          item.craDecision?.evidence ||
          item.awarenessBasis ||
          null,
      },
      scoreCard: {
        pathType,
        qualificationState,
        currentStep:
          qualificationState === 'ASSESSMENT'
            ? 'Qualification'
            : getLaneLabel(currentLaneType || 'EARLY_WARNING_24H', pathType),
        currentOwner,
        nextDeadlineAt: item.nextDueAt?.toISOString() || null,
        nextDeadlineRule:
          item.nextDeadlineRule || buildNextDeadlineRule(pathType),
        blockers: compactArray([
          qualificationState === 'ASSESSMENT'
            ? 'PSIRT still needs to confirm the legal path.'
            : null,
          !item.productLinks.length
            ? 'Affected product scope is still missing.'
            : null,
          currentLaneType === 'FINAL_REPORT' && !this.isFinalReportArmed(item)
            ? 'Final report is still waiting for its legal trigger.'
            : null,
        ]),
        availablePackages: item.reportArtifacts
          .filter((artifact) => artifact.isCurrentRevision !== false)
          .map((artifact) => ({
            packageId: artifact.id,
            laneType: this.resolveArtifactLaneType(artifact),
            reportId: artifact.reportId,
            status: artifact.status,
            revision: artifact.packageRevision,
          })),
        openBlockerCount: openBlockers,
      },
      rail,
      selectedLane,
      packagePanel: currentArtifact
        ? this.buildPackagePanel(currentArtifact, item, pathType)
        : null,
      userNotice: this.buildUserNoticeSummary(item),
      receiptSummary: latestSubmission
        ? {
            status: latestSubmission.status,
            submittedAt: latestSubmission.submittedAt?.toISOString() || null,
            receiptId: latestSubmission.receiptId,
            platformReference: latestSubmission.platformReference,
            destination: latestSubmission.destination,
          }
        : null,
      helpContext: this.buildHelpContext(pathType),
    };
  }

  private buildCaseRail(
    item: SecurityCaseRecord,
    pathType: Article14PathType,
    currentLaneType: Article14LaneType | null,
  ) {
    if (pathType === 'NONE') {
      return {
        lanes: [],
      };
    }

    const laneTypes: Article14LaneType[] = [
      'EARLY_WARNING_24H',
      'NOTIFICATION_72H',
      'FINAL_REPORT',
      'USER_NOTICE',
    ];
    const currentIndex = currentLaneType
      ? laneTypes.indexOf(currentLaneType)
      : -1;

    return {
      lanes: laneTypes.map((laneType, index) => {
        const artifact = item.reportArtifacts.find(
          (entry) =>
            entry.isCurrentRevision !== false &&
            this.resolveArtifactLaneType(entry) === laneType,
        );
        const completed = laneType === 'USER_NOTICE'
          ? String(item.userNotification?.publishState || '').toUpperCase() ===
            'PUBLISHED'
          : this.isSubmittedArtifact(artifact);
        const locked =
          laneType === 'FINAL_REPORT'
            ? !this.isFinalReportArmed(item) && !completed
            : currentIndex >= 0
              ? index > currentIndex
              : index > 0;
        const state = completed
          ? 'READ_ONLY'
          : currentLaneType === laneType
            ? 'CURRENT'
            : locked
              ? 'LOCKED'
              : 'READY';
        return {
          laneType,
          label: getLaneLabel(laneType, pathType),
          state,
          dueAt:
            laneType === 'USER_NOTICE'
              ? item.userNotification?.dueAt?.toISOString() || null
              : artifact?.deadlineAt?.toISOString() || null,
          owner:
            laneType === 'USER_NOTICE'
              ? item.userNotification?.ownerUserId ||
                item.productOwnerUserId ||
                item.ownerTeam
              : artifact?.owner || item.currentOwnerUserId || item.ownerTeam,
          packageId: artifact?.id || null,
          packageStatus: artifact?.status || null,
        };
      }),
    };
  }

  private buildSelectedLane(
    item: SecurityCaseRecord,
    laneType: Article14LaneType,
    pathType: Article14PathType,
  ) {
    const artifact = item.reportArtifacts.find(
      (entry) =>
        entry.isCurrentRevision !== false &&
        this.resolveArtifactLaneType(entry) === laneType,
    );
    const draft = item.laneDraftStates.find((entry) => entry.laneType === laneType);
    return {
      laneType,
      label: getLaneLabel(laneType, pathType),
      editable: laneType === this.resolveCurrentLaneType(item),
      draft: (draft?.draftJson || {}) as Record<string, unknown>,
      packageId: artifact?.id || null,
      packageRevision: artifact?.packageRevision || null,
      packageStatus: artifact?.status || null,
      dueAt:
        laneType === 'USER_NOTICE'
          ? item.userNotification?.dueAt?.toISOString() || null
          : artifact?.deadlineAt?.toISOString() || null,
      requiredFields:
        artifact?.requiredFields.map((field) => ({
          label: field.label,
          required: field.required,
        })) || [],
    };
  }

  private buildPackagePanel(
    artifact: SecurityCaseRecord['reportArtifacts'][number],
    item: SecurityCaseRecord,
    pathType: Article14PathType,
  ) {
    const laneType = this.resolveArtifactLaneType(artifact);
    return {
      packageId: artifact.id,
      packageRevision: artifact.packageRevision,
      laneType,
      label: getLaneLabel(laneType, pathType),
      reportId: artifact.reportId,
      status: artifact.status,
      packageReadiness: artifact.packageReadiness,
      approvedAt: artifact.approvedAt?.toISOString() || null,
      submittedAt: artifact.submittedAt?.toISOString() || null,
      owner: artifact.owner || item.currentOwnerUserId || item.ownerTeam,
      downloads: {
        jsonReady: true,
        wordReady: true,
      },
    };
  }

  private buildUserNoticeSummary(item: SecurityCaseRecord) {
    const artifact = item.reportArtifacts.find(
      (entry) =>
        entry.isCurrentRevision !== false &&
        this.resolveArtifactLaneType(entry) === 'USER_NOTICE',
    );
    return {
      state:
        item.userNotification?.publishState ||
        item.userNotification?.approvalState ||
        item.communicationStatus ||
        'DRAFT',
      owner:
        item.userNotification?.ownerUserId ||
        item.productOwnerUserId ||
        item.ownerTeam ||
        null,
      detail:
        item.userNotification?.detail ||
        item.communicationStatus ||
        'Customer wording has not been staged yet.',
      packageId: artifact?.id || null,
      packageStatus: artifact?.status || null,
    };
  }

  private buildHelpContext(pathType: Article14PathType) {
    if (pathType === 'AEV') {
      return {
        title: 'Actively Exploited Vulnerability',
        color: 'orange',
        summary:
          'Use this path when there is reliable evidence of malicious exploitation. The flow is 24h early warning, 72h vulnerability notification, and final report 14 days after corrective or mitigating measures are available.',
      };
    }

    if (pathType === 'SEVERE_INCIDENT') {
      return {
        title: 'Severe Incident',
        color: 'red',
        summary:
          'Use this path when the incident severely impacts product security. The flow is 24h early warning, 72h incident notification, and final report 1 month after the 72h incident notification.',
      };
    }

    return {
      title: 'Assessment',
      color: 'grey',
      summary:
        'This intake is still under PSIRT qualification. No mandatory CRA Article 14 lane is active until the legal path is confirmed.',
    };
  }

  private async refreshWorkflowState(
    transaction: Prisma.TransactionClient,
    companyCode: string,
    tenantId: string,
    securityCase: Parameters<SecurityCasesService['bootstrapReportWorkflow']>[3] & {
      reportingPathType?: string | null;
      qualificationState?: string | null;
      currentLaneType?: string | null;
    },
    productReleases: Array<
      Prisma.ProductReleaseGetPayload<{ include: { productFamily: true } }>
    >,
  ) {
    const reportingSecurityCase = this.toReportingSecurityCaseInput(securityCase);
    const clockDefinitions = buildClockDefinitions(reportingSecurityCase);
    const currentLaneType =
      this.normalizeLaneType(securityCase.currentLaneType) || 'EARLY_WARNING_24H';

    for (const clock of clockDefinitions) {
      const existingClock = await transaction.caseReportingClock.findFirst({
        where: {
          securityCaseId: securityCase.id,
          clockType: clock.clockType,
        },
        select: { id: true },
      });
      const clockData = {
        state: clock.state,
        laneState:
          clock.state === WorkflowState.ACTIVE
            ? 'READY'
            : clock.state === WorkflowState.DONE
              ? 'READ_ONLY'
              : clock.state === WorkflowState.PENDING
                ? 'LOCKED'
                : 'NOT_REQUIRED',
        editableNow:
          currentLaneType === mapReportArtifactTypeToLaneType(clock.reportType),
        currentPackageId: null,
        sequenceOrder: getLaneSequenceOrder(
          mapReportArtifactTypeToLaneType(clock.reportType),
        ),
        owner: securityCase.ownerTeam || 'PSIRT Manager',
        startsAt: clock.startsAt,
        dueAt: clock.dueAt,
        internalTargetAt: clock.internalTargetAt,
        dueText: clock.dueText,
        legalBasis: clock.legalBasis,
        detail: clock.detail,
      };
      if (existingClock) {
        await transaction.caseReportingClock.update({
          where: {
            id: existingClock.id,
          },
          data: clockData,
        });
      } else {
        await transaction.caseReportingClock.create({
          data: {
            tenantId,
            securityCaseId: securityCase.id,
            clockType: clock.clockType,
            ...clockData,
          },
        });
      }
    }

    const existingArtifacts = await transaction.reportArtifact.findMany({
      where: {
        securityCaseId: securityCase.id,
        isCurrentRevision: true,
      },
    });

    for (const reportType of [
      ReportArtifactType.EARLY_WARNING_24H,
      ReportArtifactType.NOTIFICATION_72H,
      ReportArtifactType.FINAL_REPORT,
    ]) {
      const laneType = mapReportArtifactTypeToLaneType(reportType);
      const existingArtifact = existingArtifacts.find(
        (artifact) => this.resolveArtifactLaneType(artifact as any) === laneType,
      );
      const materialization = buildReportMaterialization({
        artifact: {
          reportId:
            existingArtifact?.reportId ||
            buildReportId(companyCode, securityCase.caseKey, reportType, 1),
          reportType,
          status: existingArtifact?.status || 'DRAFT',
          reportLanguage: existingArtifact?.reportLanguage,
          reportSchemaVersion: existingArtifact?.reportSchemaVersion,
          templateVersion: existingArtifact?.templateVersion,
        },
        companyCode,
        products: productReleases,
        securityCase: reportingSecurityCase,
      });

      if (existingArtifact) {
        await transaction.reportArtifact.update({
          where: {
            id: existingArtifact.id,
          },
          data: {
            laneType,
            owner: securityCase.ownerTeam || existingArtifact.owner,
            deadlineAt: materialization.deadlineAt,
            deadlineText: materialization.deadlineText,
            authorityScope: materialization.authorityScope,
            packageReadiness: materialization.packageReadiness,
            summary: materialization.summary,
            canonicalPayloadJson: materialization.canonicalPayloadJson,
            draftPayloadJson:
              existingArtifact.draftPayloadJson ||
              materialization.canonicalPayloadJson,
          },
        });
      }
    }
  }

  private parseDate(value: string | undefined) {
    if (!value) {
      return null;
    }

    const next = new Date(value);
    if (Number.isNaN(next.getTime())) {
      throw new BadRequestException(`Invalid date value: ${value}`);
    }

    return next;
  }

  private parseRequiredDate(value: string | undefined, fieldName: string) {
    const next = this.parseDate(value);
    if (!next) {
      throw new BadRequestException(`${fieldName} is required`);
    }
    return next;
  }
}

function compactArray<T>(values: Array<T | null | undefined | false>) {
  return values.filter((value): value is T => Boolean(value));
}
