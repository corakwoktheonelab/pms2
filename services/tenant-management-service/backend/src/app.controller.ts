import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('System')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Get welcome message for tenant-management backend.' })
  @ApiOkResponse({ description: 'Root endpoint response returned.' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @ApiOperation({ summary: 'Check tenant-management backend health status.' })
  @ApiOkResponse({ description: 'Backend health status returned.' })
  health(): { status: string } {
    return { status: 'ok' };
  }
}
