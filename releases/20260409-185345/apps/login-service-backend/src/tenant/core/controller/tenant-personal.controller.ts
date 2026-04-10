import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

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

@ApiTags('租戶個人資料')
@ApiBearerAuth('JWT')
@Controller('api/services')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TenantPersonalController {
  constructor(private readonly tenantPersonalService: TenantPersonalService) {}

  @Get('tenant-personal')
  @Roles('tenant_admin', 'tenant_user')
  @ApiOperation({
    summary: '查詢目前使用者的租戶個人資料',
    description: '依目前登入使用者身分，回傳租戶個人資料與租戶設定資訊。',
  })
  @ApiOkResponse({
    description: '成功回傳租戶個人資料。',
    schema: {
      example: tenantPersonalResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  @ApiForbiddenResponse({ description: '需要 tenant_admin 或 tenant_user 權限。' })
  async getTenantPersonal(@Req() req: any) {
    return this.tenantPersonalService.getTenantPersonalProfile(req.user);
  }

  @Patch('tenant-personal')
  @Roles('tenant_admin', 'tenant_user')
  @ApiOperation({
    summary: '更新可編輯的租戶個人資料欄位',
    description: '更新目前登入使用者可編輯的個人資料欄位。',
  })
  @ApiBody({
    description: '租戶個人資料更新內容。',
    schema: {
      example: tenantPersonalUpdateExample,
    },
  })
  @ApiOkResponse({
    description: '成功回傳更新後的租戶個人資料。',
    schema: {
      example: tenantPersonalResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  @ApiForbiddenResponse({ description: '需要 tenant_admin 或 tenant_user 權限。' })
  async updateTenantPersonal(@Req() req: any, @Body() body: Record<string, unknown>) {
    return this.tenantPersonalService.updateTenantPersonalProfile(req.user, body);
  }
}
