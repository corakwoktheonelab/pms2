/* central-admin.controller.ts
  * Controller for central administration endpoints, handling tenant management and connection testing. 
  * It defines API routes for listing tenants, retrieving tenant details, updating tenant connections, and testing tenant connections.
*/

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

@ApiTags('中央管理')
@ApiBearerAuth('JWT')
@Controller('api/central-admin')
@UseGuards(CentralAdminGuard)
export class CentralAdminController {
  constructor(private readonly centralAdminService: CentralAdminService) {}

  @Get('tenants')
  listTenants(@Headers() headers: Record<string, string | undefined>) {
    return this.centralAdminService.listTenants(headers);
  }

  @Get('tenants/:tenantId')
  getTenant(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
  ) {
    return this.centralAdminService.getTenant(headers, tenantId);
  }

  @Patch('tenants/:tenantId/connection')
  updateTenantConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateTenantConnectionDto,
  ) {
    return this.centralAdminService.updateTenantConnection(headers, tenantId, body);
  }

  @Post('tenants/:tenantId/test-connection')
  testTenantConnection(
    @Headers() headers: Record<string, string | undefined>,
    @Param('tenantId') tenantId: string,
    @Body() body: { dbPassword?: string; credentialRef?: string },
  ) {
    return this.centralAdminService.testTenantConnection(headers, tenantId, body);
  }

@Get('tenants/:tenantId/users')
listTenantUsers(
  @Headers() headers: Record<string, string | undefined>,
  @Param('tenantId') tenantId: string,
) {
  return this.centralAdminService.listTenantUsers(headers, tenantId);
}
}
