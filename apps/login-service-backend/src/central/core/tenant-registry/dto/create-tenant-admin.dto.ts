import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEmail, IsPhoneNumber, IsEnum, IsOptional, IsBoolean, IsNumber, IsObject, ValidateNested, IsArray, MinLength, MaxLength, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Database Connection DTO
 */
export class DatabaseConnectionDto {
  @ApiProperty({ example: 'gdc-db.example.internal' })
  @IsString()
  @MinLength(1)
  host: string;

  @ApiProperty({ example: 5432 })
  @IsNumber()
  @Min(1)
  @Max(65535)
  port: number;

  @ApiProperty({ example: 'gdc_uat' })
  @IsString()
  @MinLength(1)
  databaseName: string;

  @ApiProperty({ example: 'gdc_app' })
  @IsString()
  @MinLength(1)
  username: string;

  @ApiProperty({ example: 'ExamplePassword#2026' })
  @IsString()
  @MinLength(1)
  password: string;

  @ApiPropertyOptional({
    example: {
      sslmode: 'require',
    },
  })
  @IsOptional()
  @IsObject()
  connectionParameters?: Record<string, any>;
}

/**
 * Core Services DTO
 */
export class CoreServicesDto {
  @IsBoolean()
  projectManagementSystem: boolean;

  @IsBoolean()
  basicWorkflowManagementSystem: boolean;
}

/**
 * Additional Services DTO
 */
export class AdditionalServicesDto {
  @IsBoolean()
  documentManagementSystem: boolean;

  @IsBoolean()
  equipmentManagementSystem: boolean;

  @IsBoolean()
  sampleManagementSystem: boolean;

  @IsBoolean()
  testSuiteManagementSystem: boolean;

  @IsBoolean()
  customizeWorkflowManagementSystem: boolean;
}

/**
 * Create Tenant Admin DTO
 * Comprehensive DTO for tenant admin registration
 */
export class CreateTenantAdminDto {
  // Company Information
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  companyLegalNameEn: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  companyLocalName: string;

  @IsString()
  @MinLength(1)
  @MaxLength(10)
  companyCode: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  businessAccountNumber: string;

  @IsString()
  @MinLength(1)
  @MaxLength(255)
  primaryDomainName: string;

  @IsString()
  @MinLength(2)
  @MaxLength(10)
  countryRegion: string;

  // Contact Information
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  contactPersonName: string;

  @IsPhoneNumber()
  telephoneNumber: string;

  @IsOptional()
  @IsPhoneNumber()
  officePhone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  officeExt?: string;

  @IsOptional()
  @IsPhoneNumber()
  mobilePhone?: string;

  @IsEmail()
  @IsOptional()
  contactEmail?: string;

  @IsString()
  @MinLength(1)
  registeredAddress: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  website?: string;

  // Service Configuration
  @IsEnum(['Basic', 'Professional', 'Premium'])
  registrationPlan: 'Basic' | 'Professional' | 'Premium';

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  subscriptionPeriod: string;

  @IsNumber()
  @Min(1)
  @Max(10000)
  numberOfAuthorizedAccounts: number;

  @ValidateNested()
  @Type(() => CoreServicesDto)
  coreServices: CoreServicesDto;

  @ValidateNested()
  @Type(() => AdditionalServicesDto)
  additionalServices: AdditionalServicesDto;

  // Technical Configuration
  @IsEnum(['self-hosted', 'service-provider'])
  databaseHostingType: 'self-hosted' | 'service-provider';

  @IsOptional()
  @ValidateNested()
  @Type(() => DatabaseConnectionDto)
  databaseConnectionDetails?: DatabaseConnectionDto;

  @IsString()
  @MinLength(2)
  @MaxLength(10)
  preferredLanguage: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

/**
 * Database Connection Test DTO
 */
export class DatabaseConnectionTestDto {
  @ApiProperty({ type: () => DatabaseConnectionDto })
  @ValidateNested()
  @Type(() => DatabaseConnectionDto)
  connectionDetails: DatabaseConnectionDto;
}

/**
 * Connection Test Response DTO
 */
export class ConnectionTestResponseDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  success: boolean;

  @ApiProperty({ example: 'Database connection test completed successfully' })
  @IsString()
  message: string;

  @ApiPropertyOptional({ example: null, nullable: true })
  @IsOptional()
  @IsString()
  errorDetails?: string;

  @ApiPropertyOptional({ example: 42 })
  @IsOptional()
  @IsNumber()
  connectionTime?: number;
}
