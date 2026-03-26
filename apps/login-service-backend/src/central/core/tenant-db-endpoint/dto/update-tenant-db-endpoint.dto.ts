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
  @ApiPropertyOptional({ example: 'tenant-b-db.example.internal', description: '資料庫主機名稱或 IP 位址。' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  dbHost?: string;

  @ApiPropertyOptional({ example: 5432, description: '資料庫連接埠。' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  dbPort?: number;

  @ApiPropertyOptional({ example: 'tenant_b_db', description: '資料庫名稱。' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  dbName?: string;

  @ApiPropertyOptional({ example: 'postgres', description: '資料庫登入帳號。' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  dbUser?: string;

  @ApiPropertyOptional({ example: 'env:TENANT_ONE_DB_PASSWORD', description: '外部密碼參考，例如環境變數名稱。' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialRef?: string;

  @ApiPropertyOptional({ example: 'enc:v1:...', description: '加密後的資料庫密碼。' })
  @IsOptional()
  @IsString()
  dbPassword?: string;

  @ApiPropertyOptional({
    enum: ['disable', 'require', 'verify_ca', 'verify_full'],
    example: 'require',
    description: 'SSL 連線模式。',
  })
  @IsOptional()
  @IsIn(['disable', 'require', 'verify_ca', 'verify_full'])
  sslMode?: 'disable' | 'require' | 'verify_ca' | 'verify_full';

  @ApiPropertyOptional({
    enum: ['tlsv1_2', 'tlsv1_3'],
    example: 'tlsv1_3',
    description: 'TLS 最低版本要求。',
  })
  @IsOptional()
  @IsIn(['tlsv1_2', 'tlsv1_3'])
  tlsMinVersion?: 'tlsv1_2' | 'tlsv1_3';

  @ApiPropertyOptional({ example: true, description: '是否驗證資料庫伺服器憑證。' })
  @IsOptional()
  @IsBoolean()
  tlsVerifyServerCert?: boolean;

  @ApiPropertyOptional({ example: 'tenant-b-db.example.internal', description: 'TLS 伺服器名稱。' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  tlsServerName?: string;

  @ApiPropertyOptional({ example: 'env:TENANT_ONE_DB_CA_PEM', description: 'CA 憑證參考來源。' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  caCertRef?: string;

  @ApiPropertyOptional({ example: 3000, description: '資料庫連線逾時，單位為毫秒。' })
  @IsOptional()
  @IsInt()
  @Min(500)
  @Max(30000)
  connectTimeoutMs?: number;

  @ApiPropertyOptional({ example: 1, description: '連線池最小連線數。' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  poolMin?: number;

  @ApiPropertyOptional({ example: 20, description: '連線池最大連線數。' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  poolMax?: number;
}
