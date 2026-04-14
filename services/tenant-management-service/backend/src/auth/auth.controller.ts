import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { Response } from 'express';

import {
  buildSessionContext,
  extractBearerOrCookieToken,
  verifyJwtHs256,
} from './session-auth.util';

type ExchangeTicketRequest = {
  ticket?: string;
};

@Controller('api')
export class AuthController {
  private readonly jwtSecret = process.env.JWT_SECRET || 'replace_with_strong_secret';
  private readonly ssoBackendBaseUrl = (
    process.env.SSO_BACKEND_BASE_URL ||
    process.env.CENTRAL_CONTROL_BASE_URL ||
    'http://login-service-backend:39999'
  ).replace(/\/$/, '');
  private readonly serviceKey = String(process.env.SERVICE_KEY || 'tenant-management').trim().toLowerCase();
  private readonly cookieName = String(process.env.SERVICE_SESSION_COOKIE_NAME || 'svc_sid_tenant_mgmt').trim();
  private readonly cookieMaxAgeSeconds = Number(process.env.SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS || 8 * 60 * 60);
  private readonly cookieSecure = String(process.env.SERVICE_SESSION_COOKIE_SECURE || 'false').toLowerCase() === 'true';

  @Get('session/context')
  sessionContext(@Req() req: any) {
    const claims = this.extractClaimsOrThrow(req);
    return {
      success: true,
      data: buildSessionContext(claims),
    };
  }

  @Post('auth/exchange')
  async exchangeTicket(
    @Body() body: ExchangeTicketRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const ticket = String(body?.ticket || '').trim();
    if (!ticket) {
      throw new HttpException({ success: false, message: 'ticket is required' }, HttpStatus.BAD_REQUEST);
    }

    const upstream = await fetch(`${this.ssoBackendBaseUrl}/api/auth/exchange-ticket`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ticket,
        serviceKey: this.serviceKey,
      }),
    }).catch((error) => {
      throw new HttpException(
        { success: false, message: `Failed to reach SSO exchange endpoint: ${error}` },
        HttpStatus.BAD_GATEWAY,
      );
    });

    const text = await upstream.text();
    let payload: any = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = { message: text };
    }

    if (!upstream.ok) {
      throw new HttpException(
        payload && typeof payload === 'object'
          ? payload
          : { success: false, message: 'Ticket exchange failed' },
        upstream.status,
      );
    }

    const sessionToken = String(payload?.sessionToken || '').trim();
    if (!sessionToken) {
      throw new HttpException({ success: false, message: 'Missing sessionToken from SSO' }, HttpStatus.BAD_GATEWAY);
    }

    res.cookie(this.cookieName, sessionToken, {
      httpOnly: true,
      secure: this.cookieSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: Math.max(60, this.cookieMaxAgeSeconds) * 1000,
    });

    return {
      success: true,
      context: payload?.context || null,
    };
  }

  private extractClaimsOrThrow(req: any) {
    const token = extractBearerOrCookieToken(req, this.cookieName);
    if (!token) {
      throw new UnauthorizedException('Authorization header or service session cookie is required');
    }
    return verifyJwtHs256(token, this.jwtSecret);
  }
}
