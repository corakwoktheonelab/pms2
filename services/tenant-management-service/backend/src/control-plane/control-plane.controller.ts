/* control-plane.controller.ts
  * Controller for control plane endpoints, handling tenant database endpoint management and connection testing. 
  * It defines API routes for listing tenant endpoints, retrieving endpoint details, updating endpoints, activating/draining endpoints, and querying change logs.
*/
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
import {
  ApiBearerAuth,
  ApiBody,
  ApiExcludeEndpoint,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

import { QueryChangeLogsDto } from './dto/query-change-logs.dto';
import { UpdateEndpointDto } from './dto/update-endpoint.dto';
import { ControlPlaneService } from './control-plane.service';

@ApiTags('租戶控制平面')
@ApiBearerAuth('JWT')
@Controller('api/control-plane')
export class ControlPlaneController {
  constructor(private readonly controlPlaneService: ControlPlaneService) {}

  // ========================
  // List Endpoints
  // ========================

  @Get('tenant-db-endpoint')
  @ApiOperation({ summary: '列出租戶資料庫端點清單' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['active', 'draining', 'disabled'],
  })
  @ApiOkResponse({ description: 'tenant_db_endpoint list returned.' })
  listEndpoints(
    @Headers() headers: Record<string, string | undefined>,
    @Query('status') status?: 'active' | 'draining' | 'disabled',
  ) {
    return this.controlPlaneService.listEndpoints(headers, status);
  }

  // legacy
  @Get('tenant-db-endpoints')
  @ApiExcludeEndpoint()
  listEndpointsLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Query('status') status?: 'active' | 'draining' | 'disabled',
  ) {
    return this.controlPlaneService.listEndpoints(headers, status);
  }

  // ========================
  // Get Endpoint
  // ========================

  @Get('tenant-db-endpoint/:tenantId')
  @ApiOperation({ summary: '查詢單一租戶資料庫端點' })
  @ApiParam({ name: 'tenantId' })
  getEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.getEndpoint(headers, tenantId);
  }

  // legacy
  @Get('tenant-db-endpoints/:tenantId')
  @ApiExcludeEndpoint()
  getEndpointLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.getEndpoint(headers, tenantId);
  }

  // ========================
  // Update Endpoint
  // ========================

  @Patch('tenant-db-endpoint/:tenantId')
  @ApiOperation({ summary: '更新租戶資料庫端點' })
  @ApiParam({ name: 'tenantId' })
  @ApiBody({ type: UpdateEndpointDto })
  updateEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateEndpointDto,
  ) {
    return this.controlPlaneService.updateEndpoint(headers, tenantId, body);
  }

  // legacy
  @Patch('tenant-db-endpoints/:tenantId')
  @ApiExcludeEndpoint()
  updateEndpointLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateEndpointDto,
  ) {
    return this.controlPlaneService.updateEndpoint(headers, tenantId, body);
  }

  // ========================
  // Activate Endpoint
  // ========================

  @Post('tenant-db-endpoint/:tenantId/activate')
  @ApiOperation({ summary: '啟用租戶資料庫端點' })
  activateEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.activateEndpoint(headers, tenantId);
  }

  // legacy
  @Post('tenant-db-endpoints/:tenantId/activate')
  @ApiExcludeEndpoint()
  activateEndpointLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.activateEndpoint(headers, tenantId);
  }

  // ========================
  // Drain Endpoint
  // ========================

  @Post('tenant-db-endpoint/:tenantId/drain')
  @ApiOperation({ summary: '將租戶資料庫端點設為 draining' })
  drainEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.drainEndpoint(headers, tenantId);
  }

  // legacy
  @Post('tenant-db-endpoints/:tenantId/drain')
  @ApiExcludeEndpoint()
  drainEndpointLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.drainEndpoint(headers, tenantId);
  }

  // ========================
  // Test Connection
  // ========================

  @Post('tenant-db-endpoint/:tenantId/test-connection')
  @ApiOperation({ summary: '測試租戶資料庫連線' })
  testConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.controlPlaneService.testConnection(headers, tenantId, body);
  }

  // legacy
  @Post('tenant-db-endpoints/:tenantId/test-connection')
  @ApiExcludeEndpoint()
  testConnectionLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.controlPlaneService.testConnection(headers, tenantId, body);
  }

  // ========================
  // Change Logs
  // ========================

  
  //legacy
  @Get('tenant-db-change-logs')
  @ApiOperation({ summary: '查詢資料庫端點變更紀錄' })
  queryChangeLogs(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: QueryChangeLogsDto,
  ) {
    return this.controlPlaneService.queryChangeLogs(headers, query);
  }
}