import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateEndpointDto {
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

  @ApiPropertyOptional({ example: 'env:TENANT_00001_DB_PASSWORD', description: 'Credential reference, typically backed by environment variables.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialRef?: string;

  @ApiPropertyOptional({ example: 'enc:v1:...', description: 'Encrypted password override used for endpoint rotation.' })
  @IsOptional()
  @IsString()
  dbPassword?: string;

  @ApiPropertyOptional({ example: 'require', enum: ['disable', 'require', 'verify_ca', 'verify_full'], description: 'SSL mode for the database connection.' })
  @IsOptional()
  @IsIn(['disable', 'require', 'verify_ca', 'verify_full'])
  sslMode?: 'disable' | 'require' | 'verify_ca' | 'verify_full';

  @ApiPropertyOptional({ example: 'tlsv1_3', enum: ['tlsv1_2', 'tlsv1_3'], description: 'Minimum TLS version.' })
  @IsOptional()
  @IsIn(['tlsv1_2', 'tlsv1_3'])
  tlsMinVersion?: 'tlsv1_2' | 'tlsv1_3';

  @ApiPropertyOptional({ example: true, description: 'Whether to verify the database server certificate.' })
  @IsOptional()
  @IsBoolean()
  tlsVerifyServerCert?: boolean;

  @ApiPropertyOptional({ example: 'tenant-00001-db.internal', description: 'Optional TLS server name indication.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  tlsServerName?: string;

  @ApiPropertyOptional({ example: 'env:TENANT_00001_DB_CA_PEM', description: 'Reference to the CA certificate PEM.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  caCertRef?: string;

  @ApiPropertyOptional({ example: 3000, description: 'Connection timeout in milliseconds.' })
  @IsOptional()
  @IsInt()
  @Min(500)
  @Max(30000)
  connectTimeoutMs?: number;

  @ApiPropertyOptional({ example: 1, description: 'Minimum pool size.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  poolMin?: number;

  @ApiPropertyOptional({ example: 20, description: 'Maximum pool size.' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  poolMax?: number;
}
