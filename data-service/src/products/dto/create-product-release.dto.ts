import {
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateProductReleaseDto {
  @IsString()
  familyName!: string;

  @IsOptional()
  @IsString()
  familyCode?: string;

  @IsString()
  category!: string;

  @IsString()
  model!: string;

  @IsString()
  variant!: string;

  @IsString()
  releaseVersion!: string;

  @IsOptional()
  @IsString()
  supportStatus?: string;

  @IsOptional()
  @IsString()
  region?: string;

  @IsOptional()
  @IsString()
  ownerTeam?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  customerDeploymentsCount?: number;

  @IsOptional()
  @IsString()
  customerDeploymentsText?: string;

  @IsOptional()
  @IsString()
  exposureSummary?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  evidenceReadinessPercent?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  supportStartMonth?: string;

  @IsOptional()
  @IsString()
  supportEndMonth?: string;

  @IsOptional()
  @IsString()
  intendedUse?: string;

  @IsOptional()
  @IsString()
  customerSegment?: string;

  @IsOptional()
  @IsString()
  expectedUseBasis?: string;

  @IsOptional()
  @IsString()
  securitySupportType?: string;

  @IsOptional()
  @IsEmail()
  reportingContactEmail?: string;

  @IsOptional()
  @IsString()
  cvdPolicyUrl?: string;

  @IsOptional()
  @IsString()
  userUpdateBehavior?: string;

  @IsOptional()
  @IsString()
  autoUpdateBehavior?: string;

  @IsOptional()
  @IsString()
  sbomLinkageId?: string;

  @IsOptional()
  @IsString()
  hbomLinkageId?: string;
}
