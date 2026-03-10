import { IsString, IsEmail, IsPhoneNumber, IsOptional, IsEnum, IsObject, IsArray, MinLength, MaxLength } from 'class-validator';

/**
 * Validation DTO
 * For real-time form validation
 */
export class ValidationDto {
  @IsString()
  @MinLength(1)
  field: string;

  @IsString()
  value: string;

  @IsOptional()
  @IsObject()
  context?: Record<string, any>;

  @IsOptional()
  @IsString()
  userRole?: string;

  @IsOptional()
  @IsString()
  targetUserType?: string;
}

/**
 * Validation Response DTO
 */
export class ValidationResponseDto {
  @IsString()
  field: string;

  @IsString()
  value: string;

  isValid: boolean;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  suggestions?: string[];

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Email Validation DTO
 */
export class EmailValidationDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  companyCode?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;

  @IsOptional()
  @IsString()
  excludeUserId?: string;
}

/**
 * Phone Validation DTO
 */
export class PhoneValidationDto {
  @IsPhoneNumber()
  phoneNumber: string;

  @IsOptional()
  @IsString()
  tenantId?: string;

  @IsOptional()
  @IsString()
  excludeUserId?: string;
}

/**
 * Company Code Validation DTO
 */
export class CompanyCodeValidationDto {
  @IsString()
  @MinLength(1)
  @MaxLength(10)
  companyCode: string;

  @IsOptional()
  @IsString()
  excludeTenantId?: string;
}

/**
 * Company Code Validation Response DTO
 */
export class CompanyCodeValidationResponseDto {
  @IsString()
  companyCode: string;

  isAvailable: boolean;

  @IsString()
  message: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  suggestions?: string[];

  @IsOptional()
  formatValid?: boolean;

  @IsOptional()
  @IsString()
  formatMessage?: string;
}

/**
 * Password Validation DTO
 */
export class PasswordValidationDto {
  @IsString()
  @MinLength(1)
  password: string;

  @IsOptional()
  @IsString()
  userRole?: string;
}

/**
 * Password Validation Response DTO
 */
export class PasswordValidationResponseDto {
  @IsString()
  password: string;

  isValid: boolean;

  @IsString()
  message: string;

  score: number; // 0-100

  @IsArray()
  @IsString({ each: true })
  requirements: string[];

  @IsArray()
  @IsString({ each: true })
  failedRequirements: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  suggestions?: string[];
}
