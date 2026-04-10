import { IsOptional, IsString } from 'class-validator';

export class ApproveReportArtifactDto {
  @IsOptional()
  @IsString()
  packageId?: string;

  @IsOptional()
  @IsString()
  owner?: string;

  @IsOptional()
  @IsString()
  ownerUserId?: string;

  @IsOptional()
  @IsString()
  approvalNote?: string;

  @IsOptional()
  @IsString()
  handoffNote?: string;
}
