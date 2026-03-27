import {
  BadGatewayException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  AccountType,
  CentralUserStatus,
  LoginStatus,
  Prisma,
} from '@os/prisma-tools/central';
import axios from 'axios';
import * as bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AuthenticatedRequest,
  ServiceJwtPayload,
} from './interfaces/service-session.interface';

type LoginRecord = Prisma.LoginGetPayload<Record<string, never>>;
type CentralUserRecord = Prisma.CentralUserGetPayload<Record<string, never>>;

type ManagedUser = {
  login: LoginRecord;
  centralUser: CentralUserRecord | null;
};

@Injectable()
export class CraReportingService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly jwtSecret =
    process.env.JWT_SECRET || 'replace_with_strong_secret';

  private readonly ssoBackendBaseUrl = (
    process.env.SSO_BACKEND_BASE_URL || 'http://host.docker.internal:39999'
  ).replace(/\/$/, '');

  private readonly serviceKey = String(
    process.env.SERVICE_KEY || 'cra-reporting',
  )
    .trim()
    .toLowerCase();

  private readonly serviceSessionCookieName = String(
    process.env.SERVICE_SESSION_COOKIE_NAME || 'svc_sid_cra_reporting',
  ).trim();

  private readonly serviceSessionCookieMaxAgeSeconds = Number(
    process.env.SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS || 8 * 60 * 60,
  );

  private readonly serviceSessionCookieSecure =
    String(process.env.SERVICE_SESSION_COOKIE_SECURE || 'false').toLowerCase() ===
    'true';

  private readonly defaultCompanyCode =
    String(process.env.CRA_REPORTING_DEFAULT_COMPANY_CODE || 'GLOBAL')
      .trim()
      .toUpperCase() || 'GLOBAL';

  private readonly passwordSaltRounds = Math.max(
    4,
    Number(process.env.CRA_REPORTING_BCRYPT_ROUNDS || 12),
  );

  getHealth() {
    return {
      status: 'ok',
      service: 'cra-reporting-backend',
      persistence: this.prisma ? 'prisma-ready' : 'unavailable',
    };
  }

  // ── Local Auth ─────────────────────────────────────────────

  async localLogin(email: string, password: string, response: Response) {
    const login = await this.findLoginByCompanyAndEmail(
      this.defaultCompanyCode,
      email,
    );

    if (!login) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await this.verifyPassword(password, login.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const centralUser = await this.findCentralUserByCompanyAndEmail(
      login.companyCode,
      login.email,
    );

    if (login.status === LoginStatus.locked || login.lockedAt) {
      throw new UnauthorizedException('Account is locked');
    }

    if (login.status !== LoginStatus.active) {
      throw new UnauthorizedException('Account is not activated');
    }

    if (
      centralUser &&
      (centralUser.isDeleted ||
        centralUser.status !== CentralUserStatus.active ||
        Boolean(centralUser.lockedAt))
    ) {
      throw new UnauthorizedException('Account is not activated');
    }

    await this.prisma.login.update({
      where: { id: login.id },
      data: {
        lastLoginAt: new Date(),
        failedAttempts: 0,
        lockedAt: null,
      },
    });

    const token = this.generateLocalJwt(login, centralUser);

    response.cookie(this.serviceSessionCookieName, token, {
      httpOnly: true,
      secure: this.serviceSessionCookieSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: Math.max(60, this.serviceSessionCookieMaxAgeSeconds) * 1000,
    });

    return { success: true, context: null };
  }

  localLogout(response: Response) {
    response.clearCookie(this.serviceSessionCookieName, {
      httpOnly: true,
      secure: this.serviceSessionCookieSecure,
      sameSite: 'lax' as const,
      path: '/',
    });
    return { success: true };
  }

  // ── User Management ────────────────────────────────────────

  async listUsers() {
    const [logins, centralUsers] = await Promise.all([
      this.prisma.login.findMany({
        where: {
          companyCode: this.defaultCompanyCode,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.centralUser.findMany({
        where: {
          companyCode: this.defaultCompanyCode,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const centralUserMap = new Map<string, CentralUserRecord>();
    for (const centralUser of centralUsers) {
      centralUserMap.set(this.normalizeEmail(centralUser.email), centralUser);
    }

    return {
      success: true,
      data: logins.map((login) =>
        this.toAdminUser({
          login,
          centralUser: centralUserMap.get(this.normalizeEmail(login.email)) || null,
        }),
      ),
    };
  }

  async createUser(data: {
    email: string;
    password: string;
    displayName?: string;
    role?: string;
  }) {
    const email = this.normalizeEmail(data.email);
    const companyCode = this.defaultCompanyCode;

    const [existingLogin, existingCentralUser] = await Promise.all([
      this.findLoginByCompanyAndEmail(companyCode, email),
      this.findCentralUserByCompanyAndEmail(companyCode, email),
    ]);

    if (existingLogin || existingCentralUser) {
      throw new ConflictException('Email already registered');
    }

    const displayName = String(data.displayName || '').trim();
    const login = await this.prisma.$transaction(async (tx) => {
      const createdLogin = await tx.login.create({
        data: {
          companyCode,
          accountType: this.toAccountType(data.role),
          email,
          passwordHash: await this.hashPassword(data.password),
          status: LoginStatus.disabled,
          mfaMethod: 'email',
          createdBy: this.serviceKey,
        },
      });

      await tx.centralUser.create({
        data: {
          username: await this.generateUsername(email, displayName),
          companyCode,
          email,
          displayName,
          fullName: displayName || null,
          status: CentralUserStatus.inactive,
          createdBy: this.serviceKey,
          updatedBy: this.serviceKey,
        },
      });

      return createdLogin;
    });

    const centralUser = await this.findCentralUserByCompanyAndEmail(
      companyCode,
      email,
    );

    return { success: true, data: this.toAdminUser({ login, centralUser }) };
  }

  async updateUser(
    id: string,
    data: {
      displayName?: string;
      password?: string;
      role?: string;
      isActive?: boolean;
    },
  ) {
    const user = await this.loadManagedUserByLoginId(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const displayNameProvided = data.displayName !== undefined;
    const displayName = displayNameProvided
      ? String(data.displayName || '').trim()
      : undefined;

    const updatedLogin = await this.prisma.$transaction(async (tx) => {
      const loginUpdate: Prisma.LoginUpdateInput = {};

      if (data.role !== undefined) {
        loginUpdate.accountType = this.toAccountType(data.role);
      }

      if (data.isActive !== undefined) {
        loginUpdate.status = data.isActive
          ? LoginStatus.active
          : LoginStatus.disabled;
        loginUpdate.failedAttempts = data.isActive ? 0 : user.login.failedAttempts;
        loginUpdate.lockedAt = null;
      }

      if (data.password) {
        loginUpdate.passwordHash = await this.hashPassword(data.password);
      }

      const nextLogin =
        Object.keys(loginUpdate).length > 0
          ? await tx.login.update({
              where: { id: user.login.id },
              data: loginUpdate,
            })
          : user.login;

      if (displayNameProvided || data.isActive !== undefined) {
        const existingCentralUser =
          user.centralUser ||
          (await this.findCentralUserByCompanyAndEmail(
            nextLogin.companyCode,
            nextLogin.email,
          ));

        if (existingCentralUser) {
          const centralUpdate: Prisma.CentralUserUpdateInput = {
            updatedBy: this.serviceKey,
          };

          if (displayNameProvided) {
            centralUpdate.displayName = displayName;
            centralUpdate.fullName = displayName || null;
          }

          if (data.isActive !== undefined) {
            centralUpdate.status = data.isActive
              ? CentralUserStatus.active
              : CentralUserStatus.inactive;
            centralUpdate.failedAttempts = data.isActive
              ? 0
              : existingCentralUser.failedAttempts;
            centralUpdate.lockedAt = null;
          }

          await tx.centralUser.update({
            where: { id: existingCentralUser.id },
            data: centralUpdate,
          });
        } else {
          await tx.centralUser.create({
            data: {
              username: await this.generateUsername(nextLogin.email, displayName),
              companyCode: nextLogin.companyCode,
              email: this.normalizeEmail(nextLogin.email),
              displayName: displayName || '',
              fullName: displayName || null,
              status:
                data.isActive === true
                  ? CentralUserStatus.active
                  : CentralUserStatus.inactive,
              createdBy: this.serviceKey,
              updatedBy: this.serviceKey,
            },
          });
        }
      }

      return nextLogin;
    });

    const centralUser = await this.findCentralUserByCompanyAndEmail(
      updatedLogin.companyCode,
      updatedLogin.email,
    );

    return {
      success: true,
      data: this.toAdminUser({ login: updatedLogin, centralUser }),
    };
  }

  async deleteUser(id: string) {
    const user = await this.loadManagedUserByLoginId(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.login.update({
        where: { id: user.login.id },
        data: {
          status: LoginStatus.disabled,
          lockedAt: null,
        },
      });

      if (user.centralUser) {
        await tx.centralUser.update({
          where: { id: user.centralUser.id },
          data: {
            status: CentralUserStatus.inactive,
            isDeleted: true,
            deletedAt: now,
            deletedBy: this.serviceKey,
            updatedBy: this.serviceKey,
          },
        });
      }
    });

    return { success: true };
  }

  async activateUser(id: string) {
    const user = await this.loadManagedUserByLoginId(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updatedLogin = await this.prisma.$transaction(async (tx) => {
      const nextLogin = await tx.login.update({
        where: { id: user.login.id },
        data: {
          status: LoginStatus.active,
          failedAttempts: 0,
          lockedAt: null,
        },
      });

      const existingCentralUser =
        user.centralUser ||
        (await this.findCentralUserByCompanyAndEmail(
          nextLogin.companyCode,
          nextLogin.email,
        ));

      if (existingCentralUser) {
        await tx.centralUser.update({
          where: { id: existingCentralUser.id },
          data: {
            status: CentralUserStatus.active,
            isDeleted: false,
            deletedAt: null,
            deletedBy: null,
            failedAttempts: 0,
            lockedAt: null,
            updatedBy: this.serviceKey,
          },
        });
      } else {
        await tx.centralUser.create({
          data: {
            username: await this.generateUsername(nextLogin.email),
            companyCode: nextLogin.companyCode,
            email: this.normalizeEmail(nextLogin.email),
            displayName: '',
            fullName: null,
            status: CentralUserStatus.active,
            createdBy: this.serviceKey,
            updatedBy: this.serviceKey,
          },
        });
      }

      return nextLogin;
    });

    const centralUser = await this.findCentralUserByCompanyAndEmail(
      updatedLogin.companyCode,
      updatedLogin.email,
    );

    return {
      success: true,
      data: this.toAdminUser({ login: updatedLogin, centralUser }),
    };
  }

  // ── Password Hashing ──────────────────────────────────────

  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.passwordSaltRounds);
  }

  private async verifyPassword(
    password: string,
    stored: string,
  ): Promise<boolean> {
    return bcrypt.compare(password, stored);
  }

  private generateLocalJwt(
    login: LoginRecord,
    centralUser: CentralUserRecord | null,
  ): string {
    const role = this.toCraRole(login.accountType);
    const header = { alg: 'HS256', typ: 'JWT' };
    const payload: ServiceJwtPayload = {
      sub: login.id,
      email: login.email,
      companyCode: login.companyCode,
      displayRoleKey: role,
      systemRole: role,
      accountType: login.accountType,
      tenantRoleName: null,
      roles: role === 'admin' ? ['admin', 'user'] : ['user'],
      exp: Math.floor(Date.now() / 1000) + this.serviceSessionCookieMaxAgeSeconds,
    };

    if (centralUser?.tenantId) {
      payload.tenantId = centralUser.tenantId;
    }

    const encodedHeader = this.base64UrlEncode(JSON.stringify(header));
    const encodedPayload = this.base64UrlEncode(JSON.stringify(payload));
    const signature = crypto
      .createHmac('sha256', this.jwtSecret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');

    return `${encodedHeader}.${encodedPayload}.${signature}`;
  }

  private base64UrlEncode(data: string): string {
    return Buffer.from(data)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }

  private normalizeEmail(email: string) {
    return String(email || '').trim().toLowerCase();
  }

  private toAccountType(role?: string) {
    return role === 'admin' ? AccountType.central_admin : AccountType.tenant_user;
  }

  private toCraRole(accountType: AccountType | string) {
    return accountType === AccountType.central_admin ? 'admin' : 'user';
  }

  private isManagedUserActive(user: ManagedUser) {
    return (
      user.login.status === LoginStatus.active &&
      !user.login.lockedAt &&
      (!user.centralUser ||
        (!user.centralUser.isDeleted &&
          user.centralUser.status === CentralUserStatus.active &&
          !user.centralUser.lockedAt))
    );
  }

  private toAdminUser(user: ManagedUser) {
    const isActive = this.isManagedUserActive(user);
    const fallbackName = user.login.email.split('@')[0] || '';

    return {
      id: user.login.id,
      email: user.login.email,
      displayName:
        user.centralUser?.displayName ||
        user.centralUser?.fullName ||
        fallbackName,
      role: this.toCraRole(user.login.accountType),
      isActive,
      activatedAt: isActive
        ? user.centralUser?.updatedAt ||
          user.login.lastLoginAt ||
          user.login.createdAt
        : null,
      expiresAt: null,
      createdAt: user.centralUser?.createdAt || user.login.createdAt,
      updatedAt:
        user.centralUser?.updatedAt ||
        user.login.lastLoginAt ||
        user.login.createdAt,
    };
  }

  private async findLoginByCompanyAndEmail(companyCode: string, email: string) {
    const normalizedCompanyCode = String(companyCode || '').trim().toUpperCase();
    const normalizedEmail = this.normalizeEmail(email);

    const exact = await this.prisma.login.findFirst({
      where: {
        companyCode: normalizedCompanyCode,
        email: normalizedEmail,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (exact) {
      return exact;
    }

    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM login
      WHERE lower(btrim(company_code)) = lower(${normalizedCompanyCode})
        AND lower(btrim(email)) = lower(${normalizedEmail})
      ORDER BY created_at DESC
      LIMIT 1
    `;

    const fallbackId = rows[0]?.id;
    if (!fallbackId) {
      return null;
    }

    return this.prisma.login.findUnique({
      where: { id: fallbackId },
    });
  }

  private async findCentralUserByCompanyAndEmail(
    companyCode: string,
    email: string,
  ) {
    const normalizedCompanyCode = String(companyCode || '').trim().toUpperCase();
    const normalizedEmail = this.normalizeEmail(email);

    const exact = await this.prisma.centralUser.findFirst({
      where: {
        companyCode: normalizedCompanyCode,
        email: normalizedEmail,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (exact) {
      return exact;
    }

    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM central_user
      WHERE lower(btrim(company_code)) = lower(${normalizedCompanyCode})
        AND lower(btrim(email)) = lower(${normalizedEmail})
      ORDER BY created_at DESC
      LIMIT 1
    `;

    const fallbackId = rows[0]?.id;
    if (!fallbackId) {
      return null;
    }

    return this.prisma.centralUser.findUnique({
      where: { id: fallbackId },
    });
  }

  private async loadManagedUserByLoginId(id: string): Promise<ManagedUser | null> {
    const login = await this.prisma.login.findUnique({
      where: { id },
    });

    if (!login || login.companyCode !== this.defaultCompanyCode) {
      return null;
    }

    const centralUser = await this.findCentralUserByCompanyAndEmail(
      login.companyCode,
      login.email,
    );

    return { login, centralUser };
  }

  private async generateUsername(email: string, displayName?: string) {
    const emailLocal = email.split('@')[0] || 'cra_user';
    const displaySeed = String(displayName || '').trim();
    const rawBase = (displaySeed || emailLocal)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const base = rawBase || `cra_user_${crypto.randomBytes(3).toString('hex')}`;

    for (let suffix = 0; suffix < 1000; suffix += 1) {
      const candidate = suffix === 0 ? base : `${base}_${suffix}`;
      const existing = await this.prisma.centralUser.findUnique({
        where: { username: candidate },
      });
      if (!existing) {
        return candidate;
      }
    }

    return `${base}_${crypto.randomBytes(4).toString('hex')}`;
  }

  async exchangeTicket(ticket: string, response: Response) {
    try {
      const upstreamResponse = await axios.post(
        `${this.ssoBackendBaseUrl}/api/auth/exchange-ticket`,
        {
          ticket,
          serviceKey: this.serviceKey,
        },
        { timeout: 5000 },
      );

      const sessionToken = String(
        upstreamResponse.data?.sessionToken || '',
      ).trim();

      if (!sessionToken) {
        throw new BadGatewayException('Missing session token from SSO exchange');
      }

      response.cookie(this.serviceSessionCookieName, sessionToken, {
        httpOnly: true,
        secure: this.serviceSessionCookieSecure,
        sameSite: 'lax',
        path: '/',
        maxAge:
          Math.max(60, this.serviceSessionCookieMaxAgeSeconds) * 1000,
      });

      return {
        success: true,
        context: upstreamResponse.data?.context || null,
      };
    } catch (error) {
      const statusCode = error.response?.status || 502;
      const message =
        error.response?.data?.message || error.message || 'Ticket exchange failed';

      throw new HttpException(
        {
          success: false,
          message,
          statusCode,
        },
        statusCode,
      );
    }
  }

  buildSessionContext(payload: ServiceJwtPayload) {
    return {
      contextVersion: 1,
      user: {
        id: String(payload?.sub || ''),
        email: String(payload?.email || ''),
        companyCode: String(payload?.companyCode || '').toUpperCase(),
        accountType: String(payload?.accountType || '').toLowerCase(),
      },
      role: {
        displayRoleKey: String(
          payload?.displayRoleKey ||
            payload?.systemRole ||
            payload?.accountType ||
            'tenant_user',
        ),
        tenantRoleName: payload?.tenantRoleName || null,
        permissions: Array.isArray(payload?.roles) ? payload.roles : [],
      },
      ui: {
        locale: 'zh-Hant',
        theme: 'light',
        timezone: 'Asia/Hong_Kong',
      },
      serviceContext: {
        accessModel: 'sso-session-ticket',
        launcher: 'theone-os',
        serviceKey: this.serviceKey,
      },
    };
  }

  extractSessionToken(request: AuthenticatedRequest) {
    const authorization = request.headers.authorization || '';
    if (authorization.startsWith('Bearer ')) {
      return authorization.slice('Bearer '.length).trim();
    }

    const cookies = this.parseCookies(request.headers.cookie || '');
    return String(cookies[this.serviceSessionCookieName] || '').trim();
  }

  verifySessionToken(token: string): ServiceJwtPayload {
    try {
      return this.verifyJwtHs256(token);
    } catch (error) {
      throw new UnauthorizedException(error.message || 'Invalid token');
    }
  }

  private parseCookies(raw: string) {
    if (!raw || typeof raw !== 'string') {
      return {};
    }

    return raw
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .reduce<Record<string, string>>((accumulator, part) => {
        const separator = part.indexOf('=');
        if (separator <= 0) {
          return accumulator;
        }

        const key = decodeURIComponent(part.slice(0, separator).trim());
        const value = decodeURIComponent(part.slice(separator + 1).trim());
        if (key) {
          accumulator[key] = value;
        }
        return accumulator;
      }, {});
  }

  private verifyJwtHs256(token: string): ServiceJwtPayload {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid JWT format');
    }

    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const header = JSON.parse(this.base64UrlDecode(encodedHeader));
    if (header.alg !== 'HS256') {
      throw new Error('Unsupported JWT algorithm');
    }

    const expectedSignature = crypto
      .createHmac('sha256', this.jwtSecret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');

    const actualBuffer = Buffer.from(encodedSignature);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (
      actualBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(actualBuffer, expectedBuffer)
    ) {
      throw new Error('Invalid JWT signature');
    }

    const payload = JSON.parse(
      this.base64UrlDecode(encodedPayload),
    ) as ServiceJwtPayload;

    if (
      typeof payload.exp === 'number' &&
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new Error('JWT expired');
    }

    return payload;
  }

  private base64UrlDecode(segment: string) {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const pad =
      normalized.length % 4 === 0
        ? ''
        : '='.repeat(4 - (normalized.length % 4));
    return Buffer.from(normalized + pad, 'base64').toString('utf8');
  }
}
