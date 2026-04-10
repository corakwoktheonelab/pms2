import { IsEnum, IsOptional, IsString } from 'class-validator';
import { CaseType } from '@prisma/client';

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
