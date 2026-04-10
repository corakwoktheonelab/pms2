import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateInstallationPlanDto {
  @ApiProperty({ example: 'svc_catalog_release_123' })
  catalogReleaseId!: string;

  @ApiProperty({ example: 'dev' })
  environmentCode!: string;

  @ApiPropertyOptional({ example: 'cra-reporting' })
  appId?: string;

  @ApiPropertyOptional({ example: 'cra-reporting' })
  serviceKey?: string | null;

  @ApiPropertyOptional({ example: 'http://{hostname}:41005/' })
  plannedLaunchUrl?: string | null;

  @ApiPropertyOptional({ example: 'port' })
  routeMode?: string | null;

  @ApiPropertyOptional({ example: 'Draft install for dev validation' })
  notes?: string | null;

  @ApiPropertyOptional({
    example: {
      env: {
        DATABASE_URL: 'env:CRA_REPORTING_DATABASE_URL',
      },
    },
  })
  installValues?: Record<string, any>;
}
