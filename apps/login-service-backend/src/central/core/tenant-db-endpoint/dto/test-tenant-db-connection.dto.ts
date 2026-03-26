import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class TestTenantDbConnectionDto {
  @ApiPropertyOptional({
    description: '僅用於本次測試的暫時密碼覆寫值。',
    example: 'enc:v1:...',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1024)
  dbPassword?: string;

  @ApiPropertyOptional({
    description: '僅用於本次測試的暫時 credential_ref 覆寫值。',
    example: 'env:TENANT_ONE_DB_PASSWORD',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  credentialRef?: string;
}
