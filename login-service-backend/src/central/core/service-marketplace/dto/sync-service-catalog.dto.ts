import { ApiPropertyOptional } from '@nestjs/swagger';

export class SyncServiceCatalogDto {
  @ApiPropertyOptional({ example: 'THEONE-Microservices' })
  repoOwner?: string;

  @ApiPropertyOptional({ type: [String], example: ['cra-reporting'] })
  repoNames?: string[];

  @ApiPropertyOptional({ example: 'theone-service.manifest.json' })
  manifestPath?: string;

  @ApiPropertyOptional({ example: false })
  includePrerelease?: boolean;

  @ApiPropertyOptional({ example: 10 })
  limitPerRepo?: number;
}
