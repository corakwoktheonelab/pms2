import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateTenantConnectionDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  dbHost?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  dbPort?: number;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  dbName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  dbUser?: string;

  @IsOptional()
  @IsString()
  dbPassword?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialRef?: string;

  @IsOptional()
  @IsIn(['active', 'draining'])
  status?: 'active' | 'draining';
}
