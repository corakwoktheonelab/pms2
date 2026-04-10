// pms-backend/src/central/auth/services/auth.service.ts
/*
  Auth Service
  - Handles user authentication, including login, MFA verification, and token generation.
*/
import { Injectable, UnauthorizedException, ForbiddenException, HttpException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CentralPrismaService } from '../../../lib/prisma/central.prisma.service';
import { TenantDbRoutingService } from '../../../lib/prisma/tenant-db-routing.service';
import { TenantPrismaService } from '../../../lib/prisma/tenant.prisma.service';
import { PasswordService } from './password.service';
import { MfaService } from './mfa.service';
import { AccountSecurityService } from './account-security.service';
import { LoginDto, VerifyMfaDto, ResendMfaDto } from '../dto';
import { LoginResponse, AuthResponse, ResendResponse } from '../interfaces';
import { OsRegistryService } from '../../core/os-registry/services/os-registry.service';

type LoginPrincipal = {
  id: string;
  email: string;
  companyCode: string;
  accountType: string;
};

type ResolvedDisplayRole = {
  displayRoleKey: string;
  tenantRoleName: string | null;
};

type TenantSecurityContext = {
  tenantCode: string;
  personalId: string | null;
  permissions: string[];
};

type TicketRecord = {
  jti: string;
  expMs: number;
  serviceKey: string;
  consumedAt: number | null;
};

