import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { UserContext } from '@/central/auth/interfaces/user-context.interface';
import { CentralAdminCreationService } from '@/central/core/tenant-registry/services/central-admin-creation.service';
import { TenantDbRoutingService } from '@/lib/prisma/tenant-db-routing.service';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';

type TenantDbClient = ReturnType<TenantPrismaService['getClient']>;
type TimestampValue = Date | string | null;

type TenantSettingsSnapshot = {
  companyCode: string | null;
  defaultLocale: string | null;
  defaultTimezone: string | null;
};

type TenantUserLookupRow = {
  id: string;
  centralUserId: string | null;
  centralUserEmail: string | null;
  role: string | null;
  status: string | null;
  personalId: string | null;
  createdAt: TimestampValue;
  updatedAt: TimestampValue;
};

type PersonalLookupRow = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  fullName: string | null;
  contactEmail: string | null;
  phoneNumber: string | null;
  status: string | null;
  tenantUserId: string | null;
  createdAt: TimestampValue;
  updatedAt: TimestampValue;
};

type TenantUserRequestLookupRow = {
  id: string;
  email: string | null;
  fullName: string | null;
  phoneNumber: string | null;
  status: string | null;
  createdAt: TimestampValue;
  updatedAt: TimestampValue;
};

type TenantPersonalProfile = {
  personalId: string | null;
  tenantUserId: string | null;
  fullName: string;
  displayName: string | null;
  contactEmail: string;
  phoneNumber: string | null;
  status: string | null;
  roles: string[];
  departments: string[];
  createdAt: TimestampValue;
  updatedAt: TimestampValue;
};

type TenantPersonalContext = {
  companyCode: string;
  email: string;
  accountType: string | null;
  routingSource: string;
  routedDatabase: string | null;
  routedHost: string | null;
  routedUser: string | null;
  configuredDatabase: string | null;
  prisma: TenantDbClient;
  connectionString: string;
  personalColumns: Set<string>;
  tenantUserColumns: Set<string>;
  requestColumns: Set<string>;
  userRoleColumns: Set<string>;
  roleColumns: Set<string>;
  personalDepartmentColumns: Set<string>;
  departmentColumns: Set<string>;
  tenantSettingColumns: Set<string>;
  tenantUser: TenantUserLookupRow | null;
  personal: PersonalLookupRow | null;
  latestRequest: TenantUserRequestLookupRow | null;
  roleNames: string[];
  departmentNames: string[];
  tenantSettings: TenantSettingsSnapshot | null;
  profile: TenantPersonalProfile;
};

@Injectable()
export class TenantPersonalService {
  private readonly logger = new Logger(TenantPersonalService.name);
  private readonly columnCache = new Map<string, Set<string>>();

  constructor(
    private readonly tenantDbRoutingService: TenantDbRoutingService,
    private readonly tenantPrismaService: TenantPrismaService,
    private readonly centralAdminCreationService: CentralAdminCreationService,
  ) {}

  async getTenantPersonalProfile(user: UserContext) {
    const context = await this.resolveTenantPersonalContext(user);

    return {
      success: true,
      companyCode: context.companyCode,
      accountType: context.accountType,
      routingSource: context.routingSource,
      routedDatabase: context.routedDatabase,
      routedHost: context.routedHost,
      routedUser: context.routedUser,
      configuredDatabase: context.configuredDatabase,
      tenantSettings: context.tenantSettings,
      profile: context.profile,
    };
  }

