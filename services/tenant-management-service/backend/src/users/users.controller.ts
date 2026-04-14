import { Controller, Get, Post, Put, Delete, Param, Body, Headers, BadRequestException } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';

@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Get all users for a company
   * Authorization header must contain the company code
   */
  @Get()
  async getAllUsers(@Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.getAllUsers(companyCode);
  }

  /**
   * Get a specific user by ID
   */
  @Get(':id')
  async getUser(@Param('id') id: string, @Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.getUser(id, companyCode);
  }

  /**
   * Create a new user for a company
   */
  @Post()
  async createUser(@Body() createUserDto: CreateUserDto, @Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.createUser(createUserDto, companyCode);
  }

  /**
   * Update a user
   */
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

  /**
   * Delete a user
   */
  @Delete(':id')
  async deleteUser(@Param('id') id: string, @Headers('x-company-code') companyCode: string) {
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    return this.usersService.deleteUser(id, companyCode);
  }
}
