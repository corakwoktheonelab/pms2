/**
 * Tenant User Approval Request Interface
 * For managing tenant user creation approval workflow
 */
export interface TenantUserApprovalRequest {
  id: string;                          // Unique approval request ID
  tenantId: string;                    // Reference to tenant
  companyCode: string;                 // Tenant code for quick reference
  tenantUserId: string;                // ID from tenant database
  requestedBy: string;                 // Central user ID (tenant_admin)
  payload: TenantUserApprovalPayload;  // Complete user data snapshot
  status: 'pending' | 'approved' | 'rejected'; // Request status
  reviewedBy?: string;                 // Central admin who reviewed
  reviewedAt?: Date;                   // Review timestamp
  reviewComment?: string;              // Optional review comments
  createdAt: Date;                     // Request creation timestamp
  batchId?: string;                    // Optional batch identifier
}

/**
 * Tenant User Approval Payload
 * Snapshot of user data for approval
 */
export interface TenantUserApprovalPayload {
  fullName: string;
  contactEmail: string;
  phoneNumber: string;
  roleAssignment: string;
  permissions: string[];
  notes?: string;
  passwordOption: 'auto' | 'manual';
  createdBy: string;
  tenantContext: {
    tenantId: string;
    companyCode: string;
    companyName: string;
  };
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
 * Approval Queue Filters
 */
export interface ApprovalFilters {
  status?: 'pending' | 'approved' | 'rejected';
  tenantId?: string;
  companyCode?: string;
  requestedBy?: string;
  dateFrom?: Date;
  dateTo?: Date;
  batchId?: string;
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'reviewedAt' | 'companyCode';
  sortOrder?: 'asc' | 'desc';
}

/**
 * Approval Queue Response
 */
export interface ApprovalQueueResponse {
  requests: TenantUserApprovalRequest[];
  totalCount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  filters: ApprovalFilters;
}

/**
 * Bulk Approval Request
 */
export interface BulkApprovalRequest {
  requestIds: string[];
  decision: ApprovalDecision;
  bulkComment?: string;
}

/**
 * Bulk Approval Response
 */
export interface BulkApprovalResponse {
  processedCount: number;
  successCount: number;
  failureCount: number;
  errors: BulkApprovalError[];
  results: BulkApprovalResult[];
}

/**
 * Bulk Approval Error
 */
export interface BulkApprovalError {
  requestId: string;
  error: string;
  details?: string;
}

/**
 * Bulk Approval Result
 */
export interface BulkApprovalResult {
  requestId: string;
  status: 'success' | 'failed';
  message: string;
  processedAt: Date;
}

/**
 * Approval History Filters
 */
export interface ApprovalHistoryFilters {
  reviewedBy?: string;
  tenantId?: string;
  companyCode?: string;
  status?: 'approved' | 'rejected';
  dateFrom?: Date;
  dateTo?: Date;
  limit?: number;
  offset?: number;
}

/**
 * Approval History Response
 */
export interface ApprovalHistoryResponse {
  history: TenantUserApprovalRequest[];
  totalCount: number;
  filters: ApprovalHistoryFilters;
}

/**
 * Approval Service Interface
 */
export interface IApprovalService {
  createApprovalRequest(requestData: CreateApprovalRequestDto): Promise<TenantUserApprovalRequest>;
  processApprovalDecision(requestId: string, decision: ApprovalDecision): Promise<void>;
  processBulkApprovalDecision(requestIds: string[], decision: ApprovalDecision): Promise<BulkApprovalResponse>;
  getApprovalQueue(filters: ApprovalFilters): Promise<ApprovalQueueResponse>;
  getApprovalHistory(filters: ApprovalHistoryFilters): Promise<ApprovalHistoryResponse>;
  notifyApprovalDecision(requestId: string, decision: ApprovalDecision): Promise<void>;
}

/**
 * Create Approval Request DTO
 */
export interface CreateApprovalRequestDto {
  tenantId: string;
  companyCode: string;
  tenantUserId: string;
  requestedBy: string;
  payload: TenantUserApprovalPayload;
  batchId?: string;
}

/**
 * Approval Request Response
 */
export interface ApprovalRequestResponse {
  approvalRequest: TenantUserApprovalRequest;
  message: string;
  estimatedProcessingTime?: string;
}

/**
 * Approval Statistics
 */
export interface ApprovalStatistics {
  totalRequests: number;
  pendingRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
  averageProcessingTime: number; // in hours
  requestsByTenant: Array<{
    tenantId: string;
    companyCode: string;
    count: number;
  }>;
  requestsByReviewer: Array<{
    reviewerId: string;
    reviewerName: string;
    count: number;
  }>;
}