import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { InternalServiceGuard } from '../common/internal-service.guard';
import { normalizeCompanyCode } from '../common/request-context';
import { TenantsService } from './tenants.service';

@Controller('internal/v1/tenants')
@UseGuards(InternalServiceGuard)
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get('by-company-code/:companyCode')
  async findByCompanyCode(@Param('companyCode') companyCode: string) {
    const normalized = normalizeCompanyCode(companyCode);
    const tenant = await this.tenantsService.findByCompanyCode(normalized);

    return {
      success: true,
      data: tenant,
    };
  }
}
