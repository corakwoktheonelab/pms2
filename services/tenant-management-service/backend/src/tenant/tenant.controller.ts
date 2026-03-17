import { Controller, Get, Headers, BadRequestException, UseGuards } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { TenantAdminGuard } from '../auth/tenant-admin.guard';

@Controller('api/tenant')
@UseGuards(TenantAdminGuard)
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  /**
   * Get tenant settings for a company
   */
  @Get('settings')
  async getTenantSettings(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.getTenantSettings(companyCode);
  }

  /**
   * Get all departments for a tenant company
   */
  @Get('departments')
  async getDepartments(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.getDepartments(companyCode);
  }

  /**
   * Get all roles for a tenant company
   */
  @Get('roles')
  async getRoles(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.getRoles(companyCode);
  }
}
