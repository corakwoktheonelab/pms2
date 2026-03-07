import { Controller, Get, Req, UseGuards } from '@nestjs/common';

import { Roles } from '@/central/auth/decorators/roles.decorator';
import { JwtAuthGuard } from '@/central/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/central/auth/guards/roles.guard';

import { TenantPersonalService } from '../service/tenant-personal.service';

@Controller('api/services')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TenantPersonalController {
  constructor(private readonly tenantPersonalService: TenantPersonalService) {}

  @Get('tenant-personal')
  @Roles('tenant_admin', 'tenant_user')
  async getTenantPersonal(@Req() req: any) {
    return this.tenantPersonalService.getTenantPersonalSnapshot(req.user);
  }
}
