import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { OsUserPrefsService } from '../services/os-user-prefs.service';

@ApiTags('OS User Prefs')
@ApiBearerAuth('JWT')
@Controller('api/os/user-prefs')
@UseGuards(JwtAuthGuard)
export class OsUserPrefsController {
  constructor(private readonly svc: OsUserPrefsService) {}

  @Get()
  @ApiOperation({ summary: '取得使用者 OS 偏好設定 (最近使用 Apps)' })
  @ApiOkResponse({ description: '成功' })
  @ApiUnauthorizedResponse({ description: '未授權' })
  async getPrefs(@Req() req: any) {
    const user = req.user || {};
    const centralUserId = user.sub || user.id || '';
    const companyCode = user.companyCode || '';
    const recentAppIds = await this.svc.getRecentApps(
      String(centralUserId),
      String(companyCode),
    );
    return { success: true, data: { recentAppIds } };
  }

  @Patch('recent')
  @ApiOperation({ summary: '新增一個最近使用 App (push to front)' })
  @ApiOkResponse({ description: '成功' })
  @ApiUnauthorizedResponse({ description: '未授權' })
  async pushRecent(@Req() req: any, @Body() body: { appId: string }) {
    const user = req.user || {};
    const centralUserId = user.sub || user.id || '';
    const companyCode = user.companyCode || '';
    const appId = String(body?.appId || '').trim();
    if (!appId) return { success: false, message: 'appId required' };

    const recentAppIds = await this.svc.pushRecentApp(
      String(centralUserId),
      String(companyCode),
      appId,
    );
    return { success: true, data: { recentAppIds } };
  }

  @Get('settings')
  @ApiOperation({ summary: '取得使用者顯示設定 (語言、主題、縮放等)' })
  @ApiOkResponse({ description: '成功' })
  @ApiUnauthorizedResponse({ description: '未授權' })
  async getSettings(@Req() req: any) {
    const user = req.user || {};
    const centralUserId = user.sub || user.id || '';
    const companyCode = user.companyCode || '';
    const settings = await this.svc.getUserSettings(
      String(centralUserId),
      String(companyCode),
    );
    return { success: true, data: settings };
  }

  @Patch('settings')
  @ApiOperation({ summary: '更新使用者顯示設定' })
  @ApiOkResponse({ description: '成功' })
  @ApiUnauthorizedResponse({ description: '未授權' })
  async updateSettings(@Req() req: any, @Body() body: Record<string, any>) {
    const user = req.user || {};
    const centralUserId = user.sub || user.id || '';
    const companyCode = user.companyCode || '';
    const settings = await this.svc.updateUserSettings(
      String(centralUserId),
      String(companyCode),
      body || {},
    );
    return { success: true, data: settings };
  }
}