type InteractiveSessionRow = {
  session_id: string;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly ticketStore = new Map<string, TicketRecord>();
  private authSessionTableReady: Promise<void> | null = null;

  constructor(
    private readonly prisma: CentralPrismaService,
    private readonly tenantRouting: TenantDbRoutingService,
    private readonly tenantPrisma: TenantPrismaService,
    private readonly passwordService: PasswordService,
    private readonly mfaService: MfaService,
    private readonly accountSecurity: AccountSecurityService,
    private readonly jwtService: JwtService,
    private readonly osRegistryService: OsRegistryService,
  ) {}

  private getTicketTtlSeconds(): number {
    const raw = Number(process.env.SSO_TICKET_TTL_SECONDS || 60);
    if (Number.isFinite(raw) && raw >= 15 && raw <= 300) {
      return Math.floor(raw);
    }
    return 60;
  }

  private getServiceSessionExpiresIn(): string {
    return process.env.SSO_SERVICE_SESSION_EXPIRES_IN || process.env.JWT_EXPIRES_IN || '8h';
  }

  private cleanupExpiredTickets(): void {
    const now = Date.now();
    for (const [jti, record] of this.ticketStore.entries()) {
      if (record.expMs < now) {
        this.ticketStore.delete(jti);
      }
    }
  }

  private randomJti(prefix: string): string {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }

  private getIdleTimeoutSeconds(): number {
    const raw = Number(process.env.AUTH_IDLE_TIMEOUT_SECONDS || 30 * 60);
    if (Number.isFinite(raw) && raw >= 60 && raw <= 7 * 24 * 60 * 60) {
      return Math.floor(raw);
    }
    return 30 * 60;
  }

  private async ensureAuthSessionTable(): Promise<void> {
    if (this.authSessionTableReady) {
      return this.authSessionTableReady;
    }

    this.authSessionTableReady = (async () => {
      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS auth_session (
          session_id TEXT PRIMARY KEY,
          login_id TEXT NOT NULL,
          email TEXT NOT NULL,
          company_code TEXT NOT NULL,
          issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          expires_at TIMESTAMPTZ NOT NULL,
          revoked BOOLEAN NOT NULL DEFAULT FALSE,
          revoked_at TIMESTAMPTZ NULL
        )
      `);

      await this.prisma.$executeRawUnsafe(
        'CREATE INDEX IF NOT EXISTS idx_auth_session_login_id ON auth_session(login_id)',
      );
      await this.prisma.$executeRawUnsafe(
        'CREATE INDEX IF NOT EXISTS idx_auth_session_expires_at ON auth_session(expires_at)',
      );
    })().catch((error) => {
      this.authSessionTableReady = null;
      throw error;
    });

    return this.authSessionTableReady;
  }

  async registerInteractiveSession(login: LoginPrincipal): Promise<string> {
    await this.ensureAuthSessionTable();

    const idleTimeoutSeconds = this.getIdleTimeoutSeconds();
    const sessionId = this.randomJti('sid');

    await this.prisma.$executeRaw`
      INSERT INTO auth_session (
        session_id,
        login_id,
        email,
        company_code,
        issued_at,
        last_activity_at,
        expires_at,
        revoked,
        revoked_at
      )
      VALUES (
        ${sessionId},
        ${login.id},
        ${login.email},
        ${this.normalizeCompanyCode(login.companyCode)},
        NOW(),
        NOW(),
        NOW() + make_interval(secs => ${idleTimeoutSeconds}),
        FALSE,
        NULL
      )
    `;

    return sessionId;
  }

  async touchInteractiveSession(sessionId: string): Promise<boolean> {
    if (!sessionId) {
      return false;
    }

    await this.ensureAuthSessionTable();

    const idleTimeoutSeconds = this.getIdleTimeoutSeconds();
    const rows = await this.prisma.$queryRaw<Array<InteractiveSessionRow>>`
      UPDATE auth_session
      SET
        last_activity_at = NOW(),
        expires_at = NOW() + make_interval(secs => ${idleTimeoutSeconds})
      WHERE session_id = ${sessionId}
        AND revoked = FALSE
        AND expires_at > NOW()
      RETURNING session_id
    `;

    return rows.length > 0;
  }

  async revokeInteractiveSession(sessionId: string): Promise<void> {
    if (!sessionId) {
      return;
    }

    await this.ensureAuthSessionTable();

    await this.prisma.$executeRaw`
      UPDATE auth_session
      SET
        revoked = TRUE,
        revoked_at = NOW()
      WHERE session_id = ${sessionId}
        AND revoked = FALSE
    `;
  }

  private getSystemRole(accountType: string): string | null {
    if (accountType === 'central_admin') {
      return 'system_admin';
    }
    return null;
  }

  private normalizeCompanyCode(companyCode: string): string {
    return String(companyCode || '').trim().toUpperCase();
  }

  private normalizeRoleName(roleName: string | null | undefined): string | null {
    if (!roleName) {
      return null;
    }
    const normalized = String(roleName).trim();
    return normalized.length > 0 ? normalized : null;
  }

  private mapTenantRoleToDisplayKey(roleName: string): string {
    const normalized = roleName.toLowerCase();

    if (
      normalized.includes('manager') ||
      normalized.includes('supervisor') ||
      normalized.includes('經理') ||
      normalized.includes('主管')
    ) {
      return 'lab_manager';
    }

    if (normalized.includes('admin') || normalized.includes('管理員')) {
      return 'tenant_admin';
    }

    if (normalized.includes('analyst') || normalized.includes('分析')) {
      return 'analyst';
    }

    if (
      normalized.includes('employee') ||
      normalized.includes('staff') ||
      normalized.includes('user') ||
      normalized.includes('員工') ||
      normalized.includes('使用者')
    ) {
      return 'tenant_user';
    }

    return 'custom_role';
  }

  private getFallbackDisplayRoleKey(login: LoginPrincipal): string {
    const companyCode = this.normalizeCompanyCode(login.companyCode);
    if (companyCode === 'ADMIN') {
      return 'system_admin';
    }
    if (login.accountType === 'tenant_client') {
      return 'tenant_client';
    }
    if (login.accountType === 'tenant_admin') {
      return 'tenant_admin';
    }
    return 'tenant_user';
  }

  private async resolveTenantRoleName(login: LoginPrincipal): Promise<string | null> {
    const companyCode = this.normalizeCompanyCode(login.companyCode);
    if (companyCode === 'ADMIN') {
      return null;
    }

    try {
      const connection = await this.tenantRouting.resolvePrimaryConnection(companyCode);
      const tenantClient = this.tenantPrisma.getClient({
        connectionString: connection.connectionString,
        cacheKey: connection.cacheKey,
        ssl: connection.ssl,
        tenantCode: connection.companyCode,
        version: connection.version,
        connectTimeoutMs: connection.connectTimeoutMs,
        poolMin: connection.poolMin,
        poolMax: connection.poolMax,
      });

      const rows = await tenantClient.$queryRaw<Array<{ role_name: string | null }>>`
        SELECT r.role_name
        FROM tenant_user tu
        JOIN personal p ON p.tenant_user_id = tu.id
        JOIN user_role ur ON ur.personal_id = p.id
        JOIN role r ON r.id = ur.role_id
        WHERE tu.central_user_id = ${login.id}
          AND (p.is_deleted = FALSE OR p.is_deleted IS NULL)
          AND (r.is_deleted = FALSE OR r.is_deleted IS NULL)
          AND (r.status::text = 'active' OR r.status IS NULL)
        ORDER BY r.created_at ASC NULLS LAST, r.id ASC
        LIMIT 1
      `;

      const roleName = this.normalizeRoleName(rows?.[0]?.role_name ?? null);
      return roleName;
    } catch (error) {
      this.logger.warn(
        `Failed to resolve tenant role from tenant DB for ${companyCode}/${login.email}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }

  private async resolveDisplayRole(login: LoginPrincipal): Promise<ResolvedDisplayRole> {
    const companyCode = this.normalizeCompanyCode(login.companyCode);
    if (companyCode === 'ADMIN') {
      return {
        displayRoleKey: 'system_admin',
        tenantRoleName: null,
      };
    }

    const tenantRoleName = await this.resolveTenantRoleName(login);
    if (!tenantRoleName) {
      return {
        displayRoleKey: this.getFallbackDisplayRoleKey(login),
        tenantRoleName: null,
      };
    }

    return {
      displayRoleKey: this.mapTenantRoleToDisplayKey(tenantRoleName),
      tenantRoleName,
    };
  }

  private getDefaultPermissions(displayRoleKey: string): string[] {
    switch (displayRoleKey) {
      case 'system_admin':
      case 'tenant_admin':
        return ['*'];
      case 'lab_manager':
        return [
          'lims:project:read',
          'lims:project:write',
          'lims:project:update',
          'lims:project:delete',
          'lims:prf:read',
          'lims:prf:write',
          'lims:prf:update',
          'lims:prf:submit',
          'lims:prf:delete',
          'lims:test:read',
          'lims:test:write',
          'lims:test:update',
          'lims:test:delete',
          'lims:document:read',
          'lims:document:write',
          'lims:document:delete',
        ];
      case 'analyst':
        return [
          'lims:project:read',
          'lims:prf:read',
          'lims:test:read',
          'lims:test:update',
          'lims:document:read',
          'lims:document:write',
        ];
      case 'tenant_client':
      case 'tenant_user':
      default:
        return [
          'lims:project:read',
          'lims:prf:read',
          'lims:test:read',
          'lims:document:read',
        ];
    }
  }

  private async resolveTenantSecurityContext(
    login: LoginPrincipal,
    resolvedRole: ResolvedDisplayRole,
  ): Promise<TenantSecurityContext> {
    const tenantCode = this.normalizeCompanyCode(login.companyCode);
    if (tenantCode === 'ADMIN') {
      return {
        tenantCode,
        personalId: null,
        permissions: ['*'],
      };
    }

    try {
      const connection = await this.tenantRouting.resolvePrimaryConnection(tenantCode);
      const tenantClient = this.tenantPrisma.getClient({
        connectionString: connection.connectionString,
        cacheKey: connection.cacheKey,
        ssl: connection.ssl,
        tenantCode: connection.companyCode,
        version: connection.version,
        connectTimeoutMs: connection.connectTimeoutMs,
        poolMin: connection.poolMin,
        poolMax: connection.poolMax,
      });

      const rows = await tenantClient.$queryRaw<
        Array<{
          personal_id: string | null;
          permissions: string[] | null;
        }>
      >`
        SELECT
          p.id AS personal_id,
          COALESCE(
            ARRAY_AGG(DISTINCT perm.permission_code)
              FILTER (WHERE perm.permission_code IS NOT NULL),
            '{}'::text[]
          ) AS permissions
        FROM tenant_user tu
        LEFT JOIN personal p
          ON p.tenant_user_id = tu.id
         AND (p.is_deleted = FALSE OR p.is_deleted IS NULL)
        LEFT JOIN user_role ur
          ON ur.personal_id = p.id
        LEFT JOIN role r
          ON r.id = ur.role_id
         AND (r.is_deleted = FALSE OR r.is_deleted IS NULL)
         AND (r.status::text = 'active' OR r.status IS NULL)
        LEFT JOIN role_permission rp
          ON rp.role_id = r.id
        LEFT JOIN permission perm
          ON perm.id = rp.permission_id
         AND (perm.is_deleted = FALSE OR perm.is_deleted IS NULL)
         AND (perm.status::text = 'active' OR perm.status IS NULL)
        WHERE tu.central_user_id = ${login.id}
        GROUP BY p.id
        LIMIT 1
      `;

      const row = rows?.[0];
      const resolvedPermissions = (row?.permissions || [])
        .map((code) => String(code || '').trim())
        .filter((code) => code.length > 0);

      return {
        tenantCode,
        personalId: row?.personal_id || null,
        permissions:
          resolvedPermissions.length > 0
            ? Array.from(new Set(resolvedPermissions))
            : this.getDefaultPermissions(resolvedRole.displayRoleKey),
      };
    } catch (error) {
      this.logger.warn(
        `Failed to resolve tenant security context for ${tenantCode}/${login.email}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      return {
        tenantCode,
        personalId: null,
        permissions: this.getDefaultPermissions(resolvedRole.displayRoleKey),
      };
    }
  }

  private async buildJwtPayload(
    login: LoginPrincipal,
    resolvedRole: ResolvedDisplayRole,
    sessionId: string,
  ) {
    const tenantSecurity = await this.resolveTenantSecurityContext(login, resolvedRole);
    const systemRole = this.getSystemRole(login.accountType);
    const roles = [login.accountType, systemRole, resolvedRole.displayRoleKey].filter(
      (value): value is string => Boolean(value),
    );

    return {
      sub: login.id,
      email: login.email,
      companyCode: login.companyCode,
      tenantCode: tenantSecurity.tenantCode,
      personalId: tenantSecurity.personalId,
      permissions: tenantSecurity.permissions,
      accountType: login.accountType,
      systemRole,
      displayRoleKey: resolvedRole.displayRoleKey,
      tenantRoleName: resolvedRole.tenantRoleName,
      sid: sessionId,
      roles,
    };
  }

  private buildUserView(login: LoginPrincipal, resolvedRole: ResolvedDisplayRole) {
    const systemRole = this.getSystemRole(login.accountType);
    return {
      id: login.id,
      email: login.email,
      role: resolvedRole.displayRoleKey,
      roleKey: resolvedRole.displayRoleKey,
      tenantRoleName: resolvedRole.tenantRoleName || undefined,
      accountType: login.accountType,
      systemRole,
      companyCode: login.companyCode,
    };
  }

  private buildSessionContextFromClaims(claims: Record<string, any>) {
    const companyCode = this.normalizeCompanyCode(String(claims.companyCode || ''));
    const accountType = String(claims.accountType || '').toLowerCase();
    const displayRoleKey = String(claims.displayRoleKey || this.getFallbackDisplayRoleKey({
      id: String(claims.sub || ''),
      email: String(claims.email || ''),
      companyCode,
      accountType,
    }));
    const tenantRoleName = this.normalizeRoleName(claims.tenantRoleName);
    const rawPermissions = Array.isArray(claims.permissions)
      ? claims.permissions
      : Array.isArray(claims.roles)
      ? claims.roles
      : [];
    const permissions = rawPermissions
      .map((item: unknown) => String(item || '').trim())
      .filter((item: string) => item.length > 0);

    return {
      contextVersion: 1,
      user: {
        id: String(claims.sub || ''),
        email: String(claims.email || ''),
        companyCode,
        accountType,
      },
      role: {
        displayRoleKey,
        tenantRoleName,
        permissions,
      },
      ui: {
        locale: 'zh-Hant',
        theme: 'light',
        timezone: 'Asia/Hong_Kong',
      },
      serviceContext: {},
    };
  }

  async issueSessionTicket(
    userClaims: Record<string, any>,
    serviceKey: string,
  ): Promise<{ ticket: string; expiresInSeconds: number; serviceKey: string }> {
    const normalizedServiceKey = String(serviceKey || '').trim().toLowerCase();
    if (!normalizedServiceKey) {
      throw new UnauthorizedException('serviceKey is required');
    }

    await this.osRegistryService.requireActiveServiceKey(normalizedServiceKey);

    this.cleanupExpiredTickets();
    const ttlSeconds = this.getTicketTtlSeconds();
    const jti = this.randomJti('tkt');
    const ticket = this.jwtService.sign(
      {
        typ: 'svc_bootstrap_ticket',
        jti,
        serviceKey: normalizedServiceKey,
        sub: String(userClaims.sub || ''),
        email: String(userClaims.email || ''),
        companyCode: String(userClaims.companyCode || ''),
        accountType: String(userClaims.accountType || ''),
        systemRole: userClaims.systemRole || null,
        displayRoleKey: userClaims.displayRoleKey || null,
        tenantRoleName: userClaims.tenantRoleName || null,
        roles: Array.isArray(userClaims.roles) ? userClaims.roles : [],
        permissions: Array.isArray(userClaims.permissions) ? userClaims.permissions : [],
      },
      { expiresIn: `${ttlSeconds}s` },
    );

    this.ticketStore.set(jti, {
      jti,
      expMs: Date.now() + ttlSeconds * 1000,
      serviceKey: normalizedServiceKey,
      consumedAt: null,
    });

    return { ticket, expiresInSeconds: ttlSeconds, serviceKey: normalizedServiceKey };
  }

  async exchangeSessionTicket(
    ticket: string,
    serviceKey: string,
  ): Promise<{ sessionToken: string; context: ReturnType<AuthService['buildSessionContextFromClaims']> }> {
    const normalizedServiceKey = String(serviceKey || '').trim().toLowerCase();
    if (!normalizedServiceKey) {
      throw new UnauthorizedException('serviceKey is required');
    }
    if (!ticket || typeof ticket !== 'string') {
      throw new UnauthorizedException('ticket is required');
    }

    await this.osRegistryService.requireActiveServiceKey(normalizedServiceKey);

    this.cleanupExpiredTickets();

    let payload: Record<string, any>;
    try {
      payload = this.jwtService.verify(ticket);
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired ticket');
    }

    const jti = String(payload.jti || '').trim();
    const ticketType = String(payload.typ || '').trim();
    const ticketServiceKey = String(payload.serviceKey || '').trim().toLowerCase();
    if (!jti || ticketType !== 'svc_bootstrap_ticket') {
      throw new UnauthorizedException('Invalid ticket payload');
    }
    if (!ticketServiceKey || ticketServiceKey !== normalizedServiceKey) {
      throw new UnauthorizedException('Ticket serviceKey mismatch');
    }

    const record = this.ticketStore.get(jti);
    if (!record) {
      throw new UnauthorizedException('Ticket not found');
    }
    if (record.serviceKey !== normalizedServiceKey) {
      throw new UnauthorizedException('Ticket service mismatch');
    }
    if (record.expMs < Date.now()) {
      this.ticketStore.delete(jti);
      throw new UnauthorizedException('Ticket expired');
    }
    if (record.consumedAt) {
      throw new UnauthorizedException('Ticket already consumed');
    }

    record.consumedAt = Date.now();
    this.ticketStore.set(jti, record);

    const claims = {
      sub: String(payload.sub || ''),
      email: String(payload.email || ''),
      companyCode: String(payload.companyCode || ''),
      accountType: String(payload.accountType || ''),
      systemRole: payload.systemRole || null,
      displayRoleKey: payload.displayRoleKey || null,
      tenantRoleName: payload.tenantRoleName || null,
      roles: Array.isArray(payload.roles) ? payload.roles : [],
      permissions: Array.isArray(payload.permissions) ? payload.permissions : [],
    };

    const sessionToken = this.jwtService.sign(
      {
        typ: 'svc_session',
        aud: normalizedServiceKey,
        ...claims,
      },
      { expiresIn: this.getServiceSessionExpiresIn() as any },
    );

    const context = this.buildSessionContextFromClaims(claims);
    return { sessionToken, context };
  }

  getSessionContextFromUser(userClaims: Record<string, any>) {
    return this.buildSessionContextFromClaims(userClaims || {});
  }
  /**
   * Handle company verification
   */
  private async validateTenantAccess(companyCode: string) {
    let tenantRows: Array<{ id: string }> = [];

    try {
      tenantRows = await this.prisma.$queryRaw<Array<{ id: string }>>`
        SELECT tr.id
        FROM tenant_registry tr
        WHERE UPPER(tr.company_code) = UPPER(${companyCode})
          AND tr.status = 'active'
          AND tr.is_deleted = FALSE
        LIMIT 1
      `;
    } catch {
      tenantRows = await this.prisma.$queryRaw<Array<{ id: string }>>`
        SELECT tr.id
        FROM tenant_registry tr
        WHERE UPPER(tr.tenant_code) = UPPER(${companyCode})
          AND tr.status = 'active'
          AND tr.is_deleted = FALSE
        LIMIT 1
      `;
    }

    const tenant = tenantRows[0];
    if (!tenant) {
      throw new ForbiddenException('Tenant not provisioned or inactive');
    }

    const licenses = await this.prisma.$queryRaw<Array<{ tenant_id: string }>>`
      SELECT tl.tenant_id
      FROM tenant_license tl
      WHERE tl.tenant_id = ${tenant.id}
        AND tl.status = 'active'
        AND tl.expires_at > NOW()
        AND tl.is_deleted = FALSE
      LIMIT 1
    `;

    if (!licenses[0]) {
      throw new ForbiddenException('Tenant license expired or invalid');
    }

    return { tenant };
  }


  /**
   * Handle initial login request
   */
  async incrementFailedAttempts(loginId: string): Promise<void> {
    const login = await this.prisma.login.update({
      where: { id: loginId },
      data: {
        failedAttempts: { increment: 1 },
      },
    });

    if (login.failedAttempts >= 5 && !login.lockedAt) {
      await this.prisma.login.update({
        where: { id: loginId },
        data: {
          lockedAt: new Date(),
          status: 'locked',
        },
      });
    }
  }
  async login(
  loginDto: LoginDto,
  ipAddress = 'unknown',
  userAgent = 'unknown',
): Promise<LoginResponse> {

  const companyCode = loginDto.companyCode.toUpperCase();

  // 1️⃣ Find login (single source of truth)
  const login = await this.prisma.login.findFirst({
    where: {
      email: loginDto.account,
      companyCode: companyCode,
    },
  });

  if (!login) {
    throw new UnauthorizedException('Invalid credentials');
  }

  // 2️⃣ Tenant validation (ADMIN company uses central plane only)
  if (companyCode !== 'ADMIN') {
    await this.validateTenantAccess(companyCode);
  }

  // 3️⃣ Lock / attempt control
  await this.accountSecurity.checkAndResetFailedAttempts(login.id);

  const lockStatus = await this.accountSecurity.checkAccountLock(login.id);
  if (lockStatus.isLocked) {
    throw new HttpException(
      {
        success: false,
        code: 'ACCOUNT_LOCKED',
        remainingSeconds: lockStatus.remainingSeconds,
      },
      423,
    );
  }

  // 4️⃣ Password check
  // Use bcrypt via PasswordService to verify hashed password
  const storedHash = (login as any).passwordHash || (login as any).password_hash || login.passwordHash;
  try {
    const maskedHash = storedHash ? `${String(storedHash).slice(0, 6)}...${String(storedHash).slice(-6)}` : null;
    console.log('Auth attempt:', { email: login.email, companyCode, hashPresent: !!storedHash, hashPreview: maskedHash });
  } catch (e) {
    console.log('Auth attempt: unable to preview hash');
  }

  const passwordMatches = await this.passwordService.verifyPassword(loginDto.password, storedHash);

  console.log('Password verification result for', login.email, ':', passwordMatches);

  if (!passwordMatches) {
    await this.incrementFailedAttempts(login.id);

    try {
      await this.prisma.centralLoginHistory.create({
        data: {
          loginId: login.id,
          success: false,
          failureReason: 'INVALID_CREDENTIAL',
          ipAddress,
          userAgent,
        },
      });
    } catch (e) {
      // log but don't block response
      console.warn('Failed to write centralLoginHistory:', e?.message || e);
    }

    throw new UnauthorizedException('Invalid credentials');
  }

  if (login.status !== 'active') {
    throw new ForbiddenException('Account disabled');
  }

  // 5️⃣ MFA decision (FIXED)
  let mfaRequired = false;

  if (!login.mfaSkip) {
    if (!login.lastLoginAt) {
      mfaRequired = true;
    } else {
      const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
      mfaRequired = login.lastLoginAt < new Date(Date.now() - SEVEN_DAYS);
     
    }
  }

  if (mfaRequired) {
    const otp = await this.mfaService.generateOtpToken(login.id);
    await this.mfaService.sendOtpEmail(login.email, otp);

    return {
      success: true,
      mfaRequired: true,
      maskedEmail: this.mfaService.maskEmail(login.email),
    };
  }

  // 6️⃣ Successful login
  await this.accountSecurity.resetFailedAttempts(login.id);

  try {
    await this.prisma.centralLoginHistory.create({
      data: {
        loginId: login.id,
        success: true,
        ipAddress,
        userAgent,
      },
    });
  } catch (e) {
    console.warn('Failed to write centralLoginHistory:', e?.message || e);
  }

  await this.prisma.login.update({
    where: { id: login.id },
    data: { lastLoginAt: new Date() },
  });

  const resolvedRole = await this.resolveDisplayRole(login);
  const sessionId = await this.registerInteractiveSession(login);
  const token = this.jwtService.sign(await this.buildJwtPayload(login, resolvedRole, sessionId));

  return {
    success: true,
    mfaRequired: false,   // ✅ REQUIRED
    token,
    redirectUrl: '/dashboard',
    user: this.buildUserView(login, resolvedRole),
  };

}

  /**
   * Verify MFA token
   */
  async verifyMfa(
  dto: VerifyMfaDto,
  ipAddress = 'unknown',
  userAgent = 'unknown',
): Promise<AuthResponse> {

  const login = await this.prisma.login.findFirst({
    where: {
      email: dto.email,
      companyCode: dto.companyCode.toUpperCase(),
    },
  });

  if (!login) {
    throw new UnauthorizedException('Invalid credentials');
  }

  const valid = await this.mfaService.validateOtp(login.id, dto.token);
  if (!valid) {
    throw new UnauthorizedException('Invalid or expired code');
  }

  await this.accountSecurity.resetFailedAttempts(login.id);

  await this.prisma.login.update({
    where: { id: login.id },
    data: { lastLoginAt: new Date() },
  });

  const resolvedRole = await this.resolveDisplayRole(login);
  const sessionId = await this.registerInteractiveSession(login);
  const token = this.jwtService.sign(await this.buildJwtPayload(login, resolvedRole, sessionId));

  return {
    success: true,
    token,
    redirectUrl: '/dashboard',
    user: this.buildUserView(login, resolvedRole),
  };
}


  /**
   * Resend MFA token
   */
  async resendMfa(dto: ResendMfaDto): Promise<ResendResponse> {
  const login = await this.prisma.login.findFirst({
    where: {
      email: dto.email,
      companyCode: dto.companyCode.toUpperCase(),
    },
  });

  if (!login) {
    throw new UnauthorizedException('Invalid credentials');
  }

  const otp = await this.mfaService.generateOtpToken(login.id);
  await this.mfaService.sendOtpEmail(login.email, otp);

  return {
    success: true,
    message: 'Verification code sent',
    maskedEmail: this.mfaService.maskEmail(login.email),
  };
}

}
