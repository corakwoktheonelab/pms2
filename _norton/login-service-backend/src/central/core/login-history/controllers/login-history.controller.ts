import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiOkResponse,
  ApiBearerAuth,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { LoginHistoryService } from '../services/login-history.service';

@ApiTags('登入歷程')
@ApiBearerAuth('JWT')
@Controller('api/services')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LoginHistoryController {
  constructor(private readonly loginHistoryService: LoginHistoryService) {}

  @Get('login-history')
  @Roles('central_admin')
  @ApiOperation({ summary: '查詢登入歷程', description: '查詢系統中所有使用者的登入歷史紀錄。僅限中央管理員（central_admin）角色存取。' })
  @ApiOkResponse({ description: '成功回傳登入歷程列表' })
  @ApiUnauthorizedResponse({ description: '未授權：缺少或無效的權杖' })
  @ApiForbiddenResponse({ description: '禁止存取：角色權限不足' })
  @ApiQuery({ name: 'page', required: false, description: '頁碼', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: '每頁筆數', example: 20 })
  async getLoginHistory(@Query() query: any) {
    // Implementation will be added in subsequent tasks
    return { message: 'Login history endpoint - implementation pending' };
  }
}