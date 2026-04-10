import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { randomInt } from 'crypto';
import { CentralPrismaService } from '../../../lib/prisma/central.prisma.service';

@Injectable()
export class MfaService {
  private readonly OTP_LENGTH = 6;
  private readonly OTP_EXPIRY_MINUTES = 5;

  constructor(
    private readonly mailerService: MailerService,
    private readonly prisma: CentralPrismaService,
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