  async updateTenantPersonalProfile(user: UserContext, patch: Record<string, unknown> | null | undefined) {
    const context = await this.resolveTenantPersonalContext(user);
    const payload = patch && typeof patch === 'object' ? patch : {};

    const nextFullName = this.resolvePatchedRequiredText(payload, 'fullName', context.profile.fullName);
    const nextDisplayName = this.resolvePatchedOptionalText(payload, 'displayName', context.profile.displayName);
    const nextPhoneNumber = this.resolvePatchedOptionalText(payload, 'phoneNumber', context.profile.phoneNumber);
    const nameParts = this.splitFullName(nextFullName);

    let wroteSomething = false;

    if (context.personal) {
      const setFragments: string[] = [];
      const bindings: unknown[] = [];
      const addSet = (column: string, value: unknown) => {
        bindings.push(value);
        setFragments.push(`${this.quoteIdentifier(column)} = $${bindings.length}`);
      };

      if (context.personalColumns.has('full_name')) addSet('full_name', nextFullName);
      if (context.personalColumns.has('display_name')) addSet('display_name', nextDisplayName);
      if (context.personalColumns.has('phone_number')) addSet('phone_number', nextPhoneNumber ?? '');
      if (context.personalColumns.has('first_name')) addSet('first_name', nameParts.firstName);
      if (context.personalColumns.has('last_name')) addSet('last_name', nameParts.lastName);
      if (context.personalColumns.has('updated_at')) addSet('updated_at', new Date());

      if (setFragments.length > 0) {
        bindings.push(context.personal.id);
        await context.prisma.$executeRawUnsafe(
          `UPDATE personal SET ${setFragments.join(', ')} WHERE id = $${bindings.length}`,
          ...bindings,
        );
        wroteSomething = true;
      }
    }

    if (context.latestRequest) {
      const setFragments: string[] = [];
      const bindings: unknown[] = [];
      const addSet = (column: string, value: unknown) => {
        bindings.push(value);
        setFragments.push(`${this.quoteIdentifier(column)} = $${bindings.length}`);
      };

      if (context.requestColumns.has('full_name')) addSet('full_name', nextFullName);
      if (context.requestColumns.has('phone_number')) addSet('phone_number', nextPhoneNumber ?? '');
      if (context.requestColumns.has('updated_at')) addSet('updated_at', new Date());

      if (setFragments.length > 0) {
        bindings.push(context.latestRequest.id);
        await context.prisma.$executeRawUnsafe(
          `UPDATE tenant_user_request SET ${setFragments.join(', ')} WHERE id = $${bindings.length}`,
          ...bindings,
        );
        wroteSomething = true;
      }
    }

    if (!wroteSomething) {
      throw new BadRequestException(
        'This tenant database does not expose editable personal profile columns yet.',
      );
    }

    return this.getTenantPersonalProfile(user);
  }

