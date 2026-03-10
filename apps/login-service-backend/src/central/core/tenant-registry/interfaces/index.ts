// Core data model interfaces
export * from './user-creation.interface';
export * from './tenant-registration.interface';
export * from './database-provisioning.interface';
export * from './audit-trail.interface';

// Explicit exports to avoid conflicts
export {
  TenantUserApprovalRequest,
  TenantUserApprovalPayload,
  ApprovalFilters,
  ApprovalQueueResponse,
  BulkApprovalRequest,
  BulkApprovalResponse,
  BulkApprovalError,
  BulkApprovalResult,
  ApprovalHistoryFilters,
  ApprovalHistoryResponse,
  IApprovalService,
  CreateApprovalRequestDto,
  ApprovalRequestResponse,
  ApprovalStatistics
} from './approval-system.interface';

export {
  QuotaStatusResponse,
  IQuotaManagementService,
  TenantLicenseData
} from './quota-management.interface';

// Use ApprovalDecision from approval-system.interface as the primary export
export { ApprovalDecision } from './approval-system.interface';
// Use QuotaStatus from quota-management.interface as the primary export  
export { QuotaStatus } from './quota-management.interface';

// Validation interfaces
export interface ValidationResult {
  isValid: boolean;
  message: string;
  field: string;
  suggestions?: string[];
  sanitizedValue?: string;
  metadata?: Record<string, any>;
}

// Service interfaces
export interface IValidationService {
  validateField(field: string, value: string, context?: Record<string, any>): Promise<ValidationResult>;
  validateEmail(email: string, tenantId?: string, excludeUserId?: string): Promise<ValidationResult>;
  validatePhone(phoneNumber: string, tenantId?: string, excludeUserId?: string): Promise<ValidationResult>;
  validateCompanyCode(companyCode: string, excludeTenantId?: string): Promise<ValidationResult>;
  validatePassword(password: string, userRole?: string): Promise<ValidationResult>;
  sanitizeInput(input: string, type?: 'text' | 'html' | 'sql' | 'filepath', maxLength?: number): string;
}

export interface IPasswordService {
  generateSecurePassword(options?: any): any;
  generatePasswordOptions(count?: number, userRole?: string): any[];
  validatePasswordStrength(password: string, userRole?: string): any;
  generateMemorablePassword(userRole?: string): any;
}

// Role-based constraints
export interface RoleConstraints {
  userRole: 'central_admin' | 'tenant_admin';
  targetUserType: 'central_admin' | 'tenant_admin' | 'tenant_user';
  maxNameLength: number;
  maxNotesLength: number;
  requiresApproval: boolean;
  canSetPrivileges: boolean;
  canCreateTenantAdmin: boolean;
  canCreateTenantUser: boolean;
}

// Form validation context
export interface ValidationContext {
  userRole?: 'central_admin' | 'tenant_admin';
  targetUserType?: 'central_admin' | 'tenant_admin' | 'tenant_user';
  tenantId?: string;
  companyCode?: string;
  excludeUserId?: string;
  maxLength?: number;
  required?: boolean;
  customRules?: string[];
}