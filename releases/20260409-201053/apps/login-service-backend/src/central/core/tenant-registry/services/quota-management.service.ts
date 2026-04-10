import { Injectable, Logger, NotFoundException, BadRequestException, ConflictException} from '@nestjs/common';
import { CentralPrismaService } from '@/lib/prisma';
import {
  QuotaStatus,
  QuotaStatusResponse,
  IQuotaManagementService,
  TenantLicenseData,
} from '../interfaces/quota-management.interface';

/**
 * Quota Management Service
 * 
 * Implements quota checking against tenant_license table, quota enforcement
 * for tenant_admin creation, quota status reporting and limit management,
 * and quota usage tracking and updates.
 * 
 * Validates Requirements: 2.13, 4.1, 4.2, 4.7
 */
@Injectable()
export class QuotaManagementService implements IQuotaManagementService {
  private readonly logger = new Logger(QuotaManagementService.name);

  constructor(private readonly centralPrisma: CentralPrismaService) {}

  /**
   * Ensure quota is available for the payload and consume units.
   * Replace the in-memory logic with DB/repository calls as needed.
   */
  async checkAndConsume(payload: any, units = 1): Promise<void> {
    if (!payload) throw new BadRequestException('Missing payload for quota check');
    const key = payload.companyCode ?? payload.tenantId ?? 'global';

    // simple in-memory fallback (replace with persistent storage)
    if (!(this as any)._quotaMap) (this as any)._quotaMap = new Map<string, number>();
    const map: Map<string, number> = (this as any)._quotaMap;

    if (!map.has(key)) {
      // default quota — adjust to your business rules
      map.set(key, 10);
    }

    const remaining = map.get(key) ?? 0;
    if (remaining < units) throw new ConflictException('Quota exceeded');
    map.set(key, remaining - units);
    return;
  }
  /**
   * Check quota availability for a tenant
   * 
   * @param tenantId - The tenant ID to check quota for
   * @returns QuotaStatus with current usage and availability
   * @throws NotFoundException if tenant or license not found
   */
  async checkQuotaAvailability(tenantId: string): Promise<QuotaStatus> {
    this.logger.log(`Checking quota availability for tenant: ${tenantId}`);

    // Fetch tenant registry to get company code
    const tenant = await this.centralPrisma.tenantRegistry.findUnique({
      where: { id: tenantId },
      select: { companyCode: true },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${tenantId} not found`);
    }

    // Fetch active license for the tenant
    const license = await this.centralPrisma.tenantLicense.findFirst({
      where: {
        tenantId,
        isDeleted: false,
        status: 'active',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!license) {
      throw new NotFoundException(`No active license found for tenant ${tenantId}`);
    }

    // Calculate quota metrics
    const quotaAvailable = Math.max(0, license.quotaLimit - license.quotaUsed);
    const quotaPercentageUsed = license.quotaLimit > 0 
      ? Math.round((license.quotaUsed / license.quotaLimit) * 100) 
      : 0;
    const canCreateMore = quotaAvailable > 0;

    const quotaStatus: QuotaStatus = {
      tenantId,
      companyCode: tenant.companyCode,
      quotaLimit: license.quotaLimit,
      quotaUsed: license.quotaUsed,
      quotaAvailable,
      quotaPercentageUsed,
      canCreateMore,
      licenseType: license.licenseType,
      expirationDate: license.expiresAt || undefined,
    };

    this.logger.log(
      `Quota status for tenant ${tenantId}: ${license.quotaUsed}/${license.quotaLimit} used (${quotaPercentageUsed}%)`
    );

    return quotaStatus;
  }

  /**
   * Update quota usage for a tenant
   * 
   * @param tenantId - The tenant ID to update quota for
   * @param increment - The amount to increment (positive) or decrement (negative)
   * @throws NotFoundException if tenant or license not found
   * @throws BadRequestException if update would result in negative quota usage
   */
  async updateQuotaUsage(tenantId: string, increment: number): Promise<void> {
    this.logger.log(`Updating quota usage for tenant ${tenantId} by ${increment}`);

    // Fetch active license
    const license = await this.centralPrisma.tenantLicense.findFirst({
      where: {
        tenantId,
        isDeleted: false,
        status: 'active',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!license) {
      throw new NotFoundException(`No active license found for tenant ${tenantId}`);
    }

    // Calculate new quota usage
    const newQuotaUsed = license.quotaUsed + increment;

    // Validate that quota usage doesn't go negative
    if (newQuotaUsed < 0) {
      throw new BadRequestException(
        `Cannot decrement quota usage below 0. Current: ${license.quotaUsed}, Requested decrement: ${Math.abs(increment)}`
      );
    }

    // Update quota usage
    await this.centralPrisma.tenantLicense.update({
      where: { id: license.id },
      data: {
        quotaUsed: newQuotaUsed,
        updatedAt: new Date(),
      },
    });

    this.logger.log(
      `Quota usage updated for tenant ${tenantId}: ${license.quotaUsed} -> ${newQuotaUsed}`
    );
  }

  /**
   * Validate if tenant has quota available for creating new users
   * 
   * @param tenantId - The tenant ID to validate quota for
   * @param requestedCount - Number of users to be created
   * @returns true if quota is available, false otherwise
   * @throws NotFoundException if tenant or license not found
   */
  async validateQuotaForCreation(tenantId: string, requestedCount: number = 1): Promise<boolean> {
    this.logger.log(`Validating quota for tenant ${tenantId} to create ${requestedCount} user(s)`);

    if (requestedCount < 1) {
      throw new BadRequestException('Requested count must be at least 1');
    }

    const quotaStatus = await this.checkQuotaAvailability(tenantId);

    const hasQuota = quotaStatus.quotaAvailable >= requestedCount;

    if (!hasQuota) {
      this.logger.warn(
        `Quota validation failed for tenant ${tenantId}: Requested ${requestedCount}, Available ${quotaStatus.quotaAvailable}`
      );
    }

    return hasQuota;
  }

  /**
   * Get quota recommendations for a tenant
   * 
   * @param tenantId - The tenant ID to get recommendations for
   * @returns Array of recommendation strings
   */
  async getQuotaRecommendations(tenantId: string): Promise<string[]> {
    this.logger.log(`Getting quota recommendations for tenant ${tenantId}`);

    const quotaStatus = await this.checkQuotaAvailability(tenantId);
    const recommendations: string[] = [];

    // Recommendation based on usage percentage
    if (quotaStatus.quotaPercentageUsed >= 90) {
      recommendations.push(
        'Critical: You have used 90% or more of your quota. Consider upgrading your license or deactivating unused accounts.'
      );
    } else if (quotaStatus.quotaPercentageUsed >= 75) {
      recommendations.push(
        'Warning: You have used 75% or more of your quota. Plan for a license upgrade soon.'
      );
    } else if (quotaStatus.quotaPercentageUsed >= 50) {
      recommendations.push(
        'Notice: You have used 50% or more of your quota. Monitor your usage regularly.'
      );
    }

    // Recommendation for no available quota
    if (!quotaStatus.canCreateMore) {
      recommendations.push(
        'You have reached your quota limit. To create more users, please upgrade your license or deactivate existing accounts.'
      );
    }

    // Recommendation for expiring license
    if (quotaStatus.expirationDate) {
      const daysUntilExpiration = Math.ceil(
        (quotaStatus.expirationDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );

      if (daysUntilExpiration <= 30 && daysUntilExpiration > 0) {
        recommendations.push(
          `Your license will expire in ${daysUntilExpiration} days. Please renew to avoid service interruption.`
        );
      } else if (daysUntilExpiration <= 0) {
        recommendations.push(
          'Your license has expired. Please renew immediately to continue creating users.'
        );
      }
    }

    // Recommendation for low available quota
    if (quotaStatus.quotaAvailable > 0 && quotaStatus.quotaAvailable <= 5) {
      recommendations.push(
        `You have only ${quotaStatus.quotaAvailable} user slot(s) remaining. Consider upgrading your license.`
      );
    }

    return recommendations;
  }

  /**
   * Get quota status with recommendations
   * 
   * @param tenantId - The tenant ID to get status for
   * @returns QuotaStatusResponse with status and recommendations
   */
  async getQuotaStatusWithRecommendations(tenantId: string): Promise<QuotaStatusResponse> {
    const quota = await this.checkQuotaAvailability(tenantId);
    const recommendations = await this.getQuotaRecommendations(tenantId);

    let message = `Quota status: ${quota.quotaUsed}/${quota.quotaLimit} used (${quota.quotaPercentageUsed}%)`;
    
    if (!quota.canCreateMore) {
      message += ' - Quota limit reached';
    } else if (quota.quotaAvailable <= 5) {
      message += ` - Only ${quota.quotaAvailable} slot(s) remaining`;
    }

    return {
      quota,
      message,
      recommendations: recommendations.length > 0 ? recommendations : undefined,
    };
  }

  /**
   * Get active tenant_admin count for a tenant
   * 
   * @param tenantId - The tenant ID to count users for
   * @returns Number of active tenant_admin users
   */
  async getActiveTenantAdminCount(tenantId: string): Promise<number> {
    this.logger.log(`Getting active tenant_admin count for tenant ${tenantId}`);

    const count = await this.centralPrisma.centralUser.count({
      where: {
        tenantId,
        role: 'admin', // Assuming 'admin' role represents tenant_admin
        status: 'active',
        isDeleted: false,
      },
    });

    this.logger.log(`Active tenant_admin count for tenant ${tenantId}: ${count}`);
    return count;
  }

  /**
   * Enforce quota limit before tenant_admin creation
   * 
   * @param tenantId - The tenant ID to enforce quota for
   * @param requestedCount - Number of tenant_admin users to create (default: 1)
   * @throws BadRequestException if quota is exceeded
   */
  async enforceQuotaForTenantAdminCreation(
    tenantId: string,
    requestedCount: number = 1
  ): Promise<void> {
    this.logger.log(`Enforcing quota for tenant ${tenantId} to create ${requestedCount} tenant_admin(s)`);

    const canCreate = await this.validateQuotaForCreation(tenantId, requestedCount);

    if (!canCreate) {
      const quotaStatus = await this.checkQuotaAvailability(tenantId);
      const recommendations = await this.getQuotaRecommendations(tenantId);

      throw new BadRequestException({
        message: `Cannot create ${requestedCount} tenant_admin user(s). Quota limit exceeded.`,
        quotaStatus: {
          quotaLimit: quotaStatus.quotaLimit,
          quotaUsed: quotaStatus.quotaUsed,
          quotaAvailable: quotaStatus.quotaAvailable,
          quotaPercentageUsed: quotaStatus.quotaPercentageUsed,
        },
        recommendations,
      });
    }

    this.logger.log(`Quota enforcement passed for tenant ${tenantId}`);
  }

  /**
   * Get tenant license data
   * 
   * @param tenantId - The tenant ID to get license for
   * @returns TenantLicenseData
   * @throws NotFoundException if license not found
   */
  async getTenantLicense(tenantId: string): Promise<TenantLicenseData> {
    this.logger.log(`Getting license data for tenant ${tenantId}`);

    const license = await this.centralPrisma.tenantLicense.findFirst({
      where: {
        tenantId,
        isDeleted: false,
        status: 'active',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!license) {
      throw new NotFoundException(`No active license found for tenant ${tenantId}`);
    }

    return {
      id: license.id,
      tenantId: license.tenantId,
      licenseType: license.licenseType,
      quotaLimit: license.quotaLimit,
      quotaUsed: license.quotaUsed,
      expirationDate: license.expiresAt || undefined,
      isActive: license.status === 'active',
      createdAt: license.createdAt,
      updatedAt: license.updatedAt,
    };
  }

  /**
   * Increment quota usage (convenience method)
   * 
   * @param tenantId - The tenant ID to increment quota for
   * @param count - Number to increment by (default: 1)
   */
  async incrementQuotaUsage(tenantId: string, count: number = 1): Promise<void> {
    await this.updateQuotaUsage(tenantId, count);
  }

  /**
   * Decrement quota usage (convenience method)
   * 
   * @param tenantId - The tenant ID to decrement quota for
   * @param count - Number to decrement by (default: 1)
   */
  async decrementQuotaUsage(tenantId: string, count: number = 1): Promise<void> {
    await this.updateQuotaUsage(tenantId, -count);
  }
}
