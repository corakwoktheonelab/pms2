import { IsString, IsEnum, IsOptional, IsDateString, IsArray, IsNumber, MinLength, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Approval Decision DTO
 */
export class ApprovalDto {
  @IsEnum(['approved', 'rejected'])
  status: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewComment?: string;
}

/**
 * Rejection DTO
 */
export class RejectionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  reviewComment: string;
}

/**
 * Bulk Approval DTO
 */
export class BulkApprovalDto {
  @IsArray()
  @IsString({ each: true })
  requestIds: string[];

  @IsEnum(['approved', 'rejected'])
  status: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewComment?: string;
}

/**
 * Approval Filters DTO
 */
export class ApprovalFiltersDto {
  @IsOptional()
  @IsEnum(['pending', 'approved', 'rejected'])
  status?: 'pending' | 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  tenantId?: string;

  @IsOptional()
  @IsString()
  companyCode?: string;

  @IsOptional()
  @IsString()
  requestedBy?: string;

  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @IsOptional()
  @IsString()
  batchId?: string;
}

/**
 * History Filters DTO
 */
export class HistoryFiltersDto {
  @IsOptional()
  @IsString()
  reviewedBy?: string;

  @IsOptional()
  @IsEnum(['approved', 'rejected'])
  status?: 'approved' | 'rejected';

  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;

  @IsOptional()
  @IsString()
  companyCode?: string;
}

/**
 * Approval Queue Response DTO
 */
export class ApprovalQueueResponseDto {
  requests: TenantUserApprovalRequestDto[];
  totalCount: number;
  pendingCount: number;
  filters: ApprovalFiltersDto;
}

/**
 * Tenant User Approval Request DTO
 */
export class TenantUserApprovalRequestDto {
  @IsString()
  id: string;

  @IsString()
  tenantId: string;

  @IsString()
  companyCode: string;

  @IsString()
  tenantUserId: string;

  @IsString()
  requestedBy: string;

  payload: any; // TenantUserData

  @IsEnum(['pending', 'approved', 'rejected'])
  status: 'pending' | 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  reviewedBy?: string;

  @IsOptional()
  reviewedAt?: Date;

  @IsOptional()
  @IsString()
  reviewComment?: string;

  createdAt: Date;

  @IsOptional()
  @IsString()
  batchId?: string;
}

/**
 * Bulk Approval Response DTO
 */
export class BulkApprovalResponseDto {
  processedCount: number;
  successCount: number;
  failureCount: number;
  errors: BulkApprovalErrorDto[];
}

/**
 * Bulk Approval Error DTO
 */
export class BulkApprovalErrorDto {
  @IsString()
  requestId: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsString()
  errorDetails?: string;
}

/**
 * Approval History Response DTO
 */
export class ApprovalHistoryResponseDto {
  requests: TenantUserApprovalRequestDto[];
  totalCount: number;
  filters: HistoryFiltersDto;
}