  private async resolveTenantPersonalContext(user: UserContext): Promise<TenantPersonalContext> {
    const companyCode = this.normalizeCompanyCode(user?.companyCode);
    if (!companyCode) {
      throw new UnauthorizedException('Tenant company code is required');
    }

    const email = this.normalizeEmail(user?.email);
    if (!email) {
      throw new UnauthorizedException('User email is required');
    }

    const connection = await this.tenantDbRoutingService.resolvePrimaryConnection(companyCode);
    const prisma = this.tenantPrismaService.getClient(connection.connectionString);
    const routedConnection = this.extractConnectionDetails(connection.connectionString);

    const [
      personalColumns,
      tenantUserColumns,
      requestColumns,
      userRoleColumns,
      roleColumns,
      personalDepartmentColumns,
      departmentColumns,
      tenantSettingColumns,
    ] = await Promise.all([
      this.getTableColumns(prisma, connection.connectionString, 'personal'),
      this.getTableColumns(prisma, connection.connectionString, 'tenant_user'),
      this.getTableColumns(prisma, connection.connectionString, 'tenant_user_request'),
      this.getTableColumns(prisma, connection.connectionString, 'user_role'),
      this.getTableColumns(prisma, connection.connectionString, 'role'),
      this.getTableColumns(prisma, connection.connectionString, 'personal_department'),
      this.getTableColumns(prisma, connection.connectionString, 'department'),
      this.getTableColumns(prisma, connection.connectionString, 'tenant_setting'),
    ]);

    let tenantUser = await this.loadTenantUserByEmail(prisma, tenantUserColumns, email);
    let personal = await this.loadPersonalProfile(prisma, personalColumns, email, tenantUser);
    let latestRequest = await this.loadLatestRequest(
      prisma,
      requestColumns,
      personal?.id ?? null,
      email,
    );
    let roleNames = await this.loadRoleNames(
      prisma,
      userRoleColumns,
      roleColumns,
      personal?.id ?? null,
      tenantUser?.role ?? null,
    );
    let departmentNames = await this.loadDepartmentNames(
      prisma,
      personalDepartmentColumns,
      departmentColumns,
      personal?.id ?? null,
    );

    if (this.isTenantAdminContext(user) && (!tenantUser || !personal)) {
      const repaired = await this.tryRepairMissingTenantAdminProfile({
        user,
        companyCode,
        email,
        connectionString: connection.connectionString,
      });

      if (repaired) {
        tenantUser = await this.loadTenantUserByEmail(prisma, tenantUserColumns, email);
        personal = await this.loadPersonalProfile(prisma, personalColumns, email, tenantUser);
        latestRequest = await this.loadLatestRequest(
          prisma,
          requestColumns,
          personal?.id ?? null,
          email,
        );
        roleNames = await this.loadRoleNames(
          prisma,
          userRoleColumns,
          roleColumns,
          personal?.id ?? null,
          tenantUser?.role ?? null,
        );
        departmentNames = await this.loadDepartmentNames(
          prisma,
          personalDepartmentColumns,
          departmentColumns,
          personal?.id ?? null,
        );
      }
    }

    const tenantSettings = await this.loadTenantSettings(
      prisma,
      tenantSettingColumns,
      companyCode,
    );

    const profile = this.buildProfile({
      email,
      personal,
      tenantUser,
      latestRequest,
      roleNames,
      departmentNames,
    });

    if (!profile.personalId && !profile.tenantUserId) {
      throw new NotFoundException(`No tenant personal profile found for ${email}`);
    }

    return {
      companyCode,
      email,
      accountType: this.cleanOptionalText(user?.accountType) ?? null,
      routingSource: connection.source,
      routedDatabase: this.readCurrentDatabaseName(connection.connectionString),
      routedHost: routedConnection.host,
      routedUser: routedConnection.user,
      configuredDatabase: routedConnection.database,
      prisma,
      connectionString: connection.connectionString,
      personalColumns,
      tenantUserColumns,
      requestColumns,
      userRoleColumns,
      roleColumns,
      personalDepartmentColumns,
      departmentColumns,
      tenantSettingColumns,
      tenantUser,
      personal,
      latestRequest,
      roleNames,
      departmentNames,
      tenantSettings,
      profile,
    };
  }

  private buildProfile(input: {
    email: string;
    personal: PersonalLookupRow | null;
    tenantUser: TenantUserLookupRow | null;
    latestRequest: TenantUserRequestLookupRow | null;
    roleNames: string[];
    departmentNames: string[];
  }): TenantPersonalProfile {
    const fullName =
      this.cleanOptionalText(input.latestRequest?.fullName) ||
      this.cleanOptionalText(input.personal?.fullName) ||
      this.joinNameParts(input.personal?.firstName, input.personal?.lastName) ||
      this.cleanOptionalText(input.personal?.displayName) ||
      this.deriveNameFromEmail(input.email);

    const contactEmail =
      this.cleanOptionalText(input.latestRequest?.email) ||
      this.cleanOptionalText(input.personal?.contactEmail) ||
      this.cleanOptionalText(input.tenantUser?.centralUserEmail) ||
      input.email;

    const phoneNumber =
      this.cleanOptionalText(input.personal?.phoneNumber) ||
      this.cleanOptionalText(input.latestRequest?.phoneNumber) ||
      null;

    return {
      personalId: input.personal?.id ?? null,
      tenantUserId: input.personal?.tenantUserId ?? input.tenantUser?.id ?? null,
      fullName,
      displayName: this.cleanOptionalText(input.personal?.displayName) ?? null,
      contactEmail,
      phoneNumber,
      status:
        this.cleanOptionalText(input.personal?.status) ||
        this.cleanOptionalText(input.tenantUser?.status) ||
        this.cleanOptionalText(input.latestRequest?.status) ||
        null,
      roles: input.roleNames,
      departments: input.departmentNames,
      createdAt:
        input.personal?.createdAt ??
        input.latestRequest?.createdAt ??
        input.tenantUser?.createdAt ??
        null,
      updatedAt:
        input.personal?.updatedAt ??
        input.latestRequest?.updatedAt ??
        input.tenantUser?.updatedAt ??
        null,
    };
  }

