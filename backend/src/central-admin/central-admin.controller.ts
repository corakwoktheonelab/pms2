import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CentralAdminGuard } from './central-admin.guard';
import { CentralAdminService } from './central-admin.service';
import { UpdateTenantConnectionDto } from './dto/update-tenant-connection.dto';

@Controller('api/central-admin')
@UseGuards(CentralAdminGuard)
export class CentralAdminController {
  constructor(private readonly centralAdminService: CentralAdminService) {}

  @Get('tenants')
  listTenants(@Headers() headers: Record<string, string | undefined>) {
    return this.centralAdminService.listTenants(headers);
  }

  @Get('tenants/:tenantCode')
  getTenant(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantCode') tenantCode: string,
  ) {
    return this.centralAdminService.getTenant(headers, tenantCode);
  }

  @Patch('tenants/:tenantCode/connection')
  updateTenantConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantCode') tenantCode: string,
    @Body() body: UpdateTenantConnectionDto,
  ) {
    return this.centralAdminService.updateTenantConnection(headers, tenantCode, body);
  }

  @Post('tenants/:tenantCode/test-connection')
  testTenantConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantCode') tenantCode: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.centralAdminService.testTenantConnection(headers, tenantCode, body);
  }

  @Get('tenants/:tenantCode/users')
  listTenantUsers(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantCode') tenantCode: string,
  ) {
    return this.centralAdminService.listTenantUsers(headers, tenantCode);
  }
}
