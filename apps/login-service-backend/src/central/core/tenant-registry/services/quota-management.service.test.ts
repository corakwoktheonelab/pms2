import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { QuotaManagementService } from './quota-management.service';
import { PrismaClient as CentralPrismaClient } from '@os/prisma-tools/generated/central';

// Mock CentralPrismaClient
const mockCentralPrismaClient = {
  tenantRegistry: {
    findUnique: jest.fn(),
  },
  tenantLicense: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  centralUser: {
    count: jest.fn(),
  },
};

describe('QuotaManagementService', () => {
  let service: QuotaManagementService;
  let prisma: CentralPrismaClient;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuotaManagementService,
        {
          provide: CentralPrismaClient,
          useValue: mockCentralPrismaClient,
        },
      ],
    }).compile();

    service = module.get<QuotaManagementService>(QuotaManagementService);
    prisma = module.get<CentralPrismaClient>(CentralPrismaClient);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('checkQuotaAvailability', () => {
    const mockTenant = {
      id: 'tenant-123',
      companyCode: 'ACME',
    };

    const mockLicense = {
      id: 'license-123',
      tenantId: 'tenant-123',
      licenseType: 'Professional',
      quotaLimit: 100,
      quotaUsed: 50,
      status: 'active',
      isDeleted: false,
      expiresAt: new Date('2025-12-31'),
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    };

    it('should return quota status for a tenant with available quota', async () => {
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);

      const result = await service.checkQuotaAvailability('tenant-123');

      expect(result).toEqual({
        tenantId: 'tenant-123',
        companyCode: 'ACME',
        quotaLimit: 100,
        quotaUsed: 50,
        quotaAvailable: 50,
        quotaPercentageUsed: 50,
        canCreateMore: true,
        licenseType: 'Professional',
        expirationDate: mockLicense.expiresAt,
      });

      expect(prisma.tenantRegistry.findUnique).toHaveBeenCalledWith({
        where: { id: 'tenant-123' },
        select: { companyCode: true },
      });

      expect(prisma.tenantLicense.findFirst).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-123',
          isDeleted: false,
          status: 'active',
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });

    it('should return quota status when quota is fully used', async () => {
      const fullLicense = { ...mockLicense, quotaUsed: 100 };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(fullLicense);

      const result = await service.checkQuotaAvailability('tenant-123');

      expect(result.quotaAvailable).toBe(0);
      expect(result.quotaPercentageUsed).toBe(100);
      expect(result.canCreateMore).toBe(false);
    });

    it('should return quota status when quota is exceeded', async () => {
      const exceededLicense = { ...mockLicense, quotaUsed: 110 };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(exceededLicense);

      const result = await service.checkQuotaAvailability('tenant-123');

      expect(result.quotaAvailable).toBe(0);
      expect(result.quotaPercentageUsed).toBe(110);
      expect(result.canCreateMore).toBe(false);
    });

    it('should handle zero quota limit', async () => {
      const zeroLicense = { ...mockLicense, quotaLimit: 0, quotaUsed: 0 };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(zeroLicense);

      const result = await service.checkQuotaAvailability('tenant-123');

      expect(result.quotaLimit).toBe(0);
      expect(result.quotaAvailable).toBe(0);
      expect(result.quotaPercentageUsed).toBe(0);
      expect(result.canCreateMore).toBe(false);
    });

    it('should throw NotFoundException when tenant not found', async () => {
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(null);

      await expect(service.checkQuotaAvailability('non-existent')).rejects.toThrow(
        NotFoundException
      );
      await expect(service.checkQuotaAvailability('non-existent')).rejects.toThrow(
        'Tenant with ID non-existent not found'
      );
    });

    it('should throw NotFoundException when license not found', async () => {
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(null);

      await expect(service.checkQuotaAvailability('tenant-123')).rejects.toThrow(
        NotFoundException
      );
      await expect(service.checkQuotaAvailability('tenant-123')).rejects.toThrow(
        'No active license found for tenant tenant-123'
      );
    });

    it('should handle license without expiration date', async () => {
      const noExpiryLicense = { ...mockLicense, expiresAt: null };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(noExpiryLicense);

      const result = await service.checkQuotaAvailability('tenant-123');

      expect(result.expirationDate).toBeUndefined();
    });
  });

  describe('updateQuotaUsage', () => {
    const mockLicense = {
      id: 'license-123',
      tenantId: 'tenant-123',
      quotaUsed: 50,
      quotaLimit: 100,
      status: 'active',
      isDeleted: false,
    };

    it('should increment quota usage', async () => {
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);
      mockCentralPrismaClient.tenantLicense.update.mockResolvedValue({
        ...mockLicense,
        quotaUsed: 55,
      });

      await service.updateQuotaUsage('tenant-123', 5);

      expect(prisma.tenantLicense.update).toHaveBeenCalledWith({
        where: { id: 'license-123' },
        data: {
          quotaUsed: 55,
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should decrement quota usage', async () => {
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);
      mockCentralPrismaClient.tenantLicense.update.mockResolvedValue({
        ...mockLicense,
        quotaUsed: 45,
      });

      await service.updateQuotaUsage('tenant-123', -5);

      expect(prisma.tenantLicense.update).toHaveBeenCalledWith({
        where: { id: 'license-123' },
        data: {
          quotaUsed: 45,
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should throw BadRequestException when decrement would result in negative usage', async () => {
      const lowUsageLicense = { ...mockLicense, quotaUsed: 3 };
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(lowUsageLicense);

      await expect(service.updateQuotaUsage('tenant-123', -5)).rejects.toThrow(
        BadRequestException
      );
      await expect(service.updateQuotaUsage('tenant-123', -5)).rejects.toThrow(
        'Cannot decrement quota usage below 0'
      );
    });

    it('should throw NotFoundException when license not found', async () => {
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(null);

      await expect(service.updateQuotaUsage('tenant-123', 5)).rejects.toThrow(
        NotFoundException
      );
    });

    it('should handle zero increment', async () => {
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);
      mockCentralPrismaClient.tenantLicense.update.mockResolvedValue(mockLicense);

      await service.updateQuotaUsage('tenant-123', 0);

      expect(prisma.tenantLicense.update).toHaveBeenCalledWith({
        where: { id: 'license-123' },
        data: {
          quotaUsed: 50,
          updatedAt: expect.any(Date),
        },
      });
    });
  });

  describe('validateQuotaForCreation', () => {
    const mockTenant = {
      id: 'tenant-123',
      companyCode: 'ACME',
    };

    const mockLicense = {
      id: 'license-123',
      tenantId: 'tenant-123',
      licenseType: 'Professional',
      quotaLimit: 100,
      quotaUsed: 50,
      status: 'active',
      isDeleted: false,
      expiresAt: new Date('2025-12-31'),
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    };

    it('should return true when quota is available for single user', async () => {
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);

      const result = await service.validateQuotaForCreation('tenant-123', 1);

      expect(result).toBe(true);
    });

    it('should return true when quota is available for multiple users', async () => {
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);

      const result = await service.validateQuotaForCreation('tenant-123', 10);

      expect(result).toBe(true);
    });

    it('should return false when quota is insufficient', async () => {
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);

      const result = await service.validateQuotaForCreation('tenant-123', 51);

      expect(result).toBe(false);
    });

    it('should return false when quota is exactly at limit', async () => {
      const fullLicense = { ...mockLicense, quotaUsed: 100 };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(fullLicense);

      const result = await service.validateQuotaForCreation('tenant-123', 1);

      expect(result).toBe(false);
    });

    it('should throw BadRequestException for invalid requested count', async () => {
      await expect(service.validateQuotaForCreation('tenant-123', 0)).rejects.toThrow(
        BadRequestException
      );
      await expect(service.validateQuotaForCreation('tenant-123', -1)).rejects.toThrow(
        BadRequestException
      );
    });

    it('should use default count of 1 when not specified', async () => {
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);

      const result = await service.validateQuotaForCreation('tenant-123');

      expect(result).toBe(true);
    });
  });

  describe('getQuotaRecommendations', () => {
    const mockTenant = {
      id: 'tenant-123',
      companyCode: 'ACME',
    };

    it('should provide critical warning at 90% usage', async () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1); // 1 year from now

      const license = {
        id: 'license-123',
        tenantId: 'tenant-123',
        licenseType: 'Professional',
        quotaLimit: 100,
        quotaUsed: 90,
        status: 'active',
        isDeleted: false,
        expiresAt: futureDate,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(license);

      const recommendations = await service.getQuotaRecommendations('tenant-123');

      expect(recommendations.some(r => r.includes('Critical: You have used 90% or more of your quota'))).toBe(true);
    });

    it('should provide warning at 75% usage', async () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1); // 1 year from now

      const license = {
        id: 'license-123',
        tenantId: 'tenant-123',
        licenseType: 'Professional',
        quotaLimit: 100,
        quotaUsed: 75,
        status: 'active',
        isDeleted: false,
        expiresAt: futureDate,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(license);

      const recommendations = await service.getQuotaRecommendations('tenant-123');

      expect(recommendations.some(r => r.includes('Warning: You have used 75% or more of your quota'))).toBe(true);
    });

    it('should provide notice at 50% usage', async () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1); // 1 year from now

      const license = {
        id: 'license-123',
        tenantId: 'tenant-123',
        licenseType: 'Professional',
        quotaLimit: 100,
        quotaUsed: 50,
        status: 'active',
        isDeleted: false,
        expiresAt: futureDate,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(license);

      const recommendations = await service.getQuotaRecommendations('tenant-123');

      expect(recommendations.some(r => r.includes('Notice: You have used 50% or more of your quota'))).toBe(true);
    });

    it('should provide recommendation when quota is full', async () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1); // 1 year from now

      const license = {
        id: 'license-123',
        tenantId: 'tenant-123',
        licenseType: 'Professional',
        quotaLimit: 100,
        quotaUsed: 100,
        status: 'active',
        isDeleted: false,
        expiresAt: futureDate,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(license);

      const recommendations = await service.getQuotaRecommendations('tenant-123');

      expect(recommendations.some(r => r.includes('You have reached your quota limit'))).toBe(true);
    });

    it('should provide recommendation for low available quota', async () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1); // 1 year from now

      const license = {
        id: 'license-123',
        tenantId: 'tenant-123',
        licenseType: 'Professional',
        quotaLimit: 100,
        quotaUsed: 97,
        status: 'active',
        isDeleted: false,
        expiresAt: futureDate,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(license);

      const recommendations = await service.getQuotaRecommendations('tenant-123');

      expect(recommendations.some(r => r.includes('You have only 3 user slot(s) remaining'))).toBe(true);
    });

    it('should provide recommendation for expiring license', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 15); // 15 days from now

      const license = {
        id: 'license-123',
        tenantId: 'tenant-123',
        licenseType: 'Professional',
        quotaLimit: 100,
        quotaUsed: 50,
        status: 'active',
        isDeleted: false,
        expiresAt: futureDate,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(license);

      const recommendations = await service.getQuotaRecommendations('tenant-123');

      expect(recommendations.some(r => r.includes('Your license will expire in'))).toBe(true);
    });

    it('should provide recommendation for expired license', async () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 5); // 5 days ago

      const license = {
        id: 'license-123',
        tenantId: 'tenant-123',
        licenseType: 'Professional',
        quotaLimit: 100,
        quotaUsed: 50,
        status: 'active',
        isDeleted: false,
        expiresAt: pastDate,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(license);

      const recommendations = await service.getQuotaRecommendations('tenant-123');

      expect(recommendations.some(r => r.includes('Your license has expired'))).toBe(true);
    });

    it('should return empty array when no recommendations needed', async () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1); // 1 year from now

      const license = {
        id: 'license-123',
        tenantId: 'tenant-123',
        licenseType: 'Professional',
        quotaLimit: 100,
        quotaUsed: 10,
        status: 'active',
        isDeleted: false,
        expiresAt: futureDate,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(license);

      const recommendations = await service.getQuotaRecommendations('tenant-123');

      expect(recommendations).toHaveLength(0);
    });
  });

  describe('getQuotaStatusWithRecommendations', () => {
    const mockTenant = {
      id: 'tenant-123',
      companyCode: 'ACME',
    };

    const mockLicense = {
      id: 'license-123',
      tenantId: 'tenant-123',
      licenseType: 'Professional',
      quotaLimit: 100,
      quotaUsed: 50,
      status: 'active',
      isDeleted: false,
      expiresAt: new Date('2025-12-31'),
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    };

    it('should return quota status with recommendations', async () => {
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);

      const result = await service.getQuotaStatusWithRecommendations('tenant-123');

      expect(result.quota).toBeDefined();
      expect(result.message).toContain('Quota status: 50/100 used (50%)');
      expect(result.quota.tenantId).toBe('tenant-123');
      expect(result.quota.companyCode).toBe('ACME');
    });

    it('should include quota limit reached message', async () => {
      const fullLicense = { ...mockLicense, quotaUsed: 100 };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(fullLicense);

      const result = await service.getQuotaStatusWithRecommendations('tenant-123');

      expect(result.message).toContain('Quota limit reached');
    });

    it('should include low slots remaining message', async () => {
      const lowLicense = { ...mockLicense, quotaUsed: 97 };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(lowLicense);

      const result = await service.getQuotaStatusWithRecommendations('tenant-123');

      expect(result.message).toContain('Only 3 slot(s) remaining');
    });

    it('should include recommendations when available', async () => {
      const highUsageLicense = { ...mockLicense, quotaUsed: 90 };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(highUsageLicense);

      const result = await service.getQuotaStatusWithRecommendations('tenant-123');

      expect(result.recommendations).toBeDefined();
      expect(result.recommendations!.length).toBeGreaterThan(0);
    });

    it('should not include recommendations when none needed', async () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1); // 1 year from now

      const lowUsageLicense = { ...mockLicense, quotaUsed: 10, expiresAt: futureDate };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(lowUsageLicense);

      const result = await service.getQuotaStatusWithRecommendations('tenant-123');

      expect(result.recommendations).toBeUndefined();
    });
  });

  describe('getActiveTenantAdminCount', () => {
    it('should return count of active tenant_admin users', async () => {
      mockCentralPrismaClient.centralUser.count.mockResolvedValue(5);

      const result = await service.getActiveTenantAdminCount('tenant-123');

      expect(result).toBe(5);
      expect(prisma.centralUser.count).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-123',
          role: 'admin',
          status: 'active',
          isDeleted: false,
        },
      });
    });

    it('should return zero when no active tenant_admin users', async () => {
      mockCentralPrismaClient.centralUser.count.mockResolvedValue(0);

      const result = await service.getActiveTenantAdminCount('tenant-123');

      expect(result).toBe(0);
    });
  });

  describe('enforceQuotaForTenantAdminCreation', () => {
    const mockTenant = {
      id: 'tenant-123',
      companyCode: 'ACME',
    };

    const mockLicense = {
      id: 'license-123',
      tenantId: 'tenant-123',
      licenseType: 'Professional',
      quotaLimit: 100,
      quotaUsed: 50,
      status: 'active',
      isDeleted: false,
      expiresAt: new Date('2025-12-31'),
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    };

    it('should pass when quota is available', async () => {
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);

      await expect(
        service.enforceQuotaForTenantAdminCreation('tenant-123', 1)
      ).resolves.not.toThrow();
    });

    it('should throw BadRequestException when quota is exceeded', async () => {
      const fullLicense = { ...mockLicense, quotaUsed: 100 };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(fullLicense);

      await expect(
        service.enforceQuotaForTenantAdminCreation('tenant-123', 1)
      ).rejects.toThrow(BadRequestException);
    });

    it('should include quota status in error', async () => {
      const fullLicense = { ...mockLicense, quotaUsed: 100 };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(fullLicense);

      try {
        await service.enforceQuotaForTenantAdminCreation('tenant-123', 1);
        fail('Should have thrown BadRequestException');
      } catch (error: any) {
        expect(error.response.quotaStatus).toBeDefined();
        expect(error.response.quotaStatus.quotaLimit).toBe(100);
        expect(error.response.quotaStatus.quotaUsed).toBe(100);
      }
    });

    it('should include recommendations in error', async () => {
      const fullLicense = { ...mockLicense, quotaUsed: 100 };
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(fullLicense);

      try {
        await service.enforceQuotaForTenantAdminCreation('tenant-123', 1);
        fail('Should have thrown BadRequestException');
      } catch (error: any) {
        expect(error.response.recommendations).toBeDefined();
        expect(error.response.recommendations.length).toBeGreaterThan(0);
      }
    });

    it('should handle multiple user creation request', async () => {
      mockCentralPrismaClient.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);

      await expect(
        service.enforceQuotaForTenantAdminCreation('tenant-123', 10)
      ).resolves.not.toThrow();
    });
  });

  describe('getTenantLicense', () => {
    const mockLicense = {
      id: 'license-123',
      tenantId: 'tenant-123',
      licenseType: 'Professional',
      quotaLimit: 100,
      quotaUsed: 50,
      status: 'active',
      isDeleted: false,
      expiresAt: new Date('2025-12-31'),
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    };

    it('should return tenant license data', async () => {
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);

      const result = await service.getTenantLicense('tenant-123');

      expect(result).toEqual({
        id: 'license-123',
        tenantId: 'tenant-123',
        licenseType: 'Professional',
        quotaLimit: 100,
        quotaUsed: 50,
        expirationDate: mockLicense.expiresAt,
        isActive: true,
        createdAt: mockLicense.createdAt,
        updatedAt: mockLicense.updatedAt,
      });
    });

    it('should throw NotFoundException when license not found', async () => {
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(null);

      await expect(service.getTenantLicense('tenant-123')).rejects.toThrow(
        NotFoundException
      );
    });

    it('should handle license without expiration date', async () => {
      const noExpiryLicense = { ...mockLicense, expiresAt: null };
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(noExpiryLicense);

      const result = await service.getTenantLicense('tenant-123');

      expect(result.expirationDate).toBeUndefined();
    });
  });

  describe('incrementQuotaUsage', () => {
    const mockLicense = {
      id: 'license-123',
      tenantId: 'tenant-123',
      quotaUsed: 50,
      quotaLimit: 100,
      status: 'active',
      isDeleted: false,
    };

    it('should increment quota usage by 1 by default', async () => {
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);
      mockCentralPrismaClient.tenantLicense.update.mockResolvedValue({
        ...mockLicense,
        quotaUsed: 51,
      });

      await service.incrementQuotaUsage('tenant-123');

      expect(prisma.tenantLicense.update).toHaveBeenCalledWith({
        where: { id: 'license-123' },
        data: {
          quotaUsed: 51,
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should increment quota usage by specified count', async () => {
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);
      mockCentralPrismaClient.tenantLicense.update.mockResolvedValue({
        ...mockLicense,
        quotaUsed: 55,
      });

      await service.incrementQuotaUsage('tenant-123', 5);

      expect(prisma.tenantLicense.update).toHaveBeenCalledWith({
        where: { id: 'license-123' },
        data: {
          quotaUsed: 55,
          updatedAt: expect.any(Date),
        },
      });
    });
  });

  describe('decrementQuotaUsage', () => {
    const mockLicense = {
      id: 'license-123',
      tenantId: 'tenant-123',
      quotaUsed: 50,
      quotaLimit: 100,
      status: 'active',
      isDeleted: false,
    };

    it('should decrement quota usage by 1 by default', async () => {
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);
      mockCentralPrismaClient.tenantLicense.update.mockResolvedValue({
        ...mockLicense,
        quotaUsed: 49,
      });

      await service.decrementQuotaUsage('tenant-123');

      expect(prisma.tenantLicense.update).toHaveBeenCalledWith({
        where: { id: 'license-123' },
        data: {
          quotaUsed: 49,
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should decrement quota usage by specified count', async () => {
      mockCentralPrismaClient.tenantLicense.findFirst.mockResolvedValue(mockLicense);
      mockCentralPrismaClient.tenantLicense.update.mockResolvedValue({
        ...mockLicense,
        quotaUsed: 45,
      });

      await service.decrementQuotaUsage('tenant-123', 5);

      expect(prisma.tenantLicense.update).toHaveBeenCalledWith({
        where: { id: 'license-123' },
        data: {
          quotaUsed: 45,
          updatedAt: expect.any(Date),
        },
      });
    });
  });
});