  private async loadTenantUserByEmail(
    prisma: TenantDbClient,
    columns: Set<string>,
    email: string,
  ): Promise<TenantUserLookupRow | null> {
    if (!columns.size || !columns.has('central_user_email')) {
      return null;
    }

    const rows = await prisma.$queryRawUnsafe<TenantUserLookupRow[]>(
      `
        SELECT
          tu.id,
          ${columns.has('central_user_id') ? 'tu.central_user_id' : 'NULL::text'} AS "centralUserId",
          ${columns.has('central_user_email') ? 'tu.central_user_email::text' : 'NULL::text'} AS "centralUserEmail",
          ${columns.has('role') ? 'tu.role::text' : 'NULL::text'} AS "role",
          ${columns.has('status') ? 'tu.status::text' : 'NULL::text'} AS "status",
          ${columns.has('personal_id') ? 'tu.personal_id' : 'NULL::text'} AS "personalId",
          ${columns.has('created_at') ? 'tu.created_at' : 'NULL::timestamptz'} AS "createdAt",
          ${columns.has('updated_at') ? 'tu.updated_at' : 'NULL::timestamptz'} AS "updatedAt"
        FROM tenant_user tu
        WHERE LOWER(COALESCE(tu.central_user_email::text, '')) = LOWER($1)
        ORDER BY ${columns.has('updated_at') ? 'tu.updated_at DESC NULLS LAST,' : ''} tu.id DESC
        LIMIT 1
      `,
      email,
    );

    return rows[0] ?? null;
  }

  private async loadPersonalProfile(
    prisma: TenantDbClient,
    columns: Set<string>,
    email: string,
    tenantUser: TenantUserLookupRow | null,
  ): Promise<PersonalLookupRow | null> {
    if (!columns.size) {
      return null;
    }

    const filters: string[] = [];
    const priority: string[] = [];
    const bindings: unknown[] = [];

    if (tenantUser?.id && columns.has('tenant_user_id')) {
      const index = bindings.push(tenantUser.id);
      filters.push(`p.tenant_user_id = $${index}`);
      priority.push(`CASE WHEN p.tenant_user_id = $${index} THEN 0 ELSE 1 END`);
    }

    if (tenantUser?.personalId) {
      const index = bindings.push(tenantUser.personalId);
      filters.push(`p.id = $${index}`);
      priority.push(`CASE WHEN p.id = $${index} THEN 0 ELSE 1 END`);
    }

    if (columns.has('contact_email')) {
      const index = bindings.push(email);
      filters.push(`LOWER(COALESCE(p.contact_email, '')) = LOWER($${index})`);
      priority.push(`CASE WHEN LOWER(COALESCE(p.contact_email, '')) = LOWER($${index}) THEN 1 ELSE 2 END`);
    }

    if (!filters.length) {
      return null;
    }

    const whereDeleted = columns.has('is_deleted') ? 'AND p.is_deleted = FALSE' : '';
    const orderBy = priority.length
      ? `${priority.join(', ')}, ${columns.has('updated_at') ? 'p.updated_at DESC NULLS LAST,' : ''} p.id DESC`
      : `${columns.has('updated_at') ? 'p.updated_at DESC NULLS LAST,' : ''} p.id DESC`;

    const rows = await prisma.$queryRawUnsafe<PersonalLookupRow[]>(
      `
        SELECT
          p.id,
          ${columns.has('first_name') ? 'p.first_name' : 'NULL::text'} AS "firstName",
          ${columns.has('last_name') ? 'p.last_name' : 'NULL::text'} AS "lastName",
          ${columns.has('display_name') ? 'p.display_name' : 'NULL::text'} AS "displayName",
          ${columns.has('full_name') ? 'p.full_name' : 'NULL::text'} AS "fullName",
          ${columns.has('contact_email') ? 'p.contact_email' : 'NULL::text'} AS "contactEmail",
          ${columns.has('phone_number') ? 'p.phone_number' : 'NULL::text'} AS "phoneNumber",
          ${columns.has('status') ? 'p.status::text' : 'NULL::text'} AS "status",
          ${columns.has('tenant_user_id') ? 'p.tenant_user_id' : 'NULL::text'} AS "tenantUserId",
          ${columns.has('created_at') ? 'p.created_at' : 'NULL::timestamptz'} AS "createdAt",
          ${columns.has('updated_at') ? 'p.updated_at' : 'NULL::timestamptz'} AS "updatedAt"
        FROM personal p
        WHERE (${filters.join(' OR ')})
          ${whereDeleted}
        ORDER BY ${orderBy}
        LIMIT 1
      `,
      ...bindings,
    );

    return rows[0] ?? null;
  }

