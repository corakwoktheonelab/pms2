import { IsEnum, IsOptional, IsString, IsUrl } from 'class-validator';
import { ReportSubmissionMode } from '@os/prisma-tools/tenant';

export class SubmitReportArtifactDto {
  @IsOptional()
  @IsString()
  packageId?: string;

  @IsOptional()
  @IsString()
  destination?: string;

  @IsOptional()
  @IsEnum(ReportSubmissionMode)
  submissionMode?: ReportSubmissionMode;

  @IsOptional()
  @IsString()
  submittedText?: string;

  @IsOptional()
  @IsString()
  receiptId?: string;

  @IsOptional()
  @IsString()
  platformReference?: string;

  @IsOptional()
  @IsUrl()
  receiptUrl?: string;

  @IsOptional()
  @IsString()
  owner?: string;

  @IsOptional()
  @IsString()
  ownerUserId?: string;

  @IsOptional()
  @IsString()
  responseSummary?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
