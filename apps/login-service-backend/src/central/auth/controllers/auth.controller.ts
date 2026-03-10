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
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
// Change from: import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AuthService } from '../services/auth.service';
import {
  LoginDto,
  VerifyMfaDto,
  ResendMfaDto,
  ForgotPasswordDto,
  ResendPasswordSetupLinkDto,
  SetPasswordByTokenDto,
} from '../dto';
import { JwtPayload, LoginResponse, AuthResponse, ResendResponse } from '../interfaces';
import { Request } from 'express';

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
  async login(@Body() loginDto: LoginDto, @Req() req: Request): Promise<LoginResponse> {
    const ipAddress = this.getClientIp(req);
    const userAgent = this.getUserAgent(req);
    return this.authService.login(loginDto, ipAddress, userAgent);
  }

  @Post('verify-mfa')
  @HttpCode(HttpStatus.OK)
  async verifyMfa(@Body() verifyMfaDto: VerifyMfaDto, @Req() req: Request): Promise<AuthResponse> {
    const ipAddress = this.getClientIp(req);
    const userAgent = this.getUserAgent(req);
    return this.authService.verifyMfa(verifyMfaDto, ipAddress, userAgent);
  }

  @Post('resend-mfa')
  @HttpCode(HttpStatus.OK)
  async resendMfa(@Body() resendMfaDto: ResendMfaDto): Promise<ResendResponse> {
    return this.authService.resendMfa(resendMfaDto);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @Req() req,
    @Body() body: { email: string; companyCode: string; currentPassword: string; newPassword: string },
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
  async setPasswordByToken(@Body() body: SetPasswordByTokenDto) {
    return this.authService.setPasswordByToken(body.token, body.newPassword);
  }

  @Post('resend-password-setup-link')
  @HttpCode(HttpStatus.OK)
  async resendPasswordSetupLink(@Body() body: ResendPasswordSetupLinkDto) {
    return this.authService.resendPasswordSetupLink(body.token);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request & { user?: JwtPayload }) {
    return this.authService.logout(req.user?.sid);
  }

  @Post('logout-all')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async logoutAll(@Req() req: Request & { user?: JwtPayload }) {
    return this.authService.logoutAll(req.user?.sub);
  }

  @Get('validate')
  @UseGuards(JwtAuthGuard)
  validate(@Req() req: Request & { user?: JwtPayload }) {
    return {
      success: true,
      user: req.user,
    };
  }
}
