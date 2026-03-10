import { IsString, IsNumber, IsBoolean, IsOptional, IsDateString, IsArray, Min, Max } from 'class-validator';

/**
 * Quota Status DTO
 */
export class QuotaStatusDto {
  @IsString()
  tenantId: string;

  @IsString()
  companyCode: string;

  @IsNumber()
  @Min(0)
  quotaLimit: number;

  @IsNumber()
  @Min(0)
  quotaUsed: number;

  @IsNumber()
  @Min(0)
  quotaAvailable: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  quotaPercentageUsed: number;

  @IsBoolean()
  canCreateMore: boolean;

  @IsString()
  licenseType: string;

  @IsOptional()
  @IsDateString()
  expirationDate?: string;
}

/**
 * Quota Status Response DTO
 */
export class QuotaStatusResponseDto {
  quota: QuotaStatusDto;

  @IsString()
  message: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  recommendations?: string[];
}

/**
 * Quota Validation Request DTO
 */
export class QuotaValidationRequestDto {
  @IsString()
  tenantId: string;

  @IsNumber()
  @Min(1)
  requestedCount: number;
}

/**
 * Quota Validation Response DTO
 */
export class QuotaValidationResponseDto {
  @IsBoolean()
  canCreate: boolean;

  @IsString()
  message: string;

  @IsOptional()
  @IsNumber()
  availableSlots?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  recommendations?: string[];
}

/**
 * Quota Update Request DTO
 */
export class QuotaUpdateRequestDto {
  @IsString()
  tenantId: string;

  @IsNumber()
  increment: number; // Can be negative for decrements
}

/**
 * Tenant License DTO
 */
export class TenantLicenseDto {
  @IsString()
  id: string;

  @IsString()
  tenantId: string;

  @IsString()
  licenseType: string;

  @IsNumber()
  @Min(0)
  quotaLimit: number;

  @IsNumber()
  @Min(0)
  quotaUsed: number;

  @IsOptional()
  @IsDateString()
  expirationDate?: string;

  @IsBoolean()
  isActive: boolean;

  createdAt: Date;
  updatedAt: Date;
}