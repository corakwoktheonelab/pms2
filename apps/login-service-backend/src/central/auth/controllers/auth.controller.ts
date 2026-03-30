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
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
// Change from: import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AuthService } from '../services/auth.service';
import {
  ChangePasswordDto,
  ExchangeTicketDto,
  LoginDto,
  IssueTicketDto,
  VerifyMfaDto,
  ResendMfaDto,
  ForgotPasswordDto,
  ResendPasswordSetupLinkDto,
  SetPasswordByTokenDto,
} from '../dto';
import { JwtPayload, LoginResponse, AuthResponse, ResendResponse } from '../interfaces';
import { Request } from 'express';

const loginRequestExample = {
  companyCode: 'GDC',
  account: 'tenant.admin@gdc.example',
  password: 'TempPass#2026',
};

const loginResponseExample = {
  success: true,
  mfaRequired: false,
  passwordChangeRequired: false,
  token: '<JWT_TOKEN>',
  redirectUrl: '/dashboard',
  user: {
    id: 'login-001',
    email: 'tenant.admin@gdc.example',
    role: 'tenant_admin',
    companyCode: 'GDC',
    tenantId: 'tenant-registry-id-001',
  },
};

const verifyMfaRequestExample = {
  companyCode: 'GDC',
  email: 'tenant.admin@gdc.example',
  token: '123456',
};

const verifyMfaResponseExample = {
  success: true,
  token: '<JWT_TOKEN>',
  redirectUrl: '/dashboard',
  passwordChangeRequired: false,
  user: {
    id: 'login-001',
    email: 'tenant.admin@gdc.example',
    role: 'tenant_admin',
    companyCode: 'GDC',
    tenantId: 'tenant-registry-id-001',
  },
};

const resendMfaRequestExample = {
  companyCode: 'GDC',
  email: 'tenant.admin@gdc.example',
};

const resendResponseExample = {
  success: true,
  message: 'Verification code sent',
  maskedEmail: 't***@gdc.example',
  expiresAt: '2026-03-25T11:20:00.000Z',
};

const forgotPasswordRequestExample = {
  companyCode: 'GDC',
  email: 'tenant.admin@gdc.example',
};

const forgotPasswordResponseExample = {
  success: true,
  message: 'If the account exists and is eligible, a password reset link has been sent.',
};

const changePasswordRequestExample = {
  email: 'tenant.admin@gdc.example',
  companyCode: 'GDC',
  currentPassword: 'TempPass#2026',
  newPassword: 'BetterPass#2026',
};

const changePasswordResponseExample = {
  success: true,
  message: 'Password changed successfully',
};

const setPasswordByTokenRequestExample = {
  token: '<PASSWORD_SETUP_TOKEN>',
  newPassword: 'BetterPass#2026',
};

const setPasswordByTokenResponseExample = {
  success: true,
  message: 'Password set successfully. Please sign in.',
  loginUrl: '/auth/login',
};

const resendPasswordSetupLinkRequestExample = {
  token: '<PASSWORD_SETUP_TOKEN>',
};

const logoutResponseExample = {
  success: true,
};

const logoutAllResponseExample = {
  success: true,
  revokedSessions: 2,
};

const validateResponseExample = {
  success: true,
  user: {
    sub: 'login-001',
    email: 'tenant.admin@gdc.example',
    companyCode: 'GDC',
    accountType: 'tenant_admin',
    sid: 'session-001',
    tenantId: 'tenant-registry-id-001',
  },
};

const issueTicketRequestExample = {
  serviceKey: 'cra-reporting',
};

const issueTicketResponseExample = {
  success: true,
  ticket: '7d0eb9af-992b-4a98-b22d-c2bc04baef7d',
  serviceKey: 'cra-reporting',
  expiresInSeconds: 300,
};

const exchangeTicketRequestExample = {
  ticket: '7d0eb9af-992b-4a98-b22d-c2bc04baef7d',
  serviceKey: 'cra-reporting',
};

const exchangeTicketResponseExample = {
  success: true,
  sessionToken: '<SERVICE_SESSION_JWT>',
  expiresInSeconds: 28800,
  context: {
    contextVersion: 1,
    user: {
      id: 'login-001',
      email: 'tenant.admin@gdc.example',
      companyCode: 'GDC',
      accountType: 'tenant_admin',
    },
    role: {
      displayRoleKey: 'tenant_admin',
      tenantRoleName: null,
      permissions: ['tenant_user', 'user'],
    },
    ui: {
      locale: 'zh-Hant',
      theme: 'light',
      timezone: 'Asia/Taipei',
    },
    serviceContext: {
      launcher: 'theone-os',
      serviceKey: 'cra-reporting',
      sourceSessionId: 'session-001',
    },
  },
};

