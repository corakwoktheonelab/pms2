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
  ApiParam,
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

const tenantDbEndpointExample = {
  tenantId: 'tenant-registry-id-001',
  tenantCode: 'GDC',
  dbHost: 'gdc-db.example.internal',
  dbPort: 5432,
  dbName: 'gdc_uat',
  dbUser: 'gdc_app',
  credentialRef: 'env:GDC_DB_PASSWORD',
  sslMode: 'require',
  tlsMinVersion: 'tlsv1_3',
  tlsVerifyServerCert: true,
  tlsServerName: 'gdc-db.example.internal',
  caCertRef: 'env:GDC_DB_CA_PEM',
  connectTimeoutMs: 3000,
  poolMin: 1,
  poolMax: 20,
  status: 'active',
  version: 7,
  updatedAt: '2026-03-25T10:20:00.000Z',
  updatedBy: 'system_admin@example.com',
};

const updateTenantDbEndpointExample = {
  dbHost: 'gdc-db-dr.example.internal',
  credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
  tlsServerName: 'gdc-db-dr.example.internal',
  connectTimeoutMs: 5000,
  poolMax: 30,
};

const tenantDbEndpointStatusExample = {
  tenantId: 'tenant-registry-id-001',
  tenantCode: 'GDC',
  status: 'draining',
  version: 8,
  updatedAt: '2026-03-25T10:25:00.000Z',
  updatedBy: 'system_admin@example.com',
};

const tenantDbConnectionTestExample = {
  ok: true,
  tenantId: 'tenant-registry-id-001',
  tenantCode: 'GDC',
  durationMs: 48,
  dbTime: '2026-03-25T10:26:15.184Z',
};

const tenantDbChangeLogExample = {
  page: 1,
  limit: 20,
  total: 1,
  items: [
    {
      id: 'c74ab32d-df87-4ee9-bef1-f80f6cc62f4e',
      tenantId: 'tenant-registry-id-001',
      tenantCode: 'GDC',
      version: 7,
      action: 'UPDATE',
      changedBy: 'system_admin@example.com',
      changedAt: '2026-03-25T10:20:00.000Z',
      beforeData: {
        dbHost: 'gdc-db-old.example.internal',
        credentialRef: 'env:GDC_DB_PASSWORD',
        poolMax: 20,
      },
      afterData: {
        dbHost: 'gdc-db.example.internal',
        credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
        poolMax: 30,
      },
    },
  ],
};

const tenantIdParamDescription =
  'Tenant registry primary key used by tenant_db_endpoint and tenant_db_change_log.';

@ApiTags('Central Tenant DB Endpoint')
@ApiBearerAuth('JWT')
@Controller('api/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('system_admin', 'central_admin')
export class TenantDbEndpointController {
  constructor(private readonly service: TenantDbEndpointService) {}

  @Get('tenant-db-endpoints')
  @ApiOperation({ summary: 'List tenant DB endpoints' })
  @ApiOkResponse({
    description: 'Tenant DB endpoint list returned',
    schema: {
      example: [tenantDbEndpointExample],
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing/invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires system_admin role' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['active', 'draining', 'disabled'],
    example: 'active',
  })
  async listEndpoints(@Query('status') status?: 'active' | 'draining' | 'disabled') {
    return this.service.listEndpoints(status);
  }

  @Get('tenant-db-endpoints/:tenantId')
  @ApiOperation({ summary: 'Get a tenant DB endpoint by tenantId' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: tenantIdParamDescription,
  })
  @ApiOkResponse({
    description: 'Tenant DB endpoint returned',
    schema: {
      example: tenantDbEndpointExample,
    },
  })
  async getEndpoint(@Param('tenantId') tenantId: string) {
    return this.service.getEndpoint(tenantId);
  }

  @Patch('tenant-db-endpoints/:tenantId')
  @ApiOperation({ summary: 'Update tenant DB endpoint config (version increments automatically)' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: tenantIdParamDescription,
  })
  @ApiBody({
    type: UpdateTenantDbEndpointDto,
    examples: {
      updateEndpoint: {
        summary: 'Rotate endpoint host and credential ref',
        value: updateTenantDbEndpointExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'Updated tenant DB endpoint returned',
    schema: {
      example: {
        ...tenantDbEndpointExample,
        ...updateTenantDbEndpointExample,
        version: 8,
        updatedAt: '2026-03-25T10:25:00.000Z',
      },
    },
  })
  async updateEndpoint(
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateTenantDbEndpointDto,
    @Req() req: any,
  ) {
    return this.service.updateEndpoint(tenantId, body, req.user || {});
  }

  @Post('tenant-db-endpoints/:tenantId/activate')
  @ApiOperation({ summary: 'Set tenant DB endpoint status to active' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: tenantIdParamDescription,
  })
  @ApiOkResponse({
    description: 'Tenant DB endpoint activated',
    schema: {
      example: {
        ...tenantDbEndpointStatusExample,
        status: 'active',
      },
    },
  })
  async activateEndpoint(@Param('tenantId') tenantId: string, @Req() req: any) {
    return this.service.setStatus(tenantId, 'active', req.user || {});
  }

  @Post('tenant-db-endpoints/:tenantId/drain')
  @ApiOperation({ summary: 'Set tenant DB endpoint status to draining' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: tenantIdParamDescription,
  })
  @ApiOkResponse({
    description: 'Tenant DB endpoint drained',
    schema: {
      example: tenantDbEndpointStatusExample,
    },
  })
  async drainEndpoint(@Param('tenantId') tenantId: string, @Req() req: any) {
    return this.service.setStatus(tenantId, 'draining', req.user || {});
  }

  @Post('tenant-db-endpoints/:tenantId/test-connection')
  @ApiOperation({ summary: 'Test DB connection against current (or override) credentials' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: tenantIdParamDescription,
  })
  @ApiBody({
    type: TestTenantDbConnectionDto,
    required: false,
    examples: {
      useOverrideCredential: {
        summary: 'Test using a rotated credential ref',
        value: {
          credentialRef: 'env:GDC_DB_PASSWORD_ROTATED',
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Connection test result returned',
    schema: {
      example: tenantDbConnectionTestExample,
    },
  })
  async testConnection(
    @Param('tenantId') tenantId: string,
    @Body() body: TestTenantDbConnectionDto,
    @Req() req: any,
  ) {
    return this.service.testConnection(tenantId, body, req.user || {});
  }

  @Get('tenant-db-change-logs')
  @ApiOperation({ summary: 'Query tenant DB endpoint change logs' })
  @ApiOkResponse({
    description: 'Tenant DB endpoint change logs returned',
    schema: {
      example: tenantDbChangeLogExample,
    },
  })
  async queryChangeLogs(@Query() query: QueryTenantDbChangeLogDto) {
    return this.service.queryChangeLogs(query);
  }
}
