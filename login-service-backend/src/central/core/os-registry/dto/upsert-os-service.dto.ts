import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OsServiceTranslationDto {
  @ApiProperty({ example: 'zh-Hant' })
  locale!: string;

  @ApiProperty({ example: 'CRA 通報中心' })
  title!: string;

  @ApiPropertyOptional({ example: 'CRA' })
  badge?: string;

  @ApiPropertyOptional({ example: 'CRA Reporting 微服務' })
  description?: string;

  @ApiPropertyOptional({ type: [String], example: ['cra', 'reporting'] })
  searchKeywords?: string[];
}

export class UpsertOsServiceDto {
  @ApiPropertyOptional({ example: 'uat' })
  environmentCode?: string;

  @ApiPropertyOptional({ example: 'cra-reporting' })
  appId?: string;

  @ApiPropertyOptional({ example: 'cra-reporting' })
  serviceKey?: string | null;

  @ApiPropertyOptional({ example: 'micro' })
  kind?: string;

  @ApiProperty({ example: 'http://{hostname}:41005/' })
  launchUrl!: string;

  @ApiPropertyOptional({ example: 'assets/logo.png' })
  iconUrl?: string | null;

  @ApiPropertyOptional({ example: 'sso-session-ticket' })
  authMode?: string;

  @ApiPropertyOptional({ example: 100 })
  sortOrder?: number;

  @ApiPropertyOptional({ example: false })
  requiresCentralAdmin?: boolean;

  @ApiPropertyOptional({ type: [String], example: ['tenant_user'] })
  allowedAccountTypes?: string[];

  @ApiPropertyOptional({ type: [String], example: ['system_admin'] })
  allowedDisplayRoleKeys?: string[];

  @ApiPropertyOptional({ type: [String], example: ['ADMIN'] })
  allowedCompanyCodes?: string[];

  @ApiPropertyOptional({ type: [String], example: ['lab_manager'] })
  allowedTenantRoleNames?: string[];

  @ApiPropertyOptional({ type: [String], example: ['cra', 'reporting'] })
  searchKeywords?: string[];

  @ApiPropertyOptional({ example: true })
  isEnabled?: boolean;

  @ApiPropertyOptional({ type: [OsServiceTranslationDto] })
  translations?: OsServiceTranslationDto[];
}
