/**
 * Central Admin Data Interface
 * For creating additional central administrators
 */
export interface CentralAdminData {
  fullName: string;                    // Required, 2-50 characters
  contactEmail: string;                // Required, valid email format
  phoneNumber: string;                 // Required, international format
  passwordOption: 'auto' | 'manual';   // Required
  manualPassword?: string;             // Required if passwordOption is 'manual'
  administrativePrivileges: string[];  // Required, list of admin privileges
  notes?: string;                      // Optional, max 500 characters
  
  // Metadata
  createdBy: string;                   // User ID of creator
  createdAt: Date;                     // Creation timestamp
  lastModified: Date;                  // Last modification timestamp
}

/**
 * Tenant User Data Interface
 * For creating tenant users within a tenant context
 */
export interface TenantUserData {
  fullName: string;                    // Required, 2-50 characters
  contactEmail: string;                // Required, valid email format
  phoneNumber: string;                 // Required, international format
  passwordOption: 'auto' | 'manual';   // Required
  manualPassword?: string;             // Required if passwordOption is 'manual'
  roleAssignment: string;              // Required, tenant role
  permissions: string[];               // Required, list of permissions
  notes?: string;                      // Optional, max 500 characters
  
  // Tenant Context
  tenantId: string;                    // Required, tenant identifier
  companyCode: string;                 // Required, tenant code
  
  // Metadata
  createdBy: string;                   // User ID of creator (tenant_admin)
  createdAt: Date;                     // Creation timestamp
  lastModified: Date;                  // Last modification timestamp
}

/**
 * Batch User Data Interface
 * For batch creation of tenant users
 */
export interface BatchUserData {
  fullName: string;
  contactEmail: string;
  phoneNumber: string;
  roleAssignment: string;
  permissions: string[];
  notes?: string;
}

/**
 * Batch Processing Status
 */
export interface BatchProcessingStatus {
  totalUsers: number;
  processedUsers: number;
  successCount: number;
  failureCount: number;
  errors: BatchError[];
  batchId: string;
}

/**
 * Batch Error
 */
export interface BatchError {
  rowNumber: number;
  field: string;
  message: string;
  value?: any;
}

/**
 * Batch Processing Result
 */
export interface BatchProcessingResult {
  batchId: string;
  totalUsers: number;
  successCount: number;
  failureCount: number;
  errors: BatchError[];
  approvalRequestIds: string[];
}

/**
 * Created User Response
 */
export interface CreatedUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  tenantId?: string;
  companyCode?: string;
  temporaryPassword?: string;
  createdAt: Date;
}

/**
 * Approval Request Interface
 * For tenant user creation approval workflow
 */
export interface ApprovalRequest {
  id: string;
  tenantId: string;
  companyCode: string;
  tenantUserId: string;
  requestedBy: string;
  payload: TenantUserData;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewComment?: string;
  createdAt: Date;
  batchId?: string;
}

/**
 * Approval Decision Interface
 */
export interface ApprovalDecision {
  status: 'approved' | 'rejected';
  reviewComment?: string;
  reviewedBy: string;
  reviewedAt: Date;
}

/**
 * Quota Status Interface
 */
export interface QuotaStatus {
  tenantId: string;
  quotaLimit: number;
  quotaUsed: number;
  quotaAvailable: number;
  canCreate: boolean;
  message: string;
}

/**
 * User Creation Form Data Union Type
 */
export type UserCreationFormData = TenantRegistrationData | CentralAdminData | TenantUserData;

// Import TenantRegistrationData from tenant-registration interface
import { TenantRegistrationData } from './tenant-registration.interface';