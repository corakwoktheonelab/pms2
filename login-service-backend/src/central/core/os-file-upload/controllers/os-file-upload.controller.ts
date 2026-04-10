import {
  Controller,
  Get,
  Post,
  Req,
  Query,
  Param,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { S3Service } from '../services/s3.service';
import { OsUserPrefsService } from '../../os-user-prefs/services/os-user-prefs.service';
import { SharedFileService } from '../services/shared-file.service';
import type { Response } from 'express';

const AVATAR_MAX_SIZE = 2 * 1024 * 1024; // 2 MB
const WALLPAPER_MAX_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

@ApiTags('OS File Upload')
@ApiBearerAuth('JWT')
@Controller('api/os/files')
@UseGuards(JwtAuthGuard)
export class OsFileUploadController {
  constructor(
    private readonly s3: S3Service,
    private readonly prefs: OsUserPrefsService,
    private readonly sharedFileService: SharedFileService,
  ) {}

  // ── Upload avatar ───────────────────────────────────────────────────────
  @Post('avatar')
  @ApiOperation({ summary: '上傳使用者頭像' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: AVATAR_MAX_SIZE } }))
  async uploadAvatar(@Req() req: any, @UploadedFile() file: any) {
    if (!file) throw new BadRequestException('No file uploaded');
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, WebP, GIF images are allowed');
    }

    const user = req.user || {};
    const centralUserId = user.sub || user.id;
    const companyCode = user.companyCode;
    const ext = file.originalname.split('.').pop() || 'png';
    const key = `avatars/${centralUserId}/avatar.${ext}`;

    await this.s3.upload(key, file.buffer, file.mimetype);
    await this.prefs.updateUserSettings(
      String(centralUserId),
      String(companyCode),
      { avatarKey: key },
    );

    const url = await this.s3.getSignedUrl(key, 86400);
    return { success: true, data: { key, url } };
  }

  // ── Upload custom wallpaper ─────────────────────────────────────────────
  @Post('wallpaper')
  @ApiOperation({ summary: '上傳自訂桌布' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: WALLPAPER_MAX_SIZE } }))
  async uploadWallpaper(@Req() req: any, @UploadedFile() file: any) {
    if (!file) throw new BadRequestException('No file uploaded');
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, WebP, GIF images are allowed');
    }

    const user = req.user || {};
    const centralUserId = user.sub || user.id;
    const companyCode = user.companyCode;
    const ext = file.originalname.split('.').pop() || 'png';
    const key = `wallpapers/${centralUserId}/custom.${ext}`;

    await this.s3.upload(key, file.buffer, file.mimetype);
    await this.prefs.updateUserSettings(
      String(centralUserId),
      String(companyCode),
      { wallpaper: `custom:${key}` },
    );

    const url = await this.s3.getSignedUrl(key, 86400);
    return { success: true, data: { key, url, wallpaperId: `custom:${key}` } };
  }

  // ── Get presigned URL for any S3 key ────────────────────────────────────
  @Get('url')
  @ApiOperation({ summary: '取得檔案下載 URL (presigned)' })
  @ApiOkResponse({ description: '成功' })
  async getFileUrl(@Req() req: any, @Query('key') key: string) {
    if (!key) throw new BadRequestException('key is required');

    // Security: only allow accessing own files
    const user = req.user || {};
    const userId = user.sub || user.id;
    if (!key.includes(String(userId))) {
      throw new BadRequestException('Access denied');
    }

    const url = await this.s3.getSignedUrl(key, 3600);
    return { success: true, data: { url } };
  }

  // ── Shared file gateway v1 ──────────────────────────────────────────────
  @Post('v1/uploads/init')
  @ApiOperation({ summary: '初始化共享檔案上傳 session' })
  async initSharedUpload(@Req() req: any, @Body() body: Record<string, any>) {
    return {
      success: true,
      data: await this.sharedFileService.initUpload(req.user || {}, body || {}),
    };
  }

  @Post('v1/uploads/:uploadSessionId/complete')
  @ApiOperation({ summary: '完成共享檔案上傳並驗證物件' })
  async completeSharedUpload(
    @Req() req: any,
    @Param('uploadSessionId') uploadSessionId: string,
  ) {
    return {
      success: true,
      data: await this.sharedFileService.completeUpload(
        req.user || {},
        uploadSessionId,
      ),
    };
  }

  @Get('v1/assets/:assetId')
  @ApiOperation({ summary: '讀取共享檔案 metadata' })
  async getSharedAsset(@Req() req: any, @Param('assetId') assetId: string) {
    return {
      success: true,
      data: await this.sharedFileService.getAsset(req.user || {}, assetId),
    };
  }

  @Get('v1/assets/:assetId/download-url')
  @ApiOperation({ summary: '取得共享檔案下載 URL' })
  async getSharedAssetDownloadUrl(
    @Req() req: any,
    @Param('assetId') assetId: string,
  ) {
    return {
      success: true,
      data: await this.sharedFileService.getDownloadUrl(req.user || {}, assetId),
    };
  }

  @Get('v1/assets/:assetId/content')
  @ApiOperation({ summary: '串流共享檔案內容' })
  async getSharedAssetContent(
    @Req() req: any,
    @Param('assetId') assetId: string,
    @Res() response: Response,
  ) {
    await this.sharedFileService.sendAssetContent(
      req.user || {},
      assetId,
      response,
    );
  }
}
