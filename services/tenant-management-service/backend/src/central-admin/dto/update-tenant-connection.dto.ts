import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateTenantConnectionDto {
  @ApiPropertyOptional({ example: 'gdc-db.example.internal', description: '資料庫主機名稱' })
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

  @ApiPropertyOptional({ example: 'enc:v1:...', description: '直接提供的加密密碼內容' })
  @IsOptional()
  @IsString()
  dbPassword?: string;

  @ApiPropertyOptional({ example: 'env:GDC_DB_PASSWORD', description: '密碼來源參照，例如環境變數' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialRef?: string;

  @ApiPropertyOptional({
    example: 'active',
    enum: ['active', 'draining'],
    description: '端點狀態',
  })
  @IsOptional()
  @IsIn(['active', 'draining'])
  status?: 'active' | 'draining';
}
