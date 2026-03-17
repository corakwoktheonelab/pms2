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

@Controller('api/users')
@UseGuards(TenantAdminGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getAllUsers(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.getAllUsers(companyCode);
  }

  @Get('requests')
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
  async getUser(@Param('id') id: string, @Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.getUser(id, companyCode);
  }

  @Post()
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
  async deleteUser(@Param('id') id: string, @Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.deleteUser(id, companyCode);
  }
}
