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
  ApiForbiddenResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { QueryChangeLogsDto } from './dto/query-change-logs.dto';
import { UpdateEndpointDto } from './dto/update-endpoint.dto';
import { ControlPlaneService } from './control-plane.service';

@ApiTags('Control Plane')
@ApiBearerAuth('JWT')
@ApiHeader({
  name: 'Authorization',
  required: true,
  description: 'Bearer token forwarded to login-service-backend central APIs.',
})
const controlPlaneEndpointExample = {
  tenantId: 'tenant-registry-id-001',
  tenantCode: 'GDC',
  dbHost: 'gdc-db.example.internal',
  dbPort: 5432,
  dbName: 'gdc_uat',
  dbUser: 'gdc_app',
  credentialRef: 'env:GDC_DB_PASSWORD',
  status: 'active',
  version: 7,
  updatedAt: '2026-03-26T09:30:00.000Z',
};

const controlPlaneChangeLogExample = {
  page: 1,
  limit: 20,
  total: 1,
  items: [
    {
      id: 'change-log-001',
      tenantId: 'tenant-registry-id-001',
      tenantCode: 'GDC',
      version: 7,
      action: 'UPDATE',
      changedBy: 'central.admin@example.com',
      changedAt: '2026-03-26T09:30:00.000Z',
      beforeData: {
        dbHost: 'gdc-db-old.example.internal',
      },
      afterData: {
        dbHost: 'gdc-db.example.internal',
      },
    },
  ],
};

@ApiTags('租戶控制平面')
@ApiBearerAuth('JWT')
@Controller('api/control-plane')
export class ControlPlaneController {
  constructor(private readonly controlPlaneService: ControlPlaneService) {}

  @Get('tenant-db-endpoint')
  @ApiOperation({ summary: '列出租戶資料庫端點清單' })
  @ApiOkResponse({
    description: '回傳租戶資料庫端點清單',
    schema: {
      example: [controlPlaneEndpointExample],
    },
  })
  @ApiQuery({ name: 'status', required: false, example: 'active', description: '依端點狀態篩選' })
  @Get('tenant-db-endpoint')
  @ApiOperation({ summary: 'List tenant_db_endpoint records.' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['active', 'draining', 'disabled'],
    description: 'Optional endpoint status filter.',
  })
  @ApiOkResponse({ description: 'tenant_db_endpoint list returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin or system_admin role.' })
  listEndpoints(
    @Headers() headers: Record<string, string | undefined>,
    @Query('status') status?: 'active' | 'draining' | 'disabled',
  ) {
    return this.controlPlaneService.listEndpoints(headers, status);
  }

