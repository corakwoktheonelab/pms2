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
  LoginDto,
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

@ApiTags('Auth')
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
  @ApiOperation({ summary: 'Authenticate user with company code, email, and password' })
  @ApiBody({
    type: LoginDto,
    examples: {
      standardLogin: {
        summary: 'Tenant admin login request',
        value: loginRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'Login result returned',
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
  @ApiOperation({ summary: 'Verify email MFA token and issue session token' })
  @ApiBody({
    type: VerifyMfaDto,
    examples: {
      verifyMfa: {
        summary: 'Verify one-time code',
        value: verifyMfaRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'MFA verification result returned',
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
  @ApiOperation({ summary: 'Resend email MFA token' })
  @ApiBody({
    type: ResendMfaDto,
    examples: {
      resendMfa: {
        summary: 'Resend MFA code',
        value: resendMfaRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'MFA resend result returned',
    schema: {
      example: resendResponseExample,
    },
  })
  async resendMfa(@Body() resendMfaDto: ResendMfaDto): Promise<ResendResponse> {
    return this.authService.resendMfa(resendMfaDto);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset link' })
  @ApiBody({
    type: ForgotPasswordDto,
    examples: {
      forgotPassword: {
        summary: 'Request reset for an existing account',
        value: forgotPasswordRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'Password reset request accepted',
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
  @ApiOperation({ summary: 'Change password for authenticated user' })
  @ApiBody({
    type: ChangePasswordDto,
    examples: {
      changePassword: {
        summary: 'Rotate current password',
        value: changePasswordRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'Password changed successfully',
    schema: {
      example: changePasswordResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT, or current password is wrong' })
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
  @ApiOperation({ summary: 'Set initial password or reset password using one-time token' })
  @ApiBody({
    type: SetPasswordByTokenDto,
    examples: {
      setPasswordByToken: {
        summary: 'Consume password setup token',
        value: setPasswordByTokenRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'Password setup completed',
    schema: {
      example: setPasswordByTokenResponseExample,
    },
  })
  async setPasswordByToken(@Body() body: SetPasswordByTokenDto) {
    return this.authService.setPasswordByToken(body.token, body.newPassword);
  }

  @Post('resend-password-setup-link')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend one-time password setup link' })
  @ApiBody({
    type: ResendPasswordSetupLinkDto,
    examples: {
      resendPasswordSetupLink: {
        summary: 'Resend setup link by existing token',
        value: resendPasswordSetupLinkRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'Password setup link resend result returned',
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
  @ApiOperation({ summary: 'Revoke current session' })
  @ApiOkResponse({
    description: 'Current session revoked',
    schema: {
      example: logoutResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  async logout(@Req() req: Request & { user?: JwtPayload }) {
    return this.authService.logout(req.user?.sid);
  }

  @Post('logout-all')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Revoke all sessions for current user' })
  @ApiOkResponse({
    description: 'All user sessions revoked',
    schema: {
      example: logoutAllResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  async logoutAll(@Req() req: Request & { user?: JwtPayload }) {
    return this.authService.logoutAll(req.user?.sub);
  }

  @Get('validate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Validate current JWT session' })
  @ApiOkResponse({
    description: 'Validated JWT payload returned',
    schema: {
      example: validateResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  validate(@Req() req: Request & { user?: JwtPayload }) {
    return {
      success: true,
      user: req.user,
    };
  }
}
