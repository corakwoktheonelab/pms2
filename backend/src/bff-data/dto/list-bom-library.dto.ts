import { IsIn, IsOptional, IsString } from 'class-validator';

export class ListBomLibraryDto {
  @IsOptional()
  @IsIn(['SBOM', 'HBOM'])
  kind?: 'SBOM' | 'HBOM';

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  productReleaseId?: string;
}
