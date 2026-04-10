/** 
 * mfa.service.ts
 * Service to handle Multi-Factor Authentication (MFA) features such as OTP generation, validation, and email sending.
 * It generates a 6-digit OTP token, stores it in the database with an expiration time, and sends it to the user's email.
 * It also validates the OTP token during login and ensures that only one valid token exists per user at any time.
 */
import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { randomBytes, randomInt } from 'crypto';
import { CentralPrismaService } from '../../../lib/prisma/central.prisma.service';

@Injectable()
export class MfaService {
  private readonly OTP_LENGTH = 6;
  private readonly OTP_EXPIRY_MINUTES = 5;
  private readonly PASSWORD_SETUP_TOKEN_PREFIX = 'ACT_';
  private readonly PASSWORD_SETUP_EXPIRY_MINUTES = 30;

  constructor(
    private readonly mailerService: MailerService,
    private readonly prisma: CentralPrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Generate a 6-digit OTP token
   * @returns 6-digit numeric string
   */
  private generateOtp(): string {
    // Generate a random 6-digit number (100000 to 999999)
    const otp = randomInt(100000, 1000000);
    return otp.toString();
  }

  /**
   * Generate and store OTP token for a user
   * @param loginId - Login ID from the login table
   * @returns Generated OTP token
   */
  async generateOtpToken(loginId: string): Promise<string> {
    // Invalidate all previous tokens for this user
    await this.invalidateUserTokens(loginId);

    // Generate new OTP
    const otp = this.generateOtp();

    // Calculate expiration time (5 minutes from now)
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + this.OTP_EXPIRY_MINUTES);

    // Store token in database
    await this.prisma.mfaToken.create({
      data: {
        loginId,
        token: otp,
        used: false,
        expiresAt,
      },
    });

    return otp;
  }

  /**
   * Send OTP via email
   * @param email - Recipient email address
   * @param otp - OTP token to send
   */
  async sendOtpEmail(email: string, otp: string): Promise<void> {
    try {
      console.log('Sending OTP email to:', email);
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>PMS2.0 - Login Verification Code</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 600px;
                    margin: 0 auto;
                    padding: 20px;
                }
                .header {
                    background-color: #2563eb;
                    color: white;
                    padding: 20px;
                    text-align: center;
                    border-radius: 8px 8px 0 0;
                }
                .content {
                    background-color: #f8f9fa;
                    padding: 30px;
                    border-radius: 0 0 8px 8px;
                    border: 1px solid #e9ecef;
                }
                .otp-code {
                    background-color: #fff;
                    border: 2px solid #2563eb;
                    border-radius: 8px;
                    padding: 20px;
                    text-align: center;
                    margin: 20px 0;
                }
                .otp-number {
                    font-size: 32px;
                    font-weight: bold;
                    color: #2563eb;
                    letter-spacing: 4px;
                    font-family: 'Courier New', monospace;
                }
                .warning {
                    background-color: #fff3cd;
                    border: 1px solid #ffeaa7;
                    border-radius: 4px;
                    padding: 15px;
                    margin: 20px 0;
                    color: #856404;
                }
                .footer {
                    text-align: center;
                    margin-top: 30px;
                    font-size: 12px;
                    color: #6c757d;
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>PMS2.0 Login Verification</h1>
            </div>
            
            <div class="content">
                <h2>Your Verification Code</h2>
                <p>Hello,</p>
                <p>You have requested to log in to your PMS2.0 account. Please use the following verification code to complete your login:</p>
                
                <div class="otp-code">
                    <div class="otp-number">${otp}</div>
                </div>
                
                <div class="warning">
                    <strong>Important:</strong> This code will expire in ${this.OTP_EXPIRY_MINUTES} minutes. Do not share this code with anyone.
                </div>
                
                <p>If you did not request this code, please ignore this email or contact your system administrator.</p>
                
                <p>Best regards,<br>
                The PMS2.0 Team</p>
            </div>
            
            <div class="footer">
                <p>This is an automated message. Please do not reply to this email.</p>
            </div>
        </body>
        </html>
      `;

      await this.mailerService.sendMail({
        to: email,
        subject: 'PMS2.0 - Login Verification Code',
        html: htmlContent,
      });
      console.log('OTP email sent successfully');
    } catch (error) {
      console.error('Failed to send OTP email:', error);
      throw new Error('Failed to send verification email');
    }
  }

  private resolveFrontendBaseUrl(): string {
    const parseHttpUrl = (value?: string | null): string | null => {
      const raw = String(value ?? '').trim();
      if (!raw) return null;
      if (!/^https?:\/\//i.test(raw)) return null;
      try {
        const url = new URL(raw);
        return `${url.protocol}//${url.host}`;
      } catch {
        return null;
      }
    };

