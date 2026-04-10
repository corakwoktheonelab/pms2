import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';
import { MfaService } from '../../../auth/services/mfa.service';
import { PasswordService } from './password.service';

export type ProvisionTenantUserAccountInput = {
  tenantId?: string;
  companyCode?: string;
  requestedBy?: string;
  requestedByEmail?: string;
  fullName?: string;
  contactEmail?: string;
  phoneNumber?: string;
  roleAssignment?: string;
  permissions?: string[];
  notes?: string;
  passwordOption?: 'auto' | 'manual';
  manualPassword?: string;
};

export type ProvisionTenantUserAccountResult = {
  success: boolean;
  tenantId: string;
  companyCode: string;
  centralUserId: string;
  loginId: string;
  email: string;
  credentialDelivery: 'email';
  credentialEmail: string;
  fullName: string;
  roleAssignment: string;
  permissions: string[];
  alreadyProvisioned: boolean;
  message: string;
};

@Injectable()
export class TenantUserProvisionService {
  private readonly logger = new Logger(TenantUserProvisionService.name);

  constructor(
    private readonly prisma: CentralPrismaService,
    private readonly passwordService: PasswordService,
    private readonly mfaService: MfaService,
  ) {}

  async provisionTenantUserAccount(
    input: ProvisionTenantUserAccountInput,
  ): Promise<ProvisionTenantUserAccountResult> {
    const tenantContext = await this.resolveTenantContext({
      tenantId: input?.tenantId ?? null,
      companyCode: input?.companyCode ?? null,
    });
    const actorId = await this.resolveCentralUserIdFromActor({
      actorId: input?.requestedBy ?? null,
      actorEmail: input?.requestedByEmail ?? null,
      actorCompanyCode: tenantContext.companyCode,
    });

    if (!actorId) {
      throw new BadRequestException('Unable to resolve requestedBy central user');
    }

    const fullName = String(input?.fullName ?? '').trim();
    const contactEmail = String(input?.contactEmail ?? '').trim().toLowerCase();
    const phoneNumber = String(input?.phoneNumber ?? '').trim();
    const roleAssignment = this.normalizeTenantUserRole(input?.roleAssignment);
    const permissions = this.normalizeTenantUserPermissions(input?.permissions);
    const passwordOption =
      String(input?.passwordOption ?? 'auto').toLowerCase() === 'manual' ? 'manual' : 'auto';
    const manualPassword = input?.manualPassword ? String(input.manualPassword) : null;

    if (!fullName) {
      throw new BadRequestException('fullName is required');
    }
    if (!contactEmail) {
      throw new BadRequestException('contactEmail is required');
    }

    let temporaryPassword: string;
    if (passwordOption === 'manual' && manualPassword) {
      const validation = this.passwordService.validatePasswordStrength(
        manualPassword,
        'tenant_user',
      );
      if (!validation.isValid) {
        throw new BadRequestException(
          validation.message || 'Manual password does not meet security requirements',
        );
      }
      temporaryPassword = manualPassword;
    } else {
      temporaryPassword = this.passwordService.generateSecurePassword({
        userRole: 'tenant_user',
      }).password;
    }

    const existingLogin = await this.prisma.login.findFirst({
      where: {
        email: contactEmail,
        companyCode: tenantContext.companyCode,
      },
    });

    if (existingLogin) {
      if (
        existingLogin.accountType === 'tenant_user' &&
        String(existingLogin.companyCode ?? '').toUpperCase() === tenantContext.companyCode
      ) {
        const passwordHash = await this.passwordService.hash(temporaryPassword);
        const username = await this.generateUniqueUsername(
          contactEmail,
          tenantContext.companyCode,
          50,
        );
        const existingCentralUser = await this.upsertCentralUserCompat({
          companyCode: tenantContext.companyCode,
          email: contactEmail,
          username,
          loginId: existingLogin.id,
          displayName: fullName,
          fullName,
          phoneNumber,
          roleCandidates: ['operator', 'tenant_user', 'admin', 'user'],
          statusCandidates: ['active'],
          tenantId: tenantContext.tenantId,
          notes: JSON.stringify({
            roleAssignment,
            permissions,
            source: 'tenant_user_activation',
            note: input?.notes ?? null,
          }),
          createdBy: actorId,
          updatedBy: actorId,
        });

        await this.prisma.login.update({
          where: { id: existingLogin.id },
          data: {
            passwordHash,
            status: 'active',
            mfaSkip: false,
            mfaSkipReason: 'PASSWORD_SETUP_REQUIRED',
            mfaMethod: 'email',
          },
        });

        const credential = await this.sendInitialCredentialEmail({
          email: contactEmail,
          loginId: existingLogin.id,
          companyCode: tenantContext.companyCode,
          accountType: 'tenant_user',
        });

        return {
          success: true,
          tenantId: tenantContext.tenantId,
          companyCode: tenantContext.companyCode,
          centralUserId: existingCentralUser.id,
          loginId: existingLogin.id,
          email: contactEmail,
          credentialDelivery: credential.delivery,
          credentialEmail: credential.maskedEmail,
          fullName,
          roleAssignment,
          permissions,
          alreadyProvisioned: true,
          message:
            'Tenant user login already exists. A one-time password setup link was emailed.',
        };
      }

      throw new ConflictException(
        `Login email already exists in company ${tenantContext.companyCode}: ${contactEmail}`,
      );
    }

    const passwordHash = await this.passwordService.hash(temporaryPassword);
    const username = await this.generateUniqueUsername(
      contactEmail,
      tenantContext.companyCode,
      50,
    );
    const login = await this.prisma.login.create({
      data: {
        companyCode: tenantContext.companyCode,
        accountType: 'tenant_user',
        email: contactEmail,
        passwordHash,
        status: 'active',
        mfaSkip: false,
        mfaSkipReason: 'PASSWORD_SETUP_REQUIRED',
        mfaMethod: 'email',
        createdBy: actorId,
      },
    });
    const centralUser = await this.upsertCentralUserCompat({
      companyCode: tenantContext.companyCode,
      email: contactEmail,
      username,
      loginId: login.id,
      displayName: fullName,
      fullName,
      phoneNumber,
      roleCandidates: ['operator', 'tenant_user', 'admin', 'user'],
      statusCandidates: ['active'],
      tenantId: tenantContext.tenantId,
      notes: JSON.stringify({
        roleAssignment,
        permissions,
        source: 'tenant_user_activation',
        note: input?.notes ?? null,
      }),
      createdBy: actorId,
      updatedBy: actorId,
    });

    const credential = await this.sendInitialCredentialEmail({
      email: contactEmail,
      loginId: login.id,
      companyCode: tenantContext.companyCode,
      accountType: 'tenant_user',
    });

    return {
      success: true,
      tenantId: tenantContext.tenantId,
      companyCode: tenantContext.companyCode,
      centralUserId: centralUser.id,
      loginId: login.id,
      email: contactEmail,
      credentialDelivery: credential.delivery,
      credentialEmail: credential.maskedEmail,
      fullName,
      roleAssignment,
      permissions,
      alreadyProvisioned: false,
      message: 'Tenant user account created. A one-time password setup link was sent by email.',
    };
  }

