import { Type } from 'class-transformer';
import {
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreateTenantUserDto } from './create-tenant-user.dto';

export class SubmitTenantUserApprovalDto {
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
  @IsEmail()
  requestedByEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  batchName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  batchNotes?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateTenantUserDto)
  users?: CreateTenantUserDto[];
}

export class TenantUserApprovalDecisionDto {
  @IsIn(['approved', 'rejected'])
  status: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  reviewedBy?: string;

  @IsOptional()
  @IsEmail()
  reviewedByEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reviewComment?: string;
}

export class ProvisionTenantUserDto extends CreateTenantUserDto {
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
  @IsEmail()
  requestedByEmail?: string;
}

export class SelfApproveRegistrationDto {
  @IsOptional()
  @IsString()
  reviewedBy?: string;

  @IsOptional()
  @IsEmail()
  reviewedByEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reviewComment?: string;
}
