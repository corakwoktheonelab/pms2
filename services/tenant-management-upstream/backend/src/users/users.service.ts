import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto, UserResponseDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all users for a specific company
   * Supports both schema types: ONE (with tenantUser) and GDC (without tenantUser)
   */
  async getAllUsers(companyCode: string): Promise<UserResponseDto[]> {
    const client = await this.prisma.getTenantClient(companyCode);
    
    try {
      // Try to fetch with tenantUser relationship (ONE schema)
      const users = await client.personal.findMany({
        where: { isDeleted: false },
        include: {
          tenantUser: true,
          personalDepartments: {
            include: { department: true },
          },
          userRoles: {
            include: { role: true },
          },
        },
      });

      return users.map((user: any) => ({
        id: user.id,
        centralUserId: user.tenantUser?.centralUserId || '',
        firstName: user.firstName,
        lastName: user.lastName,
        displayName: user.displayName,
        status: user.status,
        role: user.userRoles[0]?.role?.roleName || 'No Role',
        department: user.personalDepartments[0]?.department?.departmentName,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      }));
    } catch (error: any) {
      // If tenantUser relationship fails, try without it (GDC schema)
      console.warn(`[getTenant.getAllUsers] TenantUser include failed for ${companyCode}, trying without it:`, error.message);
      
      // For GDC and similar schemas without tenantUser relationship
      const users = await client.personal.findMany({
        where: { isDeleted: false },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          displayName: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          personalDepartments: {
            include: { department: true },
          },
          userRoles: {
            include: { role: true },
          },
        },
      });

      return users.map((user: any) => ({
        id: user.id,
        centralUserId: '', // GDC schema doesn't have centralUserId mapping
        firstName: user.firstName,
        lastName: user.lastName,
        displayName: user.displayName,
        status: user.status,
        role: user.userRoles[0]?.role?.roleName || 'No Role',
        department: user.personalDepartments[0]?.department?.departmentName,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      }));
    }
  }

  /**
   * Get a specific user by ID
   * Supports both schema types: ONE (with tenantUser) and GDC (without tenantUser)
   */
  async getUser(userId: string, companyCode: string): Promise<UserResponseDto> {
    const client = await this.prisma.getTenantClient(companyCode);
    
    try {
      // Try to fetch with tenantUser relationship (ONE schema)
      const user = await client.personal.findUnique({
        where: { id: userId },
        include: {
          tenantUser: true,
          personalDepartments: {
            include: { department: true },
          },
          userRoles: {
            include: { role: true },
          },
        },
      });

      if (!user || user.isDeleted) {
        throw new NotFoundException(`User ${userId} not found in company ${companyCode}`);
      }

      return {
        id: user.id,
        centralUserId: user.tenantUser?.centralUserId || '',
        firstName: user.firstName,
        lastName: user.lastName,
        displayName: user.displayName,
        status: user.status,
        role: user.userRoles[0]?.role?.roleName || 'No Role',
        department: user.personalDepartments[0]?.department?.departmentName,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
    } catch (error: any) {
      // If tenantUser include fails, try without it (GDC schema)
      if (error.name === 'NotFoundException') {
        throw error;
      }
      
      console.warn(`[getTenant.getUser] TenantUser include failed for ${companyCode}, trying without it:`, error.message);
      
      const user = await client.personal.findUnique({
        where: { id: userId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          displayName: true,
          status: true,
          isDeleted: true,
          createdAt: true,
          updatedAt: true,
          personalDepartments: {
            include: { department: true },
          },
          userRoles: {
            include: { role: true },
          },
        },
      });

      if (!user || user.isDeleted) {
        throw new NotFoundException(`User ${userId} not found in company ${companyCode}`);
      }

      return {
        id: user.id,
        centralUserId: '', // GDC schema doesn't have centralUserId mapping
        firstName: user.firstName,
        lastName: user.lastName,
        displayName: user.displayName,
        status: user.status,
        role: user.userRoles[0]?.role?.roleName || 'No Role',
        department: user.personalDepartments[0]?.department?.departmentName,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
    }
  }

  /**
   * Create a new user for a company
   */
  async createUser(createUserDto: CreateUserDto, companyCode: string): Promise<UserResponseDto> {
    const client = await this.prisma.getTenantClient(companyCode);

    // Generate nano IDs (simplified - in production use nanoid package)
    const tenantUserId = `tenant_user_${Date.now()}`;
    const personalId = `personal_${Date.now()}`;

    const tenantUser = await client.tenantUser.create({
      data: {
        id: tenantUserId,
        centralUserId: createUserDto.centralUserId,
        role: 'custom',
        status: 'active',
      },
    });

    const personal = await client.personal.create({
      data: {
        id: personalId,
        tenantUserId: tenantUserId,
        firstName: createUserDto.firstName,
        lastName: createUserDto.lastName,
        displayName: createUserDto.displayName || createUserDto.firstName,
        status: 'active',
      },
      include: {
        tenantUser: true,
        personalDepartments: {
          include: { department: true },
        },
        userRoles: {
          include: { role: true },
        },
      },
    });

    // Assign to department if provided
    if (createUserDto.departmentId) {
      await client.personalDepartment.create({
        data: {
          personalId: personalId,
          departmentId: createUserDto.departmentId,
        },
      });
    }

    // Assign role if provided
    if (createUserDto.role) {
      const roleRecord = await client.role.findFirst({
        where: { roleName: this.capitalize(createUserDto.role) },
      });

      if (roleRecord) {
        await client.userRole.create({
          data: {
            id: `userrole_${Date.now()}`,
            personalId: personalId,
            roleId: roleRecord.id,
          },
        });
      }
    }

    return {
      id: personal.id,
      centralUserId: personal.tenantUser?.centralUserId || '',
      firstName: personal.firstName,
      lastName: personal.lastName,
      displayName: personal.displayName,
      status: personal.status,
      role: createUserDto.role || 'employee',
      department: createUserDto.departmentId,
      createdAt: personal.createdAt,
      updatedAt: personal.updatedAt,
    };
  }

  /**
   * Update a user
   */
  async updateUser(userId: string, updateUserDto: UpdateUserDto, companyCode: string): Promise<UserResponseDto> {
    const client = await this.prisma.getTenantClient(companyCode);

    const personal = await client.personal.update({
      where: { id: userId },
      data: {
        firstName: updateUserDto.firstName,
        lastName: updateUserDto.lastName,
        displayName: updateUserDto.displayName,
        status: updateUserDto.status || undefined,
        updatedAt: new Date(),
      },
      include: {
        tenantUser: true,
        personalDepartments: {
          include: { department: true },
        },
        userRoles: {
          include: { role: true },
        },
      },
    });

    // Update department if provided
    if (updateUserDto.departmentId) {
      await client.personalDepartment.deleteMany({
        where: { personalId: userId },
      });

      await client.personalDepartment.create({
        data: {
          personalId: userId,
          departmentId: updateUserDto.departmentId,
        },
      });
    }

    return {
      id: personal.id,
      centralUserId: personal.tenantUser?.centralUserId || '',
      firstName: personal.firstName,
      lastName: personal.lastName,
      displayName: personal.displayName,
      status: personal.status,
      role: personal.userRoles[0]?.role?.roleName || 'No Role',
      department: personal.personalDepartments[0]?.department?.departmentName,
      createdAt: personal.createdAt,
      updatedAt: personal.updatedAt,
    };
  }

  /**
   * Soft delete a user (mark as deleted)
   */
  async deleteUser(userId: string, companyCode: string): Promise<{ message: string }> {
    const client = await this.prisma.getTenantClient(companyCode);

    await client.personal.update({
      where: { id: userId },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    return { message: `User ${userId} deleted from company ${companyCode}` };
  }

  private capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}
