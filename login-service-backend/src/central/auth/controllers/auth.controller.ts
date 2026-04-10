// auth.controller.ts
/*  Auth Controller
  - Manages authentication-related endpoints such as login, MFA verification, and token validation.
*/
import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Req,
  Get,
  UseGuards,
  Res,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiOkResponse,
  ApiBearerAuth,
  ApiBody,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AuthService } from '../services/auth.service';
import { LoginDto, VerifyMfaDto, ResendMfaDto } from '../dto';
import { LoginResponse, AuthResponse, ResendResponse } from '../interfaces';
import { Request, Response } from 'express';
import { JwtService } from '@nestjs/jwt';

type SessionTicketRequest = {
  serviceKey?: string;
};

type ExchangeTicketRequest = {
  ticket?: string;
  serviceKey?: string;
};

@ApiTags('認證')
@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
  ) {}

  private parseCookieHeader(raw: string | undefined): Record<string, string> {
    if (!raw) return {};

    return String(raw)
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

  private resolveToken(req: Request): string | null {
    const header = req.headers.authorization;
    if (header) {
      const [type, token] = header.split(' ');
      if (type === 'Bearer' && token) {
        return token;
      }
    }

    const cookieName = process.env.SSO_AUTH_COOKIE_NAME || 'sso_at';
    const cookies = this.parseCookieHeader(req.headers.cookie);
    return cookies[cookieName] || null;
  }

  private getClientIp(req: Request): string {
    return (
      req.headers['x-forwarded-for'] as string ||
      req.headers['x-real-ip'] as string ||
      req.socket.remoteAddress ||
      req.ip ||
      'unknown'
    );
  }

  private getUserAgent(req: Request): string {
    return req.headers['user-agent'] || 'unknown';
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '使用者登入', description: '使用公司代碼、帳號及密碼進行登入驗證。若啟用 MFA，將回傳需進行二階段驗證的提示。' })
  @ApiBody({ type: LoginDto, description: '登入資料' })
  @ApiOkResponse({ description: '登入成功或需要 MFA 驗證' })
  @ApiUnauthorizedResponse({ description: '帳號或密碼錯誤' })
  async login(@Body() loginDto: LoginDto, @Req() req: Request): Promise<LoginResponse> {
    const ipAddress = this.getClientIp(req);
    const userAgent = this.getUserAgent(req);
    return this.authService.login(loginDto, ipAddress, userAgent);
  }

  @Post('verify-mfa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '驗證 MFA 驗證碼', description: '驗證使用者輸入的六位數 MFA 驗證碼。驗證成功後回傳 JWT 權杖及使用者資訊。' })
  @ApiBody({ type: VerifyMfaDto, description: 'MFA 驗證資料' })
  @ApiOkResponse({ description: 'MFA 驗證成功，回傳權杖與使用者資訊' })
  @ApiUnauthorizedResponse({ description: 'MFA 驗證碼錯誤或已過期' })
  async verifyMfa(@Body() verifyMfaDto: VerifyMfaDto, @Req() req: Request): Promise<AuthResponse> {
    const ipAddress = this.getClientIp(req);
    const userAgent = this.getUserAgent(req);
    return this.authService.verifyMfa(verifyMfaDto, ipAddress, userAgent);
  }

  @Post('resend-mfa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '重新發送 MFA 驗證碼', description: '重新發送 MFA 驗證碼至使用者的電子郵件。' })
  @ApiBody({ type: ResendMfaDto, description: '重寄 MFA 驗證碼資料' })
  @ApiOkResponse({ description: '驗證碼已成功重新發送' })
  async resendMfa(@Body() resendMfaDto: ResendMfaDto): Promise<ResendResponse> {
    return this.authService.resendMfa(resendMfaDto);
  }

  @Get('validate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: '驗證權杖', description: '驗證目前的 JWT 權杖是否有效，並回傳使用者資訊。' })
  @ApiOkResponse({ description: '權杖有效，回傳使用者資訊' })
  @ApiUnauthorizedResponse({ description: '權杖無效或已過期' })
  validate(@Req() req) {
    return {
      success: true,
      user: req.user,
    };
  }

  @Get('session-context')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '取得登入 Session Context',
    description: '回傳標準化的使用者/角色/UI context，供 OS 與微服務前端使用。',
  })
  sessionContext(@Req() req) {
    return {
      success: true,
      data: this.authService.getSessionContextFromUser(req.user),
    };
  }

  @Post('session-ticket')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '簽發一次性 service bootstrap ticket',
    description: 'OS 在開啟微服務 iframe 前呼叫，ticket 單次有效且短時效。',
  })
  async issueSessionTicket(@Req() req, @Body() body: SessionTicketRequest) {
    const serviceKey = String(body?.serviceKey || '').trim();
    const result = await this.authService.issueSessionTicket(req.user, serviceKey);
    return {
      success: true,
      ...result,
    };
  }

  @Post('exchange-ticket')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '交換 bootstrap ticket 為 service session',
    description: '微服務後端使用此端點將 ticket 交換成 service session token 與 context。',
  })
  async exchangeSessionTicket(@Body() body: ExchangeTicketRequest) {
    const ticket = String(body?.ticket || '').trim();
    const serviceKey = String(body?.serviceKey || '').trim();
    const result = await this.authService.exchangeSessionTicket(ticket, serviceKey);
    return {
      success: true,
      ...result,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '登出',
    description: '清除 SSO session cookie。',
  })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = this.resolveToken(req);
    if (token) {
      try {
        const payload = this.jwtService.verify(token, {
          secret: process.env.JWT_SECRET,
        }) as Record<string, any>;
        const sessionId = typeof payload?.sid === 'string' ? payload.sid.trim() : '';
        if (sessionId) {
          await this.authService.revokeInteractiveSession(sessionId);
        }
      } catch {
        // Ignore token parsing failures during logout.
      }
    }

    const cookieName = process.env.SSO_AUTH_COOKIE_NAME || 'sso_at';
    const secure = process.env.AUTH_COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production';
    res.cookie(cookieName, '', {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return { success: true };
  }
}