  private async loadLatestRequest(
    prisma: TenantDbClient,
    columns: Set<string>,
    personalId: string | null,
    email: string,
  ): Promise<TenantUserRequestLookupRow | null> {
    if (!columns.size) {
      return null;
    }

    const filters: string[] = [];
    const priority: string[] = [];
    const bindings: unknown[] = [];

    if (personalId && columns.has('personal_id')) {
      const index = bindings.push(personalId);
      filters.push(`tur.personal_id = $${index}`);
      priority.push(`CASE WHEN tur.personal_id = $${index} THEN 0 ELSE 1 END`);
    }

    if (columns.has('email')) {
      const index = bindings.push(email);
      filters.push(`LOWER(COALESCE(tur.email, '')) = LOWER($${index})`);
      priority.push(`CASE WHEN LOWER(COALESCE(tur.email, '')) = LOWER($${index}) THEN 1 ELSE 2 END`);
    }

    if (!filters.length) {
      return null;
    }

    const whereDeleted = columns.has('is_deleted') ? 'AND tur.is_deleted = FALSE' : '';
    const updatedOrder = columns.has('updated_at') ? 'tur.updated_at DESC NULLS LAST,' : '';
    const createdOrder = columns.has('created_at') ? 'tur.created_at DESC NULLS LAST,' : '';

    const rows = await prisma.$queryRawUnsafe<TenantUserRequestLookupRow[]>(
      `
        SELECT
          tur.id,
          ${columns.has('email') ? 'tur.email' : 'NULL::text'} AS "email",
          ${columns.has('full_name') ? 'tur.full_name' : 'NULL::text'} AS "fullName",
          ${columns.has('phone_number') ? 'tur.phone_number' : 'NULL::text'} AS "phoneNumber",
          ${columns.has('status') ? 'tur.status::text' : 'NULL::text'} AS "status",
          ${columns.has('created_at') ? 'tur.created_at' : 'NULL::timestamptz'} AS "createdAt",
          ${columns.has('updated_at') ? 'tur.updated_at' : 'NULL::timestamptz'} AS "updatedAt"
        FROM tenant_user_request tur
        WHERE (${filters.join(' OR ')})
          ${whereDeleted}
        ORDER BY ${priority.join(', ') || 'tur.id DESC'}, ${updatedOrder} ${createdOrder} tur.id DESC
        LIMIT 1
      `,
      ...bindings,
    );

    return rows[0] ?? null;
  }

