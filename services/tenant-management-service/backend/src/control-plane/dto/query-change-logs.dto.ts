import {
  ApiHideProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class QueryChangeLogsDto {
  @ApiPropertyOptional({
    example: 'tenant-registry-id-001',
    description: 'Tenant registry primary key used by tenant_db_endpoint and tenant_db_change_log.',
  })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({
    example: 'ADMIN',
    description: 'Company code mapped to the latest tenant_id-based routing structure.',
  })
  @IsOptional()
  @IsString()
  companyCode?: string;

  @ApiHideProperty()
  @IsOptional()
  @IsString()
  tenantCode?: string;

  @ApiPropertyOptional({ example: '2026-03-01T00:00:00.000Z', description: 'Inclusive start timestamp.' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-03-31T23:59:59.999Z', description: 'Inclusive end timestamp.' })
  @IsOptional()
  @IsDateString()
  to?: string;

  @ApiPropertyOptional({ example: 1, default: 1, description: 'Page number, starting from 1.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20, description: 'Number of records returned per page.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number = 20;
}
