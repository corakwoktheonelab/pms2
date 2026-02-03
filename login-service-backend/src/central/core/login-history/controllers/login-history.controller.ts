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
    // Implementation will be added in subsequent tasks
    return { message: 'Login history endpoint - implementation pending' };
  }
}