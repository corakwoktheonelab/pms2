import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateTenantDbEndpointDto {
  @ApiPropertyOptional({ example: 'tenant-b-db.example.internal' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  dbHost?: string;

  @ApiPropertyOptional({ example: 5432 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  dbPort?: number;

  @ApiPropertyOptional({ example: 'tenant_b_db' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  dbName?: string;

  @ApiPropertyOptional({ example: 'postgres' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  dbUser?: string;

  @ApiPropertyOptional({ example: 'env:TENANT_ONE_DB_PASSWORD' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialRef?: string;

  @ApiPropertyOptional({ example: 'enc:v1:...' })
  @IsOptional()
  @IsString()
  dbPassword?: string;

  @ApiPropertyOptional({ enum: ['disable', 'require', 'verify_ca', 'verify_full'], example: 'require' })
  @IsOptional()
  @IsIn(['disable', 'require', 'verify_ca', 'verify_full'])
  sslMode?: 'disable' | 'require' | 'verify_ca' | 'verify_full';

  @ApiPropertyOptional({ enum: ['tlsv1_2', 'tlsv1_3'], example: 'tlsv1_3' })
  @IsOptional()
  @IsIn(['tlsv1_2', 'tlsv1_3'])
  tlsMinVersion?: 'tlsv1_2' | 'tlsv1_3';

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  tlsVerifyServerCert?: boolean;

  @ApiPropertyOptional({ example: 'tenant-b-db.example.internal' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  tlsServerName?: string;

  @ApiPropertyOptional({ example: 'env:TENANT_ONE_DB_CA_PEM' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  caCertRef?: string;

  @ApiPropertyOptional({ example: 3000 })
  @IsOptional()
  @IsInt()
  @Min(500)
  @Max(30000)
  connectTimeoutMs?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  poolMin?: number;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  poolMax?: number;
}
