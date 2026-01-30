import { Controller, Post, Body, HttpCode, HttpStatus, Req } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { LoginDto, VerifyMfaDto, ResendMfaDto } from '../dto';
import { LoginResponse, AuthResponse, ResendResponse } from '../interfaces';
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
}
