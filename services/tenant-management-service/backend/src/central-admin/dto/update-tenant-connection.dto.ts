import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateTenantConnectionDto {
  @ApiPropertyOptional({ example: 'tenant-00001-db.internal', description: 'Database host name or IP.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  dbHost?: string;

  @ApiPropertyOptional({ example: 5432, description: 'Database port.' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  dbPort?: number;

  @ApiPropertyOptional({ example: 'tenant_00001_db', description: 'Database name.' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  dbName?: string;

  @ApiPropertyOptional({ example: 'tenant_00001_app', description: 'Database login user.' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  dbUser?: string;

  @ApiPropertyOptional({ example: 'enc:v1:...', description: 'Encrypted password override.' })
  @IsOptional()
  @IsString()
  dbPassword?: string;

  @ApiPropertyOptional({ example: 'env:TENANT_00001_DB_PASSWORD', description: 'Credential reference used for the tenant endpoint.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialRef?: string;

  @ApiPropertyOptional({ example: 'active', enum: ['active', 'draining'], description: 'Endpoint lifecycle status.' })
  @IsOptional()
  @IsIn(['active', 'draining'])
  status?: 'active' | 'draining';
}
