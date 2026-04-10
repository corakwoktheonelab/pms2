import { IsBoolean, IsOptional } from 'class-validator';

export class GenerateLanePackageDto {
  @IsOptional()
  @IsBoolean()
  forceNewRevision?: boolean;
}
