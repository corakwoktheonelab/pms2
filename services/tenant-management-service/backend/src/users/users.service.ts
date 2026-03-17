import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ControlPlaneService } from '../control-plane/control-plane.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  ActivateUserDto,
  ChangeUserStatusDto,
  CreateUserBatchDto,
  CreateUserDto,
  SelfApproveUserRequestDto,
  TenantRequestSource,
  TenantUserRequestResponseDto,
  UpdateUserDto,
  UserResponseDto,
} from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly controlPlaneService: ControlPlaneService,
  ) {}

  async getAllUsers(companyCode: string): Promise<UserResponseDto[]> {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;

    try {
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

      return users.map((user: any) => this.toUserResponse(user));
    } catch (error: any) {
      console.warn(
        `[UsersService.getAllUsers] TenantUser include failed for ${companyCode}, trying without it: ${error.message}`,
      );

      const users = await client.personal.findMany({
        where: { isDeleted: false },
        select: {
          id: true,
          fullName: true,
          contactEmail: true,
          phoneNumber: true,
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

      return users.map((user: any) => this.toUserResponse(user));
    }
  }

  async getUser(userId: string, companyCode: string): Promise<UserResponseDto> {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;

    try {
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

      return this.toUserResponse(user);
    } catch (error: any) {
      if (error?.name === 'NotFoundException') {
        throw error;
      }

      console.warn(
        `[UsersService.getUser] TenantUser include failed for ${companyCode}, trying without it: ${error.message}`,
      );

      const user = await client.personal.findUnique({
        where: { id: userId },
        select: {
          id: true,
          fullName: true,
          contactEmail: true,
          phoneNumber: true,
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

      return this.toUserResponse(user);
    }
  }

  async createUser(createUserDto: CreateUserDto, companyCode: string) {
    const result = await this.createUserRequests(
      {
        requestedBy: createUserDto.requestedBy,
        requestedByEmail: createUserDto.requestedByEmail,
        requestSource: createUserDto.requestSource,
        users: [createUserDto],
      },
      companyCode,
    );

    return {
      success: true,
      request: result.requests[0],
      errors: result.errors,
      message: 'Tenant user request created',
    };
  }

  async createUserRequests(createUserBatchDto: CreateUserBatchDto, companyCode: string) {
    const users = Array.isArray(createUserBatchDto?.users) ? createUserBatchDto.users : [];
    if (users.length === 0) {
      throw new BadRequestException('At least one user is required');
    }

    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const normalizedCompanyCode = this.normalizeCompanyCode(companyCode);
    const createdRequests: TenantUserRequestResponseDto[] = [];
    const errors: Array<{ rowNumber: number; field: string; message: string; value?: string }> = [];

    for (let index = 0; index < users.length; index++) {
      const input = users[index];
      const rowNumber = index + 1;

      try {
        const created = await client.$transaction(async (tx: any) => {
          const fullName = String(input?.fullName ?? '').trim();
          const contactEmail = String(input?.contactEmail ?? '')
            .trim()
            .toLowerCase();
          const phoneNumber = String(input?.phoneNumber ?? '').trim();
          const actorId = this.normalizeAuditActor(
            input?.requestedBy ?? createUserBatchDto?.requestedBy ?? null,
            input?.requestedByEmail ?? createUserBatchDto?.requestedByEmail ?? null,
          );

          if (!fullName || fullName.length < 2) {
            throw new BadRequestException('Full name must be at least 2 characters');
          }
          if (!contactEmail || !contactEmail.includes('@')) {
            throw new BadRequestException('A valid contactEmail is required');
          }

          const existingPersonal = await tx.personal.findFirst({
            where: {
              contactEmail,
              isDeleted: false,
            },
            select: { id: true },
          });
          if (existingPersonal) {
            throw new ConflictException(`User email already exists in tenant DB: ${contactEmail}`);
          }

          const existingPendingRequest = await tx.tenantUserRequest.findFirst({
            where: {
              tenantCode: normalizedCompanyCode,
              email: contactEmail,
              status: 'pending',
              isDeleted: false,
            },
            select: { id: true },
          });
          if (existingPendingRequest) {
            throw new ConflictException(`Pending request already exists for ${contactEmail}`);
          }

          const roleRecord = await this.resolveRoleRecord(tx, input?.roleId, input?.roleName);
          const permissions = this.normalizePermissions(input?.permissions);
          const requestId = this.generateRequestId(normalizedCompanyCode);
          const requestSource = this.normalizeRequestSource(
            input?.requestSource ?? createUserBatchDto?.requestSource,
          );

          const request = await tx.tenantUserRequest.create({
            data: {
              id: requestId,
              tenantCode: normalizedCompanyCode,
              email: contactEmail,
              fullName,
              phoneNumber: phoneNumber || null,
              personalId: null,
              departmentId: input?.departmentId || null,
              roleIds: roleRecord ? [roleRecord.id] : [],
              permissionCodes: permissions,
              status: 'pending',
              requestSource,
              submittedBy: actorId,
              createdBy: actorId,
            },
          });

          let departmentName: string | undefined;
          if (input?.departmentId) {
            const department = await tx.department.findUnique({
              where: { id: input.departmentId },
              select: { departmentName: true },
            });
            departmentName = department?.departmentName;
          }

          return this.toRequestResponse(request, {
            departmentName,
            roleName: roleRecord?.roleName,
          });
        });

        createdRequests.push(created);
      } catch (error: any) {
        errors.push({
          rowNumber,
          field: 'request',
          message: error?.message ?? 'Failed to create tenant user request',
          value: input?.contactEmail,
        });
      }
    }

    if (createdRequests.length === 0) {
      throw new BadRequestException({
        message: 'No valid tenant user requests were created',
        errors,
      });
    }

    return {
      success: true,
      tenantCode: normalizedCompanyCode,
      count: createdRequests.length,
      failureCount: errors.length,
      requests: createdRequests,
      errors,
    };
  }

  async listUserRequests(companyCode: string, status?: string) {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const normalizedCompanyCode = this.normalizeCompanyCode(companyCode);
    const normalizedStatus = String(status ?? '').trim().toLowerCase();

    const requests = await client.tenantUserRequest.findMany({
      where: {
        tenantCode: normalizedCompanyCode,
        isDeleted: false,
        ...(normalizedStatus ? { status: normalizedStatus } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    const hydrated = await this.hydrateRequestResponses(client, requests);

    return {
      success: true,
      count: hydrated.length,
      requests: hydrated,
    };
  }

  async selfApproveUserRequest(
    requestId: string,
    body: SelfApproveUserRequestDto,
    companyCode: string,
    _headers: Record<string, string | undefined>,
  ) {
    if (!body?.reviewedBy && !body?.reviewedByEmail) {
      throw new BadRequestException('reviewedBy or reviewedByEmail is required');
    }

    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const normalizedCompanyCode = this.normalizeCompanyCode(companyCode);
    const auditActor = this.normalizeAuditActor(body.reviewedBy, body.reviewedByEmail);

    const request = await client.tenantUserRequest.findFirst({
      where: {
        id: requestId,
        tenantCode: normalizedCompanyCode,
        isDeleted: false,
      },
    });

    if (!request) {
      throw new NotFoundException(`Tenant user request not found: ${requestId}`);
    }
    if (String(request.status).toLowerCase() !== 'pending') {
      throw new BadRequestException(`Request ${requestId} is not pending`);
    }

    const roleIds = this.normalizeJsonStringArray(request.roleIds);
    const permissionCodes = this.normalizeJsonStringArray(request.permissionCodes);

    const result = await client.$transaction(async (tx: any) => {
      const existingPersonal = await tx.personal.findFirst({
        where: {
          contactEmail: request.email,
          isDeleted: false,
        },
        select: { id: true },
      });
      if (existingPersonal) {
        throw new ConflictException(`User email already exists in tenant DB: ${request.email}`);
      }

      const tenantUser = await tx.tenantUser.create({
        data: {
          username: request.email,
          isActive: false,
          firstLogin: true,
          role: 'custom',
          status: 'invited',
          createdBy: auditActor,
        },
      });

      const names = this.splitFullName(request.fullName);
      const personal = await tx.personal.create({
        data: {
          tenantUserId: tenantUser.id,
          fullName: request.fullName,
          contactEmail: request.email,
          phoneNumber: request.phoneNumber || '',
          firstName: names.firstName,
          lastName: names.lastName,
          displayName: request.fullName,
          status: 'inactive',
          createdBy: auditActor,
        },
      });

      await tx.tenantUser.update({
        where: { id: tenantUser.id },
        data: {
          personalId: personal.id,
          updatedBy: auditActor,
          updatedAt: new Date(),
        },
      });

      let departmentName: string | undefined;
      if (request.departmentId) {
        const department = await tx.department.findUnique({
          where: { id: request.departmentId },
          select: { id: true, departmentName: true },
        });
        if (department) {
          departmentName = department.departmentName;
          await tx.personalDepartment.create({
            data: {
              personalId: personal.id,
              departmentId: department.id,
              createdBy: auditActor,
            },
          });
        }
      }

      let roleName: string | undefined;
      const roleId = roleIds[0];
      if (roleId) {
        const roleRecord = await tx.role.findUnique({
          where: { id: roleId },
          select: { id: true, roleName: true },
        });
        if (roleRecord) {
          roleName = roleRecord.roleName;
          await tx.userRole.create({
            data: {
              personalId: personal.id,
              roleId: roleRecord.id,
              roleName: roleRecord.roleName,
              assignedBy: auditActor,
              createdBy: auditActor,
            },
          });
        }
      }

      for (const permission of permissionCodes) {
        await tx.userPermission.create({
          data: {
            personalId: personal.id,
            permissionName: permission,
            grantedBy: auditActor,
            createdBy: auditActor,
          },
        });
      }

      const updatedRequest = await tx.tenantUserRequest.update({
        where: { id: requestId },
        data: {
          status: 'approved',
          personalId: personal.id,
          reviewedBy: auditActor,
          reviewedAt: new Date(),
          rejectionReason: null,
          updatedBy: auditActor,
          updatedAt: new Date(),
        },
      });

      return {
        request: this.toRequestResponse(updatedRequest, {
          departmentName,
          roleName,
        }),
        tenantUserId: tenantUser.id,
        personalId: personal.id,
      };
    });

    return {
      success: true,
      requestId,
      tenantCode: normalizedCompanyCode,
      tenantUserId: result.tenantUserId,
      personalId: result.personalId,
      status: 'approved',
      userStatus: 'invited',
      request: result.request,
      message: 'Tenant user request self-approved and invited user created',
    };
  }

  async activateUser(
    userId: string,
    body: ActivateUserDto,
    companyCode: string,
    headers: Record<string, string | undefined>,
  ) {
    if (!body?.reviewedBy && !body?.reviewedByEmail) {
      throw new BadRequestException('reviewedBy or reviewedByEmail is required');
    }

    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const normalizedCompanyCode = this.normalizeCompanyCode(companyCode);
    const tenant = await this.prisma.getTenantRegistryByCompanyCode(normalizedCompanyCode);
    if (!tenant) {
      throw new NotFoundException(`Tenant registry row not found for ${normalizedCompanyCode}`);
    }
    if (tenant.status !== 'active') {
      throw new BadRequestException(`Tenant ${normalizedCompanyCode} is not active`);
    }

    const personal = await client.personal.findUnique({
      where: { id: userId },
      include: {
        tenantUser: true,
        personalDepartments: {
          include: { department: true },
        },
        userRoles: {
          include: { role: true },
        },
        userPermissions: true,
      },
    });

    if (!personal || personal.isDeleted) {
      throw new NotFoundException(`User ${userId} not found in company ${normalizedCompanyCode}`);
    }

    const tenantUserId = personal.tenantUserId ?? personal.tenantUser?.id;
    if (!tenantUserId) {
      throw new InternalServerErrorException(`Tenant user missing for user ${userId}`);
    }

    const currentStatus = String(personal.tenantUser?.status ?? '').toLowerCase();
    if (personal.tenantUser?.isActive || currentStatus === 'active') {
      throw new BadRequestException(`User ${userId} is already active`);
    }

    const activeUserCount = await client.tenantUser.count({
      where: {
        isActive: true,
      },
    });

    if (activeUserCount >= tenant.numberOfAuthorizedAccounts) {
      throw new BadRequestException(
        `Active user quota exceeded for ${normalizedCompanyCode} (${activeUserCount}/${tenant.numberOfAuthorizedAccounts})`,
      );
    }

    const permissions = (personal.userPermissions || [])
      .filter((item: any) => item.isActive !== false)
      .map((item: any) => String(item.permissionName));
    const roleName =
      personal.userRoles?.[0]?.roleName ||
      personal.userRoles?.[0]?.role?.roleName ||
      undefined;

    const reviewComment = body.reviewComment || 'Activated by tenant admin';
    const provisioned: any = await this.controlPlaneService.provisionTenantUser(headers, {
      tenantId: tenant.id,
      companyCode: tenant.companyCode,
      requestedBy: body.reviewedBy,
      requestedByEmail: body.reviewedByEmail,
      fullName: personal.fullName,
      contactEmail: personal.contactEmail,
      phoneNumber: personal.phoneNumber || undefined,
      roleAssignment: roleName,
      permissions,
      notes: reviewComment,
      passwordOption: 'auto',
    });

    const auditActor = this.normalizeAuditActor(body.reviewedBy, body.reviewedByEmail);

    await client.$transaction(async (tx: any) => {
      await tx.tenantUser.update({
        where: { id: tenantUserId },
        data: {
          centralUserId: provisioned?.centralUserId ?? personal.tenantUser?.centralUserId ?? null,
          username: personal.contactEmail,
          isActive: true,
          status: 'active',
          updatedBy: auditActor,
          updatedAt: new Date(),
        },
      });

      await tx.personal.update({
        where: { id: personal.id },
        data: {
          status: 'active',
          updatedBy: auditActor,
          updatedAt: new Date(),
        },
      });
    });

    return {
      success: true,
      userId: personal.id,
      tenantUserId,
      tenantCode: normalizedCompanyCode,
      centralUserId: provisioned?.centralUserId ?? null,
      loginId: provisioned?.loginId ?? null,
      activeUserCount: activeUserCount + 1,
      authorizedAccounts: tenant.numberOfAuthorizedAccounts,
      status: 'active',
      message: 'Tenant user activated',
    };
  }

  async deactivateUser(
    userId: string,
    body: ChangeUserStatusDto,
    companyCode: string,
  ) {
    return this.changeUserStatus(userId, body, companyCode, 'inactive', 'Tenant user deactivated');
  }

  async suspendUser(
    userId: string,
    body: ChangeUserStatusDto,
    companyCode: string,
  ) {
    return this.changeUserStatus(userId, body, companyCode, 'suspended', 'Tenant user suspended');
  }

  async updateUser(
    userId: string,
    updateUserDto: UpdateUserDto,
    companyCode: string,
  ): Promise<UserResponseDto> {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const existing = await client.personal.findUnique({
      where: { id: userId },
      include: {
        tenantUser: true,
      },
    });

    if (!existing || existing.isDeleted) {
      throw new NotFoundException(`User ${userId} not found in company ${companyCode}`);
    }

    const fullName = updateUserDto.fullName?.trim() || existing.fullName;
    const names = this.splitFullName(fullName);

    const personal = await client.personal.update({
      where: { id: userId },
      data: {
        fullName,
        phoneNumber: updateUserDto.phoneNumber ?? existing.phoneNumber,
        firstName: names.firstName,
        lastName: names.lastName,
        displayName: fullName,
        updatedBy: 'system',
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

    if (updateUserDto.status && (updateUserDto.status === 'inactive' || updateUserDto.status === 'suspended')) {
      await client.tenantUser.updateMany({
        where: { id: personal.tenantUserId ?? personal.tenantUser?.id },
        data: {
          isActive: false,
          status: updateUserDto.status,
          updatedBy: 'system',
          updatedAt: new Date(),
        },
      });

      await client.personal.update({
        where: { id: personal.id },
        data: {
          status: 'inactive',
          updatedBy: 'system',
          updatedAt: new Date(),
        },
      });
    }

    if (updateUserDto.departmentId) {
      await client.personalDepartment.deleteMany({
        where: { personalId: userId },
      });

      await client.personalDepartment.create({
        data: {
          personalId: userId,
          departmentId: updateUserDto.departmentId,
          createdBy: 'system',
        },
      });
    }

    if (updateUserDto.roleId || updateUserDto.roleName) {
      const roleRecord = await this.resolveRoleRecord(
        client,
        updateUserDto.roleId,
        updateUserDto.roleName,
      );
      if (!roleRecord) {
        throw new BadRequestException('Role not found');
      }
      await client.userRole.deleteMany({
        where: { personalId: userId },
      });
      await client.userRole.create({
        data: {
          personalId: userId,
          roleId: roleRecord.id,
          roleName: roleRecord.roleName,
          assignedBy: 'system',
          createdBy: 'system',
        },
      });
    }

    const refreshed = await client.personal.findUnique({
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

    return this.toUserResponse(refreshed);
  }

  async deleteUser(userId: string, companyCode: string): Promise<{ message: string }> {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const personal = await client.personal.findUnique({
      where: { id: userId },
      include: {
        tenantUser: true,
      },
    });

    if (!personal || personal.isDeleted) {
      throw new NotFoundException(`User ${userId} not found in company ${companyCode}`);
    }

    await client.$transaction(async (tx: any) => {
      await tx.personal.update({
        where: { id: userId },
        data: {
          isDeleted: true,
          status: 'inactive',
          deletedBy: 'system',
          deletedAt: new Date(),
        },
      });

      if (personal.tenantUserId || personal.tenantUser?.id) {
        await tx.tenantUser.updateMany({
          where: { id: personal.tenantUserId ?? personal.tenantUser?.id },
          data: {
            isActive: false,
            status: 'inactive',
            updatedBy: 'system',
            updatedAt: new Date(),
          },
        });
      }

      await tx.tenantUserRequest.updateMany({
        where: {
          tenantCode: this.normalizeCompanyCode(companyCode),
          email: personal.contactEmail,
          status: 'pending',
          isDeleted: false,
        },
        data: {
          status: 'rejected',
          reviewedBy: 'system',
          reviewedAt: new Date(),
          rejectionReason: 'User deleted before activation',
          updatedBy: 'system',
          updatedAt: new Date(),
        },
      });
    });

    return { message: `User ${userId} deleted from company ${companyCode}` };
  }

  private async changeUserStatus(
    userId: string,
    body: ChangeUserStatusDto,
    companyCode: string,
    nextStatus: 'inactive' | 'suspended',
    message: string,
  ) {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const personal = await client.personal.findUnique({
      where: { id: userId },
      include: {
        tenantUser: true,
      },
    });

    if (!personal || personal.isDeleted) {
      throw new NotFoundException(`User ${userId} not found in company ${companyCode}`);
    }

    const tenantUserId = personal.tenantUserId ?? personal.tenantUser?.id;
    if (!tenantUserId) {
      throw new InternalServerErrorException(`Tenant user missing for user ${userId}`);
    }

    const auditActor = this.normalizeAuditActor(body.reviewedBy, body.reviewedByEmail);
    await client.$transaction(async (tx: any) => {
      await tx.tenantUser.update({
        where: { id: tenantUserId },
        data: {
          isActive: false,
          status: nextStatus,
          updatedBy: auditActor,
          updatedAt: new Date(),
        },
      });

      await tx.personal.update({
        where: { id: personal.id },
        data: {
          status: 'inactive',
          updatedBy: auditActor,
          updatedAt: new Date(),
        },
      });
    });

    return {
      success: true,
      userId,
      tenantUserId,
      status: nextStatus,
      message,
    };
  }

  private async hydrateRequestResponses(
    client: any,
    requests: any[],
  ): Promise<TenantUserRequestResponseDto[]> {
    const departmentIds = Array.from(
      new Set(
        requests
          .map((request) => String(request?.departmentId ?? '').trim())
          .filter((value) => value.length > 0),
      ),
    );
    const roleIds = Array.from(
      new Set(
        requests
          .flatMap((request) => this.normalizeJsonStringArray(request?.roleIds))
          .filter((value) => value.length > 0),
      ),
    );

    const [departments, roles] = await Promise.all([
      departmentIds.length > 0
        ? client.department.findMany({
            where: { id: { in: departmentIds } },
            select: { id: true, departmentName: true },
          })
        : [],
      roleIds.length > 0
        ? client.role.findMany({
            where: { id: { in: roleIds } },
            select: { id: true, roleName: true },
          })
        : [],
    ]);

    const departmentMap = new Map<string, string>(
      departments.map((department: any) => [String(department.id), String(department.departmentName)]),
    );
    const roleMap = new Map<string, string>(
      roles.map((role: any) => [String(role.id), String(role.roleName)]),
    );

    return requests.map((request: any) =>
      {
        const firstRoleId = this.normalizeJsonStringArray(request?.roleIds)[0];
        return this.toRequestResponse(request, {
          departmentName: request?.departmentId
            ? departmentMap.get(String(request.departmentId))
            : undefined,
          roleName: firstRoleId ? roleMap.get(firstRoleId) : undefined,
        });
      },
    );
  }

  private async resolveRoleRecord(client: any, roleId?: string, roleName?: string) {
    if (roleId) {
      const byId = await client.role.findUnique({
        where: { id: roleId },
        select: { id: true, roleName: true },
      });
      if (byId) {
        return byId;
      }
    }

    const normalizedRoleName = roleName?.trim() || null;
    if (normalizedRoleName) {
      const byName = await client.role.findFirst({
        where: { roleName: normalizedRoleName },
        select: { id: true, roleName: true },
      });
      if (byName) {
        return byName;
      }
    }

    return null;
  }

  private toUserResponse(user: any): UserResponseDto {
    const roleName =
      user?.userRoles?.[0]?.roleName ||
      user?.userRoles?.[0]?.role?.roleName ||
      'No Role';
    const departmentName =
      user?.personalDepartments?.[0]?.department?.departmentName || undefined;
    const fullName = String(
      user?.fullName ||
        [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() ||
        user?.displayName ||
        '',
    ).trim();

    return {
      id: user.id,
      centralUserId: user?.tenantUser?.centralUserId || undefined,
      fullName,
      contactEmail: user?.contactEmail || '',
      phoneNumber: user?.phoneNumber || undefined,
      firstName: user?.firstName || this.splitFullName(fullName).firstName,
      lastName: user?.lastName || this.splitFullName(fullName).lastName,
      displayName: user?.displayName || fullName,
      status: String(
        user?.tenantUser?.status ||
          user?.status ||
          (user?.tenantUser?.isActive ? 'active' : 'inactive'),
      ),
      role: roleName,
      department: departmentName,
      isActive: Boolean(user?.tenantUser?.isActive),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt || undefined,
    };
  }

  private toRequestResponse(
    request: any,
    overrides?: {
      departmentName?: string;
      roleName?: string;
    },
  ): TenantUserRequestResponseDto {
    const roleIds = this.normalizeJsonStringArray(request?.roleIds);

    return {
      id: request.id,
      tenantCode: request.tenantCode,
      email: request.email,
      fullName: request.fullName || '',
      phoneNumber: request.phoneNumber || undefined,
      personalId: request.personalId || undefined,
      departmentId: request.departmentId || undefined,
      department: overrides?.departmentName || undefined,
      roleIds,
      roleName: overrides?.roleName || undefined,
      permissionCodes: this.normalizeJsonStringArray(request.permissionCodes),
      status: String(request.status),
      requestSource: this.normalizeRequestSource(request.requestSource),
      submittedBy: request.submittedBy || undefined,
      reviewedBy: request.reviewedBy || undefined,
      reviewedAt: request.reviewedAt || undefined,
      rejectionReason: request.rejectionReason || undefined,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt || undefined,
    };
  }

  private normalizeCompanyCode(companyCode: string): string {
    return String(companyCode || '').trim().toUpperCase();
  }

  private normalizeRequestSource(value?: string | null): TenantRequestSource {
    const normalized = String(value || 'manual').trim().toLowerCase();
    if (
      normalized === 'manual' ||
      normalized === 'excel_import' ||
      normalized === 'api' ||
      normalized === 'sync'
    ) {
      return normalized;
    }
    return 'manual';
  }

  private normalizePermissions(value?: string[] | null): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return Array.from(new Set(value.map((item) => String(item || '').trim()).filter(Boolean)));
  }

  private normalizeJsonStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value
      .map((item) => String(item ?? '').trim())
      .filter((item, index, arr) => item.length > 0 && arr.indexOf(item) === index);
  }

  private normalizeAuditActor(userId?: string | null, email?: string | null): string {
    const normalizedUserId = String(userId || '').trim();
    if (normalizedUserId) {
      return normalizedUserId;
    }
    const normalizedEmail = String(email || '').trim().toLowerCase();
    return normalizedEmail || 'system';
  }

  private generateRequestId(companyCode: string): string {
    const suffix = randomUUID().replace(/-/g, '').slice(0, 12);
    return `tenant_user_request_${companyCode.toLowerCase()}_${suffix}`;
  }

  private splitFullName(fullName?: string | null): { firstName: string; lastName: string } {
    const value = String(fullName || '').trim();
    if (!value) {
      return { firstName: '', lastName: '' };
    }

    const [firstName, ...rest] = value.split(/\s+/);
    return {
      firstName: firstName || value,
      lastName: rest.join(' '),
    };
  }
}