  async provisionTenantUserLogin(
    input: ProvisionTenantUserAccountInput,
  ): Promise<ProvisionTenantUserAccountResult> {
    return this.provisionTenantUserAccount(input);
  }

  private async hasColumn(tableName: string, columnName: string): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = ${tableName}
          AND column_name = ${columnName}
      ) AS "exists"
    `;
    return Boolean(rows?.[0]?.exists);
  }

  private async resolveExistingTenantIdByCompanyCode(companyCode: string): Promise<string | null> {
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM tenant_registry
      WHERE UPPER(company_code) = UPPER(${companyCode})
      LIMIT 1
    `;
    return rows?.[0]?.id ?? null;
  }

  private async findActiveCentralUserIdByEmail(input: {
    email?: string | null;
    companyCode?: string | null;
  }): Promise<string | null> {
    const normalizedEmail = String(input.email ?? '').trim().toLowerCase();
    if (!normalizedEmail) return null;

    const hasCompanyCode = await this.hasColumn('central_user', 'company_code');
    const normalizedCompanyCode = String(input.companyCode ?? '').trim().toUpperCase();

    if (hasCompanyCode && normalizedCompanyCode) {
      const byCompany = await this.prisma.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM central_user
        WHERE LOWER(email) = ${normalizedEmail}
          AND UPPER(company_code) = ${normalizedCompanyCode}
          AND COALESCE(is_deleted, FALSE) = FALSE
        ORDER BY created_at DESC
        LIMIT 1
      `;
      if (byCompany?.[0]?.id) {
        return byCompany[0].id;
      }
    }

    const byEmail = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM central_user
      WHERE LOWER(email) = ${normalizedEmail}
        AND COALESCE(is_deleted, FALSE) = FALSE
      ORDER BY created_at DESC
      LIMIT 1
    `;
    return byEmail?.[0]?.id ?? null;
  }

  private async findCentralUserIdByEmail(
    email?: string | null,
    companyCode?: string | null,
  ): Promise<string | null> {
    return this.findActiveCentralUserIdByEmail({ email, companyCode });
  }

  private async resolveRequestedByUserId(createdBy?: string | null): Promise<string | null> {
    const actorId = createdBy?.trim() || null;
    if (actorId) {
      const byId = await this.prisma.centralUser.findUnique({
        where: { id: actorId },
        select: { id: true },
      });
      if (byId?.id) return byId.id;

      const login = await this.prisma.login.findUnique({
        where: { id: actorId },
        select: { email: true, companyCode: true },
      });
      if (login?.email) {
        const byLoginEmail = await this.findCentralUserIdByEmail(login.email, login.companyCode);
        if (byLoginEmail) return byLoginEmail;
      }
    }

    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM central_user
      LIMIT 1
    `;
    return rows?.[0]?.id ?? null;
  }

  private async sendInitialCredentialEmail(params: {
    email: string;
    loginId: string;
    companyCode: string;
    accountType: 'tenant_admin' | 'tenant_user' | 'central_admin';
  }): Promise<{ delivery: 'email'; maskedEmail: string }> {
    try {
      await this.mfaService.sendPasswordSetupLinkEmail({
        email: params.email,
        loginId: params.loginId,
        companyCode: params.companyCode,
        accountType: params.accountType,
      });
    } catch (error: any) {
      this.logger.error(
        `[CREDENTIAL EMAIL] Failed to send initial credential to ${params.email}: ${error?.message ?? error}`,
      );
      throw new InternalServerErrorException('Failed to send initial credential email');
    }

    return {
      delivery: 'email',
      maskedEmail: this.mfaService.maskEmail(params.email),
    };
  }

  private normalizeTenantUserRole(role: unknown): string {
    const normalized = String(role ?? '').trim();
    return normalized.length > 0 ? normalized.slice(0, 50) : 'tenant_user';
  }

  private normalizeTenantUserPermissions(permissions: unknown): string[] {
    if (!Array.isArray(permissions)) return [];
    return permissions
      .map((permission) => String(permission ?? '').trim())
      .filter((permission, index, arr) => permission.length > 0 && arr.indexOf(permission) === index)
      .slice(0, 100);
  }

  private async centralUserUsernameExists(username: string): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM central_user
        WHERE username = ${username}
      ) AS "exists"
    `;
    return Boolean(rows?.[0]?.exists);
  }

  private async generateUniqueUsername(
    email: string,
    companyCode: string,
    maxLength = 50,
  ): Promise<string> {
    const usernameBase = (email.split('@')[0] ?? 'user')
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '');
    let username = `${usernameBase}_${companyCode.toLowerCase()}`.slice(0, maxLength);
    let usernameCounter = 1;

    while (await this.centralUserUsernameExists(username)) {
      const suffix = `${usernameCounter++}`;
      username = `${usernameBase}_${companyCode.toLowerCase()}_${suffix}`.slice(0, maxLength);
    }

    return username;
  }

  private async resolveCentralUserIdFromActor(input: {
    actorId?: string | null;
    actorEmail?: string | null;
    actorCompanyCode?: string | null;
  }): Promise<string | null> {
    const actorId = input.actorId?.trim() || null;
    const actorEmail = input.actorEmail?.trim().toLowerCase() || null;
    const actorCompanyCode = input.actorCompanyCode?.trim().toUpperCase() || null;

    if (actorId) {
      const byId = await this.prisma.centralUser.findUnique({
        where: { id: actorId },
        select: { id: true },
      });
      if (byId?.id) return byId.id;

      const login = await this.prisma.login.findUnique({
        where: { id: actorId },
        select: { email: true, companyCode: true },
      });
      if (login?.email) {
        const byLoginEmail = await this.findCentralUserIdByEmail(login.email, login.companyCode);
        if (byLoginEmail) return byLoginEmail;
      }
    }

    if (actorEmail) {
      const byEmail = await this.findCentralUserIdByEmail(actorEmail, actorCompanyCode);
      if (byEmail) return byEmail;
    }

    return this.resolveRequestedByUserId(null);
  }

  private async resolveTenantContext(input: {
    tenantId?: string | null;
    companyCode?: string | null;
  }): Promise<{ tenantId: string; companyCode: string }> {
    const providedTenantId = input.tenantId?.trim() || null;
    const providedCompanyCode = input.companyCode?.trim().toUpperCase() || null;

    if (providedTenantId && providedCompanyCode) {
      return { tenantId: providedTenantId, companyCode: providedCompanyCode };
    }

    if (providedTenantId && !providedCompanyCode) {
      const rows = await this.prisma.$queryRaw<Array<{ companyCode: string | null }>>`
        SELECT company_code AS "companyCode"
        FROM tenant_registry
        WHERE id = ${providedTenantId}
        LIMIT 1
      `;
      const companyCode = String(rows?.[0]?.companyCode ?? '').trim().toUpperCase();
      if (!companyCode) {
        throw new BadRequestException(`Tenant registry not found for tenantId: ${providedTenantId}`);
      }
      return { tenantId: providedTenantId, companyCode };
    }

    if (!providedCompanyCode) {
      throw new BadRequestException('tenantId or companyCode is required');
    }

    const tenantId = await this.resolveExistingTenantIdByCompanyCode(providedCompanyCode);
    if (!tenantId) {
      throw new BadRequestException(`Tenant not found for company code: ${providedCompanyCode}`);
    }

    return { tenantId, companyCode: providedCompanyCode };
  }

  private async getEnumLabels(enumTypeName: string): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<Array<{ label: string }>>`
      SELECT e.enumlabel AS label
      FROM pg_type t
      JOIN pg_enum e ON e.enumtypid = t.oid
      WHERE t.typname = ${enumTypeName}
      ORDER BY e.enumsortorder
    `;
    return rows
      .map((row) => String(row.label ?? '').trim())
      .filter((value) => value.length > 0);
  }

  private async resolveEnumValue(
    enumTypeName: string,
    preferred: string[],
    fallback: string,
  ): Promise<string> {
    const labels = await this.getEnumLabels(enumTypeName);
    const lowered = new Set(labels.map((label) => label.toLowerCase()));
    for (const candidate of preferred) {
      if (lowered.has(candidate.toLowerCase())) {
        return labels.find((label) => label.toLowerCase() === candidate.toLowerCase()) ?? candidate;
      }
    }
    if (labels.length > 0) return labels[0];
    return fallback;
  }

  private async resolveCentralUserRoleValue(
    preferred: string[] = ['admin', 'operator', 'superadmin', 'tenant_admin', 'user'],
  ): Promise<string> {
    return this.resolveEnumValue('central_user_role_enum', preferred, 'admin');
  }

  private async resolveCentralUserStatusValue(
    preferred: string[] = ['active', 'enabled'],
  ): Promise<string> {
    return this.resolveEnumValue('central_user_status_enum', preferred, 'active');
  }

  private async getColumnUdtName(tableName: string, columnName: string): Promise<string | null> {
    const rows = await this.prisma.$queryRaw<Array<{ udtName: string }>>`
      SELECT udt_name AS "udtName"
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = ${tableName}
        AND column_name = ${columnName}
      LIMIT 1
    `;
    const udtName = String(rows?.[0]?.udtName ?? '').trim();
    return udtName || null;
  }

  private async upsertCentralUserCompat(input: {
    companyCode?: string | null;
    email: string;
    username: string;
    loginId?: string | null;
    displayName: string;
    fullName?: string | null;
    phoneNumber?: string | null;
    roleCandidates?: string[];
    statusCandidates?: string[];
    tenantId?: string | null;
    notes?: string | null;
    createdBy?: string | null;
    updatedBy?: string | null;
  }): Promise<{ id: string }> {
    const companyCode = String(input.companyCode ?? '').trim().toUpperCase();
    const email = String(input.email ?? '').trim().toLowerCase();
    if (!email) {
      throw new BadRequestException('central_user email is required');
    }

    const [
      hasUsername,
      hasLoginId,
      hasCompanyCode,
      hasEmail,
      hasDisplayName,
      hasFullName,
      hasPhoneNumber,
      hasRole,
      hasStatus,
      hasTenantId,
      hasNotes,
      hasCreatedBy,
      hasCreatedAt,
      hasUpdatedBy,
      hasUpdatedAt,
    ] = await Promise.all([
      this.hasColumn('central_user', 'username'),
      this.hasColumn('central_user', 'login_id'),
      this.hasColumn('central_user', 'company_code'),
      this.hasColumn('central_user', 'email'),
      this.hasColumn('central_user', 'display_name'),
      this.hasColumn('central_user', 'full_name'),
      this.hasColumn('central_user', 'phone_number'),
      this.hasColumn('central_user', 'role'),
      this.hasColumn('central_user', 'status'),
      this.hasColumn('central_user', 'tenant_id'),
      this.hasColumn('central_user', 'notes'),
      this.hasColumn('central_user', 'created_by'),
      this.hasColumn('central_user', 'created_at'),
      this.hasColumn('central_user', 'updated_by'),
      this.hasColumn('central_user', 'updated_at'),
    ]);

    if (!hasEmail) {
      throw new InternalServerErrorException('Unsupported central_user schema: email column is missing');
    }
    if (hasCompanyCode && !companyCode) {
      throw new BadRequestException('central_user company_code is required');
    }

    const roleUdt = hasRole ? await this.getColumnUdtName('central_user', 'role') : null;
    const statusUdt = hasStatus ? await this.getColumnUdtName('central_user', 'status') : null;
    const roleCast =
      roleUdt && !['text', 'varchar', 'bpchar'].includes(roleUdt) ? roleUdt : undefined;
    const statusCast =
      statusUdt && !['text', 'varchar', 'bpchar'].includes(statusUdt) ? statusUdt : undefined;
    const roleValue = hasRole
      ? await this.resolveCentralUserRoleValue(
          input.roleCandidates ?? ['admin', 'operator', 'superadmin', 'user'],
        )
      : null;
    const statusValue = hasStatus
      ? await this.resolveCentralUserStatusValue(input.statusCandidates ?? ['active'])
      : null;

    const existingRows = hasCompanyCode
      ? await this.prisma.$queryRaw<Array<{ id: string }>>`
          SELECT id
          FROM central_user
          WHERE LOWER(email) = LOWER(${email})
            AND UPPER(company_code) = UPPER(${companyCode})
          LIMIT 1
        `
      : await this.prisma.$queryRaw<Array<{ id: string }>>`
          SELECT id
          FROM central_user
          WHERE LOWER(email) = LOWER(${email})
          LIMIT 1
        `;
    const existingId = existingRows?.[0]?.id ?? null;

    const addBinding = (
      fragments: string[],
      bindings: any[],
      column: string,
      value: any,
      cast?: string,
    ) => {
      bindings.push(value);
      const suffix = cast ? `::${cast}` : '';
      fragments.push(`${column} = $${bindings.length}${suffix}`);
    };

    if (existingId) {
      const setFragments: string[] = [];
      const bindings: any[] = [];

      if (hasDisplayName) addBinding(setFragments, bindings, 'display_name', input.displayName);
      if (hasLoginId && input.loginId) addBinding(setFragments, bindings, 'login_id', input.loginId);
      if (hasCompanyCode) addBinding(setFragments, bindings, 'company_code', companyCode);
      if (hasFullName) addBinding(setFragments, bindings, 'full_name', input.fullName ?? input.displayName);
      if (hasPhoneNumber) addBinding(setFragments, bindings, 'phone_number', input.phoneNumber ?? null);
      if (hasRole && roleValue) addBinding(setFragments, bindings, 'role', roleValue, roleCast);
      if (hasStatus && statusValue) addBinding(setFragments, bindings, 'status', statusValue, statusCast);
      if (hasTenantId && input.tenantId) addBinding(setFragments, bindings, 'tenant_id', input.tenantId);
      if (hasNotes && input.notes !== undefined) addBinding(setFragments, bindings, 'notes', input.notes);
      if (hasUpdatedBy) {
        addBinding(
          setFragments,
          bindings,
          'updated_by',
          input.updatedBy ?? input.createdBy ?? null,
        );
      }
      if (hasUpdatedAt) addBinding(setFragments, bindings, 'updated_at', new Date());

      if (setFragments.length === 0) {
        return { id: existingId };
      }

      bindings.push(existingId);
      const sql = `
        UPDATE central_user
        SET ${setFragments.join(', ')}
        WHERE id = $${bindings.length}
        RETURNING id
      `;
      const rows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(sql, ...bindings);
      const id = rows?.[0]?.id ?? existingId;
      return { id };
    }

    const columns: string[] = [];
    const placeholders: string[] = [];
    const values: any[] = [];
    const pushInsert = (column: string, value: any, cast?: string) => {
      columns.push(column);
      values.push(value);
      placeholders.push(`$${values.length}${cast ? `::${cast}` : ''}`);
    };

    if (hasUsername) pushInsert('username', input.username);
    if (hasLoginId && input.loginId) pushInsert('login_id', input.loginId);
    if (hasCompanyCode) pushInsert('company_code', companyCode);
    pushInsert('email', email);
    if (hasDisplayName) pushInsert('display_name', input.displayName);
    if (hasFullName) pushInsert('full_name', input.fullName ?? input.displayName);
    if (hasPhoneNumber) pushInsert('phone_number', input.phoneNumber ?? null);
    if (hasRole && roleValue) pushInsert('role', roleValue, roleCast);
    if (hasStatus && statusValue) pushInsert('status', statusValue, statusCast);
    if (hasTenantId && input.tenantId) pushInsert('tenant_id', input.tenantId);
    if (hasNotes && input.notes !== undefined) pushInsert('notes', input.notes);
    if (hasCreatedBy) pushInsert('created_by', input.createdBy ?? null);
    if (hasCreatedAt) pushInsert('created_at', new Date());
    if (hasUpdatedAt) pushInsert('updated_at', new Date());

    if (columns.length === 0) {
      throw new InternalServerErrorException('Unsupported central_user schema: no insertable columns');
    }

    const sql = `
      INSERT INTO central_user (
        ${columns.join(', ')}
      )
      VALUES (
        ${placeholders.join(', ')}
      )
      RETURNING id
    `;
    const rows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(sql, ...values);
    const id = rows?.[0]?.id;
    if (!id) {
      throw new InternalServerErrorException('Failed to create central_user');
    }

    return { id };
  }
}
