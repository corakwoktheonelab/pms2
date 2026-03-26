import {
  Controller,
  Get,
  Headers,
  BadRequestException,
  UseGuards,
  Body,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiExcludeEndpoint,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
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

const tenantSettingsExample = {
  companyCode: 'GDC',
  defaultLocale: 'zh-TW',
  defaultTimezone: 'Asia/Taipei',
  updatedAt: '2026-03-26T09:00:00.000Z',
};

const tenantDepartmentsExample = [
  {
    id: 'department-001',
    name: '營運部門',
    code: 'OPS',
  },
];

const tenantRolesExample = [
  {
    id: 'role-001',
    name: 'tenant_user',
    description: '標準租戶使用者角色',
  },
];

@ApiTags('租戶設定')
@ApiBearerAuth('JWT')
@ApiHeader({
  name: 'x-company-code',
  required: true,
  description: '租戶公司代碼。系統會先依公司代碼找到對應的 tenant_id 路由，再連到正確的租戶資料庫。',
  example: 'GDC',
})
@Controller('api/tenant')
@UseGuards(TenantAdminGuard)
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Get('settings')
  @ApiOperation({ summary: '取得指定租戶的基本設定' })
  @ApiOkResponse({
    description: '回傳租戶設定',
    schema: {
      example: tenantSettingsExample,
    },
  })
  async getTenantSettings(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.getTenantSettings(companyCode);
  }

  @Get('department')
  @ApiOperation({ summary: '列出租戶部門清單' })
  @ApiOkResponse({
    description: '回傳租戶部門清單',
    schema: {
      example: tenantDepartmentsExample,
    },
  })
  async getDepartments(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.getDepartments(companyCode);
  }

  @ApiExcludeEndpoint()
  @Get('departments')
  async getDepartmentsCompat(@Headers('x-company-code') companyCode: string) {
    return this.getDepartments(companyCode);
  }

  @Get('role')
  @ApiOperation({ summary: '列出租戶角色清單' })
  @ApiOkResponse({
    description: '回傳租戶角色清單',
    schema: {
      example: tenantRolesExample,
    },
  })
  async getRoles(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.tenantService.getRoles(companyCode);
  }

  @ApiExcludeEndpoint()
  @Get('roles')
  async getRolesCompat(@Headers('x-company-code') companyCode: string) {
    return this.getRoles(companyCode);
  }

  @Post('department')
  @ApiOperation({ summary: '建立租戶部門' })
  @ApiBody({ type: CreateDepartmentDto })
  @ApiOkResponse({
    description: '回傳新建立的部門',
    schema: {
      example: {
        id: 'department-002',
        departmentName: '品保部門',
        parentId: 'department-root',
      },
    },
  })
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

  @ApiExcludeEndpoint()
  @Post('departments')
  async createDepartmentCompat(
    @Body() body: CreateDepartmentDto,
    @Headers('x-company-code') companyCode: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.createDepartment(body, companyCode, req);
  }

  @Post('role')
  @ApiOperation({ summary: '建立租戶角色' })
  @ApiBody({ type: CreateRoleDto })
  @ApiOkResponse({
    description: '回傳新建立的角色',
    schema: {
      example: {
        id: 'role-002',
        roleName: 'supervisor',
        roleType: 'custom',
      },
    },
  })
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

  @ApiExcludeEndpoint()
  @Post('roles')
  async createRoleCompat(
    @Body() body: CreateRoleDto,
    @Headers('x-company-code') companyCode: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.createRole(body, companyCode, req);
  }
}
