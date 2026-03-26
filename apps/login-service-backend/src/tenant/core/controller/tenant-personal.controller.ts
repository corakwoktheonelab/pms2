import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
<<<<<<< Updated upstream
=======
import {
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
>>>>>>> Stashed changes

import { Roles } from '@/central/auth/decorators/roles.decorator';
import { JwtAuthGuard } from '@/central/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/central/auth/guards/roles.guard';

import { TenantPersonalService } from '../service/tenant-personal.service';

const tenantPersonalResponseExample = {
  success: true,
  companyCode: 'GDC',
  accountType: 'tenant_admin',
  routingSource: 'tenant_db_endpoint',
  routedDatabase: 'gdc_uat',
  routedHost: 'gdc-db.example.internal',
  routedUser: 'gdc_app',
  configuredDatabase: 'gdc_uat',
  tenantSettings: {
    companyCode: 'GDC',
    defaultLocale: 'en',
    defaultTimezone: 'Asia/Taipei',
  },
  profile: {
    personalId: 'personal-001',
    tenantUserId: 'tenant-user-001',
    fullName: 'Grace Chan',
    displayName: 'Grace',
    contactEmail: 'tenant.admin@gdc.example',
    phoneNumber: '+886912345678',
    status: 'active',
    roles: ['tenant_admin'],
    departments: ['Operations'],
    createdAt: '2026-03-25T08:00:00.000Z',
    updatedAt: '2026-03-25T10:00:00.000Z',
  },
};

const tenantPersonalUpdateExample = {
  fullName: 'Grace Chan',
  displayName: 'Grace',
  phoneNumber: '+886912345678',
};

@ApiTags('Tenant Personal')
@ApiBearerAuth('JWT')
@Controller('api/services')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TenantPersonalController {
  constructor(private readonly tenantPersonalService: TenantPersonalService) {}

  @Get('tenant-personal')
  @Roles('tenant_admin', 'tenant_user')
  @ApiOperation({ summary: 'Get tenant personal profile for current user' })
  @ApiOkResponse({
    description: 'Tenant personal profile returned',
    schema: {
      example: tenantPersonalResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin or tenant_user role' })
  async getTenantPersonal(@Req() req: any) {
    return this.tenantPersonalService.getTenantPersonalProfile(req.user);
  }

  @Patch('tenant-personal')
  @Roles('tenant_admin', 'tenant_user')
<<<<<<< Updated upstream
=======
  @ApiOperation({ summary: 'Update editable tenant personal profile fields' })
  @ApiBody({
    schema: {
      example: tenantPersonalUpdateExample,
    },
  })
  @ApiOkResponse({
    description: 'Updated tenant personal profile returned',
    schema: {
      example: tenantPersonalResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin or tenant_user role' })
>>>>>>> Stashed changes
  async updateTenantPersonal(@Req() req: any, @Body() body: Record<string, unknown>) {
    return this.tenantPersonalService.updateTenantPersonalProfile(req.user, body);
  }
}
