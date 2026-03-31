import {
  ApiHideProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class QueryChangeLogsDto {
  @ApiPropertyOptional({
    example: 'tenant-registry-id-001',
    description: '租戶識別碼。最新 tenant_db_endpoint 結構以 tenant_id 為主鍵。',
  })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @IsOptional()
  @IsString()
  tenantCode?: string;

  @ApiPropertyOptional({ example: '2026-03-01T00:00:00.000Z', description: '查詢起始時間' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-03-31T23:59:59.999Z', description: '查詢結束時間' })
  @IsOptional()
  @IsDateString()
  to?: string;

  @ApiPropertyOptional({ example: 1, default: 1, description: '頁碼，從 1 開始' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20, description: '每頁筆數' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number = 20;
}
