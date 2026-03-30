import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { TenantService } from './tenant.service';
import { TenantAdminGuard } from '../auth/tenant-admin.guard';
import { CreateDepartmentDto, CreateRoleDto } from './dto/tenant.dto';

type AuthenticatedRequest = {
  user?: {
    sub?: string;
    email?: string;
  };
};

@ApiTags('Tenant Settings')
@ApiBearerAuth('JWT')
@ApiHeader({
  name: 'x-company-code',
  required: true,
  description:
    'Tenant company code. The service resolves the latest tenant_id-based route before connecting to the tenant database.',
})
@Controller('api/tenant')
@UseGuards(TenantAdminGuard)
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Get('settings')
  @ApiOperation({ summary: 'Get basic settings for the current tenant.' })
  @ApiOkResponse({ description: 'Tenant settings returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
  async getTenantSettings(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.getTenantSettings(companyCode);
  }

  @Get('departments')
  @ApiOperation({ summary: 'List tenant departments.' })
  @ApiOkResponse({ description: 'Tenant department list returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
  async getDepartments(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.getDepartments(companyCode);
  }

  @Get('roles')
  @ApiOperation({ summary: 'List tenant roles.' })
  @ApiOkResponse({ description: 'Tenant role list returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
  async getRoles(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.getRoles(companyCode);
  }

  @Post('departments')
  @ApiOperation({ summary: 'Create a tenant department.' })
  @ApiBody({ type: CreateDepartmentDto })
  @ApiOkResponse({ description: 'Tenant department created.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
  async createDepartment(
    @Body() body: CreateDepartmentDto,
    @Headers('x-company-code') companyCode: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.createDepartment(
      companyCode,
      body,
      req.user?.sub || req.user?.email || 'system',
    );
  }

  @Post('roles')
  @ApiOperation({ summary: 'Create a tenant role.' })
  @ApiBody({ type: CreateRoleDto })
  @ApiOkResponse({ description: 'Tenant role created.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
  async createRole(
    @Body() body: CreateRoleDto,
    @Headers('x-company-code') companyCode: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.createRole(
      companyCode,
      body,
      req.user?.sub || req.user?.email || 'system',
    );
  }
}
