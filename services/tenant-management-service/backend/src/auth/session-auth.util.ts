import { UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';

export type SessionClaims = {
  sub?: string;
  email?: string;
  companyCode?: string;
  accountType?: string;
  systemRole?: string | null;
  displayRoleKey?: string | null;
  tenantRoleName?: string | null;
  roles?: string[];
  exp?: number;
  [key: string]: unknown;
};

function base64UrlDecode(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64').toString('utf8');
}

function parseSegment(segment: string): unknown {
  try {
    const decoded = base64UrlDecode(segment);
    return JSON.parse(decoded);
  } catch {
    throw new UnauthorizedException('Invalid JWT segment');
  }
}

function base64UrlEncode(b64: string): string {
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function parseCookieHeader(raw: string | undefined | null): Record<string, string> {
  if (!raw || typeof raw !== 'string') return {};
  return raw
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, part) => {
      const idx = part.indexOf('=');
      if (idx <= 0) return acc;
      const key = decodeURIComponent(part.slice(0, idx).trim());
      const value = decodeURIComponent(part.slice(idx + 1).trim());
      if (key) acc[key] = value;
      return acc;
    }, {});
}

export function extractBearerOrCookieToken(
  req: { headers?: Record<string, string | string[] | undefined> },
  cookieName: string,
): string | null {
  const rawHeader = (req?.headers?.authorization || req?.headers?.Authorization) as string | undefined;
  if (rawHeader && rawHeader.startsWith('Bearer ')) {
    return rawHeader.slice('Bearer '.length).trim();
  }
  const cookies = parseCookieHeader((req?.headers?.cookie || req?.headers?.Cookie) as string | undefined);
  const token = cookies[cookieName];
  return token ? token.trim() : null;
}

export function verifyJwtHs256(token: string, secret: string): SessionClaims {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) {
    throw new UnauthorizedException('Invalid JWT format');
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const data = `${encodedHeader}.${encodedPayload}`;
  const header = parseSegment(encodedHeader) as { alg?: string; typ?: string };
  if (!header || header.alg !== 'HS256') {
    throw new UnauthorizedException('Unsupported JWT algorithm');
  }

  const expectedSig = base64UrlEncode(
    createHmac('sha256', secret).update(data).digest('base64'),
  );

  const sigBuf = Buffer.from(encodedSignature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    throw new UnauthorizedException('Invalid JWT signature');
  }

  const payload = parseSegment(encodedPayload) as SessionClaims;
  if (!payload || typeof payload !== 'object') {
    throw new UnauthorizedException('Invalid JWT payload');
  }
  if (typeof payload.exp === 'number' && payload.exp <= Math.floor(Date.now() / 1000)) {
    throw new UnauthorizedException('JWT expired');
  }

  return payload;
}

export function buildSessionContext(payload: SessionClaims) {
  return {
    contextVersion: 1,
    user: {
      id: String(payload?.sub || ''),
      email: String(payload?.email || ''),
      companyCode: String(payload?.companyCode || '').toUpperCase(),
      accountType: String(payload?.accountType || '').toLowerCase(),
    },
    role: {
      displayRoleKey: String(payload?.displayRoleKey || payload?.systemRole || payload?.accountType || 'tenant_user'),
      tenantRoleName: payload?.tenantRoleName || null,
      permissions: Array.isArray(payload?.roles) ? payload.roles : [],
    },
    ui: {
      locale: 'zh-Hant',
      theme: 'light',
      timezone: 'Asia/Hong_Kong',
    },
    serviceContext: {},
  };
}

