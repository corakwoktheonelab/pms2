import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { OsManifestService } from '../services/os-manifest.service';

@ApiTags('OS Manifest')
@ApiBearerAuth('JWT')
@Controller('api/os')
@UseGuards(JwtAuthGuard)
export class OsManifestController {
  constructor(private readonly osManifestService: OsManifestService) {}

  @Get('manifest')
  @ApiOperation({
    summary: '取得 OS 服務清單 manifest',
    description: '根據當前登入使用者與語系，回傳可見的桌面服務清單。',
  })
  @ApiQuery({ name: 'lang', required: false, description: '語系，例如 zh-Hant / en' })
  @ApiOkResponse({ description: '成功回傳 OS manifest' })
  @ApiUnauthorizedResponse({ description: '未授權：缺少或無效的權杖' })
  async getManifest(@Req() req, @Query('lang') lang?: string) {
    return {
      success: true,
      data: await this.osManifestService.getManifest(req.user || {}, lang),
    };
  }
}
