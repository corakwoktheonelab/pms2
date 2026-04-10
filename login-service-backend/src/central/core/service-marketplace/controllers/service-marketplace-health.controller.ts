import { Controller, Get, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ServiceMarketplacePreflightService } from '../services/service-marketplace-preflight.service';

@ApiTags('Service Marketplace Health')
@Controller('health/marketplace')
export class ServiceMarketplaceHealthController {
  constructor(
    private readonly serviceMarketplacePreflightService: ServiceMarketplacePreflightService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Check marketplace schema/config readiness for deploy smoke tests' })
  async getMarketplaceHealth(@Res() res: Response) {
    const status = await this.serviceMarketplacePreflightService.getStatus();
    return res.status(status.ready ? 200 : 503).json(status);
  }
}
