import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';

type JwtPayload = {
  sub?: string;
  email?: string;
  companyCode?: string;
  accountType?: string;
  exp?: number;
  [key: string]: unknown;
};

@Injectable()
export class TenantAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const rawHeader = req.headers.authorization || req.headers.Authorization;
    const headerCompanyCode = String(req.headers['x-company-code'] || '')
      .trim()
      .toUpperCase();

    if (!headerCompanyCode) {
      throw new BadRequestException('x-company-code header is required');
    }
    if (!rawHeader || typeof rawHeader !== 'string' || !rawHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authorization header is required');
    }

    const token = rawHeader.slice('Bearer '.length).trim();
    const payload = this.verifyHs256Token(token, this.resolveJwtSecret());
    const tokenCompanyCode = String(payload.companyCode || '')
      .trim()
      .toUpperCase();

    if (!tokenCompanyCode || tokenCompanyCode === 'ADMIN') {
      throw new ForbiddenException('Tenant companyCode is required');
    }
    if (tokenCompanyCode !== headerCompanyCode) {
      throw new ForbiddenException('x-company-code does not match JWT companyCode');
    }
    if (String(payload.accountType || '').toLowerCase() !== 'tenant_admin') {
      throw new ForbiddenException('tenant_admin accountType is required');
    }

    req.user = payload;
    return true;
  }

  private resolveJwtSecret(): string {
    return process.env.JWT_SECRET || 'replace_with_strong_secret';
  }

  private verifyHs256Token(token: string, secret: string): JwtPayload {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('Invalid JWT format');
    }

    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const data = `${encodedHeader}.${encodedPayload}`;
    const header = this.parseSegment(encodedHeader) as { alg?: string; typ?: string };
    if (!header || header.alg !== 'HS256') {
      throw new UnauthorizedException('Unsupported JWT algorithm');
    }

    const expectedSig = this.base64UrlEncode(
      createHmac('sha256', secret).update(data).digest('base64'),
    );

    const sigBuf = Buffer.from(encodedSignature);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
      throw new UnauthorizedException('Invalid JWT signature');
    }

    const payload = this.parseSegment(encodedPayload) as JwtPayload;
    if (!payload || typeof payload !== 'object') {
      throw new UnauthorizedException('Invalid JWT payload');
    }
    if (typeof payload.exp === 'number' && payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('JWT expired');
    }

    return payload;
  }

  private parseSegment(segment: string): unknown {
    try {
      const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
      const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
      const decoded = Buffer.from(normalized + pad, 'base64').toString('utf8');
      return JSON.parse(decoded);
    } catch {
      throw new UnauthorizedException('Invalid JWT segment');
    }
  }

  private base64UrlEncode(b64: string): string {
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
}
