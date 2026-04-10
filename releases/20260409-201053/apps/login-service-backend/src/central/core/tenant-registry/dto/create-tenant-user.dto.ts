import { IsString, IsEmail, IsPhoneNumber, IsEnum, IsOptional, IsArray, MinLength, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Create Tenant User DTO
 * For creating tenant users within a tenant context
 */
export class CreateTenantUserDto {
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  fullName: string;

  @IsEmail()
  @MaxLength(255)
  contactEmail: string;

  @IsPhoneNumber()
  phoneNumber: string;

  @IsEnum(['auto', 'manual'])
  passwordOption: 'auto' | 'manual';

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  manualPassword?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  roleAssignment: string;

  @IsArray()
  @IsString({ each: true })
  permissions: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

/**
 * Batch Create Tenant User DTO
 */
export class BatchCreateTenantUserDto {
  @IsArray()
  @Type(() => CreateTenantUserDto)
  users: CreateTenantUserDto[];

  @IsOptional()
  @IsString()
  @MaxLength(100)
  batchName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  batchNotes?: string;
}

/**
 * Batch User Data DTO
 */
export class BatchUserDataDto {
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  fullName: string;

  @IsEmail()
  @MaxLength(255)
  contactEmail: string;

  @IsPhoneNumber()
  phoneNumber: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  roleAssignment: string;

  @IsArray()
  @IsString({ each: true })
  permissions: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

/**
 * Batch Processing Response DTO
 */
export class BatchProcessingResponseDto {
  @IsString()
  batchId: string;

  totalUsers: number;
  successCount: number;
  failureCount: number;
  errors: BatchErrorDto[];
  approvalRequestIds: string[];
}

/**
 * Batch Error DTO
 */
export class BatchErrorDto {
  rowNumber: number;
  field: string;
  message: string;
  value?: any;
}

/**
 * Approval Request Response DTO
 */
export class ApprovalRequestResponseDto {
  @IsString()
  requestId: string;

  @IsEnum(['pending'])
  status: 'pending';

  @IsString()
  message: string;

  @IsString()
  tenantUserId: string;

  @IsOptional()
  @IsString()
  estimatedProcessingTime?: string;
}