@ApiTags('身份驗證')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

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
  @ApiOperation({ summary: '使用公司代碼、帳號與密碼登入' })
  @ApiBody({
    type: LoginDto,
    examples: {
      standardLogin: {
        summary: '租戶管理員登入請求',
        value: loginRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '回傳登入結果',
    schema: {
      example: loginResponseExample,
    },
  })
  async login(@Body() loginDto: LoginDto, @Req() req: Request): Promise<LoginResponse> {
    const ipAddress = this.getClientIp(req);
    const userAgent = this.getUserAgent(req);
    return this.authService.login(loginDto, ipAddress, userAgent);
  }

  @Post('verify-mfa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '驗證電子郵件 MFA 驗證碼並發出工作階段權杖' })
  @ApiBody({
    type: VerifyMfaDto,
    examples: {
      verifyMfa: {
        summary: '驗證一次性驗證碼',
        value: verifyMfaRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '回傳 MFA 驗證結果',
    schema: {
      example: verifyMfaResponseExample,
    },
  })
  async verifyMfa(@Body() verifyMfaDto: VerifyMfaDto, @Req() req: Request): Promise<AuthResponse> {
    const ipAddress = this.getClientIp(req);
    const userAgent = this.getUserAgent(req);
    return this.authService.verifyMfa(verifyMfaDto, ipAddress, userAgent);
  }

  @Post('resend-mfa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '重新寄送電子郵件 MFA 驗證碼' })
  @ApiBody({
    type: ResendMfaDto,
    examples: {
      resendMfa: {
        summary: '重新寄送 MFA 驗證碼',
        value: resendMfaRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '回傳重寄 MFA 結果',
    schema: {
      example: resendResponseExample,
    },
  })
  async resendMfa(@Body() resendMfaDto: ResendMfaDto): Promise<ResendResponse> {
    return this.authService.resendMfa(resendMfaDto);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '申請密碼重設連結' })
  @ApiBody({
    type: ForgotPasswordDto,
    examples: {
      forgotPassword: {
        summary: '為既有帳號申請重設',
        value: forgotPasswordRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '已接受密碼重設申請',
    schema: {
      example: forgotPasswordResponseExample,
    },
  })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: '已登入使用者變更密碼' })
  @ApiBody({
    type: ChangePasswordDto,
    examples: {
      changePassword: {
        summary: '變更目前密碼',
        value: changePasswordRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '密碼已成功變更',
    schema: {
      example: changePasswordResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 無效，或目前密碼錯誤' })
  async changePassword(
    @Req() req,
    @Body() body: ChangePasswordDto,
  ) {
    return this.authService.changePassword(
      req.user?.sub,
      body?.currentPassword,
      body?.newPassword,
      body?.email,
      body?.companyCode,
    );
  }

  @Post('set-password-by-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '使用一次性權杖設定初始密碼或重設密碼' })
  @ApiBody({
    type: SetPasswordByTokenDto,
    examples: {
      setPasswordByToken: {
        summary: '使用密碼設定權杖',
        value: setPasswordByTokenRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '密碼設定完成',
    schema: {
      example: setPasswordByTokenResponseExample,
    },
  })
  async setPasswordByToken(@Body() body: SetPasswordByTokenDto) {
    return this.authService.setPasswordByToken(body.token, body.newPassword);
  }

  @Post('resend-password-setup-link')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '重新寄送一次性密碼設定連結' })
  @ApiBody({
    type: ResendPasswordSetupLinkDto,
    examples: {
      resendPasswordSetupLink: {
        summary: '以既有權杖重寄設定連結',
        value: resendPasswordSetupLinkRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '回傳重寄密碼設定連結結果',
    schema: {
      example: resendResponseExample,
    },
  })
  async resendPasswordSetupLink(@Body() body: ResendPasswordSetupLinkDto) {
    return this.authService.resendPasswordSetupLink(body.token);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: '撤銷目前工作階段' })
  @ApiOkResponse({
    description: '目前工作階段已撤銷',
    schema: {
      example: logoutResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 缺失或無效' })
  async logout(@Req() req: Request & { user?: JwtPayload }) {
    return this.authService.logout(req.user?.sid);
  }

  @Post('logout-all')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: '撤銷目前使用者的所有工作階段' })
  @ApiOkResponse({
    description: '已撤銷所有工作階段',
    schema: {
      example: logoutAllResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 缺失或無效' })
  async logoutAll(@Req() req: Request & { user?: JwtPayload }) {
    return this.authService.logoutAll(req.user?.sub);
  }

  @Get('validate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: '驗證目前 JWT 工作階段' })
  @ApiOkResponse({
    description: '回傳已驗證的 JWT payload',
    schema: {
      example: validateResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 缺失或無效' })
  validate(@Req() req: Request & { user?: JwtPayload }) {
    return {
      success: true,
      user: req.user,
    };
  }

  @Post('issue-ticket')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: '為微服務視窗簽發一次性 SSO 服務票證' })
  @ApiBody({
    type: IssueTicketDto,
    examples: {
      issueTicket: {
        summary: '簽發 CRA Reporting 服務票證',
        value: issueTicketRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '回傳一次性服務票證',
    schema: {
      example: issueTicketResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 缺失或無效' })
  issueTicket(
    @Req() req: Request & { user?: JwtPayload },
    @Body() body: IssueTicketDto,
  ) {
    return this.authService.issueServiceTicket(req.user, body?.serviceKey);
  }

  @Post('exchange-ticket')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '兌換一次性服務票證並建立微服務工作階段' })
  @ApiBody({
    type: ExchangeTicketDto,
    examples: {
      exchangeTicket: {
        summary: '兌換 CRA Reporting 服務票證',
        value: exchangeTicketRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '回傳微服務工作階段權杖',
    schema: {
      example: exchangeTicketResponseExample,
    },
  })
  exchangeTicket(@Body() body: ExchangeTicketDto) {
    return this.authService.exchangeServiceTicket(body.ticket, body.serviceKey);
  }
}
