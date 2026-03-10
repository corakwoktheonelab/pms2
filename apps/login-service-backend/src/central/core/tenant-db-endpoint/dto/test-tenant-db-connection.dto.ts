import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class TestTenantDbConnectionDto {
  @ApiPropertyOptional({ description: 'Optional credential override for test only', example: 'enc:v1:...' })
  @IsOptional()
  @IsString()
  @MaxLength(1024)
  dbPassword?: string;

  @ApiPropertyOptional({ description: 'Optional credential ref override for test only', example: 'env:TENANT_ONE_DB_PASSWORD' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialRef?: string;
}
