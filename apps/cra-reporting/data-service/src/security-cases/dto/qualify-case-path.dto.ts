import { IsIn, IsISO8601, IsOptional, IsString } from 'class-validator';

export class QualifyCasePathDto {
  @IsIn(['ASSESSMENT', 'REPORTABLE'])
  qualificationState!: 'ASSESSMENT' | 'REPORTABLE';

  @IsIn(['AEV', 'SEVERE_INCIDENT', 'NONE'])
  reportingPathType!: 'AEV' | 'SEVERE_INCIDENT' | 'NONE';

  @IsString()
  rationale!: string;

  @IsString()
  evidenceBasis!: string;

  @IsOptional()
  @IsISO8601()
  awarenessLockedAt?: string;

  @IsOptional()
  @IsISO8601()
  nextReviewDueAt?: string;

  @IsOptional()
  @IsString()
  psirtOwnerUserId?: string;

  @IsOptional()
  @IsString()
  productOwnerUserId?: string;

  @IsOptional()
  @IsString()
  complianceOwnerUserId?: string;
}
