/* auth.controller.ts 
 * Controller for handling authentication-related requests.
 */
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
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
import type { Request } from 'express';

import { AuthService } from '../services/auth.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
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
import {
  AuthResponse,
  ExchangeTicketResponse,
  JwtPayload,
  LoginResponse,
  ResendResponse,
  ServiceTicketResponse,
} from '../interfaces';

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
  ticket: '<SERVICE_TICKET>',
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
  ticket: '<SERVICE_TICKET>',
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
  ticket: '<SERVICE_TICKET>',
  expiresAt: '2026-03-31T12:00:00.000Z',
};

const exchangeTicketRequestExample = {
  ticket: '<SERVICE_TICKET>',
  serviceKey: 'cra-reporting',
};

const exchangeTicketResponseExample = {
  success: true,
  token: '<SERVICE_JWT>',
  expiresAt: '2026-03-31T12:30:00.000Z',
};

@ApiTags('Auth')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private getClientIp(req: Request): string {
    return (
      (req.headers['x-forwarded-for'] as string) ||
      (req.headers['x-real-ip'] as string) ||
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
  @ApiOperation({
    summary: '登入',
    description: '使用公司代碼、帳號與密碼登入系統。若帳號啟用 MFA，回應會要求後續驗證。',
  })
  @ApiBody({
    type: LoginDto,
    description: '登入請求資料。',
    examples: {
      standardLogin: {
        summary: '租戶管理員登入範例',
        value: loginRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '成功回傳登入結果，或回傳需要 MFA 驗證的狀態。',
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
  @ApiOperation({
    summary: '驗證 MFA',
    description: '提交六位數 MFA 驗證碼，完成第二階段登入驗證。',
  })
  @ApiBody({
    type: VerifyMfaDto,
    description: 'MFA 驗證請求資料。',
    examples: {
      verifyMfa: {
        summary: '驗證一次性驗證碼',
        value: verifyMfaRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '成功回傳 MFA 驗證結果與登入資訊。',
    schema: {
      example: verifyMfaResponseExample,
    },
  })
  async verifyMfa(
    @Body() verifyMfaDto: VerifyMfaDto,
    @Req() req: Request,
  ): Promise<AuthResponse> {
    const ipAddress = this.getClientIp(req);
    const userAgent = this.getUserAgent(req);
    return this.authService.verifyMfa(verifyMfaDto, ipAddress, userAgent);
  }

  @Post('resend-mfa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '重新寄送 MFA 驗證碼',
    description: '重新寄送多因素驗證碼到使用者信箱。',
  })
  @ApiBody({
    type: ResendMfaDto,
    description: '重新寄送 MFA 驗證碼所需資料。',
    examples: {
      resendMfa: {
        summary: '重新寄送 MFA 驗證碼',
        value: resendMfaRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '已重新寄送 MFA 驗證碼。',
    schema: {
      example: resendResponseExample,
    },
  })
  async resendMfa(@Body() resendMfaDto: ResendMfaDto): Promise<ResendResponse> {
    return this.authService.resendMfa(resendMfaDto);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '忘記密碼',
    description: '送出忘記密碼請求，系統會寄送重設密碼通知給指定信箱。',
  })
  @ApiBody({
    type: ForgotPasswordDto,
    description: '忘記密碼請求資料。',
    examples: {
      forgotPassword: {
        summary: '針對既有帳號申請重設密碼',
        value: forgotPasswordRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '忘記密碼流程已啟動。',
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
  @ApiOperation({
    summary: '變更密碼',
    description: '登入後使用目前密碼與新密碼進行密碼變更。',
  })
  @ApiBody({
    type: ChangePasswordDto,
    description: '變更密碼請求資料。',
    examples: {
      changePassword: {
        summary: '變更目前密碼',
        value: changePasswordRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '密碼已成功更新。',
    schema: {
      example: changePasswordResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期、未提供，或目前密碼錯誤。' })
  async changePassword(
    @Req() req: Request & { user?: JwtPayload },
    @Body() body: ChangePasswordDto,
  ) {
    return this.authService.changePassword(
      req.user?.sub,
      body.currentPassword,
      body.newPassword,
      body.email,
      body.companyCode,
    );
  }

  @Post('set-password-by-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '使用 Token 設定密碼',
    description: '透過密碼設定或重設連結中的 token，設定新的登入密碼。',
  })
  @ApiBody({
    type: SetPasswordByTokenDto,
    description: '設定密碼請求資料。',
    examples: {
      setPasswordByToken: {
        summary: '使用一次性 token 設定密碼',
        value: setPasswordByTokenRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '密碼已成功設定。',
    schema: {
      example: setPasswordByTokenResponseExample,
    },
  })
  async setPasswordByToken(@Body() body: SetPasswordByTokenDto) {
    return this.authService.setPasswordByToken(body.token, body.newPassword);
  }

  @Post('resend-password-setup-link')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '重新寄送密碼設定連結',
    description: '依據既有 token 重新寄送密碼設定連結給使用者。',
  })
  @ApiBody({
    type: ResendPasswordSetupLinkDto,
    description: '重新寄送密碼設定連結請求資料。',
    examples: {
      resendPasswordSetupLink: {
        summary: '重新寄送密碼設定連結',
        value: resendPasswordSetupLinkRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '密碼設定連結已重新寄送。',
    schema: {
      example: resendResponseExample,
    },
  })
  async resendPasswordSetupLink(@Body() body: ResendPasswordSetupLinkDto) {
    return this.authService.resendPasswordSetupLink(body.token);
  }

  @Post('issue-ticket')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '簽發服務票證',
    description: '用目前已驗證的中央登入工作階段簽發一次性服務票證，供微服務後續兌換服務工作階段。',
  })
  @ApiBody({
    type: IssueTicketDto,
    description: '簽發服務票證請求資料。',
    examples: {
      issueTicket: {
        summary: '簽發 CRA Reporting 的服務票證',
        value: issueTicketRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '已成功簽發一次性服務票證。',
    schema: {
      example: issueTicketResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  issueTicket(
    @Req() req: Request & { user?: JwtPayload },
    @Body() body: IssueTicketDto,
  ): Promise<ServiceTicketResponse> {
    return this.authService.issueTicket(req.user, body.serviceKey);
  }

  @Post('exchange-ticket')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '兌換服務票證',
    description: '使用一次性服務票證與服務鍵，兌換成服務專用工作階段 JWT。',
  })
  @ApiBody({
    type: ExchangeTicketDto,
    description: '服務票證兌換請求資料。',
    examples: {
      exchangeTicket: {
        summary: '將 CRA Reporting 票證兌換成服務工作階段',
        value: exchangeTicketRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: '已成功兌換服務票證。',
    schema: {
      example: exchangeTicketResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: '服務票證無效、已過期、已使用，或服務鍵不相符。' })
  exchangeTicket(@Body() body: ExchangeTicketDto): Promise<ExchangeTicketResponse> {
    return this.authService.exchangeTicket(body.ticket, body.serviceKey);
  }

  @Post('exchange-bridge')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '兌換 SSO 橋接票證',
    description: '使用 SSO 橋接 ID（從 Redis 存儲）兌換服務專用工作階段 JWT。用於支持不依賴 iframe postMessage 的多服務 SSO。',
  })
  @ApiBody({
    type: ExchangeTicketDto,
    description: '服務票證兌換請求資料（此處使用 ticket 字段作為 bridgeId）。',
  })
  @ApiOkResponse({
    description: '已成功兌換 SSO 橋接票證。',
    schema: {
      example: exchangeTicketResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: '橋接 ID 無效、已過期、已使用，或服務鍵不相符。' })
  exchangeBridge(@Body() body: ExchangeTicketDto): Promise<ExchangeTicketResponse> {
    // Use ticket field as bridgeId to reuse DTO
    return this.authService.exchangeBridge(body.ticket, body.serviceKey);
  }

  @Post('bridge-store')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '存儲 SSO 橋接資料',
    description: '由 dashboard 調用，存儲 SSO 橋接資料到 Redis，供 CRA 服務後續兌換使用。',
  })
  @ApiBody({
    schema: {
      example: {
        bridgeId: 'uuid-string',
        data: {
          userId: 'user-id',
          sid: 'session-id',
          email: 'user@example.com',
          companyCode: 'COMPANY',
          accountType: 'tenant_admin',
          tenantId: 'tenant-id',
          targetService: 'consultancy-portal',
        },
        ttl: 60,
      },
    },
  })
  @ApiOkResponse({
    description: '橋接資料已成功存儲。',
  })
  async bridgeStore(
    @Body() body: any,
  ) {
    return this.authService.storeSsoBridge(
      body?.bridgeId,
      body?.data,
      body?.ttl || 60,
    );
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '登出目前工作階段',
    description: '使目前登入工作階段失效。',
  })
  @ApiOkResponse({
    description: '目前工作階段已登出。',
    schema: {
      example: logoutResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  async logout(@Req() req: Request & { user?: JwtPayload }) {
    return this.authService.logout(req.user?.sid);
  }

  @Post('logout-all')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '登出所有工作階段',
    description: '使目前使用者的所有登入工作階段全部失效。',
  })
  @ApiOkResponse({
    description: '所有工作階段已登出。',
    schema: {
      example: logoutAllResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  async logoutAll(@Req() req: Request & { user?: JwtPayload }) {
    return this.authService.logoutAll(req.user?.sub);
  }

  @Get('validate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: '驗證 JWT',
    description: '驗證目前 JWT 是否有效，並回傳解析後的使用者資訊。',
  })
  @ApiOkResponse({
    description: 'JWT 有效，回傳使用者資訊。',
    schema: {
      example: validateResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'JWT 無效、過期或未提供。' })
  validate(@Req() req: Request & { user?: JwtPayload }) {
    return {
      success: true,
      user: req.user,
    };
  }

 

 
}
