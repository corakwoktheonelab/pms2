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
@Controller('api/control-plane')
export class ControlPlaneController {
  constructor(private readonly controlPlaneService: ControlPlaneService) {}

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
    @Body() body: UpdateEndpointDto,
  ) {
    return this.controlPlaneService.updateEndpoint(headers, tenantId, body);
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
  ) {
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
  }

  @Post('tenant-db-endpoint/:tenantId/test-connection')
  @ApiOperation({ summary: 'Test one tenant_db_endpoint connection by tenantId.' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: 'Tenant registry primary key used by tenant_db_endpoint.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        dbPassword: { type: 'string', example: 'enc:v1:...' },
        credentialRef: { type: 'string', example: 'env:TENANT_00001_DB_PASSWORD_ROTATED' },
      },
    },
  })
  @ApiOkResponse({ description: 'Database connection test result returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin or system_admin role.' })
  testConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.controlPlaneService.testConnection(headers, tenantId, body);
  }

  @Post('tenant-db-endpoints/:tenantId/test-connection')
  @ApiExcludeEndpoint()
  testConnectionLegacy(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.controlPlaneService.testConnection(headers, tenantId, body);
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
