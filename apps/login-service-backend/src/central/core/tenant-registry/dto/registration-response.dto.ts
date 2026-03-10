import { IsString, IsBoolean, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Validation Error DTO
 * Represents a single field validation error
 */
export class ValidationError {
  @IsString()
  field: string;

  @IsString()
  message: string;
}

/**
 * Registration Response DTO
 * Standardized response format for tenant registration submissions
 * 
 * Success response (201):
 * - success: true
 * - registrationId: string
 * - message: string
 * 
 * Validation error response (400):
 * - success: false
 * - message: string
 * - errors: ValidationError[]
 * 
 * Conflict error response (409):
 * - success: false
 * - message: string
 * - conflictField: string
 * 
 * Server error response (500):
 * - success: false
 * - message: string
 */
export class RegistrationResponseDto {
  @IsBoolean()
  success: boolean;

  @IsString()
  @IsOptional()
  registrationId?: string;

  @IsString()
  message: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ValidationError)
  @IsOptional()
  errors?: ValidationError[];

  @IsString()
  @IsOptional()
  conflictField?: string;
}
