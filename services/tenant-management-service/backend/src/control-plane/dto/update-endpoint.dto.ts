import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateEndpointDto {
  @ApiPropertyOptional({ example: 'gdc-db-dr.example.internal', description: '資料庫主機名稱' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  dbHost?: string;

  @ApiPropertyOptional({ example: 5432, description: '資料庫連接埠' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  dbPort?: number;

  @ApiPropertyOptional({ example: 'gdc_uat', description: '資料庫名稱' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  dbName?: string;

  @ApiPropertyOptional({ example: 'gdc_app', description: '資料庫使用者帳號' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  dbUser?: string;

  @ApiPropertyOptional({ example: 'env:GDC_DB_PASSWORD', description: '密碼來源參照，例如環境變數' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialRef?: string;

  @ApiPropertyOptional({ example: 'enc:v1:...', description: '直接提供的加密密碼內容' })
  @IsOptional()
  @IsString()
  dbPassword?: string;

  @ApiPropertyOptional({
    example: 'require',
    enum: ['disable', 'require', 'verify_ca', 'verify_full'],
    description: 'SSL 模式',
  })
  @IsOptional()
  @IsIn(['disable', 'require', 'verify_ca', 'verify_full'])
  sslMode?: 'disable' | 'require' | 'verify_ca' | 'verify_full';

  @ApiPropertyOptional({ example: 'tlsv1_3', enum: ['tlsv1_2', 'tlsv1_3'], description: 'TLS 最低版本' })
  @IsOptional()
  @IsIn(['tlsv1_2', 'tlsv1_3'])
  tlsMinVersion?: 'tlsv1_2' | 'tlsv1_3';

  @ApiPropertyOptional({ example: true, description: '是否驗證資料庫伺服器憑證' })
  @IsOptional()
  @IsBoolean()
  tlsVerifyServerCert?: boolean;

  @ApiPropertyOptional({ example: 'gdc-db-dr.example.internal', description: 'TLS 伺服器名稱' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  tlsServerName?: string;

  @ApiPropertyOptional({ example: 'env:GDC_DB_CA_PEM', description: 'CA 憑證來源參照' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  caCertRef?: string;

  @ApiPropertyOptional({ example: 3000, description: '連線逾時毫秒數' })
  @IsOptional()
  @IsInt()
  @Min(500)
  @Max(30000)
  connectTimeoutMs?: number;

  @ApiPropertyOptional({ example: 1, description: '連線池最小數量' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  poolMin?: number;

  @ApiPropertyOptional({ example: 20, description: '連線池最大數量' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  poolMax?: number;
}
