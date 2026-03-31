import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class QueryTenantDbChangeLogDto {
  @ApiPropertyOptional({
    example: 'tenant-registry-id-001',
    description: '租戶 ID 篩選條件。最新 schema 以 tenant_id 為主。',
  })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({
    example: 'GDC',
    description: '租戶公司代碼篩選條件。保留作為相容既有流程使用。',
  })
  @IsOptional()
  @IsString()
  tenantCode?: string;

  @ApiPropertyOptional({ example: '2026-02-23T00:00:00Z', description: '查詢起始時間。' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-02-24T00:00:00Z', description: '查詢結束時間。' })
  @IsOptional()
  @IsDateString()
  to?: string;

  @ApiPropertyOptional({ example: 1, default: 1, description: '頁碼，從 1 開始。' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20, description: '每頁筆數。' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number = 20;
}
