import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateCaseIntakeDto {
  @IsString()
  intakeSourceType!: string;

  @IsISO8601()
  intakeReceivedAt!: string;

  @IsOptional()
  @IsString()
  intakeReferenceId?: string;

  @IsOptional()
  @IsString()
  sourceContact?: string;

  @IsString()
  sourceSummary!: string;

  @IsOptional()
  @IsISO8601()
  awarenessAt?: string;

  @IsOptional()
  @IsString()
  awarenessBasis?: string;

  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH'])
  evidenceConfidence?: 'LOW' | 'MEDIUM' | 'HIGH';

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  productReleaseIds?: string[];

  @IsOptional()
  @IsString()
  linkedSbomId?: string;

  @IsOptional()
  @IsString()
  linkedHbomId?: string;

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
