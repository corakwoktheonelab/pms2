import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateEndpointDto {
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
  @MaxLength(255)
  credentialRef?: string;

  @IsOptional()
  @IsString()
  dbPassword?: string;

  @IsOptional()
  @IsIn(['disable', 'require', 'verify_ca', 'verify_full'])
  sslMode?: 'disable' | 'require' | 'verify_ca' | 'verify_full';

  @IsOptional()
  @IsIn(['tlsv1_2', 'tlsv1_3'])
  tlsMinVersion?: 'tlsv1_2' | 'tlsv1_3';

  @IsOptional()
  @IsBoolean()
  tlsVerifyServerCert?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  tlsServerName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  caCertRef?: string;

  @IsOptional()
  @IsInt()
  @Min(500)
  @Max(30000)
  connectTimeoutMs?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  poolMin?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  poolMax?: number;
}
