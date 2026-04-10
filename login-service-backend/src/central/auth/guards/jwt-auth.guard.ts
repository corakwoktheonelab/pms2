import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../services/auth.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      const tokenType = String(payload?.typ || '').trim().toLowerCase();
      const sessionId = typeof payload?.sid === 'string' ? payload.sid.trim() : '';

      // Service session tokens use their own lifecycle and do not participate in interactive idle timeout.
      if (tokenType !== 'svc_session' && sessionId) {
        const touched = await this.authService.touchInteractiveSession(sessionId);
        if (!touched) {
          throw new UnauthorizedException('Session expired due to inactivity');
        }
      }

      request.user = payload;
      return true;
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  private extractToken(request: any): string | undefined {
    const fromHeader = this.extractTokenFromHeader(request);
    if (fromHeader) {
      return fromHeader;
    }

    return this.extractTokenFromCookie(request);
  }

  private extractTokenFromHeader(request: any): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }

  private extractTokenFromCookie(request: any): string | undefined {
    const cookieHeader = request?.headers?.cookie;
    if (!cookieHeader || typeof cookieHeader !== 'string') {
      return undefined;
    }

    const cookies = this.parseCookieHeader(cookieHeader);
    const cookieName = this.configService.get<string>('SSO_AUTH_COOKIE_NAME') || 'sso_at';
    return cookies[cookieName];
  }

  private parseCookieHeader(raw: string): Record<string, string> {
    return String(raw)
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .reduce<Record<string, string>>((acc, part) => {
        const idx = part.indexOf('=');
        if (idx <= 0) {
          return acc;
        }
        const key = decodeURIComponent(part.slice(0, idx).trim());
        const value = decodeURIComponent(part.slice(idx + 1).trim());
        if (key) {
          acc[key] = value;
        }
        return acc;
      }, {});
  }
}
