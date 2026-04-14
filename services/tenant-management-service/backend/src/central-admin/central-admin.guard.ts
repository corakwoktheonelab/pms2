import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import {
  extractBearerOrCookieToken,
  verifyJwtHs256,
} from '../auth/session-auth.util';

@Injectable()
export class CentralAdminGuard implements CanActivate {
  private readonly cookieName = String(process.env.SERVICE_SESSION_COOKIE_NAME || 'svc_sid_tenant_mgmt').trim();

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const token = extractBearerOrCookieToken(req, this.cookieName);
    if (!token) {
      throw new UnauthorizedException('Authorization header or service session cookie is required');
    }

    const payload = this.verifyHs256Token(token, this.resolveJwtSecret());

    if (String(payload.companyCode || '').toUpperCase() !== 'ADMIN') {
      throw new ForbiddenException('ADMIN companyCode is required');
    }
    if (String(payload.accountType || '').toLowerCase() !== 'central_admin') {
      throw new ForbiddenException('central_admin accountType is required');
    }

    req.headers.authorization = `Bearer ${token}`;
    req.user = payload;
    return true;
  }

  private resolveJwtSecret(): string {
    return process.env.JWT_SECRET || 'replace_with_strong_secret';
  }

  private verifyHs256Token(token: string, secret: string) {
    return verifyJwtHs256(token, secret);
  }
}
