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

  const companyCode = loginDto.companyCode.toUpperCase();

  // 1️⃣ Find login (single source of truth)
  const login = await this.prisma.login.findFirst({
    where: {
      email: loginDto.account,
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
  const result = await this.prisma.$queryRaw<{ valid: boolean }[]>`
    SELECT password_hash = crypt(${loginDto.password}, password_hash) AS valid
    FROM login WHERE id = ${login.id}
  `;

  if (!result[0]?.valid) {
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
      email: dto.email,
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

  return {
    success: true,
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
   * Resend MFA token
   */
  async resendMfa(dto: ResendMfaDto): Promise<ResendResponse> {
  const login = await this.prisma.login.findFirst({
    where: {
      email: dto.email,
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