    const parsePreferredCorsOrigin = (): string | null => {
      const cors = this.configService.get<string>('CORS_ORIGINS');
      const origins = String(cors ?? '')
        .split(',')
        .map((v) => parseHttpUrl(v))
        .filter((v): v is string => Boolean(v));
      if (origins.length === 0) return null;
      const preferredLocal49999 = origins.find((origin) => /localhost:49999$/i.test(origin));
      if (preferredLocal49999) return preferredLocal49999;
      const preferredLocal3100 = origins.find((origin) => /localhost:3100$/i.test(origin));
      if (preferredLocal3100) return preferredLocal3100;
      return origins[0] ?? null;
    };

    const candidates = [
      this.configService.get<string>('PASSWORD_SETUP_BASE_URL'),
      this.configService.get<string>('LOGIN_FRONTEND_URL'),
      this.configService.get<string>('FRONTEND_URL'),
      this.configService.get<string>('APP_URL'),
      this.configService.get<string>('LOGIN_SERVICE_URL'),
      this.configService.get<string>('NEXT_PUBLIC_LOGIN_FRONTEND_URL'),
      this.configService.get<string>('NEXT_PUBLIC_APP_URL'),
      parsePreferredCorsOrigin(),
    ];
    const resolved =
      candidates.map((value) => parseHttpUrl(value)).find((value): value is string => Boolean(value)) ??
      'http://localhost:49999';
    return resolved.replace(/\/+$/, '');
  }

  private buildPasswordSetupUrl(token: string): string {
    return `${this.resolveFrontendBaseUrl()}/auth/set-password?token=${encodeURIComponent(token)}`;
  }

  private buildLoginUrl(): string {
    return `${this.resolveFrontendBaseUrl()}/auth/login`;
  }

  async issuePasswordSetupToken(
    loginId: string,
    expiresInMinutes = this.PASSWORD_SETUP_EXPIRY_MINUTES,
  ): Promise<{ token: string; expiresAt: Date }> {
    await this.prisma.mfaToken.updateMany({
      where: {
        loginId,
        used: false,
        token: { startsWith: this.PASSWORD_SETUP_TOKEN_PREFIX },
      },
      data: { used: true },
    });

    const token = `${this.PASSWORD_SETUP_TOKEN_PREFIX}${randomBytes(32).toString('hex')}`;
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + expiresInMinutes);

    await this.prisma.mfaToken.create({
      data: {
        loginId,
        token,
        used: false,
        expiresAt,
      },
    });

    return { token, expiresAt };
  }

  async consumePasswordSetupToken(token: string): Promise<{
    loginId: string;
    email: string;
    companyCode: string;
    accountType: 'tenant_admin' | 'tenant_user' | 'central_admin';
  }> {
    if (!token || !token.startsWith(this.PASSWORD_SETUP_TOKEN_PREFIX)) {
      throw new Error('Invalid or expired password setup link');
    }

    const tokenRow = await this.prisma.mfaToken.findFirst({
      where: {
        token,
        used: false,
        expiresAt: { gt: new Date() },
      },
      include: {
        login: {
          select: {
            id: true,
            email: true,
            companyCode: true,
            accountType: true,
          },
        },
      },
    });

    if (!tokenRow?.login) {
      throw new Error('Invalid or expired password setup link');
    }

    const marked = await this.prisma.mfaToken.updateMany({
      where: { id: tokenRow.id, used: false },
      data: { used: true },
    });

    if (marked.count !== 1) {
      throw new Error('Password setup link has already been used');
    }

    await this.prisma.mfaToken.updateMany({
      where: {
        loginId: tokenRow.loginId,
        used: false,
        token: { startsWith: this.PASSWORD_SETUP_TOKEN_PREFIX },
      },
      data: { used: true },
    });

    return {
      loginId: tokenRow.login.id,
      email: tokenRow.login.email,
      companyCode: tokenRow.login.companyCode,
      accountType: tokenRow.login.accountType as 'tenant_admin' | 'tenant_user' | 'central_admin',
    };
  }

  private resolveAccountLabel(accountType: 'tenant_admin' | 'tenant_user' | 'central_admin'): string {
    return accountType === 'tenant_admin'
      ? 'Tenant Admin'
      : accountType === 'central_admin'
        ? 'Central Admin'
        : 'Tenant User';
  }

  private async sendPasswordSetupEmail(params: {
    email: string;
    accountType: 'tenant_admin' | 'tenant_user' | 'central_admin';
    companyCode: string;
    setupUrl: string;
    loginUrl: string;
    expiresAt: Date;
  }): Promise<void> {
    const accountLabel = this.resolveAccountLabel(params.accountType);

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>PMS2.0 - Set Your Password</title>
          <style>
              body {
                  font-family: Arial, sans-serif;
                  line-height: 1.6;
                  color: #333;
                  max-width: 600px;
                  margin: 0 auto;
                  padding: 20px;
              }
              .header {
                  background-color: #0f766e;
                  color: white;
                  padding: 20px;
                  text-align: center;
                  border-radius: 8px 8px 0 0;
              }
              .content {
                  background-color: #f8f9fa;
                  padding: 30px;
                  border-radius: 0 0 8px 8px;
                  border: 1px solid #e9ecef;
              }
              .button-wrap {
                  margin: 24px 0;
                  text-align: center;
              }
              .button {
                  display: inline-block;
                  background-color: #0f766e;
                  color: #fff !important;
                  text-decoration: none;
                  padding: 12px 20px;
                  border-radius: 6px;
                  font-weight: 600;
              }
              .link-box {
                  background-color: #fff;
                  border: 1px solid #d1d5db;
                  border-radius: 6px;
                  padding: 12px;
                  word-break: break-all;
                  font-size: 13px;
              }
              .warning {
                  background-color: #fff3cd;
                  border: 1px solid #ffeaa7;
                  border-radius: 4px;
                  padding: 15px;
                  margin: 20px 0;
                  color: #856404;
              }
              .footer {
                  text-align: center;
                  margin-top: 30px;
                  font-size: 12px;
                  color: #6c757d;
              }
          </style>
      </head>
      <body>
          <div class="header">
              <h1>PMS2.0 Account Setup</h1>
          </div>

          <div class="content">
              <h2>${accountLabel} Account Ready</h2>
              <p>Your account has been approved and created for organization code <strong>${params.companyCode}</strong>.</p>
              <p>Click the button below to set your password:</p>

              <div class="button-wrap">
                  <a class="button" href="${params.setupUrl}" target="_blank" rel="noopener noreferrer">Set Password</a>
              </div>

              <p>If the button does not work, copy this link into your browser:</p>
              <div class="link-box">${params.setupUrl}</div>

              <p style="margin-top: 16px;">System login URL:</p>
              <div class="link-box">${params.loginUrl}</div>

              <div class="warning">
                  <strong>Security Notice:</strong> This is a one-time password setup link and expires at
                  ${params.expiresAt.toISOString()}. Do not forward this email.
              </div>

              <p>If you did not expect this email, contact your system administrator immediately.</p>
              <p>Best regards,<br>The PMS2.0 Team</p>
          </div>

          <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
          </div>
      </body>
      </html>
    `;

    await this.mailerService.sendMail({
      to: params.email,
      subject: 'PMS2.0 - Set Your Password',
      html: htmlContent,
      text: [
        'PMS2.0 Account Setup',
        `${accountLabel} account is ready for organization code ${params.companyCode}.`,
        `Set password link (one-time): ${params.setupUrl}`,
        `Login URL: ${params.loginUrl}`,
        `This setup link expires at: ${params.expiresAt.toISOString()}`,
        'Do not forward this email.',
      ].join('\n'),
    });
  }

  async sendPasswordSetupLinkEmail(params: {
    email: string;
    loginId: string;
    accountType: 'tenant_admin' | 'tenant_user' | 'central_admin';
    companyCode: string;
  }): Promise<void> {
    const { token, expiresAt } = await this.issuePasswordSetupToken(params.loginId);
    const setupUrl = this.buildPasswordSetupUrl(token);
    const loginUrl = this.buildLoginUrl();

    await this.sendPasswordSetupEmail({
      email: params.email,
      accountType: params.accountType,
      companyCode: params.companyCode,
      setupUrl,
      loginUrl,
      expiresAt,
    });
  }

  async sendPasswordResetLinkEmail(params: {
    email: string;
    loginId: string;
    accountType: 'tenant_admin' | 'tenant_user' | 'central_admin';
    companyCode: string;
  }): Promise<void> {
    const { token, expiresAt } = await this.issuePasswordSetupToken(params.loginId);
    const setupUrl = this.buildPasswordSetupUrl(token);
    const loginUrl = this.buildLoginUrl();
    const accountLabel = this.resolveAccountLabel(params.accountType);

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reset Password</title>
          <style>
              body {
                  font-family: Arial, sans-serif;
                  line-height: 1.6;
                  color: #333;
                  max-width: 600px;
                  margin: 0 auto;
                  padding: 20px;
              }
              .header {
                  background-color: #0f766e;
                  color: white;
                  padding: 20px;
                  text-align: center;
                  border-radius: 8px 8px 0 0;
              }
              .content {
                  background-color: #f8f9fa;
                  padding: 30px;
                  border-radius: 0 0 8px 8px;
                  border: 1px solid #e9ecef;
              }
              .button-wrap {
                  margin: 24px 0;
                  text-align: center;
              }
              .button {
                  display: inline-block;
                  background-color: #0f766e;
                  color: #fff !important;
                  text-decoration: none;
                  padding: 12px 20px;
                  border-radius: 6px;
                  font-weight: 600;
              }
              .link-box {
                  background-color: #fff;
                  border: 1px solid #d1d5db;
                  border-radius: 6px;
                  padding: 12px;
                  word-break: break-all;
                  font-size: 13px;
              }
              .warning {
                  background-color: #fff3cd;
                  border: 1px solid #ffeaa7;
                  border-radius: 4px;
                  padding: 15px;
                  margin: 20px 0;
                  color: #856404;
              }
              .footer {
                  text-align: center;
                  margin-top: 30px;
                  font-size: 12px;
                  color: #6c757d;
              }
          </style>
      </head>
      <body>
          <div class="header">
              <h1>Reset Password</h1>
          </div>

          <div class="content">
              <h2>Reset Your Password</h2>
              <p>We received a password reset request for your ${accountLabel} account under organization code <strong>${params.companyCode}</strong>.</p>
              <p>Click the button below to reset your password:</p>

              <div class="button-wrap">
                  <a class="button" href="${setupUrl}" target="_blank" rel="noopener noreferrer">Reset Password</a>
              </div>

              <p>If the button does not work, copy this link into your browser:</p>
              <div class="link-box">${setupUrl}</div>

              <p style="margin-top: 16px;">System login URL:</p>
              <div class="link-box">${loginUrl}</div>

              <div class="warning">
                  <strong>Security Notice:</strong> This is a one-time password reset link and expires at
                  ${expiresAt.toISOString()}. Do not forward this email.
              </div>

              <p>If you did not expect this email, contact your system administrator immediately.</p>
              <p>Best regards,<br>The PMS2.0 Team</p>
          </div>

          <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
          </div>
      </body>
      </html>
    `;

    await this.mailerService.sendMail({
      to: params.email,
      subject: 'Reset Password',
      html: htmlContent,
      text: [
        'Reset Password',
        `Password reset requested for ${accountLabel} account under organization code ${params.companyCode}.`,
        `Reset password link (one-time): ${setupUrl}`,
        `Login URL: ${loginUrl}`,
        `This reset link expires at: ${expiresAt.toISOString()}`,
        'Do not forward this email.',
      ].join('\n'),
    });
  }

  async resendPasswordSetupLinkByToken(token: string): Promise<{
    email: string;
    maskedEmail: string;
    expiresAt: Date;
  }> {
    if (!token || !token.startsWith(this.PASSWORD_SETUP_TOKEN_PREFIX)) {
      throw new Error('Invalid or expired password setup link');
    }

    const tokenRow = await this.prisma.mfaToken.findFirst({
      where: { token },
      include: {
        login: {
          select: {
            id: true,
            email: true,
            companyCode: true,
            accountType: true,
            status: true,
            mfaSkipReason: true,
          },
        },
      },
    });

    if (!tokenRow?.login) {
      throw new Error('Invalid or expired password setup link');
    }

    if (tokenRow.login.status !== 'active') {
      throw new Error('This account is inactive. Please contact your administrator.');
    }

    if (tokenRow.login.mfaSkipReason !== 'PASSWORD_SETUP_REQUIRED') {
      throw new Error('Password setup has already been completed. Please sign in.');
    }

    const { token: replacementToken, expiresAt } = await this.issuePasswordSetupToken(tokenRow.login.id);
    const setupUrl = this.buildPasswordSetupUrl(replacementToken);
    const loginUrl = this.buildLoginUrl();

    await this.sendPasswordSetupEmail({
      email: tokenRow.login.email,
      accountType: tokenRow.login.accountType as 'tenant_admin' | 'tenant_user' | 'central_admin',
      companyCode: tokenRow.login.companyCode,
      setupUrl,
      loginUrl,
      expiresAt,
    });

    return {
      email: tokenRow.login.email,
      maskedEmail: this.maskEmail(tokenRow.login.email),
      expiresAt,
    };
  }

  /**
   * Send one-time temporary password for initial login
   * @param email - Recipient email address
   * @param temporaryPassword - Generated temporary password
   * @param accountType - Account type for message context
   */
  async sendTemporaryPasswordEmail(
    email: string,
    temporaryPassword: string,
    accountType: 'tenant_admin' | 'tenant_user' | 'central_admin' = 'tenant_user',
  ): Promise<void> {
    try {
      const accountLabel =
        accountType === 'tenant_admin'
          ? 'Tenant Admin'
          : accountType === 'central_admin'
            ? 'Central Admin'
            : 'Tenant User';

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>PMS2.0 - Initial Login Credential</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 600px;
                    margin: 0 auto;
                    padding: 20px;
                }
                .header {
                    background-color: #0f766e;
                    color: white;
                    padding: 20px;
                    text-align: center;
                    border-radius: 8px 8px 0 0;
                }
                .content {
                    background-color: #f8f9fa;
                    padding: 30px;
                    border-radius: 0 0 8px 8px;
                    border: 1px solid #e9ecef;
                }
                .password-box {
                    background-color: #fff;
                    border: 2px solid #0f766e;
                    border-radius: 8px;
                    padding: 20px;
                    text-align: center;
                    margin: 20px 0;
                }
                .password {
                    font-size: 24px;
                    font-weight: bold;
                    color: #0f766e;
                    font-family: 'Courier New', monospace;
                    word-break: break-all;
                    letter-spacing: 0;
                }
                .password-help {
                    margin-top: 12px;
                    margin-bottom: 0;
                    font-size: 13px;
                    color: #4b5563;
                }
                .warning {
                    background-color: #fff3cd;
                    border: 1px solid #ffeaa7;
                    border-radius: 4px;
                    padding: 15px;
                    margin: 20px 0;
                    color: #856404;
                }
                .footer {
                    text-align: center;
                    margin-top: 30px;
                    font-size: 12px;
                    color: #6c757d;
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>PMS2.0 Account Created</h1>
            </div>

            <div class="content">
                <h2>${accountLabel} Initial Password</h2>
                <p>Your account has been approved and created.</p>

                <div class="password-box">
                    <div class="password">${temporaryPassword}</div>
                    <p class="password-help">Copy exactly as shown (case-sensitive, no extra spaces).</p>
                </div>

                <div class="warning">
                    <strong>Security Notice:</strong> This is a one-time temporary password shown in this email.
                    Change your password immediately after first login. Do not forward this email.
                </div>

                <p>If you did not expect this email, contact your system administrator immediately.</p>

                <p>Best regards,<br>
                The PMS2.0 Team</p>
            </div>

            <div class="footer">
                <p>This is an automated message. Please do not reply to this email.</p>
            </div>
        </body>
        </html>
      `;

      await this.mailerService.sendMail({
        to: email,
        subject: 'PMS2.0 - Initial Login Credential',
        html: htmlContent,
        text: [
          'PMS2.0 Account Created',
          `${accountLabel} Initial Password`,
          `Temporary password: ${temporaryPassword}`,
          'Copy exactly as shown (case-sensitive, no extra spaces).',
          'Security Notice: This is a one-time temporary password.',
          'You must change your password immediately after first login.',
          'Do not forward this email.',
        ].join('\n'),
      });
    } catch (error) {
      throw new Error('Failed to send initial credential email');
    }
  }

  /**
   * Validate OTP token
   * @param loginId - Login ID
   * @param otp - OTP token to validate
   * @returns True if valid, false otherwise
   */
  async validateOtp(loginId: string, otp: string): Promise<boolean> {
    // Find the token
    const token = await this.prisma.mfaToken.findFirst({
      where: {
        loginId,
        token: otp,
        used: false,
      },
    });

    if (!token) {
      return false;
    }

    // Check if token is expired
    if (new Date() > token.expiresAt) {
      return false;
    }

    // Mark token as used
    await this.prisma.mfaToken.update({
      where: { id: token.id },
      data: { used: true },
    });

    return true;
  }

  /**
   * Invalidate all tokens for a user
   * @param loginId - Login ID
   */
  async invalidateUserTokens(loginId: string): Promise<void> {
    await this.prisma.mfaToken.updateMany({
      where: {
        loginId,
        used: false,
      },
      data: {
        used: true,
      },
    });
  }

  /**
   * Mask email address for display
   * @param email - Email address to mask
   * @returns Masked email (e.g., j***@example.com)
   */
  maskEmail(email: string): string {
    const [localPart, domain] = email.split('@');
    if (localPart.length <= 2) {
      return `${localPart[0]}***@${domain}`;
    }
    return `${localPart[0]}${'*'.repeat(localPart.length - 1)}@${domain}`;
  }

  /**
   * Check if MFA is required for a user
   * @param lastLoginAt - Last successful login timestamp
   * @returns True if MFA is required
   */
  isMfaRequired(lastLoginAt: Date | null): boolean {
    // MFA required if first login (lastLoginAt is null)
    if (!lastLoginAt) {
      return true;
    }

    // MFA required if more than 7 days since last login
    const daysSinceLastLogin = Math.floor(
      (Date.now() - lastLoginAt.getTime()) / (1000 * 60 * 60 * 24),
    );

    return daysSinceLastLogin > 7;
  }
}
