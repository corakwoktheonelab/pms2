import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsPhoneNumber,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class DatabaseConnectionDto {
  @ApiProperty({ example: 'host.docker.internal', description: '資料庫主機名稱或 IP 位址。' })
  @IsString()
  @MinLength(1)
  host: string;

  @ApiProperty({ example: 5432, description: '資料庫連接埠。' })
  @IsNumber()
  @Min(1)
  @Max(65535)
  port: number;

  @ApiProperty({ example: 'tenant_db', description: '資料庫名稱。' })
  @IsString()
  @MinLength(1)
  databaseName: string;

  @ApiProperty({ example: 'postgres', description: '資料庫登入帳號。' })
  @IsString()
  @MinLength(1)
  username: string;

  @ApiProperty({ example: 'Password123!', description: '資料庫登入密碼。' })
  @IsString()
  @MinLength(1)
  password: string;

  @ApiPropertyOptional({
    description: '額外的資料庫連線參數，例如 schema 或 SSL 設定。',
    example: { schema: 'public', sslmode: 'disable' },
  })
  @IsOptional()
  @IsObject()
  connectionParameters?: Record<string, any>;
}

export class CoreServicesDto {
  @IsBoolean()
  projectManagementSystem: boolean;

  @IsBoolean()
  basicWorkflowManagementSystem: boolean;
}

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

export class CreateTenantAdminDto {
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

export class DatabaseConnectionTestDto {
  @ApiProperty({
    type: DatabaseConnectionDto,
    description: '要測試的資料庫連線資訊。',
  })
  @ValidateNested()
  @Type(() => DatabaseConnectionDto)
  connectionDetails: DatabaseConnectionDto;
}

export class ConnectionTestResponseDto {
  @ApiProperty({ example: true, description: '是否成功連接到資料庫。' })
  @IsBoolean()
  success: boolean;

  @ApiProperty({ example: '資料庫連線成功', description: '連線測試結果訊息。' })
  @IsString()
  message: string;

  @ApiPropertyOptional({
    example: '連線逾時或認證失敗等錯誤資訊',
    description: '當連線失敗時，回傳更詳細的錯誤內容。',
  })
  @IsOptional()
  @IsString()
  errorDetails?: string;

  @ApiPropertyOptional({ example: 128, description: '資料庫連線耗時，單位為毫秒。' })
  @IsOptional()
  @IsNumber()
  connectionTime?: number;
}