  private async loadRoleNames(
    prisma: TenantDbClient,
    userRoleColumns: Set<string>,
    roleColumns: Set<string>,
    personalId: string | null,
    fallbackRole: string | null,
  ): Promise<string[]> {
    if (personalId && userRoleColumns.size > 0) {
      const hasRoleJoin = roleColumns.size > 0 && userRoleColumns.has('role_id');
      const rows = await prisma.$queryRawUnsafe<Array<{ roleName: string | null }>>(
        `
          SELECT DISTINCT
            ${userRoleColumns.has('role_name') ? 'ur.role_name' : hasRoleJoin ? 'r.role_name' : 'NULL::text'} AS "roleName"
          FROM user_role ur
          ${hasRoleJoin ? 'LEFT JOIN role r ON r.id = ur.role_id' : ''}
          WHERE ur.personal_id = $1
            ${userRoleColumns.has('is_active') ? 'AND ur.is_active = TRUE' : ''}
            ${hasRoleJoin && roleColumns.has('is_deleted') ? 'AND COALESCE(r.is_deleted, FALSE) = FALSE' : ''}
          ORDER BY "roleName" ASC
        `,
        personalId,
      );

      const roleNames = rows
        .map((row) => this.cleanOptionalText(row.roleName))
        .filter((value): value is string => Boolean(value));

      if (roleNames.length > 0) {
        return roleNames;
      }
    }

    const normalizedFallback = this.normalizeLegacyTenantRole(fallbackRole);
    return normalizedFallback ? [normalizedFallback] : [];
  }

  private async loadDepartmentNames(
    prisma: TenantDbClient,
    personalDepartmentColumns: Set<string>,
    departmentColumns: Set<string>,
    personalId: string | null,
  ): Promise<string[]> {
    if (!personalId || !personalDepartmentColumns.size || !departmentColumns.size) {
      return [];
    }

    const rows = await prisma.$queryRawUnsafe<Array<{ departmentName: string | null }>>(
      `
        SELECT DISTINCT d.department_name AS "departmentName"
        FROM personal_department pd
        JOIN department d ON d.id = pd.department_id
        WHERE pd.personal_id = $1
          ${departmentColumns.has('is_deleted') ? 'AND COALESCE(d.is_deleted, FALSE) = FALSE' : ''}
        ORDER BY "departmentName" ASC
      `,
      personalId,
    );

    return rows
      .map((row) => this.cleanOptionalText(row.departmentName))
      .filter((value): value is string => Boolean(value));
  }

  private async loadTenantSettings(
    prisma: TenantDbClient,
    columns: Set<string>,
    companyCode: string,
  ): Promise<TenantSettingsSnapshot | null> {
    if (!columns.size || !columns.has('company_code')) {
      return null;
    }

    const rows = await prisma.$queryRawUnsafe<TenantSettingsSnapshot[]>(
      `
        SELECT
          tenant_setting.company_code AS "companyCode",
          ${columns.has('default_locale') ? 'tenant_setting.default_locale' : 'NULL::text'} AS "defaultLocale",
          ${columns.has('default_timezone') ? 'tenant_setting.default_timezone' : 'NULL::text'} AS "defaultTimezone"
        FROM tenant_setting
        WHERE UPPER(tenant_setting.company_code) = UPPER($1)
        LIMIT 1
      `,
      companyCode,
    );

    return rows[0] ?? null;
  }

  private async getTableColumns(
    prisma: TenantDbClient,
    connectionString: string,
    tableName: string,
  ): Promise<Set<string>> {
    const cacheKey = this.buildColumnCacheKey(connectionString, tableName);
    const cached = this.columnCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const rows = await prisma.$queryRawUnsafe<Array<{ column_name: string }>>(
      `
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = $1
        ORDER BY ordinal_position
      `,
      tableName,
    );

    const columns = new Set(rows.map((row) => String(row.column_name || '').trim()).filter(Boolean));
    this.columnCache.set(cacheKey, columns);
    return columns;
  }

  private buildColumnCacheKey(connectionString: string, tableName: string): string {
    const details = this.extractConnectionDetails(connectionString);
    return `${details.host ?? 'unknown'}:${details.database ?? 'unknown'}:${tableName}`;
  }

  private readCurrentDatabaseName(connectionString: string): string | null {
    return this.extractConnectionDetails(connectionString).database;
  }

  private extractConnectionDetails(connectionString: string): {
    host: string | null;
    user: string | null;
    database: string | null;
  } {
    try {
      const parsed = new URL(connectionString);
      const pathname = parsed.pathname?.replace(/^\/+/, '').trim();
      return {
        host: parsed.hostname || null,
        user: parsed.username ? decodeURIComponent(parsed.username) : null,
        database: pathname ? decodeURIComponent(pathname) : null,
      };
    } catch (error) {
      this.logger.warn(`Failed to parse tenant connection string: ${String(error)}`);
      return {
        host: null,
        user: null,
        database: null,
      };
    }
  }

