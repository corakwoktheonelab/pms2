import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { TenantUserProvisioningMqService } from '../mq/tenant-user-provisioning-mq.service';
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

type LegacyTenantUserRow = {
  id: string;
  centralUserId: string | null;
  fullName: string | null;
  contactEmail: string | null;
  phoneNumber: string | null;
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  status: string | null;
  role: string | null;
  roleIds: string[];
  roleNames: string[];
  department: string | null;
  departmentIds: string[];
  departmentNames: string[];
  createdAt: Date;
  updatedAt: Date | null;
  tenantUserId: string | null;
};

type ExistingPersonalEmailRow = {
  id: string;
};

type ProvisionTenantUserResult = {
  centralUserId?: string | null;
  loginId?: string | null;
};

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantUserProvisioningMqService: TenantUserProvisioningMqService,
  ) {}

  async getAllUsers(companyCode: string): Promise<UserResponseDto[]> {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const users = await this.loadLegacyUsers(client);
    return users.map((user) => this.toUserResponse(user));
  }

  async getUser(userId: string, companyCode: string): Promise<UserResponseDto> {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const user = await this.loadLegacyUserById(client, userId);
    if (!user) {
      throw new NotFoundException(`User ${userId} not found in company ${companyCode}`);
    }

    return this.toUserResponse(user);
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

          const existingPersonalRows = await tx.$queryRaw<ExistingPersonalEmailRow[]>`
            SELECT p.id
            FROM personal p
            LEFT JOIN tenant_user tu ON tu.id = p.tenant_user_id
            LEFT JOIN LATERAL (
              SELECT tur.email
              FROM tenant_user_request tur
              WHERE tur.personal_id = p.id
                AND tur.is_deleted = FALSE
              ORDER BY tur.updated_at DESC NULLS LAST, tur.created_at DESC
              LIMIT 1
            ) req ON TRUE
            WHERE p.is_deleted = FALSE
              AND LOWER(COALESCE(req.email, tu.central_user_email::text, '')) = LOWER(${contactEmail})
            LIMIT 1
          `;
          const existingPersonal = existingPersonalRows[0];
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

    const normalizedCompanyCode = this.normalizeCompanyCode(companyCode);
    await this.prisma.ensureCentralTenantRouting(normalizedCompanyCode, {
      actorId: body.reviewedBy,
      actorEmail: body.reviewedByEmail,
    });
    const client = (await this.prisma.getTenantClient(normalizedCompanyCode)) as any;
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

    let departmentName: string | undefined;
    const departmentId = request.departmentId ? String(request.departmentId) : '';
    if (request.departmentId) {
      const departmentRows = await client.$queryRaw<Array<{ id: string; departmentName: string }>>`
        SELECT
          id,
          department_name AS "departmentName"
        FROM department
        WHERE id = ${departmentId}
          AND is_deleted = FALSE
        LIMIT 1
      `;
      const department = departmentRows[0];
      if (department) {
        departmentName = department.departmentName;
      }
    }

    let roleName: string | undefined;
    const roleId = roleIds[0];
    if (roleId) {
      const roleRows = await client.$queryRaw<Array<{ id: string; roleName: string }>>`
        SELECT
          id,
          role_name AS "roleName"
        FROM role
        WHERE id = ${roleId}
          AND is_deleted = FALSE
        LIMIT 1
      `;
      const roleRecord = roleRows[0];
      if (roleRecord) {
        roleName = roleRecord.roleName;
      }
    }

    const centralTenant = await this.prisma.ensureCentralTenantRouting(normalizedCompanyCode, {
      actorId: body.reviewedBy,
      actorEmail: body.reviewedByEmail,
      contactEmail: request.email,
      contactName: request.fullName,
      phoneNumber: request.phoneNumber || undefined,
    });
    if (!centralTenant?.tenantId) {
      throw new InternalServerErrorException(
        `Unable to resolve central tenant routing for ${normalizedCompanyCode}`,
      );
    }

    const provisioned = await this.tenantUserProvisioningMqService.provisionTenantUser({
      requestId,
      tenantId: centralTenant.tenantId,
      companyCode: normalizedCompanyCode,
      requestedBy: body.reviewedBy,
      requestedByEmail: body.reviewedByEmail,
      fullName: request.fullName,
      contactEmail: request.email,
      phoneNumber: request.phoneNumber || undefined,
      roleAssignment: roleName,
      permissions: permissionCodes,
      notes: body.reviewComment ?? 'Self-approved by tenant admin',
      passwordOption: 'auto',
    });
    const provisionedCentralUserId = String(provisioned?.centralUserId ?? '').trim() || null;
    const provisionedLoginId = String(provisioned?.loginId ?? '').trim() || null;

    const result = await client.$transaction(async (tx: any) => {
      const existingPersonalRows = await tx.$queryRaw<ExistingPersonalEmailRow[]>`
        SELECT p.id
        FROM personal p
        LEFT JOIN tenant_user tu ON tu.id = p.tenant_user_id
        LEFT JOIN LATERAL (
          SELECT tur.email
          FROM tenant_user_request tur
          WHERE tur.personal_id = p.id
            AND tur.is_deleted = FALSE
          ORDER BY tur.updated_at DESC NULLS LAST, tur.created_at DESC
          LIMIT 1
        ) req ON TRUE
        WHERE p.is_deleted = FALSE
          AND LOWER(COALESCE(req.email, tu.central_user_email::text, '')) = LOWER(${request.email})
        LIMIT 1
      `;
      const existingPersonal = existingPersonalRows[0];
      if (existingPersonal) {
        throw new ConflictException(`User email already exists in tenant DB: ${request.email}`);
      }

      const names = this.splitFullName(request.fullName);

      const tenantUserRows = await tx.$queryRaw<Array<{ id: string }>>`
        INSERT INTO tenant_user (
          central_user_id,
          central_user_email,
          role,
          status,
          updated_at
        )
        VALUES (
          ${provisionedCentralUserId},
          ${request.email},
          ${this.toLegacyTenantUserRole(roleName)},
          'INVITED',
          NOW()
        )
        RETURNING id
      `;
      const tenantUser = tenantUserRows[0];
      if (!tenantUser?.id) {
        throw new InternalServerErrorException('Failed to create tenant user row');
      }

      const personalRows = await tx.$queryRaw<Array<{ id: string }>>`
        INSERT INTO personal (
          first_name,
          last_name,
          display_name,
          status,
          tenant_user_id,
          created_by,
          updated_by,
          updated_at
        )
        VALUES (
          ${names.firstName || request.fullName},
          ${names.lastName || null},
          ${request.fullName},
          'inactive',
          ${tenantUser.id},
          ${auditActor},
          ${auditActor},
          NOW()
        )
        RETURNING id
      `;
      const personal = personalRows[0];
      if (!personal?.id) {
        throw new InternalServerErrorException('Failed to create personal row');
      }

      if (departmentId && departmentName) {
        await tx.$executeRaw`
          INSERT INTO personal_department (
            personal_id,
            department_id,
            created_by
          )
          VALUES (
            ${personal.id},
            ${departmentId},
            ${auditActor}
          )
        `;
      }

      if (roleId && roleName) {
        await tx.$executeRaw`
          INSERT INTO user_role (
            personal_id,
            role_id,
            created_by
          )
          VALUES (
            ${personal.id},
            ${roleId},
            ${auditActor}
          )
        `;
      }

      for (const permission of permissionCodes) {
        await tx.$executeRaw`
          INSERT INTO user_permission (
            personal_id,
            permission_name,
            granted_by,
            created_by
          )
          VALUES (
            ${personal.id},
            ${permission},
            ${auditActor},
            ${auditActor}
          )
        `;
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
        centralUserId: provisionedCentralUserId,
        loginId: provisionedLoginId,
      };
    });

    return {
      success: true,
      requestId,
      tenantCode: normalizedCompanyCode,
      tenantUserId: result.tenantUserId,
      personalId: result.personalId,
      centralUserId: result.centralUserId,
      loginId: result.loginId,
      status: 'approved',
      userStatus: 'invited',
      request: result.request,
      message: 'Tenant user request self-approved and central login provisioned',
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

    const personal = await this.loadLegacyUserById(client, userId);
    if (!personal) {
      throw new NotFoundException(`User ${userId} not found in company ${normalizedCompanyCode}`);
    }

    const tenantUserId = personal.tenantUserId;
    if (!tenantUserId) {
      throw new InternalServerErrorException(`Tenant user missing for user ${userId}`);
    }

    const currentStatus = String(personal.status ?? '').toLowerCase();
    if (currentStatus === 'active') {
      throw new BadRequestException(`User ${userId} is already active`);
    }

    const activeUserCountRows = await client.$queryRaw<Array<{ count: number }>>`
      SELECT COUNT(*)::int AS count
      FROM tenant_user
      WHERE LOWER(COALESCE(status, '')) = 'active'
    `;
    const activeUserCount = Number(activeUserCountRows[0]?.count ?? 0);

    if (activeUserCount >= tenant.numberOfAuthorizedAccounts) {
      throw new BadRequestException(
        `Active user quota exceeded for ${normalizedCompanyCode} (${activeUserCount}/${tenant.numberOfAuthorizedAccounts})`,
      );
    }

    const permissionRows = await client.$queryRaw<Array<{ permissionName: string }>>`
      SELECT permission_name AS "permissionName"
      FROM user_permission
      WHERE personal_id = ${personal.id}
        AND COALESCE(is_active, TRUE) = TRUE
      ORDER BY created_at ASC
    `;
    const permissions = permissionRows.map((item) => String(item.permissionName));
    const roleName = personal.roleNames?.[0] || personal.role || undefined;

    const reviewComment = body.reviewComment || 'Activated by tenant admin';
    const provisioned = await this.tenantUserProvisioningMqService.provisionTenantUser({
      requestId: `activate_${normalizedCompanyCode.toLowerCase()}_${userId}`,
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
      await tx.$executeRaw`
        UPDATE tenant_user
        SET
          central_user_id = ${provisioned?.centralUserId ?? personal.centralUserId ?? null},
          central_user_email = ${personal.contactEmail || null},
          role = ${this.toLegacyTenantUserRole(roleName)},
          status = 'ACTIVE',
          updated_at = NOW()
        WHERE id = ${tenantUserId}
      `;

      await tx.$executeRaw`
        UPDATE personal
        SET
          status = 'active'::personal_status_enum,
          updated_by = ${auditActor},
          updated_at = NOW()
        WHERE id = ${personal.id}
      `;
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
    const existing = await this.loadLegacyUserById(client, userId);
    if (!existing) {
      throw new NotFoundException(`User ${userId} not found in company ${companyCode}`);
    }

    const fullName = updateUserDto.fullName?.trim() || existing.fullName || '';
    const names = this.splitFullName(fullName);
    const auditActor = 'system';
    const nextPhoneNumber =
      updateUserDto.phoneNumber !== undefined ? updateUserDto.phoneNumber : existing.phoneNumber || null;
    const nextDepartmentIds =
      updateUserDto.departmentIds !== undefined
        ? this.normalizeStringArray(updateUserDto.departmentIds)
        : updateUserDto.departmentId
          ? [updateUserDto.departmentId]
          : existing.departmentIds;
    const nextRoleIdsInput =
      updateUserDto.roleIds !== undefined
        ? this.normalizeStringArray(updateUserDto.roleIds)
        : updateUserDto.roleId
          ? [updateUserDto.roleId]
          : [];
    const nextRoleRecords =
      nextRoleIdsInput.length > 0 || updateUserDto.roleName
        ? await this.resolveRoleRecords(client, nextRoleIdsInput, updateUserDto.roleName ? [updateUserDto.roleName] : [])
        : await this.resolveRoleRecords(client, existing.roleIds || [], existing.roleNames || []);

    if ((nextRoleIdsInput.length > 0 || updateUserDto.roleName) && nextRoleRecords.length === 0) {
      throw new BadRequestException('Role not found');
    }

    await client.$transaction(async (tx: any) => {
      await tx.$executeRaw`
        UPDATE personal
        SET
          first_name = ${names.firstName || fullName},
          last_name = ${names.lastName || null},
          display_name = ${fullName},
          updated_by = ${auditActor},
          updated_at = NOW()
        WHERE id = ${userId}
      `;

      if (nextPhoneNumber !== undefined) {
        await tx.$executeRaw`
          UPDATE tenant_user_request
          SET
            full_name = ${fullName},
            phone_number = ${nextPhoneNumber || null},
            updated_by = ${auditActor},
            updated_at = NOW()
          WHERE id = (
            SELECT id
            FROM tenant_user_request
            WHERE is_deleted = FALSE
              AND (personal_id = ${userId} OR LOWER(email) = LOWER(${existing.contactEmail || ''}))
            ORDER BY updated_at DESC NULLS LAST, created_at DESC
            LIMIT 1
          )
        `;
      }

      if (updateUserDto.departmentIds !== undefined || updateUserDto.departmentId !== undefined) {
        await tx.$executeRaw`
          DELETE FROM personal_department
          WHERE personal_id = ${userId}
        `;

        for (const departmentId of nextDepartmentIds) {
          await tx.$executeRaw`
            INSERT INTO personal_department (
              personal_id,
              department_id,
              created_by
            )
            VALUES (
              ${userId},
              ${departmentId},
              ${auditActor}
            )
            ON CONFLICT (personal_id, department_id) DO NOTHING
          `;
        }
      }

      if (
        updateUserDto.roleIds !== undefined ||
        updateUserDto.roleId !== undefined ||
        updateUserDto.roleName !== undefined
      ) {
        await tx.$executeRaw`
          DELETE FROM user_role
          WHERE personal_id = ${userId}
        `;

        for (const roleRecord of nextRoleRecords) {
          await tx.$executeRaw`
            INSERT INTO user_role (
              personal_id,
              role_id,
              created_by
            )
            VALUES (
              ${userId},
              ${roleRecord.id},
              ${auditActor}
            )
            ON CONFLICT (personal_id, role_id) DO NOTHING
          `;
        }

        if (existing.tenantUserId) {
          await tx.$executeRaw`
            UPDATE tenant_user
            SET
              role = ${this.toLegacyTenantUserRole(nextRoleRecords[0]?.roleName || existing.role)},
              updated_at = NOW()
            WHERE id = ${existing.tenantUserId}
          `;
        }
      }

      if (updateUserDto.status && (updateUserDto.status === 'inactive' || updateUserDto.status === 'suspended')) {
        const nextTenantUserStatus = updateUserDto.status.toUpperCase();
        if (existing.tenantUserId) {
          await tx.$executeRaw`
            UPDATE tenant_user
            SET
              status = ${nextTenantUserStatus},
              updated_at = NOW()
            WHERE id = ${existing.tenantUserId}
          `;
        }

        await tx.$executeRaw`
          UPDATE personal
          SET
            status = 'inactive'::personal_status_enum,
            updated_by = ${auditActor},
            updated_at = NOW()
          WHERE id = ${userId}
        `;
      }
    });

    return this.getUser(userId, companyCode);
  }

  async deleteUser(userId: string, companyCode: string): Promise<{ message: string }> {
    const client = (await this.prisma.getTenantClient(companyCode)) as any;
    const personal = await this.loadLegacyUserById(client, userId);
    if (!personal) {
      throw new NotFoundException(`User ${userId} not found in company ${companyCode}`);
    }

    await client.$transaction(async (tx: any) => {
      await tx.$executeRaw`
        UPDATE personal
        SET
          is_deleted = TRUE,
          status = 'inactive'::personal_status_enum,
          deleted_by = 'system',
          deleted_at = NOW(),
          updated_by = 'system',
          updated_at = NOW()
        WHERE id = ${userId}
      `;

      if (personal.tenantUserId) {
        await tx.$executeRaw`
          UPDATE tenant_user
          SET
            status = 'INACTIVE',
            updated_at = NOW()
          WHERE id = ${personal.tenantUserId}
        `;
      }

      await tx.tenantUserRequest.updateMany({
        where: {
          tenantCode: this.normalizeCompanyCode(companyCode),
          email: personal.contactEmail || '',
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
    const personal = await this.loadLegacyUserById(client, userId);
    if (!personal) {
      throw new NotFoundException(`User ${userId} not found in company ${companyCode}`);
    }

    const tenantUserId = personal.tenantUserId;
    if (!tenantUserId) {
      throw new InternalServerErrorException(`Tenant user missing for user ${userId}`);
    }

    const auditActor = this.normalizeAuditActor(body.reviewedBy, body.reviewedByEmail);
    const nextTenantUserStatus = nextStatus.toUpperCase();
    await client.$transaction(async (tx: any) => {
      await tx.$executeRaw`
        UPDATE tenant_user
        SET
          status = ${nextTenantUserStatus},
          updated_at = NOW()
        WHERE id = ${tenantUserId}
      `;

      await tx.$executeRaw`
        UPDATE personal
        SET
          status = 'inactive'::personal_status_enum,
          updated_by = ${auditActor},
          updated_at = NOW()
        WHERE id = ${personal.id}
      `;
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

  private async loadLegacyUsers(client: any): Promise<LegacyTenantUserRow[]> {
    return client.$queryRaw<LegacyTenantUserRow[]>`
      SELECT
        p.id,
        tu.central_user_id AS "centralUserId",
        COALESCE(
          req.full_name,
          NULLIF(TRIM(CONCAT_WS(' ', p.first_name, p.last_name)), ''),
          p.display_name,
          ''
        ) AS "fullName",
        COALESCE(req.email, tu.central_user_email::text, '') AS "contactEmail",
        NULLIF(req.phone_number, '') AS "phoneNumber",
        p.first_name AS "firstName",
        p.last_name AS "lastName",
      p.display_name AS "displayName",
      COALESCE(NULLIF(tu.status::text, ''), p.status::text, 'inactive') AS status,
      NULLIF(array_to_string(role_info.role_names, ', '), '') AS role,
      role_info.role_ids AS "roleIds",
      role_info.role_names AS "roleNames",
      NULLIF(array_to_string(dept_info.department_names, ', '), '') AS department,
      dept_info.department_ids AS "departmentIds",
      dept_info.department_names AS "departmentNames",
      p.created_at AS "createdAt",
      p.updated_at AS "updatedAt",
      p.tenant_user_id AS "tenantUserId"
      FROM personal p
      LEFT JOIN tenant_user tu ON tu.id = p.tenant_user_id
      LEFT JOIN LATERAL (
        SELECT
          tur.full_name,
          tur.email,
          tur.phone_number
        FROM tenant_user_request tur
        WHERE tur.personal_id = p.id
          AND tur.is_deleted = FALSE
        ORDER BY tur.updated_at DESC NULLS LAST, tur.created_at DESC
        LIMIT 1
      ) req ON TRUE
      LEFT JOIN LATERAL (
        SELECT
          COALESCE(array_agg(d.id ORDER BY d.created_at), ARRAY[]::varchar[]) AS department_ids,
          COALESCE(array_agg(d.department_name ORDER BY d.created_at), ARRAY[]::text[]) AS department_names
        FROM personal_department pd
        JOIN department d ON d.id = pd.department_id
        WHERE pd.personal_id = p.id
          AND d.is_deleted = FALSE
      ) dept_info ON TRUE
      LEFT JOIN LATERAL (
        SELECT
          COALESCE(array_agg(r.id ORDER BY ur.created_at), ARRAY[]::varchar[]) AS role_ids,
          COALESCE(array_agg(r.role_name ORDER BY ur.created_at), ARRAY[]::text[]) AS role_names
        FROM user_role ur
        JOIN role r ON r.id = ur.role_id
        WHERE ur.personal_id = p.id
          AND r.is_deleted = FALSE
      ) role_info ON TRUE
      WHERE p.is_deleted = FALSE
      ORDER BY p.created_at ASC
    `;
  }

  private async loadLegacyUserById(client: any, userId: string): Promise<LegacyTenantUserRow | null> {
    const rows = await client.$queryRaw<LegacyTenantUserRow[]>`
      SELECT
        p.id,
        tu.central_user_id AS "centralUserId",
        COALESCE(
          req.full_name,
          NULLIF(TRIM(CONCAT_WS(' ', p.first_name, p.last_name)), ''),
          p.display_name,
          ''
        ) AS "fullName",
        COALESCE(req.email, tu.central_user_email::text, '') AS "contactEmail",
        NULLIF(req.phone_number, '') AS "phoneNumber",
        p.first_name AS "firstName",
        p.last_name AS "lastName",
      p.display_name AS "displayName",
      COALESCE(NULLIF(tu.status::text, ''), p.status::text, 'inactive') AS status,
      NULLIF(array_to_string(role_info.role_names, ', '), '') AS role,
      role_info.role_ids AS "roleIds",
      role_info.role_names AS "roleNames",
      NULLIF(array_to_string(dept_info.department_names, ', '), '') AS department,
      dept_info.department_ids AS "departmentIds",
      dept_info.department_names AS "departmentNames",
      p.created_at AS "createdAt",
      p.updated_at AS "updatedAt",
      p.tenant_user_id AS "tenantUserId"
      FROM personal p
      LEFT JOIN tenant_user tu ON tu.id = p.tenant_user_id
      LEFT JOIN LATERAL (
        SELECT
          tur.full_name,
          tur.email,
          tur.phone_number
        FROM tenant_user_request tur
        WHERE tur.personal_id = p.id
          AND tur.is_deleted = FALSE
        ORDER BY tur.updated_at DESC NULLS LAST, tur.created_at DESC
        LIMIT 1
      ) req ON TRUE
      LEFT JOIN LATERAL (
        SELECT
          COALESCE(array_agg(d.id ORDER BY d.created_at), ARRAY[]::varchar[]) AS department_ids,
          COALESCE(array_agg(d.department_name ORDER BY d.created_at), ARRAY[]::text[]) AS department_names
        FROM personal_department pd
        JOIN department d ON d.id = pd.department_id
        WHERE pd.personal_id = p.id
          AND d.is_deleted = FALSE
      ) dept_info ON TRUE
      LEFT JOIN LATERAL (
        SELECT
          COALESCE(array_agg(r.id ORDER BY ur.created_at), ARRAY[]::varchar[]) AS role_ids,
          COALESCE(array_agg(r.role_name ORDER BY ur.created_at), ARRAY[]::text[]) AS role_names
        FROM user_role ur
        JOIN role r ON r.id = ur.role_id
        WHERE ur.personal_id = p.id
          AND r.is_deleted = FALSE
      ) role_info ON TRUE
      WHERE p.is_deleted = FALSE
        AND p.id = ${userId}
      LIMIT 1
    `;

    return rows[0] ?? null;
  }

  private toUserResponse(user: any): UserResponseDto {
    const roleName =
      user?.userRoles?.[0]?.roleName ||
      user?.userRoles?.[0]?.role?.roleName ||
      user?.role ||
      'No Role';
    const departmentName =
      user?.personalDepartments?.[0]?.department?.departmentName ||
      user?.department ||
      undefined;
    const fullName = String(
      user?.fullName ||
        [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() ||
        user?.displayName ||
        '',
    ).trim();

    return {
      id: user.id,
      centralUserId: user?.tenantUser?.centralUserId || user?.centralUserId || undefined,
      fullName,
      contactEmail: user?.contactEmail || '',
      phoneNumber: user?.phoneNumber || undefined,
      firstName: user?.firstName || this.splitFullName(fullName).firstName,
      lastName: user?.lastName || this.splitFullName(fullName).lastName,
      displayName: user?.displayName || fullName,
      status: String(
        user?.status ||
          user?.tenantUser?.status ||
          (user?.tenantUser?.isActive ? 'active' : 'inactive'),
      ),
      role: roleName,
      roleIds: this.normalizeStringArray(user?.roleIds),
      roleNames: this.normalizeStringArray(user?.roleNames),
      department: departmentName,
      departmentIds: this.normalizeStringArray(user?.departmentIds),
      departmentNames: this.normalizeStringArray(user?.departmentNames),
      isActive:
        typeof user?.tenantUser?.isActive === 'boolean'
          ? Boolean(user.tenantUser.isActive)
          : String(user?.status || '').toLowerCase() === 'active',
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

  private normalizeStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return Array.from(
      new Set(
        value
          .map((item) => String(item ?? '').trim())
          .filter(Boolean),
      ),
    );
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

  private async resolveRoleRecords(client: any, roleIds: string[], roleNames: string[] = []) {
    const resolved = new Map<string, { id: string; roleName: string }>();

    for (const roleId of this.normalizeStringArray(roleIds)) {
      const roleRecord = await this.resolveRoleRecord(client, roleId, undefined);
      if (roleRecord) {
        resolved.set(roleRecord.id, roleRecord);
      }
    }

    for (const roleName of this.normalizeStringArray(roleNames)) {
      const roleRecord = await this.resolveRoleRecord(client, undefined, roleName);
      if (roleRecord) {
        resolved.set(roleRecord.id, roleRecord);
      }
    }

    return Array.from(resolved.values());
  }

  private toLegacyTenantUserRole(roleName?: string | null): string {
    const normalized = String(roleName || '').trim().toLowerCase();
    if (normalized.includes('admin')) {
      return 'ADMIN';
    }
    return 'USER';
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
