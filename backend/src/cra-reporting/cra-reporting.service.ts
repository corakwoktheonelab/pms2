import {
  BadGatewayException,
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import axios from 'axios';
import crypto from 'node:crypto';
import type { Response } from 'express';
import type {
  AuthenticatedRequest,
  ServiceJwtPayload,
} from './interfaces/service-session.interface';

@Injectable()
export class CraReportingService {
  private readonly jwtSecret = String(process.env.JWT_SECRET || '').trim();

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

  private readonly serviceSessionIssuer = String(
    process.env.SERVICE_SESSION_ISSUER || `${this.serviceKey}-backend`,
  )
    .trim()
    .toLowerCase();

  private readonly serviceSessionCookieMaxAgeSeconds = Number(
    process.env.SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS || 8 * 60 * 60,
  );

  private readonly serviceSessionCookieSameSite = (() => {
    const value = String(
      process.env.SERVICE_SESSION_COOKIE_SAMESITE || 'none',
    )
      .trim()
      .toLowerCase();
    if (value === 'strict' || value === 'lax' || value === 'none') {
      return value;
    }
    return 'none' as const;
  })();

  private readonly serviceSessionCookieSecure =
    String(process.env.SERVICE_SESSION_COOKIE_SECURE || '').toLowerCase() ===
      'true' || this.serviceSessionCookieSameSite === 'none';

  getHealth() {
    return {
      status: 'ok',
      service: 'cra-reporting-backend',
      persistence: 'delegated-to-data-service',
    };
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

      const upstreamSession = this.verifyUpstreamSessionToken(sessionToken);
      const localSessionToken = this.issueServiceSessionToken(upstreamSession);

      response.cookie(this.serviceSessionCookieName, localSessionToken, {
        httpOnly: true,
        secure: this.serviceSessionCookieSecure,
        sameSite: this.serviceSessionCookieSameSite,
        path: '/',
        maxAge:
          Math.max(60, this.serviceSessionCookieMaxAgeSeconds) * 1000,
      });

      return {
        success: true,
        context:
          upstreamResponse.data?.context ||
          this.buildSessionContext(upstreamSession),
      };
    } catch (error) {
      const statusCode = error.response?.status || 502;
      const message =
        error.response?.data?.message || error.message || 'Ticket exchange failed';

      throw new HttpException({
        success: false,
        message,
        statusCode,
      }, statusCode);
    }
  }

  clearServiceSession(response: Response) {
    response.cookie(this.serviceSessionCookieName, '', {
      httpOnly: true,
      secure: this.serviceSessionCookieSecure,
      sameSite: this.serviceSessionCookieSameSite,
      path: '/',
      maxAge: 0,
    });

    return {
      success: true,
    };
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
    const cookies = this.parseCookies(request.headers.cookie || '');
    return String(cookies[this.serviceSessionCookieName] || '').trim();
  }

  verifySessionToken(token: string): ServiceJwtPayload {
    try {
      const payload = this.verifyJwtHs256(token);
      this.assertJwtClaims(payload, {
        expectedAudience: this.serviceKey,
        expectedIssuer: this.serviceSessionIssuer,
        expectedServiceKey: this.serviceKey,
        expectedType: 'cra_service_session',
        requireSubject: true,
      });
      return payload;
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

    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
      throw new Error('JWT missing exp claim');
    }

    if (payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new Error('JWT expired');
    }

    return payload;
  }

  private verifyUpstreamSessionToken(token: string) {
    const payload = this.verifyJwtHs256(token);
    this.assertJwtClaims(payload, {
      expectedAudience: this.serviceKey,
      expectedType: 'svc_session',
      requireSubject: true,
    });
    return payload;
  }

  private issueServiceSessionToken(payload: ServiceJwtPayload) {
    const now = Math.floor(Date.now() / 1000);
    const maxLifetimeSeconds = Math.max(60, this.serviceSessionCookieMaxAgeSeconds);
    const upstreamExp =
      typeof payload.exp === 'number' && Number.isFinite(payload.exp)
        ? payload.exp
        : now + maxLifetimeSeconds;
    const exp = Math.min(upstreamExp, now + maxLifetimeSeconds);

    return this.signJwtHs256({
      typ: 'cra_service_session',
      iss: this.serviceSessionIssuer,
      aud: this.serviceKey,
      iat: now,
      nbf: now,
      exp,
      jti: crypto.randomUUID(),
      serviceKey: this.serviceKey,
      sub: String(payload.sub || ''),
      email: String(payload.email || ''),
      companyCode: String(payload.companyCode || ''),
      accountType: String(payload.accountType || ''),
      displayRoleKey: String(payload.displayRoleKey || ''),
      systemRole: String(payload.systemRole || ''),
      tenantRoleName:
        payload.tenantRoleName == null ? null : String(payload.tenantRoleName),
      roles: Array.isArray(payload.roles)
        ? payload.roles.map((item) => String(item))
        : [],
    });
  }

  private signJwtHs256(payload: ServiceJwtPayload) {
    const encodedHeader = this.base64UrlEncode(
      JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
    );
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

  private assertJwtClaims(
    payload: ServiceJwtPayload,
    options: {
      expectedAudience?: string;
      expectedIssuer?: string;
      expectedServiceKey?: string;
      expectedType?: string;
      requireSubject?: boolean;
    },
  ) {
    if (options.expectedType && payload.typ !== options.expectedType) {
      throw new Error('JWT has an unexpected typ claim');
    }

    if (
      options.expectedIssuer &&
      String(payload.iss || '').trim().toLowerCase() !==
        options.expectedIssuer.toLowerCase()
    ) {
      throw new Error('JWT has an unexpected iss claim');
    }

    if (
      options.expectedAudience &&
      !this.hasAudience(payload.aud, options.expectedAudience)
    ) {
      throw new Error('JWT has an unexpected aud claim');
    }

    if (
      options.expectedServiceKey &&
      String(payload.serviceKey || '').trim().toLowerCase() !==
        options.expectedServiceKey.toLowerCase()
    ) {
      throw new Error('JWT has an unexpected serviceKey claim');
    }

    if (options.requireSubject && !String(payload.sub || '').trim()) {
      throw new Error('JWT missing sub claim');
    }
  }

  private hasAudience(audience: ServiceJwtPayload['aud'], expected: string) {
    const normalizedExpected = expected.trim().toLowerCase();
    if (Array.isArray(audience)) {
      return audience.some(
        (value) =>
          String(value || '').trim().toLowerCase() === normalizedExpected,
      );
    }

    return String(audience || '').trim().toLowerCase() === normalizedExpected;
  }

  private base64UrlEncode(value: string) {
    return Buffer.from(value, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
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
