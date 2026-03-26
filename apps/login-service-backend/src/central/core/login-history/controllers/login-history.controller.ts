import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { LoginHistoryService } from '../services/login-history.service';

const loginHistoryResponseExample = {
  success: true,
  data: [
    {
      id: 'login-history-001',
      loginAt: '2026-03-25T10:15:00.000Z',
      loginSuccess: true,
      loginEmail: 'tenant.admin@gdc.example',
      companyCode: 'GDC',
      accountType: 'tenant_admin',
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0',
      mfaStatus: 'VERIFIED',
      failureReason: null,
    },
  ],
  pagination: {
    page: 1,
    limit: 100,
    total: 1,
    totalPages: 1,
  },
};

@ApiTags('Login History')
@ApiBearerAuth('JWT')
@Controller('api/services')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LoginHistoryController {
  constructor(private readonly loginHistoryService: LoginHistoryService) {}

  @Get('login-history')
  @Roles('central_admin')
  @ApiOperation({ summary: 'Query central login history' })
  @ApiOkResponse({
    description: 'Login history returned',
    schema: {
      example: loginHistoryResponseExample,
    },
  })
  @ApiQuery({ name: 'page', required: false, example: '1' })
  @ApiQuery({ name: 'limit', required: false, example: '100' })
  @ApiQuery({ name: 'startDate', required: false, example: '2026-03-01' })
  @ApiQuery({ name: 'endDate', required: false, example: '2026-03-31' })
  @ApiQuery({ name: 'loginEmail', required: false, example: 'tenant.admin@gdc.example' })
  @ApiQuery({ name: 'companyCode', required: false, example: 'GDC' })
  @ApiQuery({ name: 'loginSuccess', required: false, example: 'true' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role' })
  async getLoginHistory(@Query() query: any) {
    const page = Number.parseInt(String(query?.page ?? 1), 10);
    const limit = Number.parseInt(String(query?.limit ?? 100), 10);

    let loginSuccess: boolean | undefined = undefined;
    const successRaw = String(query?.loginSuccess ?? '').trim().toLowerCase();
    if (successRaw === 'true') loginSuccess = true;
    if (successRaw === 'false') loginSuccess = false;

    return this.loginHistoryService.findLoginHistory({
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 100,
      startDate: query?.startDate,
      endDate: query?.endDate,
      loginEmail: query?.loginEmail,
      companyCode: query?.companyCode,
      loginSuccess,
    });
  }
}
