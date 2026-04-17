import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { Prisma } from '@os/prisma-tools/tenant';
import { CraTeamService } from '../cra-team/cra-team.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductReleaseDto } from './dto/create-product-release.dto';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly craTeamService: CraTeamService,
  ) {}

  async list(companyCode: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await prisma.tenant.findUnique({
      where: {
        companyCode,
      },
    });

    if (!tenant) {
      return [];
    }

    return prisma.productRelease.findMany({
      where: {
        tenantId: tenant.id,
      },
      include: {
        productFamily: true,
        maintenanceLogs: {
          orderBy: {
            loggedAt: 'desc',
          },
          take: 10,
        },
        timelineEvents: {
          orderBy: {
            eventAt: 'desc',
          },
          take: 10,
        },
      },
      orderBy: [{ model: 'asc' }, { releaseVersion: 'asc' }],
    });
  }

  async findOne(id: string, companyCode: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const item = await prisma.productRelease.findUnique({
      where: {
        id,
      },
      include: {
        productFamily: true,
        maintenanceLogs: {
          orderBy: {
            loggedAt: 'desc',
          },
        },
        timelineEvents: {
          orderBy: {
            eventAt: 'desc',
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundException(`Product release ${id} not found`);
    }

    return item;
  }

  async create(companyCode: string, payload: CreateProductReleaseDto) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await prisma.tenant.findUnique({
      where: {
        companyCode,
      },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant ${companyCode} not found`);
    }

    const familyName = this.normalizeRequired(payload.familyName, 'familyName');
    const category = this.normalizeRequired(payload.category, 'category');
    const model = this.normalizeRequired(payload.model, 'model');
    const variant = this.normalizeRequired(payload.variant, 'variant');
    const releaseVersion = this.normalizeRequired(
      payload.releaseVersion,
      'releaseVersion',
    );
    const familyCode = this.deriveFamilyCode(
      payload.familyCode,
      familyName,
      model,
      category,
    );
    const ownerTeam = await this.craTeamService.resolveActiveMemberEmail(
      companyCode,
      payload.ownerTeam,
    );

    try {
      return await prisma.$transaction(async (transaction) => {
        const productFamily = await transaction.productFamily.upsert({
          where: {
            tenantId_code: {
              tenantId: tenant.id,
              code: familyCode,
            },
          },
          update: {
            name: familyName,
            category,
            ownerTeam,
          },
          create: {
            tenantId: tenant.id,
            code: familyCode,
            name: familyName,
            category,
            ownerTeam,
          },
        });

        const product = await transaction.productRelease.create({
          data: {
            tenantId: tenant.id,
            productFamilyId: productFamily.id,
            model,
            variant,
            releaseVersion,
            supportStatus:
              this.normalizeOptional(payload.supportStatus) ||
              this.defaultSupportStatus(payload.securitySupportType),
            region: this.normalizeOptional(payload.region),
            ownerTeam,
            customerDeploymentsCount: payload.customerDeploymentsCount,
            customerDeploymentsText:
              this.normalizeOptional(payload.customerDeploymentsText) ||
              'No deployment record yet',
            exposureSummary:
              this.normalizeOptional(payload.exposureSummary) ||
              'No active CRA case linked yet',
            evidenceReadinessPercent:
              payload.evidenceReadinessPercent == null
                ? 0
                : payload.evidenceReadinessPercent,
            notes: this.normalizeOptional(payload.notes),
            supportStartMonth: this.normalizeOptional(payload.supportStartMonth),
            supportEndMonth: this.normalizeOptional(payload.supportEndMonth),
            intendedUse: this.normalizeOptional(payload.intendedUse),
            customerSegment: this.normalizeOptional(payload.customerSegment),
            expectedUseBasis: this.normalizeOptional(payload.expectedUseBasis),
            securitySupportType: this.normalizeOptional(
              payload.securitySupportType,
            ),
            reportingContactEmail: this.normalizeOptional(
              payload.reportingContactEmail,
            ),
            cvdPolicyUrl: this.normalizeOptional(payload.cvdPolicyUrl),
            userUpdateBehavior: this.normalizeOptional(
              payload.userUpdateBehavior,
            ),
            autoUpdateBehavior: this.normalizeOptional(payload.autoUpdateBehavior),
            sbomLinkageId: this.normalizeOptional(payload.sbomLinkageId),
            hbomLinkageId: this.normalizeOptional(payload.hbomLinkageId),
          },
          include: {
            productFamily: true,
            maintenanceLogs: true,
            timelineEvents: true,
          },
        });

        await transaction.productMaintenanceLog.create({
          data: {
            tenantId: tenant.id,
            productReleaseId: product.id,
            loggedAt: new Date(),
            logType: 'TRIAGE',
            title: 'Product onboarding completed',
            detail: 'The CRA product master record was created in the current tenant-backed release.',
            owner: ownerTeam || 'CRA workspace',
            tone: 'GREEN',
          },
        });

        await transaction.productTimelineEvent.create({
          data: {
            tenantId: tenant.id,
            productReleaseId: product.id,
            eventAt: new Date(),
            title: 'Product added to CRA workspace',
            detail:
              'Initial tenant-backed product master, support profile, and SBOM/HBOM linkage fields were stored.',
            tone: 'GREEN',
          },
        });

        return transaction.productRelease.findUniqueOrThrow({
          where: {
            id: product.id,
          },
          include: {
            productFamily: true,
            maintenanceLogs: {
              orderBy: {
                loggedAt: 'desc',
              },
              take: 10,
            },
            timelineEvents: {
              orderBy: {
                eventAt: 'desc',
              },
              take: 10,
            },
          },
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `Product ${model} ${releaseVersion} (${variant}) already exists.`,
        );
      }

      throw error;
    }
  }

  private normalizeRequired(value: string | undefined, fieldName: string) {
    const normalized = String(value || '').trim();
    if (!normalized) {
      throw new BadRequestException(`${fieldName} is required`);
    }
    return normalized;
  }

  private normalizeOptional(value: string | undefined) {
    const normalized = String(value || '').trim();
    return normalized || null;
  }

  private deriveFamilyCode(...values: Array<string | undefined>) {
    for (const value of values) {
      const normalized = this.normalizeFamilyCode(value);
      if (normalized) {
        return normalized;
      }
    }

    const fallbackSource = values.find((value) => String(value || '').trim());
    if (!fallbackSource) {
      throw new BadRequestException('familyCode could not be derived');
    }

    const digest = createHash('sha1')
      .update(String(fallbackSource).trim())
      .digest('hex')
      .slice(0, 12)
      .toUpperCase();

    return `FAMILY_${digest}`;
  }

  private normalizeFamilyCode(value?: string) {
    const normalized = String(value || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48);

    return normalized || null;
  }

  private defaultSupportStatus(securitySupportType?: string) {
    const normalized = String(securitySupportType || '').trim().toLowerCase();
    if (normalized.includes('long-tail')) {
      return 'Legacy + long tail support';
    }
    if (normalized.includes('security updates only')) {
      return 'Controlled rollout';
    }
    return 'Active support';
  }
}
