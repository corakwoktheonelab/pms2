import { IsEnum, IsOptional, IsString } from 'class-validator';
import { CaseType } from '@os/prisma-tools/tenant';

export class ReclassifySecurityCaseDto {
  @IsEnum(CaseType)
  caseType!: CaseType;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  evidenceBasis?: string;
}
