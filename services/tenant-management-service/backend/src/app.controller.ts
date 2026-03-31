import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('系統')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: '取得租戶管理服務歡迎訊息' })
  @ApiOkResponse({
    description: '回傳服務根路徑訊息',
    schema: {
      example: 'Hello World!',
    },
  })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @ApiOperation({ summary: '檢查租戶管理後端健康狀態' })
  @ApiOkResponse({
    description: '回傳服務健康狀態',
    schema: {
      example: { status: 'ok' },
    },
  })
  health(): { status: string } {
    return { status: 'ok' };
  }
}
