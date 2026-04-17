import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CaseType,
  Prisma,
  ReportArtifactType,
  ReportExportFormat,
  ReportExportJobStatus,
  ReportExportStorageKind,
  ReportSubmissionMode,
  WorkflowState,
} from '@os/prisma-tools/tenant';
import { createHash } from 'crypto';
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { CraTeamService } from '../cra-team/cra-team.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  getLaneLabel,
  mapCaseTypeToPathType,
  mapLaneTypeToReportArtifactType,
  mapReportArtifactTypeToLaneType,
  type Article14LaneType,
} from '../article14/article14.types';
import { SubmitReportArtifactDto } from './dto/submit-report-artifact.dto';
import { ApproveReportArtifactDto } from './dto/approve-report-artifact.dto';
import { GenerateLanePackageDto } from './dto/generate-lane-package.dto';
import { SaveLaneDraftDto } from './dto/save-lane-draft.dto';
import {
  buildClockDefinitions,
  buildExportFileName,
  buildReportId,
  buildReportMaterialization,
  getReportSchemaVersion,
  getReportTemplateVersion,
} from './reporting-template';

const reportArtifactInclude = {
  securityCase: {
    include: {
      references: true,
      craDecision: true,
      userNotification: true,
      laneDraftStates: true,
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
  },
  requiredFields: {
    orderBy: [{ sortOrder: 'asc' }],
  },
  narrativeBlocks: {
    orderBy: [{ sortOrder: 'asc' }],
  },
  submissionLogs: {
    orderBy: [{ submittedAt: 'desc' }],
  },
} satisfies Prisma.ReportArtifactInclude;

type ReportArtifactRecord = Prisma.ReportArtifactGetPayload<{
  include: typeof reportArtifactInclude;
}>;

@Injectable()
export class ReportingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly craTeamService: CraTeamService,
  ) {}

  async list(companyCode: string, caseId?: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.requireTenant(prisma, companyCode);
    const items = await prisma.reportArtifact.findMany({
      where: {
        tenantId: tenant.id,
        ...(caseId ? { securityCaseId: caseId } : {}),
      },
      include: reportArtifactInclude,
      orderBy: [{ createdAt: 'asc' }],
    });

    return Promise.all(
      items.map((item) => this.materializeArtifact(prisma, companyCode, item)),
    );
  }

  async findOne(companyCode: string, id: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    await this.requireTenant(prisma, companyCode);

    const item = await prisma.reportArtifact.findUnique({
      where: {
        id,
      },
      include: reportArtifactInclude,
    });

    if (!item) {
      throw new NotFoundException(`Report artifact ${id} not found`);
    }

    return this.materializeArtifact(prisma, companyCode, item);
  }

  async getLaneDetail(
    companyCode: string,
    caseId: string,
    laneTypeInput: string,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    await this.requireTenant(prisma, companyCode);
    const laneType = this.normalizeLaneType(laneTypeInput);
    const securityCase = await prisma.securityCase.findUnique({
      where: {
        id: caseId,
      },
      include: {
        references: true,
        craDecision: true,
        userNotification: true,
        laneDraftStates: true,
        productLinks: {
          include: {
            productRelease: {
              include: {
                productFamily: true,
              },
            },
          },
        },
        reportArtifacts: {
          where: {
            laneType,
            isCurrentRevision: true,
          },
          include: reportArtifactInclude,
          orderBy: [{ packageRevision: 'desc' }, { createdAt: 'desc' }],
        },
      },
    });

    if (!securityCase) {
      throw new NotFoundException(`Security case ${caseId} not found`);
    }

    const artifact = securityCase.reportArtifacts[0]
      ? await this.materializeArtifact(prisma, companyCode, securityCase.reportArtifacts[0] as ReportArtifactRecord)
      : null;
    const draft = securityCase.laneDraftStates.find(
      (item) => item.laneType === laneType,
    );

    return this.buildLaneDetailResponse(securityCase as any, laneType, artifact, draft?.draftJson as Record<string, unknown> | undefined);
  }

  async saveLaneDraft(
    companyCode: string,
    caseId: string,
    laneTypeInput: string,
    payload: SaveLaneDraftDto,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.requireTenant(prisma, companyCode);
    const laneType = this.normalizeLaneType(laneTypeInput);

    await prisma.$transaction(async (transaction) => {
      const securityCase = await transaction.securityCase.findUnique({
        where: {
          id: caseId,
        },
      });

      if (!securityCase) {
        throw new NotFoundException(`Security case ${caseId} not found`);
      }

      const updatedByUserId =
        (await this.craTeamService.resolveActiveMemberEmail(
          companyCode,
          this.readDraftOwner(payload.fields),
        )) ||
        securityCase.currentOwnerUserId ||
        securityCase.ownerTeam;
      const securityCasePatch = this.extractSecurityCasePatchFromLaneFields(
        laneType,
        payload.fields,
      );

      if (Object.keys(securityCasePatch).length > 0) {
        await transaction.securityCase.update({
          where: {
            id: caseId,
          },
          data: securityCasePatch,
        });
      }

      await transaction.laneDraftState.upsert({
        where: {
          tenantId_securityCaseId_laneType: {
            tenantId: tenant.id,
            securityCaseId: caseId,
            laneType,
          },
        },
        update: {
          draftJson: payload.fields as Prisma.InputJsonValue,
          updatedByUserId,
        },
        create: {
          tenantId: tenant.id,
          securityCaseId: caseId,
          laneType,
          draftJson: payload.fields as Prisma.InputJsonValue,
          updatedByUserId,
        },
      });

      if (laneType === 'USER_NOTICE') {
        await transaction.caseUserNotification.upsert({
          where: {
            securityCaseId: caseId,
          },
          update: {
            state: WorkflowState.ACTIVE,
            approvalState: 'DRAFT',
            ownerUserId:
              this.normalizeOptional(String(payload.fields.noticeOwnerUserId || '')) ||
              securityCase.productOwnerUserId ||
              securityCase.ownerTeam,
            detail:
              this.normalizeOptional(String(payload.fields.noticeSummary || '')) ||
              securityCase.communicationStatus ||
              'Customer wording draft updated.',
          },
          create: {
            tenantId: tenant.id,
            securityCaseId: caseId,
            state: WorkflowState.ACTIVE,
            approvalState: 'DRAFT',
            publishState: 'DRAFT',
            ownerUserId:
              this.normalizeOptional(String(payload.fields.noticeOwnerUserId || '')) ||
              securityCase.productOwnerUserId ||
              securityCase.ownerTeam,
            owner:
              securityCase.productOwnerUserId ||
              securityCase.ownerTeam ||
              'Product Line Manager',
            target: 'Affected users and operators',
            channel: 'Customer advisory / direct outreach',
            detail:
              this.normalizeOptional(String(payload.fields.noticeSummary || '')) ||
              'Customer wording draft updated.',
          },
        });
      }
    });

    return this.getLaneDetail(companyCode, caseId, laneType);
  }

  async generateLanePackage(
    companyCode: string,
    caseId: string,
    laneTypeInput: string,
    payload: GenerateLanePackageDto,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await this.requireTenant(prisma, companyCode);
    const laneType = this.normalizeLaneType(laneTypeInput);

    return prisma.$transaction(async (transaction) => {
      const securityCase = await transaction.securityCase.findUnique({
        where: {
          id: caseId,
        },
        include: {
          references: true,
          craDecision: true,
          userNotification: true,
          laneDraftStates: true,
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

      if (!securityCase) {
        throw new NotFoundException(`Security case ${caseId} not found`);
      }

      let artifact = await transaction.reportArtifact.findFirst({
        where: {
          tenantId: tenant.id,
          securityCaseId: caseId,
          laneType,
          isCurrentRevision: true,
        },
        include: reportArtifactInclude,
        orderBy: [{ packageRevision: 'desc' }, { createdAt: 'desc' }],
      });

      if (
        artifact &&
        (payload.forceNewRevision ||
          artifact.submittedSnapshotLocked ||
          artifact.submittedAt ||
          artifact.status === 'SUBMITTED')
      ) {
        await transaction.reportArtifact.update({
          where: { id: artifact.id },
          data: {
            isCurrentRevision: false,
          },
        });
        artifact = await this.createLaneArtifact(
          transaction,
          companyCode,
          tenant.id,
          securityCase as any,
          laneType,
          artifact.packageRevision + 1,
          artifact.id,
        );
      } else if (!artifact) {
        artifact = await this.createLaneArtifact(
          transaction,
          companyCode,
          tenant.id,
          securityCase as any,
          laneType,
          1,
          null,
        );
      }

      const materialized = await this.materializeArtifact(
        transaction,
        companyCode,
        artifact,
      );

      if (laneType === 'USER_NOTICE') {
        await transaction.caseUserNotification.updateMany({
          where: {
            securityCaseId: caseId,
          },
          data: {
            noticePackageId: materialized.id,
            approvalState: 'DRAFT',
            publishState: 'DRAFT',
          },
        });
      } else {
        await transaction.caseReportingClock.updateMany({
          where: {
            securityCaseId: caseId,
            clockType: laneType === 'EARLY_WARNING_24H'
              ? 'EARLY_WARNING_24H'
              : laneType === 'NOTIFICATION_72H'
                ? 'NOTIFICATION_72H'
                : 'FINAL_REPORT',
          },
          data: {
            currentPackageId: materialized.id,
          },
        });
      }

      return {
        packageId: materialized.id,
        packageRevision: materialized.packageRevision,
        laneType,
        packageStatus: materialized.status,
        downloads: {
          jsonReady: true,
          wordReady: true,
        },
      };
    });
  }

  async approveLanePackage(
    companyCode: string,
    caseId: string,
    laneTypeInput: string,
    payload: ApproveReportArtifactDto,
  ) {
    const laneType = this.normalizeLaneType(laneTypeInput);
    const artifactId = await this.resolveLanePackageId(
      companyCode,
      caseId,
      laneType,
      payload.packageId,
    );

    if (laneType === 'USER_NOTICE') {
      const prisma = await this.prisma.getTenantClient(companyCode);
      await this.requireTenant(prisma, companyCode);

      return prisma.$transaction(async (transaction) => {
        const artifact = await transaction.reportArtifact.findUnique({
          where: { id: artifactId },
          include: reportArtifactInclude,
        });
        if (!artifact) {
          throw new NotFoundException(`Report artifact ${artifactId} not found`);
        }
        const owner =
          (await this.craTeamService.resolveActiveMemberEmail(
            companyCode,
            this.normalizeOptional(payload.ownerUserId || payload.owner),
          )) || artifact.owner;
        const approvedAt = new Date();
        await transaction.reportArtifact.update({
          where: { id: artifactId },
          data: {
            status: 'APPROVED',
            packageReadiness: 'Ready for publication',
            approvedAt,
            approvedByUserId: owner,
            approvalNote: this.normalizeOptional(payload.approvalNote),
            owner,
          },
        });
        await transaction.caseUserNotification.updateMany({
          where: { securityCaseId: caseId },
          data: {
            approvalState: 'APPROVED',
            approvedBy: owner,
          },
        });
        return transaction.reportArtifact.findUniqueOrThrow({
          where: { id: artifactId },
          include: reportArtifactInclude,
        });
      });
    }

    return this.approve(companyCode, artifactId, payload);
  }

  async submitLanePackage(
    companyCode: string,
    caseId: string,
    laneTypeInput: string,
    payload: SubmitReportArtifactDto,
  ) {
    const laneType = this.normalizeLaneType(laneTypeInput);
    const artifactId = await this.resolveLanePackageId(
      companyCode,
      caseId,
      laneType,
      payload.packageId,
    );

    if (laneType === 'USER_NOTICE') {
      const prisma = await this.prisma.getTenantClient(companyCode);
      await this.requireTenant(prisma, companyCode);
      return prisma.$transaction(async (transaction) => {
        const artifact = await transaction.reportArtifact.findUnique({
          where: { id: artifactId },
          include: reportArtifactInclude,
        });
        if (!artifact) {
          throw new NotFoundException(`Report artifact ${artifactId} not found`);
        }
        const submittedAt = new Date();
        const owner =
          (await this.craTeamService.resolveActiveMemberEmail(
            companyCode,
            this.normalizeOptional(payload.ownerUserId || payload.owner),
          )) || artifact.owner;
        await transaction.reportArtifact.update({
          where: { id: artifactId },
          data: {
            status: 'SUBMITTED',
            packageReadiness: 'Published',
            submittedAt,
            submittedSnapshotLocked: true,
            owner,
          },
        });
        await transaction.caseUserNotification.updateMany({
          where: { securityCaseId: caseId },
          data: {
            state: WorkflowState.DONE,
            publishState: 'PUBLISHED',
            publishedAt: submittedAt,
            publishedByUserId: owner,
          },
        });
        await transaction.userNoticeDeliveryLog.create({
          data: {
            tenantId: artifact.tenantId,
            securityCaseId: caseId,
            reportArtifactId: artifactId,
            deliveryChannel:
              this.normalizeOptional(payload.destination) ||
              'Customer advisory / direct outreach',
            deliveryTarget: 'Affected users and operators',
            publishedAt: submittedAt,
            publishedByUserId: owner,
            status: 'PUBLISHED',
            notes: this.normalizeOptional(payload.notes),
          },
        });
        return transaction.reportArtifact.findUniqueOrThrow({
          where: { id: artifactId },
          include: reportArtifactInclude,
        });
      });
    }

    return this.submit(companyCode, artifactId, payload);
  }

  async submit(companyCode: string, id: string, payload: SubmitReportArtifactDto) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    await this.requireTenant(prisma, companyCode);

    return prisma.$transaction(async (transaction) => {
      const current = await transaction.reportArtifact.findUnique({
        where: {
          id,
        },
        include: reportArtifactInclude,
      });

      if (!current) {
        throw new NotFoundException(`Report artifact ${id} not found`);
      }

      const artifact = await this.materializeArtifact(
        transaction,
        companyCode,
        current,
      );

      if (!artifact.canonicalPayloadJson) {
        throw new BadRequestException(
          'The report payload is not ready for submission yet.',
        );
      }

      if (
        artifact.reportType === ReportArtifactType.FINAL_REPORT &&
        artifact.securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY &&
        !artifact.securityCase.fixAvailableAt
      ) {
        throw new BadRequestException(
          'A final report for an actively exploited vulnerability needs fixAvailableAt before submission.',
        );
      }

      const submittedAt = new Date();
      const owner =
        (await this.craTeamService.resolveActiveMemberEmail(
          companyCode,
          this.normalizeOptional(payload.owner),
        )) ||
        artifact.owner;
      const destination =
        this.normalizeOptional(payload.destination) ||
        'CRA Single Reporting Platform';
      const submissionMode =
        payload.submissionMode || ReportSubmissionMode.MANUAL_SRP;
      const platformReference = this.normalizeOptional(payload.platformReference);
      const receiptId = this.normalizeOptional(payload.receiptId);
      const receiptUrl = this.normalizeOptional(payload.receiptUrl);
      const responseSummary = this.normalizeOptional(payload.responseSummary);
      const canonicalPayload = artifact.canonicalPayloadJson as Record<
        string,
        unknown
      >;
      const receiptHash = createHash('sha256')
        .update(JSON.stringify(canonicalPayload))
        .digest('hex');

      const updatedArtifact = await transaction.reportArtifact.update({
        where: {
          id,
        },
        data: {
          status: 'SUBMITTED',
          packageReadiness: 'Submitted',
          submittedAt,
          submittedSnapshotLocked: true,
          summary: artifact.summary,
          submissionMode,
          externalSubmissionReference: platformReference,
          receiptUrl,
          canonicalPayloadJson: canonicalPayload as Prisma.InputJsonValue,
        },
      });

      await transaction.submissionLog.create({
        data: {
          tenantId: artifact.tenantId,
          securityCaseId: artifact.securityCaseId,
          reportArtifactId: artifact.id,
          artefactType: artifact.reportType,
          laneType:
            artifact.laneType || mapReportArtifactTypeToLaneType(artifact.reportType),
          packageRevision: artifact.packageRevision,
          recordedByUserId: owner,
          destination,
          submissionChannel: submissionMode,
          targetEndpoint: 'CRA_SRP',
          submittedAt,
          submittedText:
            this.normalizeOptional(payload.submittedText) ||
            `Submitted manually through the CRA Single Reporting Platform for ${artifact.reportId}.`,
          receiptId,
          platformReference,
          receiptHash,
          status: 'SUBMITTED',
          owner,
          responseSummary,
          notes: this.normalizeOptional(payload.notes),
        },
      });

      await this.completeMatchingClock(
        transaction,
        artifact.securityCaseId,
        artifact.reportType,
        submittedAt,
      );

      if (
        artifact.reportType === ReportArtifactType.NOTIFICATION_72H &&
        artifact.securityCase.caseType === CaseType.SEVERE_INCIDENT
      ) {
        await this.armSevereIncidentFinalReport(
          transaction,
          companyCode,
          artifact.securityCaseId,
          submittedAt,
        );
      }

      if (artifact.reportType === ReportArtifactType.EARLY_WARNING_24H) {
        await transaction.securityCase.update({
          where: {
            id: artifact.securityCaseId,
          },
          data: {
            authorityStatus: '24h early warning submitted',
            status: 'EARLY_WARNING_SUBMITTED',
            currentLaneType: 'NOTIFICATION_72H',
          },
        });
      } else if (artifact.reportType === ReportArtifactType.NOTIFICATION_72H) {
        await transaction.securityCase.update({
          where: {
            id: artifact.securityCaseId,
          },
          data: {
            authorityStatus: '72h notification submitted',
            status: 'NOTIFICATION_SUBMITTED',
            currentLaneType:
              artifact.securityCase.caseType === CaseType.SEVERE_INCIDENT
                ? 'FINAL_REPORT'
                : 'NOTIFICATION_72H',
          },
        });
      } else if (artifact.reportType === ReportArtifactType.FINAL_REPORT) {
        await transaction.securityCase.update({
          where: {
            id: artifact.securityCaseId,
          },
          data: {
            authorityStatus: 'Final report submitted',
            status: 'FINAL_REPORT_SUBMITTED',
            currentLaneType: 'USER_NOTICE',
          },
        });
      }

      return transaction.reportArtifact.findUniqueOrThrow({
        where: {
          id: updatedArtifact.id,
        },
        include: reportArtifactInclude,
      });
    });
  }

  async approve(
    companyCode: string,
    id: string,
    payload: ApproveReportArtifactDto,
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    await this.requireTenant(prisma, companyCode);

    return prisma.$transaction(async (transaction) => {
      const current = await transaction.reportArtifact.findUnique({
        where: {
          id,
        },
        include: reportArtifactInclude,
      });

      if (!current) {
        throw new NotFoundException(`Report artifact ${id} not found`);
      }

      if (current.reportType === ReportArtifactType.USER_NOTIFICATION_DRAFT) {
        throw new BadRequestException(
          'User-notification drafts do not use the PSIRT approval flow.',
        );
      }

      if (current.submittedAt || current.status === 'SUBMITTED') {
        throw new BadRequestException(
          'A submitted report cannot be re-approved in the PSIRT workflow.',
        );
      }

      const artifact = await this.materializeArtifact(
        transaction,
        companyCode,
        current,
      );
      const approvedAt = new Date();
      const owner =
        (await this.craTeamService.resolveActiveMemberEmail(
          companyCode,
          this.normalizeOptional(payload.owner),
        )) ||
        artifact.owner;
      const approvalNote =
        this.normalizeOptional(payload.approvalNote) ||
        'PSIRT reviewed the report package and confirmed it is ready for compliance filing.';
      const handoffNote =
        this.normalizeOptional(payload.handoffNote) ||
        `Compliance should download and submit ${artifact.reportId} through the CRA Single Reporting Platform.`;

      await transaction.reportArtifact.update({
        where: {
          id,
        },
        data: {
          status: 'APPROVED',
          packageReadiness: 'Ready for compliance filing',
          approvedAt,
          approvedByUserId: owner,
          approvalNote,
          owner,
        },
      });

      await transaction.reportTimelineEvent.create({
        data: {
          tenantId: artifact.tenantId,
          reportArtifactId: artifact.id,
          eventAt: approvedAt,
          title: 'PSIRT review approved',
          detail: `${approvalNote} ${handoffNote}`.trim(),
          tone: 'TEAL',
        },
      });

      await transaction.securityCase.update({
        where: {
          id: artifact.securityCaseId,
        },
        data: {
          nextAction: handoffNote,
        },
      });

      return transaction.reportArtifact.findUniqueOrThrow({
        where: {
          id: artifact.id,
        },
        include: reportArtifactInclude,
      });
    });
  }

  async exportArtifact(
    companyCode: string,
    id: string,
    format: 'json' | 'docx',
  ) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    await this.requireTenant(prisma, companyCode);

    const artifact = await prisma.$transaction(async (transaction) => {
      const current = await transaction.reportArtifact.findUnique({
        where: {
          id,
        },
        include: reportArtifactInclude,
      });

      if (!current) {
        throw new NotFoundException(`Report artifact ${id} not found`);
      }

      return this.materializeArtifact(transaction, companyCode, current);
    });

    const reportId = artifact.reportId || buildReportId(
      companyCode,
      artifact.securityCase.caseKey,
      artifact.reportType,
      artifact.reportSequence,
    );

    const fileName = buildExportFileName(reportId, format);
    const exportFormat =
      format === 'json' ? ReportExportFormat.JSON : ReportExportFormat.DOCX;
    const exportJob = await prisma.reportExportJob.create({
      data: {
        tenantId: artifact.tenantId,
        reportArtifactId: artifact.id,
        exportFormat,
        packageRevision: artifact.packageRevision,
        status: ReportExportJobStatus.PROCESSING,
        templateVersion:
          artifact.templateVersion || getReportTemplateVersion(),
        startedAt: new Date(),
      },
    });

    try {
      const body =
        format === 'json'
          ? Buffer.from(
              JSON.stringify(artifact.canonicalPayloadJson || {}, null, 2),
              'utf8',
            )
          : await this.renderDocxBuffer(artifact);
      const checksum = createHash('sha256').update(body).digest('hex');
      const contentType =
        format === 'json'
          ? 'application/json; charset=utf-8'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

      await prisma.$transaction([
        prisma.reportExportJob.update({
          where: {
            id: exportJob.id,
          },
          data: {
            status: ReportExportJobStatus.READY,
            completedAt: new Date(),
            payloadHash: checksum,
          },
        }),
        prisma.reportExportFile.create({
          data: {
            tenantId: artifact.tenantId,
            reportArtifactId: artifact.id,
            reportExportJobId: exportJob.id,
            fileFormat: exportFormat,
            packageRevision: artifact.packageRevision,
            fileName,
            mimeType: contentType,
            storageKind: ReportExportStorageKind.INLINE_RESPONSE,
            checksumSha256: checksum,
            sizeBytes: body.length,
          },
        }),
      ]);

      return {
        body,
        contentType,
        fileName,
      };
    } catch (error) {
      await prisma.reportExportJob.update({
        where: {
          id: exportJob.id,
        },
        data: {
          status: ReportExportJobStatus.FAILED,
          completedAt: new Date(),
          errorMessage:
            error instanceof Error ? error.message : 'Export generation failed',
        },
      });
      throw error;
    }
  }

  private async materializeArtifact(
    transaction:
      | Prisma.TransactionClient
      | Awaited<ReturnType<PrismaService['getTenantClient']>>,
    companyCode: string,
    artifact: ReportArtifactRecord,
  ) {
    if (artifact.status === 'SUBMITTED' && artifact.canonicalPayloadJson) {
      return artifact;
    }

    const products = artifact.securityCase.productLinks.map(
      (item) => item.productRelease,
    );
    const reportId =
      artifact.reportId ||
      buildReportId(
        companyCode,
        artifact.securityCase.caseKey,
        artifact.reportType,
        artifact.reportSequence,
      );
    const laneType =
      this.normalizeLaneType(artifact.laneType) ||
      mapReportArtifactTypeToLaneType(artifact.reportType);
    const laneDraft = await transaction.laneDraftState.findFirst({
      where: {
        tenantId: artifact.tenantId,
        securityCaseId: artifact.securityCaseId,
        laneType,
      },
    });
    const materialization = buildReportMaterialization({
      artifact: {
        reportId,
        reportType: artifact.reportType,
        reportLanguage: artifact.reportLanguage,
        reportSchemaVersion: artifact.reportSchemaVersion,
        templateVersion: artifact.templateVersion,
        status: artifact.status,
      },
      companyCode,
      products,
      securityCase: artifact.securityCase,
    });
    const canonicalPayloadJson = {
      ...(materialization.canonicalPayloadJson as Prisma.JsonObject),
      laneDraft: (laneDraft?.draftJson || {}) as Prisma.InputJsonValue,
    } as Prisma.InputJsonValue;

    await transaction.reportArtifact.update({
      where: {
        id: artifact.id,
      },
      data: {
        reportId,
        reportLanguage: artifact.reportLanguage || 'en',
        reportSchemaVersion:
          artifact.reportSchemaVersion || getReportSchemaVersion(),
        templateVersion: artifact.templateVersion || getReportTemplateVersion(),
        deadlineAt: materialization.deadlineAt,
        deadlineText: materialization.deadlineText,
        authorityScope: materialization.authorityScope,
        packageReadiness: materialization.packageReadiness,
        summary: materialization.summary,
        submissionMode: artifact.submissionMode || ReportSubmissionMode.MANUAL_SRP,
        draftPayloadJson:
          (laneDraft?.draftJson as Prisma.InputJsonValue | undefined) ||
          artifact.draftPayloadJson ||
          canonicalPayloadJson,
        canonicalPayloadJson,
      },
    });

    await transaction.reportRequiredField.deleteMany({
      where: {
        reportArtifactId: artifact.id,
      },
    });
    await transaction.reportNarrativeBlock.deleteMany({
      where: {
        reportArtifactId: artifact.id,
      },
    });
    await transaction.reportRequiredField.createMany({
      data: materialization.requiredFields.map((field, index) => ({
        tenantId: artifact.tenantId,
        reportArtifactId: artifact.id,
        label: field.label,
        required: field.required,
        sortOrder: index,
      })),
    });
    await transaction.reportNarrativeBlock.createMany({
      data: materialization.narrativeBlocks.map((block, index) => ({
        tenantId: artifact.tenantId,
        reportArtifactId: artifact.id,
        title: block.title,
        body: block.body,
        sortOrder: index,
      })),
    });

    return transaction.reportArtifact.findUniqueOrThrow({
      where: {
        id: artifact.id,
      },
      include: reportArtifactInclude,
    });
  }

  private normalizeLaneType(value: string | null | undefined): Article14LaneType {
    const normalized = String(value || '').trim().toUpperCase();
    if (
      normalized === 'EARLY_WARNING_24H' ||
      normalized === 'NOTIFICATION_72H' ||
      normalized === 'FINAL_REPORT' ||
      normalized === 'USER_NOTICE'
    ) {
      return normalized as Article14LaneType;
    }
    throw new BadRequestException(`Unsupported lane type: ${value}`);
  }

  private async resolveLanePackageId(
    companyCode: string,
    caseId: string,
    laneType: Article14LaneType,
    packageId?: string,
  ) {
    if (packageId) {
      return packageId;
    }

    const prisma = await this.prisma.getTenantClient(companyCode);
    await this.requireTenant(prisma, companyCode);
    const artifact = await prisma.reportArtifact.findFirst({
      where: {
        securityCaseId: caseId,
        laneType,
        isCurrentRevision: true,
      },
      orderBy: [{ packageRevision: 'desc' }, { createdAt: 'desc' }],
      select: { id: true },
    });

    if (!artifact) {
      throw new NotFoundException(
        `No current package exists for lane ${laneType} on case ${caseId}.`,
      );
    }

    return artifact.id;
  }

  private buildLaneDetailResponse(
    securityCase: ReportArtifactRecord['securityCase'],
    laneType: Article14LaneType,
    artifact: ReportArtifactRecord | null,
    draft: Record<string, unknown> | undefined,
  ) {
    const pathType = mapCaseTypeToPathType(securityCase.caseType);
    const validationMessages: string[] = [];

    if (
      laneType === 'FINAL_REPORT' &&
      securityCase.caseType === CaseType.ACTIVELY_EXPLOITED_VULNERABILITY &&
      !securityCase.fixAvailableAt
    ) {
      validationMessages.push(
        'Final report stays locked until corrective or mitigating measures are available.',
      );
    }
    if (
      laneType === 'FINAL_REPORT' &&
      securityCase.caseType === CaseType.SEVERE_INCIDENT &&
      !securityCase.incidentNotificationSubmittedAt
    ) {
      validationMessages.push(
        'Final report stays locked until the 72h incident notification has been submitted.',
      );
    }
    if (!securityCase.productLinks.length) {
      validationMessages.push('Affected product scope is still missing.');
    }

    return {
      lane: {
        laneType,
        label: getLaneLabel(laneType, pathType),
        pathType,
        state: artifact?.status || 'DRAFT',
        editableNow: true,
        dueAt: artifact?.deadlineAt?.toISOString() || null,
        dueText: artifact?.deadlineText || null,
        owner:
          artifact?.owner ||
          securityCase.currentOwnerUserId ||
          securityCase.ownerTeam ||
          null,
        currentPackageId: artifact?.id || null,
      },
      requiredFields:
        artifact?.requiredFields.map((field) => ({
          label: field.label,
          required: field.required,
        })) || [],
      draft: draft || {},
      package: artifact
        ? {
            packageId: artifact.id,
            packageRevision: artifact.packageRevision,
            reportId: artifact.reportId,
            status: artifact.status,
            packageReadiness: artifact.packageReadiness,
            downloads: {
              jsonReady: true,
              wordReady: true,
            },
          }
        : null,
      validation: {
        valid: validationMessages.length === 0,
        blockingMessages: validationMessages,
      },
    };
  }

  private readDraftOwner(fields: Record<string, unknown>) {
    return (
      this.normalizeOptional(fields.ownerUserId) ||
      this.normalizeOptional(fields.owner) ||
      this.normalizeOptional(fields.noticeOwnerUserId)
    );
  }

  private extractSecurityCasePatchFromLaneFields(
    laneType: Article14LaneType,
    fields: Record<string, unknown>,
  ): Prisma.SecurityCaseUpdateInput {
    const patch: Prisma.SecurityCaseUpdateInput = {};

    const awarenessBasis = this.normalizeOptional(fields.awarenessBasis);
    const exploitabilitySummary = this.normalizeOptional(
      fields.exploitabilitySummary || fields.exploitSummary || fields.natureOfExploit,
    );
    const customerImpactSummary = this.normalizeOptional(
      fields.customerImpactSummary || fields.userImpactSummary || fields.initialAssessment,
    );
    const mitigationPlan = this.normalizeOptional(
      fields.mitigationPlan || fields.correctiveMeasures || fields.workaroundOrPatchInformation,
    );
    const workaround = this.normalizeOptional(
      fields.workaround || fields.whatUsersShouldDoNow || fields.userMitigation,
    );
    const authorityStatus = this.normalizeOptional(
      fields.authorityStatus || fields.sensitivityAssessment,
    );
    const communicationStatus = this.normalizeOptional(
      fields.communicationStatus || fields.noticeSummary || fields.supportContactAndChannel,
    );

    if (awarenessBasis) {
      patch.awarenessBasis = awarenessBasis;
    }
    if (exploitabilitySummary) {
      patch.exploitabilitySummary = exploitabilitySummary;
    }
    if (customerImpactSummary) {
      patch.customerImpactSummary = customerImpactSummary;
    }
    if (mitigationPlan) {
      patch.mitigationPlan = mitigationPlan;
    }
    if (workaround) {
      patch.workaround = workaround;
    }
    if (authorityStatus) {
      patch.authorityStatus = authorityStatus;
    }
    if (communicationStatus) {
      patch.communicationStatus = communicationStatus;
    }
    if (laneType === 'USER_NOTICE') {
      patch.currentLaneType = 'USER_NOTICE';
    }
    return patch;
  }

  private async createLaneArtifact(
    transaction: Prisma.TransactionClient,
    companyCode: string,
    tenantId: string,
    securityCase: ReportArtifactRecord['securityCase'],
    laneType: Article14LaneType,
    packageRevision: number,
    supersedesReportArtifactId: string | null,
  ) {
    const reportType = mapLaneTypeToReportArtifactType(laneType);
    const reportId = buildReportId(
      companyCode,
      securityCase.caseKey,
      reportType,
      packageRevision,
    );
    const materialization = buildReportMaterialization({
      artifact: {
        reportId,
        reportType,
        status: 'DRAFT',
      },
      companyCode,
      products: securityCase.productLinks.map((item) => item.productRelease),
      securityCase,
    });
    const artifact = await transaction.reportArtifact.create({
      data: {
        tenantId,
        securityCaseId: securityCase.id,
        reportType,
        laneType,
        packageRole:
          laneType === 'USER_NOTICE' ? 'USER_NOTICE' : 'STATUTORY_REPORT',
        packageRevision,
        isCurrentRevision: true,
        supersedesReportArtifactId,
        reportId,
        reportSequence: packageRevision,
        status: 'DRAFT',
        reportLanguage: 'en',
        reportSchemaVersion: getReportSchemaVersion(),
        templateVersion: getReportTemplateVersion(),
        deadlineAt: materialization.deadlineAt,
        deadlineText: materialization.deadlineText,
        authorityScope: materialization.authorityScope,
        owner:
          securityCase.currentOwnerUserId ||
          securityCase.ownerTeam ||
          'CRA workspace',
        packageReadiness: materialization.packageReadiness,
        summary: materialization.summary,
        submissionMode: 'MANUAL_SRP',
        draftPayloadJson: materialization.canonicalPayloadJson,
        canonicalPayloadJson: materialization.canonicalPayloadJson,
      },
      include: reportArtifactInclude,
    });
    await transaction.reportRequiredField.createMany({
      data: materialization.requiredFields.map((field, index) => ({
        tenantId,
        reportArtifactId: artifact.id,
        label: field.label,
        required: field.required,
        sortOrder: index,
      })),
    });
    await transaction.reportNarrativeBlock.createMany({
      data: materialization.narrativeBlocks.map((block, index) => ({
        tenantId,
        reportArtifactId: artifact.id,
        title: block.title,
        body: block.body,
        sortOrder: index,
      })),
    });
    return transaction.reportArtifact.findUniqueOrThrow({
      where: { id: artifact.id },
      include: reportArtifactInclude,
    });
  }

  private async completeMatchingClock(
    transaction: Prisma.TransactionClient,
    securityCaseId: string,
    reportType: ReportArtifactType,
    submittedAt: Date,
  ) {
    const clockType =
      reportType === ReportArtifactType.EARLY_WARNING_24H
        ? 'EARLY_WARNING_24H'
        : reportType === ReportArtifactType.NOTIFICATION_72H
          ? 'NOTIFICATION_72H'
          : 'FINAL_REPORT';

    await transaction.caseReportingClock.updateMany({
      where: {
        securityCaseId,
        clockType,
      },
      data: {
        state: WorkflowState.DONE,
        submittedAt,
        completedAt: submittedAt,
      },
    });
  }

  private async armSevereIncidentFinalReport(
    transaction: Prisma.TransactionClient,
    companyCode: string,
    securityCaseId: string,
    incidentNotificationSubmittedAt: Date,
  ) {
    const securityCase = await transaction.securityCase.update({
      where: {
        id: securityCaseId,
      },
      data: {
        incidentNotificationSubmittedAt,
        nextAction: 'Prepare the severe-incident final report package.',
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

    const finalDefinition = buildClockDefinitions(securityCase).find(
      (item) => item.reportType === ReportArtifactType.FINAL_REPORT,
    );

    await transaction.caseReportingClock.updateMany({
      where: {
        securityCaseId,
        clockType: 'FINAL_REPORT',
      },
      data: {
        startsAt: incidentNotificationSubmittedAt,
        dueAt: finalDefinition?.dueAt || null,
        internalTargetAt: finalDefinition?.internalTargetAt || null,
        dueText: finalDefinition?.dueText || null,
        legalBasis: finalDefinition?.legalBasis || null,
        state: finalDefinition?.state || WorkflowState.PENDING,
        detail: finalDefinition?.detail || 'Prepare the final report package.',
      },
    });

    const finalArtifact = await transaction.reportArtifact.findFirst({
      where: {
        securityCaseId,
        reportType: ReportArtifactType.FINAL_REPORT,
      },
      include: reportArtifactInclude,
    });

    if (finalArtifact) {
      await this.materializeArtifact(transaction, companyCode, finalArtifact);
    }
  }

  private async renderDocxBuffer(artifact: ReportArtifactRecord) {
    const payload = (artifact.canonicalPayloadJson || {}) as Record<
      string,
      unknown
    >;
    const reportMeta =
      (payload.reportMeta as Record<string, unknown> | undefined) || {};
    const reportLabel =
      String(reportMeta.reportLabel || artifact.reportType || 'CRA Report').trim();
    const paragraphs: Paragraph[] = [
      new Paragraph({
        heading: HeadingLevel.TITLE,
        children: [new TextRun(`${artifact.reportId || 'CRA Report'} - ${reportLabel}`)],
      }),
      new Paragraph({
        children: [
          new TextRun(
            `${reportLabel} | Case ${artifact.securityCase.caseKey} | Template ${artifact.templateVersion || getReportTemplateVersion()}`,
          ),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun(
            `Generated ${new Date().toISOString().replace('.000Z', 'Z')}`,
          ),
        ],
      }),
    ];

    for (const [sectionKey, value] of Object.entries(payload)) {
      paragraphs.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun(humanizeKey(sectionKey))],
        }),
      );
      this.appendValueParagraphs(paragraphs, value, 0);
    }

    const doc = new Document({
      sections: [
        {
          children: paragraphs,
        },
      ],
    });

    return Packer.toBuffer(doc);
  }

  private appendValueParagraphs(
    paragraphs: Paragraph[],
    value: unknown,
    depth: number,
  ) {
    if (value == null) {
      paragraphs.push(
        new Paragraph({
          children: [new TextRun(`${indent(depth)}(not provided)`)],
        }),
      );
      return;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        paragraphs.push(
          new Paragraph({
            children: [new TextRun(`${indent(depth)}(empty)` )],
          }),
        );
        return;
      }
      value.forEach((entry, index) => {
        paragraphs.push(
          new Paragraph({
            children: [new TextRun(`${indent(depth)}- Item ${index + 1}`)],
          }),
        );
        this.appendValueParagraphs(paragraphs, entry, depth + 1);
      });
      return;
    }

    if (typeof value === 'object') {
      for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
        if (
          nested == null ||
          typeof nested !== 'object' ||
          nested instanceof Date ||
          Array.isArray(nested)
        ) {
          paragraphs.push(
            new Paragraph({
              children: [
                new TextRun(`${indent(depth)}${humanizeKey(key)}: ${stringifyLeaf(nested)}`),
              ],
            }),
          );
          if (Array.isArray(nested)) {
            this.appendValueParagraphs(paragraphs, nested, depth + 1);
          }
        } else {
          paragraphs.push(
            new Paragraph({
              children: [new TextRun(`${indent(depth)}${humanizeKey(key)}`)],
            }),
          );
          this.appendValueParagraphs(paragraphs, nested, depth + 1);
        }
      }
      return;
    }

    paragraphs.push(
      new Paragraph({
        children: [new TextRun(`${indent(depth)}${stringifyLeaf(value)}`)],
      }),
    );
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

  private normalizeOptional(value: unknown) {
    const normalized = String(value || '').trim();
    return normalized || null;
  }
}

function humanizeKey(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (match) => match.toUpperCase());
}

function indent(depth: number) {
  return '  '.repeat(Math.max(0, depth));
}

function stringifyLeaf(value: unknown) {
  if (value == null) {
    return '(not provided)';
  }
  if (typeof value === 'string') {
    return value;
  }
  return JSON.stringify(value);
}
