import { IsOptional, IsString } from 'class-validator';

export class LinkBomDocumentProductDto {
  @IsString()
  productReleaseId!: string;

  @IsOptional()
  @IsString()
  linkedByUserId?: string;

  @IsOptional()
  @IsString()
  linkageRole?: string;

  @IsOptional()
  @IsString()
  linkageSource?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
