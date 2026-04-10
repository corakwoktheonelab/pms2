import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import {
  ActivateUserDto,
  CreateUserBatchDto,
  CreateUserDto,
  ChangeUserStatusDto,
  SelfApproveUserRequestDto,
  UpdateUserDto,
} from './dto/user.dto';
import { TenantAdminGuard } from '../auth/tenant-admin.guard';

type AuthenticatedRequest = {
  user?: {
    sub?: string;
    email?: string;
  };
};

const tenantUserExample = {
  id: 'tenant-user-001',
  centralUserId: 'central-user-001',
  fullName: '王小明',
  contactEmail: 'ming.wang@gdc.example',
  phoneNumber: '+886912345678',
  status: 'active',
  role: 'tenant_user',
  department: '營運部門',
  isActive: true,
  createdAt: '2026-03-26T08:00:00.000Z',
};

const tenantUserRequestExample = {
  id: 'tenant-user-request-001',
  tenantCode: 'GDC',
  email: 'ming.wang@gdc.example',
  fullName: '王小明',
  phoneNumber: '+886912345678',
  status: 'pending',
  requestSource: 'manual',
  submittedBy: 'tenant-admin-001',
  createdAt: '2026-03-26T09:00:00.000Z',
};

@ApiTags('租戶使用者')
@ApiBearerAuth('JWT')
@ApiHeader({
  name: 'x-company-code',
  required: true,
  description: '租戶公司代碼。系統會依公司代碼對應目前以 tenant_id 為主的租戶路由結構，再連到正確租戶資料庫。',
  example: 'GDC',
})
@Controller('api/users')
@UseGuards(TenantAdminGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: '列出租戶使用者清單' })
  @ApiOkResponse({
    description: '回傳租戶使用者清單',
    schema: {
      example: [tenantUserExample],
    },
  })
  async getAllUsers(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.getAllUsers(companyCode);
  }

  @Get('requests')
  @ApiOperation({ summary: '列出租戶使用者申請單' })
  @ApiQuery({ name: 'status', required: false, example: 'pending', description: '依申請狀態篩選' })
  @ApiOkResponse({
    description: '回傳租戶使用者申請單清單',
    schema: {
      example: [tenantUserRequestExample],
    },
  })
  async listUserRequests(
    @Headers('x-company-code') companyCode: string,
    @Query('status') status?: string,
  ) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.listUserRequests(companyCode, status);
  }

  @Post('requests')
  @ApiOperation({ summary: '批次建立租戶使用者申請單' })
  @ApiBody({
    type: CreateUserBatchDto,
    examples: {
      createUserBatch: {
        summary: '建立一筆待審核使用者申請',
        value: {
          batchName: '2026 年 3 月新進人員開通',
          batchNotes: '第一批租戶使用者建立作業',
          requestSource: 'manual',
          users: [
            {
              fullName: '王小明',
              contactEmail: 'ming.wang@gdc.example',
              phoneNumber: '+886912345678',
              roleName: 'tenant_user',
              permissions: ['project.read', 'sample.read'],
            },
          ],
        },
      },
    },
  })
  @ApiOkResponse({
    description: '回傳已建立的租戶使用者申請單',
    schema: {
      example: {
        success: true,
        count: 1,
        requests: [tenantUserRequestExample],
      },
    },
  })
  async createUserRequests(
    @Body() createUserBatchDto: CreateUserBatchDto,
    @Headers('x-company-code') companyCode: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.createUserRequests(
      {
        ...createUserBatchDto,
        requestedBy: req.user?.sub,
        requestedByEmail: req.user?.email,
      },
      companyCode,
    );
  }

  @Post('requests/:id/self-approve')
  @ApiOperation({ summary: '自行核准租戶使用者申請單' })
  @ApiParam({ name: 'id', example: 'tenant-user-request-001' })
  @ApiBody({
    type: SelfApproveUserRequestDto,
    examples: {
      selfApprove: {
        summary: '核准待審核的使用者申請',
        value: {
          reviewComment: '已由租戶管理員核准',
        },
      },
    },
  })
  @ApiOkResponse({
    description: '回傳已自行核准的租戶使用者申請單',
    schema: {
      example: {
        success: true,
        requestId: 'tenant-user-request-001',
        user: tenantUserExample,
      },
    },
  })
  async selfApproveUserRequest(
    @Param('id') requestId: string,
    @Body() body: SelfApproveUserRequestDto,
    @Headers('x-company-code') companyCode: string,
    @Headers() headers: Record<string, string | undefined>,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.selfApproveUserRequest(
      requestId,
      {
        ...body,
        reviewedBy: req.user?.sub,
        reviewedByEmail: req.user?.email,
      },
      companyCode,
      headers,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: '依 ID 查詢單一租戶使用者' })
  @ApiParam({ name: 'id', example: 'tenant-user-001' })
  @ApiOkResponse({
    description: '回傳租戶使用者資料',
    schema: {
      example: tenantUserExample,
    },
  })
  async getUser(@Param('id') id: string, @Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.getUser(id, companyCode);
  }

  @Post()
  @ApiOperation({ summary: '直接建立租戶使用者' })
  @ApiBody({
    type: CreateUserDto,
    examples: {
      createUser: {
        summary: '建立啟用中的租戶使用者',
        value: {
          fullName: '王小明',
          contactEmail: 'ming.wang@gdc.example',
          phoneNumber: '+886912345678',
          roleName: 'tenant_user',
          permissions: ['project.read', 'sample.read'],
        },
      },
    },
  })
  @ApiOkResponse({
    description: '回傳已建立的租戶使用者',
    schema: {
      example: tenantUserExample,
    },
  })
  async createUser(
    @Body() createUserDto: CreateUserDto,
    @Headers('x-company-code') companyCode: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.createUser(
      {
        ...createUserDto,
        requestedBy: req.user?.sub,
        requestedByEmail: req.user?.email,
      },
      companyCode,
    );
  }

  @Post(':id/activate')
  @ApiOperation({ summary: '啟用租戶使用者' })
  @ApiParam({ name: 'id', example: 'tenant-user-001' })
  @ApiBody({
    type: ActivateUserDto,
    examples: {
      activateUser: {
        summary: '啟用使用者帳號',
        value: {
          reviewComment: '啟用申請已核准',
        },
      },
    },
  })
  @ApiOkResponse({
    description: '回傳已啟用的租戶使用者',
    schema: {
      example: {
        ...tenantUserExample,
        status: 'active',
        isActive: true,
      },
    },
  })
  async activateUser(
    @Param('id') id: string,
    @Body() body: ActivateUserDto,
    @Headers('x-company-code') companyCode: string,
    @Headers() headers: Record<string, string | undefined>,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.activateUser(
      id,
      {
        ...body,
        reviewedBy: req.user?.sub,
        reviewedByEmail: req.user?.email,
      },
      companyCode,
      headers,
    );
  }

  @Post(':id/deactivate')
  @ApiOperation({ summary: '停用租戶使用者' })
  @ApiParam({ name: 'id', example: 'tenant-user-001' })
  @ApiBody({
    type: ChangeUserStatusDto,
    examples: {
      deactivateUser: {
        summary: '停用使用者帳號',
        value: {
          reviewComment: '帳號已停用',
        },
      },
    },
  })
  @ApiOkResponse({
    description: '回傳已停用的租戶使用者',
    schema: {
      example: {
        ...tenantUserExample,
        status: 'inactive',
        isActive: false,
      },
    },
  })
  async deactivateUser(
    @Param('id') id: string,
    @Body() body: ChangeUserStatusDto,
    @Headers('x-company-code') companyCode: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.deactivateUser(
      id,
      {
        ...body,
        reviewedBy: req.user?.sub,
        reviewedByEmail: req.user?.email,
      },
      companyCode,
    );
  }

  @Post(':id/suspend')
  @ApiOperation({ summary: '暫停租戶使用者' })
  @ApiParam({ name: 'id', example: 'tenant-user-001' })
  @ApiBody({
    type: ChangeUserStatusDto,
    examples: {
      suspendUser: {
        summary: '暫停使用者帳號',
        value: {
          reviewComment: '因待覆核先行暫停',
        },
      },
    },
  })
  @ApiOkResponse({
    description: '回傳已暫停的租戶使用者',
    schema: {
      example: {
        ...tenantUserExample,
        status: 'suspended',
        isActive: false,
      },
    },
  })
  async suspendUser(
    @Param('id') id: string,
    @Body() body: ChangeUserStatusDto,
    @Headers('x-company-code') companyCode: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.suspendUser(
      id,
      {
        ...body,
        reviewedBy: req.user?.sub,
        reviewedByEmail: req.user?.email,
      },
      companyCode,
    );
  }

  @Put(':id')
  @ApiOperation({ summary: '更新租戶使用者資料' })
  @ApiParam({ name: 'id', example: 'tenant-user-001' })
  @ApiBody({
    type: UpdateUserDto,
    examples: {
      updateUser: {
        summary: '更新使用者顯示資料',
        value: {
          fullName: '王小明（更新）',
          phoneNumber: '+886923456789',
          roleName: 'supervisor',
        },
      },
    },
  })
  @ApiOkResponse({
    description: '回傳更新後的租戶使用者資料',
    schema: {
      example: {
        ...tenantUserExample,
        fullName: '王小明（更新）',
        phoneNumber: '+886923456789',
        role: 'supervisor',
      },
    },
  })
  async updateUser(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @Headers('x-company-code') companyCode: string,
  ) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.updateUser(id, updateUserDto, companyCode);
  }

  @Delete(':id')
  @ApiOperation({ summary: '刪除租戶使用者' })
  @ApiParam({ name: 'id', example: 'tenant-user-001' })
  @ApiOkResponse({
    description: '回傳刪除結果',
    schema: {
      example: {
        success: true,
        id: 'tenant-user-001',
      },
    },
  })
  async deleteUser(@Param('id') id: string, @Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.deleteUser(id, companyCode);
  }
}
