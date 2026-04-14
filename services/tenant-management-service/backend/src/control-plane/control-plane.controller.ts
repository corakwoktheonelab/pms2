import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { QueryChangeLogsDto } from './dto/query-change-logs.dto';
import { UpdateEndpointDto } from './dto/update-endpoint.dto';
import { ControlPlaneService } from './control-plane.service';

@Controller('api/control-plane')
export class ControlPlaneController {
  constructor(private readonly controlPlaneService: ControlPlaneService) {}

  @Get('tenant-db-endpoints')
  listEndpoints(
    @Headers() headers: Record<string, string | undefined>,
    @Query('status') status?: 'active' | 'draining' | 'disabled',
  ) {
    return this.controlPlaneService.listEndpoints(headers, status);
  }

  @Get('tenant-db-endpoints/:tenantCode')
  getEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantCode') tenantCode: string,
  ) {
    return this.controlPlaneService.getEndpoint(headers, tenantCode);
  }

  @Patch('tenant-db-endpoints/:tenantCode')
  updateEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantCode') tenantCode: string,
    @Body() body: UpdateEndpointDto,
  ) {
    return this.controlPlaneService.updateEndpoint(headers, tenantCode, body);
  }

  @Post('tenant-db-endpoints/:tenantCode/activate')
  activateEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantCode') tenantCode: string,
  ) {
    return this.controlPlaneService.activateEndpoint(headers, tenantCode);
  }

  @Post('tenant-db-endpoints/:tenantCode/drain')
  drainEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantCode') tenantCode: string,
  ) {
    return this.controlPlaneService.drainEndpoint(headers, tenantCode);
  }

  @Post('tenant-db-endpoints/:tenantCode/test-connection')
  testConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantCode') tenantCode: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.controlPlaneService.testConnection(headers, tenantCode, body);
  }

  @Get('tenant-db-change-logs')
  queryChangeLogs(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: QueryChangeLogsDto,
  ) {
    return this.controlPlaneService.queryChangeLogs(headers, query);
  }
}
