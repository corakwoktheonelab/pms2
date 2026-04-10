import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';

export class RegisterExternalBomUploadDto {
  @IsIn(['SBOM', 'HBOM'])
  documentKind!: 'SBOM' | 'HBOM';

  @IsString()
  originalFileName!: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  @IsOptional()
  @IsString()
  documentFormat?: string;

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
  externalReference?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsIn(['SSO_FILE_GATEWAY'])
  storageProvider!: 'SSO_FILE_GATEWAY';

  @IsString()
  fileAssetId!: string;

  @IsString()
  uploadSessionId!: string;

  @IsOptional()
  @IsString()
  serviceKey?: string;

  @IsOptional()
  @IsString()
  bucketName?: string;

  @IsOptional()
  @IsString()
  objectKey?: string;
}
