import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { Roles } from '@/central/auth/decorators/roles.decorator';
import { JwtAuthGuard } from '@/central/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/central/auth/guards/roles.guard';
import { QueryTenantDbChangeLogDto } from '../dto/query-tenant-db-change-log.dto';
import { TestTenantDbConnectionDto } from '../dto/test-tenant-db-connection.dto';
import { UpdateTenantDbEndpointDto } from '../dto/update-tenant-db-endpoint.dto';
import { TenantDbEndpointService } from '../services/tenant-db-endpoint.service';

@ApiTags('Central Tenant DB Endpoint')
@ApiBearerAuth('JWT')
@Controller('api/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('system_admin')
export class TenantDbEndpointController {
  constructor(private readonly service: TenantDbEndpointService) {}

  @Get('tenant-db-endpoints')
  @ApiOperation({ summary: 'List tenant DB endpoints' })
  @ApiOkResponse({ description: 'Tenant DB endpoint list returned' })
  @ApiUnauthorizedResponse({ description: 'Missing/invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires system_admin role' })
  @ApiQuery({ name: 'status', required: false, enum: ['active', 'draining', 'disabled'] })
  async listEndpoints(@Query('status') status?: 'active' | 'draining' | 'disabled') {
    return this.service.listEndpoints(status);
  }

  @Get('tenant-db-endpoints/:tenantCode')
  @ApiOperation({ summary: 'Get a tenant DB endpoint by tenantCode' })
  async getEndpoint(@Param('tenantCode') tenantCode: string) {
    return this.service.getEndpoint(tenantCode);
  }

  @Patch('tenant-db-endpoints/:tenantCode')
  @ApiOperation({ summary: 'Update tenant DB endpoint config (version increments automatically)' })
  @ApiBody({ type: UpdateTenantDbEndpointDto })
  async updateEndpoint(
    @Param('tenantCode') tenantCode: string,
    @Body() body: UpdateTenantDbEndpointDto,
    @Req() req: any,
  ) {
    return this.service.updateEndpoint(tenantCode, body, req.user || {});
  }

  @Post('tenant-db-endpoints/:tenantCode/activate')
  @ApiOperation({ summary: 'Set tenant DB endpoint status to active' })
  async activateEndpoint(@Param('tenantCode') tenantCode: string, @Req() req: any) {
    return this.service.setStatus(tenantCode, 'active', req.user || {});
  }

  @Post('tenant-db-endpoints/:tenantCode/drain')
  @ApiOperation({ summary: 'Set tenant DB endpoint status to draining' })
  async drainEndpoint(@Param('tenantCode') tenantCode: string, @Req() req: any) {
    return this.service.setStatus(tenantCode, 'draining', req.user || {});
  }

  @Post('tenant-db-endpoints/:tenantCode/test-connection')
  @ApiOperation({ summary: 'Test DB connection against current (or override) credentials' })
  @ApiBody({ type: TestTenantDbConnectionDto, required: false })
  async testConnection(
    @Param('tenantCode') tenantCode: string,
    @Body() body: TestTenantDbConnectionDto,
    @Req() req: any,
  ) {
    return this.service.testConnection(tenantCode, body, req.user || {});
  }

  @Get('tenant-db-change-logs')
  @ApiOperation({ summary: 'Query tenant DB endpoint change logs' })
  async queryChangeLogs(@Query() query: QueryTenantDbChangeLogDto) {
    return this.service.queryChangeLogs(query);
  }
}
