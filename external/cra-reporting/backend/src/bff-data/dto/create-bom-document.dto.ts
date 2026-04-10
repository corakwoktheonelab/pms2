import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';

export class CreateBomDocumentDto {
  @IsIn(['SBOM', 'HBOM'])
  documentKind!: 'SBOM' | 'HBOM';

  @IsIn(['INLINE_JSON', 'INLINE_TEXT', 'EXTERNAL_URL', 'OBJECT_STORAGE'])
  storageKind!: 'INLINE_JSON' | 'INLINE_TEXT' | 'EXTERNAL_URL' | 'OBJECT_STORAGE';

  @IsOptional()
  @IsString()
  fileName?: string;

  @IsOptional()
  @IsString()
  bomNumber?: string;

  @IsOptional()
  @IsString()
  logicalBomKey?: string;

  @IsOptional()
  @IsString()
  versionLabel?: string;

  @IsOptional()
  @IsString()
  contentType?: string;

  @IsOptional()
  @IsString()
  documentFormat?: string;

  @IsOptional()
  @IsObject()
  rawJson?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  rawText?: string;

  @IsOptional()
  @IsString()
  sourceUrl?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Fa-f0-9]{64}$/, {
    message: 'checksumSha256 must be a 64-character hexadecimal SHA-256 digest',
  })
  checksumSha256?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sizeBytes?: number;

  @IsOptional()
  @IsString()
  productReleaseId?: string;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  linkedProductReleaseIds?: string[];

  @IsOptional()
  @IsString()
  bomBaselineId?: string;

  @IsOptional()
  @IsString()
  externalReference?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
