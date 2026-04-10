import { Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ServiceSessionGuard } from '../cra-reporting/guards/service-session.guard';
import type { AuthenticatedRequest } from '../cra-reporting/interfaces/service-session.interface';
import { readRequestedCompanyCode } from '../cra-reporting/request-context';
import { TenantAccessService } from '../cra-reporting/tenant-access.service';
import { IntegrationsService } from './integrations.service';

@Controller('api/integrations')
export class IntegrationsController {
  constructor(
    private readonly integrationsService: IntegrationsService,
    private readonly tenantAccessService: TenantAccessService,
  ) {}

  @Post('cve-euvd-mapping/sync')
  @UseGuards(ServiceSessionGuard)
  syncCveEuvdMapping() {
    return this.integrationsService.syncCveEuvdMapping();
  }

  @Post('bom-documents/:id/scan')
  @UseGuards(ServiceSessionGuard)
  async scanBomDocument(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        request.user || {},
        readRequestedCompanyCode(request),
      );

    return this.integrationsService.scanBomDocument(
      String(request.token || ''),
      companyCode,
      id,
    );
  }
}
