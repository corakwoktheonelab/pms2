import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsISO8601,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateSecurityCaseDto {
  @IsOptional()
  @IsString()
  caseKey?: string;

  @IsEnum(['CRITICAL', 'HIGH', 'MEDIUM'])
  severity!: 'CRITICAL' | 'HIGH' | 'MEDIUM';

  @IsEnum([
    'ACTIVELY_EXPLOITED_VULNERABILITY',
    'SEVERE_INCIDENT',
    'OTHER_VULNERABILITY',
  ])
  caseType!:
    | 'ACTIVELY_EXPLOITED_VULNERABILITY'
    | 'SEVERE_INCIDENT'
    | 'OTHER_VULNERABILITY';

  @IsOptional()
  @IsString()
  vulnerabilityId?: string;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  references?: string[];

  @IsOptional()
  @IsISO8601()
  awarenessAt?: string;

  @IsOptional()
  @IsString()
  awarenessBasis?: string;

  @IsOptional()
  @IsString()
  ownerTeam?: string;

  @IsOptional()
  @IsString()
  discoverySource?: string;

  @IsOptional()
  @IsString()
  exploitabilitySummary?: string;

  @IsOptional()
  @IsString()
  customerImpactSummary?: string;

  @IsOptional()
  @IsString()
  mitigationPlan?: string;

  @IsOptional()
  @IsString()
  workaround?: string;

  @IsOptional()
  @IsString()
  communicationStatus?: string;

  @IsOptional()
  @IsString()
  authorityStatus?: string;

  @IsOptional()
  @IsString()
  evidenceStatus?: string;

  @IsOptional()
  @IsString()
  nextAction?: string;

  @IsOptional()
  @IsISO8601()
  nextDueAt?: string;

  @IsOptional()
  @IsString()
  mainEstablishmentCountryCode?: string;

  @IsOptional()
  @IsString()
  coordinatingCsirtCode?: string;

  @IsOptional()
  @IsISO8601()
  fixAvailableAt?: string;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  productReleaseIds?: string[];
}
