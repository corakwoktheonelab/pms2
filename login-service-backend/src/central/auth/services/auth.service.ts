// pms-backend/src/central/auth/services/auth.service.ts
/*
  Auth Service
  - Handles user authentication, including login, MFA verification, and token generation.
*/
import { Injectable, UnauthorizedException, ForbiddenException, HttpException, HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CentralPrismaService } from '../../../lib/prisma/central.prisma.service';
import { PasswordService } from './password.service';
import { MfaService } from './mfa.service';
import { AccountSecurityService } from './account-security.service';
import { LoginDto, VerifyMfaDto, ResendMfaDto } from '../dto';
import { LoginResponse, AuthResponse, ResendResponse } from '../interfaces';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: CentralPrismaService,
    private readonly passwordService: PasswordService,
    private readonly mfaService: MfaService,
    private readonly accountSecurity: AccountSecurityService,
    private readonly jwtService: JwtService,
  ) {}

  private async verifyAndUpgradePassword(loginId: string, plainPassword: string, storedHash: string): Promise<boolean> {
    if (!storedHash) return false;

    const hashLooksBcrypt = /^\$2[aby]\$\d{2}\$/.test(storedHash);

    try {
      const bcryptMatched = await this.passwordService.verifyPassword(plainPassword, storedHash);
      if (bcryptMatched) {
        return true;
      }
      if (hashLooksBcrypt) {
        return false;
      }
    } catch {
      if (hashLooksBcrypt) {
        return false;
      }
      // Fallback to legacy pgcrypto verification below.
    }

    let legacyResult: { valid: boolean }[] = [];
    try {
      legacyResult = await this.prisma.$queryRaw<{ valid: boolean }[]>`
        SELECT password_hash = crypt(${plainPassword}, password_hash) AS valid
        FROM login WHERE id = ${loginId}
      `;
    } catch {
      return false;
    }

    const legacyMatched = Boolean(legacyResult[0]?.valid);
    if (!legacyMatched) {
      return false;
    }

    const upgradedHash = await this.passwordService.hashPassword(plainPassword);
    await this.prisma.login.update({
      where: { id: loginId },
      data: { passwordHash: upgradedHash },
    });

    return true;
  }
  /**
   * Handle company verification
   */
  private async validateTenantAccess(companyCode: string) {
  const tenant = await this.prisma.tenantRegistry.findFirst({
    where: {
      companyCode: companyCode,
      status: 'active',
      isDeleted: false,
    },
    select: {
      id: true,
    },
  });

  if (!tenant) {
    throw new ForbiddenException('Tenant not provisioned or inactive');
  }

  const license = await this.prisma.tenantLicense.findFirst({
    where: {
      tenantId: tenant.id,
      status: 'active',
      expiresAt: { gt: new Date() },
      isDeleted: false,
    },
    select: {
      id: true,
    },
  });

  if (!license) {
    throw new ForbiddenException('Tenant license expired or invalid');
  }

  const migration = await this.prisma.tenantSchemaMigration.findFirst({
    where: {
      tenantId: tenant.id,
      status: 'applied',
      isDeleted: false,
    },
    select: {
      id: true,
    },
  });

  if (!migration) {
    throw new ForbiddenException('Tenant schema not initialized');
  }

  return { tenant, license };
}


  /**
   * Handle initial login request
   */
  async incrementFailedAttempts(loginId: string): Promise<void> {
    const login = await this.prisma.login.update({
      where: { id: loginId },
      data: {
        failedAttempts: { increment: 1 },
      },
    });

    if (login.failedAttempts >= 5 && !login.lockedAt) {
      await this.prisma.login.update({
        where: { id: loginId },
        data: {
          lockedAt: new Date(),
          status: 'locked',
        },
      });
    }
  }
  async login(
  loginDto: LoginDto,
  ipAddress = 'unknown',
  userAgent = 'unknown',
): Promise<LoginResponse> {

  const companyCode = loginDto.companyCode.trim().toUpperCase();
  const account = loginDto.account.trim().toLowerCase();

  // 1️⃣ Find login (single source of truth)
  const login = await this.prisma.login.findFirst({
    where: {
      email: account,
      companyCode: companyCode,
    },
  });

  if (!login) {
    throw new UnauthorizedException('Invalid credentials');
  }

  // 2️⃣ Tenant validation (NON central_admin only)
  if (login.accountType !== 'central_admin') {
    await this.validateTenantAccess(companyCode);
  }

  // 3️⃣ Lock / attempt control
  await this.accountSecurity.checkAndResetFailedAttempts(login.id);

  const lockStatus = await this.accountSecurity.checkAccountLock(login.id);
  if (lockStatus.isLocked) {
    throw new HttpException(
      {
        success: false,
        code: 'ACCOUNT_LOCKED',
        remainingSeconds: lockStatus.remainingSeconds,
      },
      423,
    );
  }

  // 4️⃣ Password check
  const passwordValid = await this.verifyAndUpgradePassword(login.id, loginDto.password, login.passwordHash);

  if (!passwordValid) {
    await this.incrementFailedAttempts(login.id);

    await this.prisma.centralLoginHistory.create({
      data: {
        loginId: login.id,
        success: false,
        failureReason: 'INVALID_CREDENTIAL',
        ipAddress,
        userAgent,
      },
    });

    throw new UnauthorizedException('Invalid credentials');
  }

  if (login.status !== 'active') {
    throw new ForbiddenException('Account disabled');
  }

  const passwordChangeRequired =
    login.mfaSkipReason === 'TEMP_PASSWORD' || login.mfaSkipReason === 'PASSWORD_SETUP_REQUIRED';

  // 5️⃣ MFA decision (FIXED)
  let mfaRequired = false;

  if (!login.mfaSkip) {
    if (!login.lastLoginAt) {
      mfaRequired = true;
    } else {
      const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
      mfaRequired = login.lastLoginAt < new Date(Date.now() - SEVEN_DAYS);
     
    }
  }

  if (mfaRequired) {
    const otp = await this.mfaService.generateOtpToken(login.id);
    await this.mfaService.sendOtpEmail(login.email, otp);

    return {
      success: true,
      mfaRequired: true,
      passwordChangeRequired,
      maskedEmail: this.mfaService.maskEmail(login.email),
    };
  }

  // 6️⃣ Successful login
  await this.accountSecurity.resetFailedAttempts(login.id);

  await this.prisma.centralLoginHistory.create({
    data: {
      loginId: login.id,
      success: true,
      ipAddress,
      userAgent,
    },
  });

  await this.prisma.login.update({
    where: { id: login.id },
    data: { lastLoginAt: new Date() },
  });

  const token = this.jwtService.sign({
    sub: login.id,
    email: login.email,
    companyCode: login.companyCode,
    accountType: login.accountType,
  });

  return {
    success: true,
    mfaRequired: false,   // ✅ REQUIRED
    passwordChangeRequired,
    token,
    redirectUrl: '/dashboard',
    user: {
      id: login.id,
      email: login.email,
      role: login.accountType,
      companyCode: login.companyCode,
    },
  };

}

  /**
   * Verify MFA token
   */
  async verifyMfa(
  dto: VerifyMfaDto,
  ipAddress = 'unknown',
  userAgent = 'unknown',
): Promise<AuthResponse> {

  const login = await this.prisma.login.findFirst({
    where: {
      email: dto.email.trim().toLowerCase(),
      companyCode: dto.companyCode.toUpperCase(),
    },
  });

  if (!login) {
    throw new UnauthorizedException('Invalid credentials');
  }

  const valid = await this.mfaService.validateOtp(login.id, dto.token);
  if (!valid) {
    throw new UnauthorizedException('Invalid or expired code');
  }

  await this.accountSecurity.resetFailedAttempts(login.id);

  await this.prisma.login.update({
    where: { id: login.id },
    data: { lastLoginAt: new Date() },
  });

  const token = this.jwtService.sign({
    sub: login.id,
    email: login.email,
    companyCode: login.companyCode,
    accountType: login.accountType,
  });

  const passwordChangeRequired =
    login.mfaSkipReason === 'TEMP_PASSWORD' || login.mfaSkipReason === 'PASSWORD_SETUP_REQUIRED';

  return {
    success: true,
    token,
    passwordChangeRequired,
    redirectUrl: '/dashboard',
    user: {
      id: login.id,
      email: login.email,
      role: login.accountType,
      companyCode: login.companyCode,
    },
  };
}

  async changePassword(loginId: string, currentPassword: string, newPassword: string) {
    if (!loginId) throw new UnauthorizedException('Invalid session');
    if (!currentPassword || !newPassword) {
      throw new UnauthorizedException('Current password and new password are required');
    }

    const login = await this.prisma.login.findUnique({ where: { id: loginId } });
    if (!login) throw new UnauthorizedException('Account not found');

    const currentPasswordValid = await this.verifyAndUpgradePassword(login.id, currentPassword, login.passwordHash);
    if (!currentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const validation = this.passwordService.validatePasswordStrength(newPassword);
    if (!validation.isValid) {
      throw new HttpException(
        {
          success: false,
          message: validation.message || 'Password does not meet security requirements',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    const passwordHash = await this.passwordService.hashPassword(newPassword);

    await this.prisma.login.update({
      where: { id: loginId },
      data: {
        passwordHash,
        mfaSkipReason: null,
      } as any,
    });

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }

  async setPasswordByToken(token: string, newPassword: string) {
    if (!token || !newPassword) {
      throw new UnauthorizedException('Invalid password setup request');
    }

    const validation = this.passwordService.validatePasswordStrength(newPassword);
    if (!validation.isValid) {
      throw new HttpException(
        {
          success: false,
          message: validation.message || 'Password does not meet security requirements',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    let tokenLogin: {
      loginId: string;
      email: string;
      companyCode: string;
      accountType: 'tenant_admin' | 'tenant_user' | 'central_admin';
    };
    try {
      tokenLogin = await this.mfaService.consumePasswordSetupToken(token);
    } catch (error: any) {
      throw new UnauthorizedException(error?.message || 'Invalid or expired password setup link');
    }

    const passwordHash = await this.passwordService.hashPassword(newPassword);
    await this.prisma.login.update({
      where: { id: tokenLogin.loginId },
      data: {
        passwordHash,
        status: 'active',
        mfaSkip: false,
        mfaSkipReason: null,
      },
    });

    return {
      success: true,
      message: 'Password set successfully. Please sign in.',
      loginUrl: '/auth/login',
    };
  }


  /**
   * Resend MFA token
   */
  async resendMfa(dto: ResendMfaDto): Promise<ResendResponse> {
  const login = await this.prisma.login.findFirst({
    where: {
      email: dto.email.trim().toLowerCase(),
      companyCode: dto.companyCode.toUpperCase(),
    },
  });

  if (!login) {
    throw new UnauthorizedException('Invalid credentials');
  }

  const otp = await this.mfaService.generateOtpToken(login.id);
  await this.mfaService.sendOtpEmail(login.email, otp);

  return {
    success: true,
    message: 'Verification code sent',
    maskedEmail: this.mfaService.maskEmail(login.email),
  };
}

}
