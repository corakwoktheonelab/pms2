/**
 * Quota Status Interface
 */
export interface QuotaStatus {
  tenantId: string;
  companyCode: string;
  quotaLimit: number;
  quotaUsed: number;
  quotaAvailable: number;
  quotaPercentageUsed: number;
  canCreateMore: boolean;
  licenseType: string;
  expirationDate?: Date;
}

/**
 * Quota Status Response
 */
export interface QuotaStatusResponse {
  quota: QuotaStatus;
  message: string;
  recommendations?: string[];
}

/**
 * Quota Management Service Interface
 */
export interface IQuotaManagementService {
  checkQuotaAvailability(tenantId: string): Promise<QuotaStatus>;
  updateQuotaUsage(tenantId: string, increment: number): Promise<void>;
  validateQuotaForCreation(tenantId: string, requestedCount: number): Promise<boolean>;
  getQuotaRecommendations(tenantId: string): Promise<string[]>;
}

/**
 * Tenant License Data
 */
export interface TenantLicenseData {
  id: string;
  tenantId: string;
  licenseType: string;
  quotaLimit: number;
  quotaUsed: number;
  expirationDate?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}