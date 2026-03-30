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
  ApiForbiddenResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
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

@ApiTags('Tenant Users')
@ApiBearerAuth('JWT')
@ApiHeader({
  name: 'x-company-code',
  required: true,
  description:
    'Tenant company code. The service resolves the latest tenant_id-based route before connecting to the tenant database.',
})
@Controller('api/users')
@UseGuards(TenantAdminGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'List tenant users.' })
  @ApiOkResponse({ description: 'Tenant user list returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
  async getAllUsers(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.getAllUsers(companyCode);
  }

  @Get('requests')
  @ApiOperation({ summary: 'List tenant user approval requests.' })
  @ApiQuery({ name: 'status', required: false, example: 'pending', description: 'Optional request status filter.' })
  @ApiOkResponse({ description: 'Tenant user approval requests returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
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
  @ApiOperation({ summary: 'Submit tenant user creation requests for approval.' })
  @ApiBody({ type: CreateUserBatchDto })
  @ApiOkResponse({ description: 'Tenant user approval request batch accepted.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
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
  @ApiOperation({ summary: 'Self-approve a tenant user request.' })
  @ApiParam({ name: 'id', example: 'tenant-user-request-001', description: 'Tenant user request ID.' })
  @ApiBody({ type: SelfApproveUserRequestDto })
  @ApiOkResponse({ description: 'Tenant user request self-approved.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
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
  @ApiOperation({ summary: 'Get a tenant user by ID.' })
  @ApiParam({ name: 'id', example: 'tenant-user-001', description: 'Tenant user ID.' })
  @ApiOkResponse({ description: 'Tenant user returned.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
  async getUser(@Param('id') id: string, @Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.getUser(id, companyCode);
  }

  @Post()
  @ApiOperation({ summary: 'Provision a tenant user directly.' })
  @ApiBody({ type: CreateUserDto })
  @ApiOkResponse({ description: 'Tenant user created.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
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
  @ApiOperation({ summary: 'Activate a tenant user.' })
  @ApiParam({ name: 'id', example: 'tenant-user-001', description: 'Tenant user ID.' })
  @ApiBody({ type: ActivateUserDto })
  @ApiOkResponse({ description: 'Tenant user activated.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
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
  @ApiOperation({ summary: 'Deactivate a tenant user.' })
  @ApiParam({ name: 'id', example: 'tenant-user-001', description: 'Tenant user ID.' })
  @ApiBody({ type: ChangeUserStatusDto })
  @ApiOkResponse({ description: 'Tenant user deactivated.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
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
  @ApiOperation({ summary: 'Suspend a tenant user.' })
  @ApiParam({ name: 'id', example: 'tenant-user-001', description: 'Tenant user ID.' })
  @ApiBody({ type: ChangeUserStatusDto })
  @ApiOkResponse({ description: 'Tenant user suspended.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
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
  @ApiOperation({ summary: 'Update a tenant user.' })
  @ApiParam({ name: 'id', example: 'tenant-user-001', description: 'Tenant user ID.' })
  @ApiBody({ type: UpdateUserDto })
  @ApiOkResponse({ description: 'Tenant user updated.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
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
  @ApiOperation({ summary: 'Delete a tenant user.' })
  @ApiParam({ name: 'id', example: 'tenant-user-001', description: 'Tenant user ID.' })
  @ApiOkResponse({ description: 'Tenant user deleted.' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT.' })
  @ApiForbiddenResponse({ description: 'Requires tenant_admin role.' })
  async deleteUser(@Param('id') id: string, @Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.deleteUser(id, companyCode);
  }
}
