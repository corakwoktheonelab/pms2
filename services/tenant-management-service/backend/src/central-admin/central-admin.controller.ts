import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { CentralAdminGuard } from './central-admin.guard';
import { CentralAdminService } from './central-admin.service';
import { UpdateTenantConnectionDto } from './dto/update-tenant-connection.dto';

@ApiTags('Central Admin')
@ApiBearerAuth('JWT')
@ApiHeader({
  name: 'Authorization',
  required: true,
  description: 'Bearer token for central_admin access.',
})
@Controller('api/central-admin')
@UseGuards(CentralAdminGuard)
export class CentralAdminController {
  constructor(private readonly centralAdminService: CentralAdminService) {}

  @Get('tenants')
  @ApiOperation({ summary: 'List tenants visible to central_admin.' })
  @ApiOkResponse({ description: 'Tenant summary list returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role.' })
  listTenants(@Headers() headers: Record<string, string | undefined>) {
    return this.centralAdminService.listTenants(headers);
  }

  @Get('tenants/:tenantId')
  @ApiOperation({ summary: 'Get one tenant summary by tenantId.' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: 'Tenant registry primary key. Compatibility input still accepts companyCode.',
  })
  @ApiOkResponse({ description: 'Tenant summary returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role.' })
  getTenant(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.centralAdminService.getTenant(headers, tenantId);
  }

  @Patch('tenants/:tenantId/connection')
  @ApiOperation({ summary: 'Update tenant_db_endpoint settings from the central admin console.' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: 'Tenant registry primary key. Compatibility input still accepts companyCode.',
  })
  @ApiBody({ type: UpdateTenantConnectionDto })
  @ApiOkResponse({ description: 'Tenant endpoint configuration updated.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role.' })
  updateTenantConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateTenantConnectionDto,
  ) {
    return this.centralAdminService.updateTenantConnection(headers, tenantId, body);
  }

  @Post('tenants/:tenantId/test-connection')
  @ApiOperation({ summary: 'Test one tenant_db_endpoint connection from the central admin console.' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: 'Tenant registry primary key. Compatibility input still accepts companyCode.',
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
  @ApiOkResponse({ description: 'Tenant endpoint connection test result returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role.' })
  testTenantConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.centralAdminService.testTenantConnection(headers, tenantId, body);
  }

  @Get('tenants/:tenantId/users')
  @ApiOperation({ summary: 'List tenant users for one tenantId.' })
  @ApiParam({
    name: 'tenantId',
    example: 'tenant-registry-id-001',
    description: 'Tenant registry primary key. Compatibility input still accepts companyCode.',
  })
  @ApiOkResponse({ description: 'Tenant users returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role.' })
  listTenantUsers(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.centralAdminService.listTenantUsers(headers, tenantId);
  }
}