  @Get('tenant-db-endpoints')
  @ApiExcludeEndpoint()
  listEndpointsLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Query('status') status?: 'active' | 'draining' | 'disabled',
  ) {
    return this.controlPlaneService.listEndpoints(headers, status);
  }

  @Get('tenant-db-endpoint/:tenantId')
  @ApiOperation({ summary: 'Get one tenant_db_endpoint by tenantId.' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: 'Tenant registry primary key used by tenant_db_endpoint.',
  })
  @ApiOkResponse({ description: 'tenant_db_endpoint record returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin or system_admin role.' })
  getEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.getEndpoint(headers, tenantId);
  }

  @Get('tenant-db-endpoints/:tenantId')
  @ApiExcludeEndpoint()
  getEndpointLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.getEndpoint(headers, tenantId);
    return this.controlPlaneService.getEndpoint(headers, tenantId);
  }

  @ApiExcludeEndpoint()
  @Get('tenant-db-endpoints/:tenantId')
  getEndpointCompat(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.getEndpoint(headers, tenantId);
  }

  @Patch('tenant-db-endpoint/:tenantId')
  @ApiOperation({ summary: 'Update one tenant_db_endpoint by tenantId.' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: 'Tenant registry primary key used by tenant_db_endpoint.',
  })
  @ApiBody({ type: UpdateEndpointDto })
  @ApiOkResponse({ description: 'tenant_db_endpoint record updated.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin or system_admin role.' })
  @Patch('tenant-db-endpoint/:tenantId')
  @ApiOperation({ summary: '依租戶識別碼更新資料庫端點' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: '租戶識別碼。最新 tenant_db_endpoint 結構以 tenant_id 為主鍵；相容情況下也接受 tenant_code。',
  })
  @ApiBody({
    type: UpdateEndpointDto,
    examples: {
      updateEndpoint: {
        summary: '更新資料庫主機',
        value: {
          dbHost: 'gdc-db-dr.example.internal',
          credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
          poolMax: 30,
        },
      },
    },
  })
  @ApiOkResponse({
    description: '回傳更新後的租戶資料庫端點',
    schema: {
      example: {
        ...controlPlaneEndpointExample,
        dbHost: 'gdc-db-dr.example.internal',
        credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
      },
    },
  })
  updateEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateEndpointDto,
  ) {
    return this.controlPlaneService.updateEndpoint(headers, tenantId, body);
  }

  @Patch('tenant-db-endpoints/:tenantId')
  @ApiExcludeEndpoint()
  updateEndpointLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateEndpointDto,
  ) {
    return this.controlPlaneService.updateEndpoint(headers, tenantId, body);
  }

  @ApiExcludeEndpoint()
  @Patch('tenant-db-endpoints/:tenantId')
  updateEndpointCompat(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateEndpointDto,
  ) {
    return this.controlPlaneService.updateEndpoint(headers, tenantId, body);
    return this.updateEndpoint(headers, tenantId, body);
  }

  @Post('tenant-db-endpoint/:tenantId/activate')
  @ApiOperation({ summary: 'Set one tenant_db_endpoint to active.' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: 'Tenant registry primary key used by tenant_db_endpoint.',
  })
  @ApiOkResponse({ description: 'tenant_db_endpoint status updated to active.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin or system_admin role.' })
  @Post('tenant-db-endpoint/:tenantId/activate')
  @ApiOperation({ summary: '啟用租戶資料庫端點' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: '租戶識別碼。最新 tenant_db_endpoint 結構以 tenant_id 為主鍵；相容情況下也接受 tenant_code。',
  })
  @ApiOkResponse({
    description: '回傳已啟用的租戶資料庫端點',
    schema: {
      example: {
        ...controlPlaneEndpointExample,
        status: 'active',
      },
    },
  })
  activateEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.activateEndpoint(headers, tenantId);
  }

  @Post('tenant-db-endpoints/:tenantId/activate')
  @ApiExcludeEndpoint()
  activateEndpointLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.activateEndpoint(headers, tenantId);
    return this.controlPlaneService.activateEndpoint(headers, tenantId);
  }

  @Post('tenant-db-endpoint/:tenantId/drain')
  @ApiOperation({ summary: 'Set one tenant_db_endpoint to draining.' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: 'Tenant registry primary key used by tenant_db_endpoint.',
  })
  @ApiOkResponse({ description: 'tenant_db_endpoint status updated to draining.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin or system_admin role.' })
  drainEndpoint(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.drainEndpoint(headers, tenantId);
  }

  @Post('tenant-db-endpoints/:tenantId/drain')
  @ApiExcludeEndpoint()
  drainEndpointLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.controlPlaneService.drainEndpoint(headers, tenantId);
    return this.controlPlaneService.drainEndpoint(headers, tenantId);
  }

  @ApiExcludeEndpoint()
  @Post('tenant-db-endpoints/:tenantId/drain')
  drainEndpointCompat(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.drainEndpoint(headers, tenantId);
  }

  @Post('tenant-db-endpoint/:tenantId/test-connection')
  @ApiOperation({ summary: '使用既有或覆寫憑證測試租戶資料庫連線' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: '租戶識別碼。最新 tenant_db_endpoint 結構以 tenant_id 為主鍵；相容情況下也接受 tenant_code。',
  })
  @ApiBody({
    schema: {
      example: {
        credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
      },
    },
  })
  @ApiOkResponse({
    description: '回傳資料庫連線測試結果',
    schema: {
      example: {
        ok: true,
        tenantId: 'tenant-registry-id-001',
        tenantCode: 'GDC',
        durationMs: 45,
      },
    },
  })
  testConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.controlPlaneService.testConnection(headers, tenantId, body);
  }

  @ApiExcludeEndpoint()
  @Post('tenant-db-endpoints/:tenantId/test-connection')
  testConnectionCompat(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.controlPlaneService.testConnection(headers, tenantId, body);
    return this.testConnection(headers, tenantId, body);
  }

  @Get('tenant-db-change-logs')
  @ApiOperation({ summary: 'Query tenant_db_change_log records.' })
  @ApiOkResponse({ description: 'tenant_db_change_log records returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin or system_admin role.' })
  queryChangeLogs(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: QueryChangeLogsDto,
  ) {
    return this.controlPlaneService.queryChangeLogs(headers, query);
  }
}
