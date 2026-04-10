/* project.dto.ts
  * -------------------------------------------------------------
  * Data Transfer Objects for LIMS Project entity.
  * Used for creating and updating project records.
  * -------------------------------------------------------------
  */
import { IsString, IsOptional, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProjectDto {
  @ApiPropertyOptional({ description: '關聯的 PRF 編號', example: 'PRF-001' })
  @IsOptional()
  @IsString()
  prf_id?: string;

  @ApiPropertyOptional({ description: '專案狀態 ID', example: 'status-active' })
  @IsOptional()
  @IsString()
  project_status_id?: string;

  @ApiPropertyOptional({ description: '專案開始日期（ISO 8601 格式）', example: '2026-01-15' })
  @IsOptional()
  @IsDateString()
  start_date?: string;

  @ApiPropertyOptional({ description: '專案結束日期（ISO 8601 格式）', example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  end_date?: string;

  @ApiPropertyOptional({ description: '業務物件 ID', example: 'bo-001' })
  @IsOptional()
  @IsString()
  business_object_id?: string;

  @ApiPropertyOptional({ description: '專案描述', example: '新產品檢測專案' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateProjectDto extends CreateProjectDto {}
