import { IsOptional, IsString } from 'class-validator';

export class ReclassifySecurityCaseDto {
  @IsString()
  caseType!: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  evidenceBasis?: string;
}