  private normalizeCompanyCode(value: unknown): string {
    return String(value ?? '').trim().toUpperCase();
  }

  private normalizeEmail(value: unknown): string {
    return String(value ?? '').trim().toLowerCase();
  }

  private isTenantAdminContext(user: UserContext): boolean {
    const candidates = [
      user?.accountType,
      user?.role,
      user?.systemRole,
      ...(Array.isArray(user?.roles) ? user.roles : []),
    ];

    return candidates.some((value) => {
      const normalized = String(value ?? '').trim().toLowerCase();
      return normalized === 'tenant_admin' || normalized === 'tenant admin' || normalized === 'tenantadmin';
    });
  }

  private async tryRepairMissingTenantAdminProfile(input: {
    user: UserContext;
    companyCode: string;
    email: string;
    connectionString: string;
  }): Promise<boolean> {
    try {
      const repaired = await this.centralAdminCreationService.reconcileTenantAdminProfileInTenantDatabase({
        companyCode: input.companyCode,
        email: input.email,
        connectionString: input.connectionString,
        centralUserId: this.cleanOptionalText(input.user?.userId),
      });
      return Boolean(repaired?.tenantUserId);
    } catch (error: any) {
      this.logger.warn(
        `[TENANT_ADMIN_REPAIR] Failed for ${input.companyCode}/${input.email}: ${error?.message ?? error}`,
      );
      return false;
    }
  }

  private cleanOptionalText(value: unknown): string | null {
    const normalized = String(value ?? '').trim();
    return normalized ? normalized : null;
  }

  private resolvePatchedRequiredText(
    payload: Record<string, unknown>,
    key: string,
    fallback: string,
  ): string {
    if (!Object.prototype.hasOwnProperty.call(payload, key)) {
      return fallback;
    }

    const normalized = this.cleanOptionalText(payload[key]);
    if (!normalized) {
      throw new BadRequestException(`${key} is required`);
    }

    return normalized;
  }

  private resolvePatchedOptionalText(
    payload: Record<string, unknown>,
    key: string,
    fallback: string | null,
  ): string | null {
    if (!Object.prototype.hasOwnProperty.call(payload, key)) {
      return fallback;
    }

    return this.cleanOptionalText(payload[key]);
  }

  private splitFullName(fullName: string): { firstName: string | null; lastName: string | null } {
    const normalized = this.cleanOptionalText(fullName);
    if (!normalized) {
      return { firstName: null, lastName: null };
    }

    const parts = normalized.split(/\s+/).filter(Boolean);
    if (parts.length <= 1) {
      return {
        firstName: normalized,
        lastName: null,
      };
    }

    return {
      firstName: parts.slice(0, -1).join(' '),
      lastName: parts[parts.length - 1],
    };
  }

  private joinNameParts(firstName: string | null | undefined, lastName: string | null | undefined): string | null {
    const joined = [firstName, lastName]
      .map((value) => this.cleanOptionalText(value))
      .filter((value): value is string => Boolean(value))
      .join(' ')
      .trim();

    return joined || null;
  }

  private deriveNameFromEmail(email: string): string {
    const localPart = String(email || '').split('@')[0] || 'Tenant User';
    return localPart.replace(/[._-]+/g, ' ').trim() || 'Tenant User';
  }

  private normalizeLegacyTenantRole(value: string | null): string | null {
    const normalized = String(value ?? '').trim().toUpperCase();
    if (!normalized) {
      return null;
    }

    if (normalized === 'ADMIN') return 'Tenant Admin';
    if (normalized === 'USER') return 'Tenant User';
    if (normalized === 'SYSTEM') return 'System';
    if (normalized === 'CUSTOM') return 'Custom';
    return normalized;
  }

  private quoteIdentifier(identifier: string): string {
    return `"${String(identifier).replace(/"/g, '""')}"`;
  }
}
