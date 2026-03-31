// pms-backend/src/central/auth/services/auth.service.ts
/*
  Auth Service
  - Handles user authentication, including login, MFA verification, and token generation.
*/
import { Injectable, Logger, UnauthorizedException, ForbiddenException, HttpException, HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { CentralPrismaService } from '../../../lib/prisma/central.prisma.service';
import { PasswordService } from './password.service';
import { MfaService } from './mfa.service';
import { AccountSecurityService } from './account-security.service';
import { AuthSessionService } from './auth-session.service';
import { MqOutboxPublisherService } from './mq-outbox-publisher.service';
import { ServiceTicketService } from './service-ticket.service';
import { LoginDto, VerifyMfaDto, ResendMfaDto, ForgotPasswordDto } from '../dto';
import {
  AuthResponse,
  ExchangeTicketResponse,
  JwtPayload,
  LoginResponse,
  ResendResponse,
  ServiceTicketResponse,
} from '../interfaces';
import { RabbitMQService } from "@/shared/mq/rabbitmq.service";


@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly MAX_ID_RETRY_ATTEMPTS = 3;
  private readonly FORGOT_PASSWORD_SUCCESS_MESSAGE =
    'If the account exists, a password reset link has been sent to the registered email address.';
  private readonly mqAuditExchange =
    String(process.env.RABBITMQ_AUDIT_EXCHANGE || process.env.RABBITMQ_EXCHANGE || 'lims.topic').trim() ||
    'lims.topic';
  private readonly mqAuditLoginQueue =
    String(process.env.RABBITMQ_AUDIT_LOGIN_QUEUE || 'q.audit.login').trim() ||
    'q.audit.login';
  private readonly mqAuditLoginConsumerService =
    String(process.env.RABBITMQ_AUDIT_LOGIN_CONSUMER_SERVICE || 'system-monitor-service').trim() ||
    'system-monitor-service';
  private readonly mqProducerInstance =
    String(process.env.HOSTNAME || '').trim() || `login-service-backend-${process.pid}`;
  private readonly mqSourceService = 'login-service-backend';
  private readonly mqMessageLogTable = `"mq"."mq_message_log"`;
  private readonly mqOutboxTable = `"mq"."mq_outbox"`;

  constructor(
    private readonly prisma: CentralPrismaService,
    private readonly passwordService: PasswordService,
    private readonly mfaService: MfaService,
    private readonly accountSecurity: AccountSecurityService,
    private readonly authSessionService: AuthSessionService,
    private readonly serviceTicketService: ServiceTicketService,
    private readonly jwtService: JwtService,
    private readonly mqOutboxPublisher: MqOutboxPublisherService,
    private readonly rabbitMQ: RabbitMQService,
  ) {}

  /**
   * Find login by exact match first (index-friendly), then normalized fallback
   * to tolerate legacy values with casing/whitespace drift.
   */
  private async findLoginByCompanyAndEmail(companyCode: string, email: string) {
    const exact = await this.prisma.login.findFirst({
      where: {
        email,
        companyCode,
      },
    });

    if (exact) {
      return exact;
    }

    const normalized = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM login
      WHERE lower(btrim(company_code)) = lower(${companyCode})
        AND lower(btrim(email)) = lower(${email})
      ORDER BY created_at DESC
      LIMIT 1
    `;

    const fallbackId = normalized[0]?.id;
    if (!fallbackId) {
      return null;
    }

    return this.prisma.login.findUnique({
      where: { id: fallbackId },
    });
  }

  // Persistent PostgreSQL entities must use gen_nano_id().
  private async nextPostgresId(tableName: string): Promise<string> {
    for (let attempt = 1; attempt <= this.MAX_ID_RETRY_ATTEMPTS; attempt += 1) {
      try {
        const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
          SELECT gen_nano_id(${tableName}) AS id
        `;
        const id = rows[0]?.id;
        if (!id) {
          throw new Error(`Failed to generate ID for ${tableName}`);
        }
        return id;
      } catch (error: any) {
        const rawCode = String(error?.meta?.code || error?.code || '').trim();
        const rawMessage = String(error?.message || '').trim();
        const trackerConflict =
          rawCode === '23505' ||
          rawMessage.includes('id_sequence_tracker_table_name_key') ||
          rawMessage.includes('duplicate key value violates unique constraint');

        if (!trackerConflict || attempt >= this.MAX_ID_RETRY_ATTEMPTS) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, attempt * 25));
      }
    }

    throw new Error(`Failed to generate ID for ${tableName}`);
  }

  private async createCentralLoginHistory(data: {
    loginId?: string | null;
    centralUserId?: string | null;
    attemptedCompanyCode?: string | null;
    attemptedAccount?: string | null;
    success: boolean;
    failureReason?: string | null;
    ipAddress?: string;
    userAgent?: string;
  }) {
    for (let attempt = 1; attempt <= this.MAX_ID_RETRY_ATTEMPTS; attempt += 1) {
      try {
        return await this.prisma.centralLoginHistory.create({
          data: {
            id: await this.nextPostgresId('central_login_history'),
            loginId: data.loginId ?? null,
            centralUserId: data.centralUserId ?? null,
            attemptedCompanyCode: data.attemptedCompanyCode ?? null,
            attemptedAccount: data.attemptedAccount ?? null,
            success: data.success,
            failureReason: data.failureReason ?? null,
            ipAddress: data.ipAddress ?? 'unknown',
            userAgent: data.userAgent ?? 'unknown',
          },
        });
      } catch (error: any) {
        if (error?.code === 'P2002' && attempt < this.MAX_ID_RETRY_ATTEMPTS) {
          continue;
        }
        throw error;
      }
    }
  }

  private async resolveTenantId(companyCode: string): Promise<string | null> {
    const normalizedCompanyCode = companyCode.trim().toUpperCase();
    if (!normalizedCompanyCode) {
      return null;
    }

    const tenant = await this.prisma.tenantRegistry.findUnique({
      where: { companyCode: normalizedCompanyCode },
      select: { id: true, isDeleted: true },
    });

    if (!tenant || tenant.isDeleted) {
      return null;
    }

    return tenant.id;
  }

  private buildLoginSuccessMqHeaders(input: {
    requestId: string;
    correlationId: string;
    companyCode: string;
    accountType: string;
  }) {
    return {
      'x-event-source': this.mqSourceService,
      'x-target-service': this.mqAuditLoginConsumerService,
      'x-request-id': input.requestId,
      'x-correlation-id': input.correlationId,
      'x-company-code': input.companyCode,
      'x-account-type': input.accountType,
    };
  }

  private buildLoginSuccessMqPayload(input: {
    requestId: string;
    correlationId: string;
    loginId: string;
    email: string;
    companyCode: string;
    accountType: string;
    ipAddress: string;
    userAgent: string;
    occurredAt: Date;
    ticketIssued: boolean;
    mfaVerified: boolean;
  }) {
    return {
      event: 'LOGIN_SUCCESS',
      requestId: input.requestId,
      correlationId: input.correlationId,
      user: {
        id: input.loginId,
        email: input.email,
        accountType: input.accountType,
        companyCode: input.companyCode,
      },
      context: {
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        mfaVerified: input.mfaVerified,
      },
      metadata: {
        service: this.mqSourceService,
        timestamp: input.occurredAt.toISOString(),
        routingKey: 'auth.login.success',
        exchange: this.mqAuditExchange,
        queue: this.mqAuditLoginQueue,
        targetService: this.mqAuditLoginConsumerService,
        ticketIssued: input.ticketIssued,
      },
    };
  }

  private async persistLoginSuccessMqArtifacts(input: {
    requestId: string;
    correlationId: string;
    loginId: string;
    email: string;
    companyCode: string;
    accountType: string;
    ipAddress: string;
    userAgent: string;
    ticketIssued: boolean;
    mfaVerified: boolean;
  }): Promise<{
    requestId: string;
    correlationId: string;
    routingKey: string;
    headers: Record<string, unknown>;
    payload: Record<string, unknown>;
  }> {
    const requestId = input.requestId;
    const correlationId = input.correlationId;
    const routingKey = 'auth.login.success';
    const occurredAt = new Date();
    const tenantId =
      input.accountType === 'central_admin'
        ? null
        : await this.resolveTenantId(input.companyCode);
    const headers = this.buildLoginSuccessMqHeaders({
      requestId,
      correlationId,
      companyCode: input.companyCode,
      accountType: input.accountType,
    });
    const payload = this.buildLoginSuccessMqPayload({
      requestId,
      correlationId,
      loginId: input.loginId,
      email: input.email,
      companyCode: input.companyCode,
      accountType: input.accountType,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      occurredAt,
      ticketIssued: input.ticketIssued,
      mfaVerified: input.mfaVerified,
    });

    

    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(
        `
          INSERT INTO ${this.mqMessageLogTable} (
            request_id,
            correlation_id,
            event_name,
            event_version,
            message_type,
            exchange_name,
            routing_key,
            queue_name,
            source_service,
            target_service,
            producer_instance,
            tenant_id,
            tenant_code,
            user_id,
            business_object_id,
            request_payload,
            headers,
            publish_status,
            process_status,
            ack_status,
            is_deleted
          )
          VALUES (
            $1,
            $2,
            $3,
            '1',
            'event',
            $4,
            $5,
            $6,
            $7,
            $8,
            $9,
            $10,
            $11,
            $12,
            $13,
            $14::jsonb,
            $15::jsonb,
            'pending',
            'pending',
            'pending',
            FALSE
          )
        `,
        requestId,
        correlationId,
        routingKey,
        this.mqAuditExchange,
        routingKey,
        this.mqAuditLoginQueue,
        this.mqSourceService,
        this.mqAuditLoginConsumerService,
        this.mqProducerInstance,
        tenantId,
        input.companyCode,
        input.loginId,
        input.loginId,
        JSON.stringify(payload),
        JSON.stringify(headers),
      );

      await tx.$executeRawUnsafe(
        `
          INSERT INTO ${this.mqOutboxTable} (
            request_id,
            correlation_id,
            event_name,
            event_version,
            message_type,
            exchange_name,
            routing_key,
            queue_name,
            source_service,
            target_service,
            producer_instance,
            tenant_id,
            tenant_code,
            user_id,
            business_object_id,
            headers,
            payload,
            status,
            is_deleted
          )
          VALUES (
            $1,
            $2,
            $3,
            '1',
            'event',
            $4,
            $5,
            $6,
            $7,
            $8,
            $9,
            $10,
            $11,
            $12,
            $13,
            $14::jsonb,
            $15::jsonb,
            'pending',
            FALSE
          )
        `,
        requestId,
        correlationId,
        routingKey,
        this.mqAuditExchange,
        routingKey,
        this.mqAuditLoginQueue,
        this.mqSourceService,
        this.mqAuditLoginConsumerService,
        this.mqProducerInstance,
        tenantId,
        input.companyCode,
        input.loginId,
        input.loginId,
        JSON.stringify(headers),
        JSON.stringify(payload),
      );
    });

    return {
      requestId,
      correlationId,
      routingKey,
      headers,
      payload,
    };
  }

  private async emitFailedLoginMqEvent(input: {
  email: string;
  companyCode: string;
  ipAddress: string;
  userAgent: string;
  reason: string;
}) {
  const requestId = await this.nextPostgresId('mq_req');
  const correlationId = randomUUID();
  const routingKey = 'auth.login.failed';

  const payload = {
    event: 'LOGIN_FAILED',
    requestId,
    correlationId,
    user: {
      email: input.email,
      companyCode: input.companyCode,
    },
    context: {
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
    metadata: {
      service: this.mqSourceService,
      timestamp: new Date().toISOString(),
      routingKey,
    },
    reason: input.reason,
  };

  const headers = {
    'x-event-source': this.mqSourceService,
    'x-request-id': requestId,
    'x-correlation-id': correlationId,
  };

  await this.prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(
      `
      INSERT INTO ${this.mqMessageLogTable} (
        request_id, correlation_id, event_name, event_version, message_type,
        exchange_name, routing_key, queue_name,
        source_service, target_service, producer_instance,
        tenant_id, tenant_code, user_id, business_object_id,
        request_payload, headers,
        publish_status, process_status, ack_status, is_deleted
      )
      VALUES (
        $1,$2,$3,'1','event',
        $4,$5,$6,
        $7,$8,$9,
        NULL,$10,NULL,NULL,
        $11::jsonb,$12::jsonb,
        'pending','pending','pending',FALSE
      )
      `,
      requestId,
      correlationId,
      routingKey,
      this.mqAuditExchange,
      routingKey,
      this.mqAuditLoginQueue,
      this.mqSourceService,
      this.mqAuditLoginConsumerService,
      this.mqProducerInstance,
      input.companyCode,
      JSON.stringify(payload),
      JSON.stringify(headers),
    );

    await tx.$executeRawUnsafe(
      `
      INSERT INTO ${this.mqOutboxTable} (
        request_id, correlation_id, event_name, event_version, message_type,
        exchange_name, routing_key, queue_name,
        source_service, target_service, producer_instance,
        tenant_id, tenant_code, user_id, business_object_id,
        headers, payload, status, is_deleted
      )
      VALUES (
        $1,$2,$3,'1','event',
        $4,$5,$6,
        $7,$8,$9,
        NULL,$10,NULL,NULL,
        $11::jsonb,$12::jsonb,'pending',FALSE
      )
      `,
      requestId,
      correlationId,
      routingKey,
      this.mqAuditExchange,
      routingKey,
      this.mqAuditLoginQueue,
      this.mqSourceService,
      this.mqAuditLoginConsumerService,
      this.mqProducerInstance,
      input.companyCode,
      JSON.stringify(headers),
      JSON.stringify(payload),
    );
  });

  void this.mqOutboxPublisher.processPendingOutboxBatch();
}

  private async emitSuccessfulLoginMqEvent(input: {
    loginId: string;
    email: string;
    companyCode: string;
    accountType: string;
    ipAddress: string;
    userAgent: string;
    ticketIssued: boolean;
    mfaVerified: boolean;
  }): Promise<void> {
    const requestId = await this.nextPostgresId('mq_req');
    const correlationId = randomUUID();

    try {
      await this.persistLoginSuccessMqArtifacts({
        ...input,
        requestId,
        correlationId,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to persist login success MQ artifacts for ${input.loginId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return;
    }

    void this.mqOutboxPublisher.processPendingOutboxBatch();
  }

  private async verifyAndUpgradePassword(loginId: string, plainPassword: string, storedHash: string): Promise<boolean> {
    if (!storedHash) return false;

    const hashLooksBcrypt = /^\$2[aby]\$\d{2}\$/.test(storedHash);

    try {
      const bcryptMatched = await this.passwordService.verifyPassword(plainPassword, storedHash);
      if (bcryptMatched) {
        return true;
      }
      if (hashLooksBcrypt) {
        return false;
      }
    } catch {
      if (hashLooksBcrypt) {
        return false;
      }
      // Fallback to legacy pgcrypto verification below.
    }

    let legacyResult: { valid: boolean }[] = [];
    try {
      legacyResult = await this.prisma.$queryRaw<{ valid: boolean }[]>`
        SELECT password_hash = crypt(${plainPassword}, password_hash) AS valid
        FROM login WHERE id = ${loginId}
      `;
    } catch {
      return false;
    }

    const legacyMatched = Boolean(legacyResult[0]?.valid);
    if (!legacyMatched) {
      return false;
    }

    const upgradedHash = await this.passwordService.hashPassword(plainPassword);
    await this.prisma.login.update({
      where: { id: loginId },
      data: { passwordHash: upgradedHash },
    });

    return true;
  }
  /**
   * Handle company verification
   */
  private async validateTenantAccess(companyCode: string) {
  const tenant = await this.prisma.tenantRegistry.findFirst({
    where: {
      companyCode: companyCode,
      status: 'active',
      isDeleted: false,
    },
    select: {
      id: true,
    },
  });

  if (!tenant) {
    throw new ForbiddenException('Tenant not provisioned or inactive');
  }

  const license = await this.prisma.tenantLicense.findFirst({
    where: {
      tenantId: tenant.id,
      status: 'active',
      expiresAt: { gt: new Date() },
      isDeleted: false,
    },
    select: {
      id: true,
    },
  });

  if (!license) {
    throw new ForbiddenException('Tenant license expired or invalid');
  }

  const migration = await this.prisma.tenantSchemaMigration.findFirst({
    where: {
      tenantId: tenant.id,
      status: 'applied',
      isDeleted: false,
    },
    select: {
      id: true,
    },
  });

  if (!migration) {
    throw new ForbiddenException('Tenant schema not initialized');
  }

  return { tenant, license };
}

  private normalizeServiceKey(serviceKey?: string | null): string | null {
    const normalized = String(serviceKey || '').trim().toLowerCase();
    return normalized || null;
  }

  private toServiceDisplayRole(accountType: string | null | undefined): 'admin' | 'user' {
    return String(accountType || '').trim().toLowerCase() === 'central_admin'
      ? 'admin'
      : 'user';
  }

  private resolveSessionTtlSeconds(): number {
    const explicit = Number(process.env.SESSION_TTL_SECONDS || '0');
    if (Number.isFinite(explicit) && explicit > 0) {
      return explicit;
    }

    const raw = String(process.env.JWT_EXPIRES_IN || '8h').trim().toLowerCase();
    if (/^\d+$/.test(raw)) {
      return Number(raw);
    }

    const match = raw.match(/^(\d+)([smhd])$/);
    if (!match) {
      return 8 * 60 * 60;
    }

    const amount = Number(match[1]);
    switch (match[2]) {
      case 's':
        return amount;
      case 'm':
        return amount * 60;
      case 'h':
        return amount * 60 * 60;
      case 'd':
        return amount * 24 * 60 * 60;
      default:
        return 8 * 60 * 60;
    }
  }

  private buildServiceSessionContext(
    user: {
      id: string;
      email: string;
      companyCode: string;
      accountType: string;
      tenantId?: string | null;
    },
    serviceKey: string,
  ) {
    const displayRoleKey = this.toServiceDisplayRole(user.accountType);
    const permissions = displayRoleKey === 'admin' ? ['admin', 'user'] : ['user'];

    return {
      contextVersion: 1,
      user: {
        id: user.id,
        email: user.email,
        companyCode: user.companyCode,
        accountType: user.accountType,
      },
      role: {
        displayRoleKey,
        tenantRoleName: null,
        permissions,
      },
      serviceContext: {
        accessModel: 'sso-session-ticket',
        serviceKey,
      },
    };
  }

  private buildServiceSessionPayload(
    user: {
      sid: string;
      id: string;
      email: string;
      companyCode: string;
      accountType: string;
      tenantId?: string | null;
    },
    serviceKey: string,
  ): JwtPayload {
    const displayRoleKey = this.toServiceDisplayRole(user.accountType);

    return {
      sid: user.sid,
      sub: user.id,
      email: user.email,
      companyCode: user.companyCode,
      accountType: user.accountType,
      displayRoleKey,
      systemRole: displayRoleKey,
      tenantRoleName: null,
      roles: displayRoleKey === 'admin' ? ['admin', 'user'] : ['user'],
      tenantId: user.tenantId || undefined,
      serviceKey,
    };
  }

  private async createSessionArtifacts(
  login: {
    id: string;
    email: string;
    companyCode: string;
    accountType: string;
  },
  ipAddress = 'unknown',
  userAgent = 'unknown',
): Promise<{ token: string; ticket: string }> {

  const sid = randomUUID();

  await this.authSessionService.createSession({
    sid,
    userId: login.id,
    email: login.email,
    companyCode: login.companyCode,
    accountType: login.accountType,
    ipAddress,
    userAgent,
  });

  const token = this.jwtService.sign({
    sid,
    sub: login.id,
    email: login.email,
    companyCode: login.companyCode,
    accountType: login.accountType,
  });

  const issuedTicket = await this.serviceTicketService.issueTicket({
    sid,
    userId: login.id,
    email: login.email,
    companyCode: login.companyCode,
    accountType: login.accountType,
  });

  return {
    token,
    ticket: issuedTicket.ticket,
  };
}

  private buildServiceSessionRole(accountType?: string | null) {
    const normalized = String(accountType || '').trim().toLowerCase();
    switch (normalized) {
      case 'central_admin':
        return {
          displayRoleKey: 'admin',
          roles: ['admin', 'user'],
        };
      case 'tenant_admin':
        return {
          displayRoleKey: 'tenant_admin',
          roles: ['tenant_admin', 'user'],
        };
      case 'tenant_user':
      default:
        return {
          displayRoleKey: 'tenant_user',
          roles: ['user'],
        };
    }
  }

  private buildServiceSessionContext(input: {
    serviceKey: string;
    sid: string;
    userId: string;
    email: string;
    companyCode: string;
    accountType: string;
    tenantId?: string | null;
  }) {
    const role = this.buildServiceSessionRole(input.accountType);

    return {
      contextVersion: 1,
      user: {
        id: input.userId,
        email: input.email,
        companyCode: input.companyCode,
        accountType: input.accountType,
      },
      role: {
        displayRoleKey: role.displayRoleKey,
        tenantRoleName: null,
        permissions: role.roles,
      },
      ui: {
        locale: 'zh-Hant',
        theme: 'light',
        timezone: 'Asia/Taipei',
      },
      serviceContext: {
        launcher: 'theone-os',
        serviceKey: input.serviceKey,
        sourceSessionId: input.sid,
        tenantId: input.tenantId || null,
      },
    };
  }

  async issueServiceTicket(user: JwtPayload | undefined, serviceKey?: string | null) {
    if (!user?.sid || !user?.sub || !user?.email || !user?.companyCode || !user?.accountType) {
      throw new UnauthorizedException('Invalid session context');
    }

    const tenantId =
      user.tenantId ||
      (user.accountType === 'central_admin'
        ? null
        : await this.resolveTenantId(String(user.companyCode || '')));

    const record = await this.serviceTicketService.issueTicket({
      sid: user.sid,
      userId: user.sub,
      email: user.email,
      companyCode: user.companyCode,
      accountType: user.accountType,
      tenantId: tenantId || null,
      serviceKey: serviceKey || null,
    });

    return {
      success: true,
      ticket: record.ticket,
      serviceKey: record.serviceKey,
      expiresInSeconds: this.serviceTicketService.getTicketTtlSeconds(),
    };
  }


  /**
   * Handle initial login request
   */
  async incrementFailedAttempts(loginId: string): Promise<{ failedAttempts: number; isLocked: boolean }> {
    await this.accountSecurity.incrementFailedAttempts(loginId);

    const latest = await this.prisma.login.findUnique({
      where: { id: loginId },
      select: { failedAttempts: true, status: true, lockedAt: true },
    });

    if (!latest) {
      return { failedAttempts: 0, isLocked: false };
    }

    return {
      failedAttempts: latest.failedAttempts,
      isLocked: latest.status === 'locked' || Boolean(latest.lockedAt),
    };
  }
  async login(
  loginDto: LoginDto,
  ipAddress = 'unknown',
  userAgent = 'unknown',
  ): Promise<LoginResponse> {

    const companyCode = loginDto.companyCode.trim().toUpperCase();
    const account = loginDto.account.trim().toLowerCase();

  // 1️⃣ Find login (single source of truth)
    const login = await this.findLoginByCompanyAndEmail(companyCode, account);

    //login not found - emit failed login event but do not reveal this to client for security
    if (!login) {
        await this.emitFailedLoginMqEvent({
          email: account,
          companyCode,
          ipAddress,
          userAgent,
          reason: 'LOGIN_NOT_FOUND',
        });

    await this.createCentralLoginHistory({
      loginId: null,
      attemptedCompanyCode: companyCode,
      attemptedAccount: account,
      success: false,
      failureReason: 'INVALID_CREDENTIAL_LOGIN_NOT_FOUND',
      ipAddress,
      userAgent,
    });
    throw new UnauthorizedException('Invalid credentials');
  }

  // 2️⃣ Tenant validation (NON central_admin only)
  if (login.accountType !== 'central_admin') {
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
  const passwordValid = await this.verifyAndUpgradePassword(login.id, loginDto.password, login.passwordHash);

  if (!passwordValid) {
    const attemptState = await this.incrementFailedAttempts(login.id);
    const remainingAttempts = Math.max(0, this.MAX_FAILED_ATTEMPTS - attemptState.failedAttempts);

    void this.rabbitMQ.publish("auth.login.failed", {
      event: "LOGIN_FAILED",
      email: account,
      companyCode,
      reason: "INVALID_PASSWORD",
      context: {
        ipAddress,
        userAgent,
      },
      metadata: {
        service: "login-service",
        timestamp: new Date().toISOString(),
      },
    }).catch((err) => console.error("MQ publish failed:", err));
    await this.createCentralLoginHistory({
      loginId: login.id,
      attemptedCompanyCode: companyCode,
      attemptedAccount: account,
      success: false,
      failureReason: 'INVALID_CREDENTIAL',
      ipAddress,
      userAgent,
    });

    if (attemptState.isLocked || attemptState.failedAttempts >= this.MAX_FAILED_ATTEMPTS) {
      throw new HttpException(
        {
          success: false,
          code: 'ACCOUNT_LOCKED',
          message: 'Account is locked due to too many failed attempts',
          failedAttempts: attemptState.failedAttempts,
          remainingAttempts: 0,
          remainingSeconds: 300,
        },
        423,
      );
    }

    throw new HttpException(
      {
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid credentials',
        failedAttempts: attemptState.failedAttempts,
        remainingAttempts,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }

  if (login.status !== 'active') {
    throw new ForbiddenException('Account disabled');
  }

  const passwordChangeRequired =
    login.mfaSkipReason === 'TEMP_PASSWORD' || login.mfaSkipReason === 'PASSWORD_SETUP_REQUIRED';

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
      passwordChangeRequired,
      maskedEmail: this.mfaService.maskEmail(login.email),
    };
  }

  // 6️⃣ Successful login
  await this.accountSecurity.resetFailedAttempts(login.id);

  await this.createCentralLoginHistory({
    loginId: login.id,
    attemptedCompanyCode: companyCode,
    attemptedAccount: account,
    success: true,
    ipAddress,
    userAgent,
  });

  await this.prisma.login.update({
    where: { id: login.id },
    data: { lastLoginAt: new Date() },
  });

  const { token, ticket } = await this.createSessionArtifacts(login, ipAddress, userAgent);

  await this.emitSuccessfulLoginMqEvent({
    loginId: login.id,
    email: login.email,
    companyCode: login.companyCode,
    accountType: login.accountType,
    ipAddress,
    userAgent,
    ticketIssued: false,
    mfaVerified: false,
  });


  return {
    success: true,
    mfaRequired: false,   // ✅ REQUIRED
    passwordChangeRequired,
    token,
    ticket,
    redirectUrl: '/dashboard',
    user: {
      id: login.id,
      email: login.email,
      role: login.accountType,
      companyCode: login.companyCode,
    },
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

  const login = await this.findLoginByCompanyAndEmail(
    dto.companyCode.trim().toUpperCase(),
    dto.email.trim().toLowerCase(),
  );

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

  const { token, ticket } = await this.createSessionArtifacts(login, ipAddress, userAgent);

  await this.createCentralLoginHistory({
    loginId: login.id,
    attemptedCompanyCode: dto.companyCode.trim().toUpperCase(),
    attemptedAccount: dto.email.trim().toLowerCase(),
    success: true,
    ipAddress,
    userAgent,
  });

  await this.emitSuccessfulLoginMqEvent({
    loginId: login.id,
    email: login.email,
    companyCode: login.companyCode,
    accountType: login.accountType,
    ipAddress,
    userAgent,
    ticketIssued: false,
    mfaVerified: true,
  });

  const passwordChangeRequired =
    login.mfaSkipReason === 'TEMP_PASSWORD' || login.mfaSkipReason === 'PASSWORD_SETUP_REQUIRED';

  return {
    success: true,
    token,
    ticket,
    passwordChangeRequired,
    redirectUrl: '/dashboard',
    user: {
      id: login.id,
      email: login.email,
      role: login.accountType,
      companyCode: login.companyCode,
    },
  };
}

  async changePassword(
    loginId: string,
    currentPassword: string,
    newPassword: string,
    email: string,
    companyCode: string,
  ) {
    if (!loginId) throw new UnauthorizedException('Invalid session');
    if (!email || !companyCode || !currentPassword || !newPassword) {
      throw new UnauthorizedException('Email, company code, current password and new password are required');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedCompanyCode = companyCode.trim().toUpperCase();

    const login = await this.prisma.login.findUnique({ where: { id: loginId } });
    if (!login) throw new UnauthorizedException('Account not found');

    if (
      login.email.trim().toLowerCase() !== normalizedEmail ||
      login.companyCode.trim().toUpperCase() !== normalizedCompanyCode
    ) {
      throw new UnauthorizedException('Email or company code does not match your account');
    }

    if (login.accountType !== 'central_admin') {
      await this.validateTenantAccess(normalizedCompanyCode);
    }

    const currentPasswordValid = await this.verifyAndUpgradePassword(login.id, currentPassword, login.passwordHash);
    if (!currentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const validation = this.passwordService.validatePasswordStrength(newPassword);
    if (!validation.isValid) {
      throw new HttpException(
        {
          success: false,
          message: validation.message || 'Password does not meet security requirements',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    const passwordHash = await this.passwordService.hashPassword(newPassword);

    await this.prisma.login.update({
      where: { id: loginId },
      data: {
        passwordHash,
        mfaSkipReason: null,
      } as any,
    });

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }

  async setPasswordByToken(token: string, newPassword: string) {
    if (!token || !newPassword) {
      throw new UnauthorizedException('Invalid password setup request');
    }

    const validation = this.passwordService.validatePasswordStrength(newPassword);
    if (!validation.isValid) {
      throw new HttpException(
        {
          success: false,
          message: validation.message || 'Password does not meet security requirements',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    let tokenLogin: {
      loginId: string;
      email: string;
      companyCode: string;
      accountType: 'tenant_admin' | 'tenant_user' | 'central_admin';
    };
    try {
      tokenLogin = await this.mfaService.consumePasswordSetupToken(token);
    } catch (error: any) {
      throw new UnauthorizedException(error?.message || 'Invalid or expired password setup link');
    }

    const passwordHash = await this.passwordService.hashPassword(newPassword);
    await this.prisma.login.update({
      where: { id: tokenLogin.loginId },
      data: {
        passwordHash,
        status: 'active',
        mfaSkip: false,
        mfaSkipReason: null,
      },
    });

    return {
      success: true,
      message: 'Password set successfully. Please sign in.',
      loginUrl: '/auth/login',
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const companyCode = dto.companyCode.trim().toUpperCase();
    const email = dto.email.trim().toLowerCase();

    const successResponse = {
      success: true,
      message: this.FORGOT_PASSWORD_SUCCESS_MESSAGE,
    };

    const login = await this.findLoginByCompanyAndEmail(companyCode, email);
    if (!login) {
      return successResponse;
    }

    if (login.accountType !== 'central_admin') {
      try {
        await this.validateTenantAccess(companyCode);
      } catch {
        return successResponse;
      }
    }

    if (login.status === 'disabled' || login.status === 'expried') {
      return successResponse;
    }

    await this.mfaService.sendPasswordResetLinkEmail({
      email: login.email,
      loginId: login.id,
      accountType: login.accountType as 'tenant_admin' | 'tenant_user' | 'central_admin',
      companyCode: login.companyCode,
    });

    return successResponse;
  }

  async resendPasswordSetupLink(token: string): Promise<ResendResponse> {
    if (!token) {
      throw new UnauthorizedException('Invalid or expired password setup link');
    }

    try {
      const result = await this.mfaService.resendPasswordSetupLinkByToken(token);
      return {
        success: true,
        message: 'A new password setup link was sent.',
        maskedEmail: result.maskedEmail,
        expiresAt: result.expiresAt.toISOString(),
      };
    } catch (error: any) {
      throw new UnauthorizedException(error?.message || 'Invalid or expired password setup link');
    }
  }


  /**
   * Resend MFA token
   */
  async resendMfa(dto: ResendMfaDto): Promise<ResendResponse> {
  const login = await this.findLoginByCompanyAndEmail(
    dto.companyCode.trim().toUpperCase(),
    dto.email.trim().toLowerCase(),
  );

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

  async logout(sessionId?: string) {
    await this.authSessionService.revokeSession(sessionId);

    return {
      success: true,
    };
  }

  async logoutAll(userId?: string) {
    const revokedSessions = await this.authSessionService.revokeAllUserSessions(userId);

    return {
      success: true,
      revokedSessions,
    };
  }

}
