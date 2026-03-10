/* project.dto.ts
  * -------------------------------------------------------------
  * Data Transfer Objects for LIMS Project entity.
  * Used for creating and updating project records.
  * -------------------------------------------------------------
  */
import { IsString, IsOptional, IsDateString } from 'class-validator';

export class CreateProjectDto {
  @IsOptional()
  @IsString()
  prf_id?: string;

  @IsOptional()
  @IsString()
  project_status_id?: string;

  @IsOptional()
  @IsDateString()
  start_date?: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;

  @IsOptional()
  @IsString()
  business_object_id?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateProjectDto extends CreateProjectDto {}
