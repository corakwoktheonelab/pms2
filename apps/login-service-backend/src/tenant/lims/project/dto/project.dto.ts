/* project.dto.ts
  * -------------------------------------------------------------
  * Data Transfer Objects for LIMS Project entity.
  * Used for creating and updating project records.
  * -------------------------------------------------------------
  */
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsDateString } from 'class-validator';

export class CreateProjectDto {
  @ApiPropertyOptional({ example: 'PRF-2026-001' })
  @IsOptional()
  @IsString()
  prf_id?: string;

  @ApiPropertyOptional({ example: 'active' })
  @IsOptional()
  @IsString()
  project_status_id?: string;

  @ApiPropertyOptional({ example: '2026-03-01' })
  @IsOptional()
  @IsDateString()
  start_date?: string;

  @ApiPropertyOptional({ example: '2026-06-30' })
  @IsOptional()
  @IsDateString()
  end_date?: string;

  @ApiPropertyOptional({ example: 'biz-001' })
  @IsOptional()
  @IsString()
  business_object_id?: string;

  @ApiPropertyOptional({ example: 'Stability study for incoming batch release' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateProjectDto extends CreateProjectDto {}
