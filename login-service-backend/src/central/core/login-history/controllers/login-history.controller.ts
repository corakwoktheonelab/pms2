import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { LoginHistoryService } from '../services/login-history.service';

@Controller('api/services')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LoginHistoryController {
  constructor(private readonly loginHistoryService: LoginHistoryService) {}

  @Get('login-history')
  @Roles('central_admin')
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
