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

  // ✅ 關鍵修正在這
  const migration = await this.prisma.tenantSchemaMigration.findFirst({
    where: {
      companyCode: companyCode,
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
    ipAddress: string = 'unknown',
    userAgent: string = 'unknown',
  ): Promise<LoginResponse> {
    // STEP 1️⃣ 查 login（唯一一次）
  const login = await this.prisma.login.findFirst({
  where: {
    email: loginDto.account,
    companyCode: loginDto.companyCode.toUpperCase(),
  },
});

if (!login) {
  throw new UnauthorizedException('Invalid credentials');
}

// STEP 2️⃣ central_admin 才 bypass tenant
if (login.accountType !== 'central_admin') {
  await this.validateTenantAccess(login.companyCode);
}

    const { companyCode, account, password } = loginDto;

    console.log('LOGIN DTO:', loginDto);

    // 1b. Validate company code first
    const company = await this.prisma.company.findFirst({
      where: {
        companyCode: companyCode.toUpperCase(),
        isDeleted: false,
      },
    });
    console.log('COMPANY:', company);
    if (!company) {
      throw new UnauthorizedException('Invalid organization code');
    }

    // 2. Find user by email AND company code
    

    if (!login) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // 3. Validate tenant access for non-central admins
    if (
      login.companyCode !== 'HQ' &&
      login.accountType !== 'central_admin'
    ) {
      await this.validateTenantAccess(login.companyCode);
    }
 

  console.log('LOGIN DTO:', loginDto);
    
    // 3. Check if account is locked BEFORE password validation
    // First check if we should reset failed attempts due to time passage
    await this.accountSecurity.checkAndResetFailedAttempts(login.id);
    
    const lockStatus = await this.accountSecurity.checkAccountLock(login.id);
    if (lockStatus.isLocked) {
      const minutes = Math.ceil(lockStatus.remainingSeconds! / 60);
      throw new HttpException(
        {
          success: false,
          message: `Account locked due to too many failed attempts. Try again in ${minutes} minute${minutes > 1 ? 's' : ''}`,
          code: 'ACCOUNT_LOCKED',
          remainingSeconds: lockStatus.remainingSeconds,
        },
        423, // 423 Locked
      );
    }

    // 4. Verify password
    const result = await this.prisma.$queryRaw<
      { valid: boolean }[]
    >`
      SELECT password_hash = crypt(${password}, password_hash) AS valid
      FROM login
      WHERE id = ${login.id}
    `;

    const passwordValid = result.length > 0 && result[0].valid === true;

    if (!passwordValid) {
      // Increment failed attempts + lock if needed
      await this.incrementFailedAttempts(login.id);

      // Get updated failed attempts count after increment
      const updatedLogin = await this.prisma.login.findUnique({
        where: { id: login.id },
        select: { failedAttempts: true, status: true },
      });

      await this.prisma.centralLoginHistory.create({
        data: {
          loginId: login.id,
          success: false,
          failureReason: 'INVALID_CREDENTIAL',
          ipAddress,
          userAgent,
        },
      });

      // Check if account was just locked
      if (updatedLogin?.status === 'locked') {
        throw new HttpException(
          {
            success: false,
            message: `Account locked due to too many failed attempts. Try again in 5 minutes.`,
            code: 'ACCOUNT_LOCKED',
            remainingSeconds: 300, // 5 minutes
            failedAttempts: updatedLogin.failedAttempts,
          },
          423, // 423 Locked
        );
      }

      // Account not locked yet, but warn user
      const remainingAttempts = 5 - (updatedLogin?.failedAttempts || 0);
      throw new UnauthorizedException({
        success: false,
        message: `Invalid credentials. ${remainingAttempts} attempt${remainingAttempts !== 1 ? 's' : ''} remaining before account lock.`,
        code: 'INVALID_CREDENTIALS',
        failedAttempts: updatedLogin?.failedAttempts || 0,
        remainingAttempts,
      });
    }





    // 5. Check if account is disabled
    if (login.status === 'disabled') {
      throw new ForbiddenException('Account is disabled');
    }

    // 6. Check if MFA is required
    const lastSuccess = await this.prisma.centralLoginHistory.findFirst({
      where: {
        loginId: login.id,
        success: true,
      },
      orderBy: { loginAt: 'desc' },
    });

    let mfaRequired = false;

    if (login.accountType === 'central_admin' || login.mfaSkip === true) {
      mfaRequired = false;
    } else {
      // fallback: time-based MFA (no dependency on login_history)
      if (!login.lastLoginAt) {
        mfaRequired = true;
      } else {
        mfaRequired =
          login.lastLoginAt <
          new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      }
    }

    if (mfaRequired) {
      // Generate and send OTP
      const otp = await this.mfaService.generateOtpToken(login.id);
      await this.mfaService.sendOtpEmail(login.email, otp);
      await this.prisma.login.update({
        where: { id: login.id },
        data: { lastLoginAt: new Date() },
      });

      return {
        success: true,
        mfaRequired: true,
        message: 'MFA verification required',
        maskedEmail: this.mfaService.maskEmail(login.email),
      };
    }

    // 7. Reset failed attempts and update last login
    await this.accountSecurity.resetFailedAttempts(login.id);

    // Update last login timestamp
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
      data: {
        lastLoginAt: new Date(),
        failedAttempts: 0,
      },
    });

    // 8. Generate JWT token for direct login
    const payload = {
      sub: login.id,
      email: login.email,
      companyCode: login.companyCode,
      accountType: login.accountType,
    };

    const jwtToken = this.jwtService.sign(payload);

    // 9. Return success with user data
    return {
      success: true,
      mfaRequired: false,
      token: jwtToken,
      message: 'Login successful',
      redirectUrl: '/dashboard',
      user: {
        id: login.id,
        email: login.email,
        displayName: login.email.split('@')[0], // Default display name
        role: login.accountType,
        companyCode: login.companyCode,
      },
    };
  }
  /**
   * Verify MFA token
   */
  async verifyMfa(verifyMfaDto: VerifyMfaDto, ipAddress: string = 'unknown', userAgent: string = 'unknown'): Promise<AuthResponse> {
    const { companyCode, email, token } = verifyMfaDto;

    // 1. Validate organization
    const company = await this.prisma.company.findUnique({
      where: { companyCode },
    });

    if (!company) {
      throw new UnauthorizedException('Invalid organization code');
    }

    // 2. Find user by email AND company code
    const login = await this.prisma.login.findFirst({
      where: { 
        email,
        companyCode,
      },
    });

    if (!login) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // 3. Validate OTP
    const isValid = await this.mfaService.validateOtp(login.id, token);

    if (!isValid) {
      throw new UnauthorizedException('Invalid or expired verification code');
    }

    // 4. Reset failed attempts and update last login
    await this.accountSecurity.resetFailedAttempts(login.id);
    
    // Update last login timestamp
    await this.prisma.login.update({
      where: { id: login.id },
      data: { lastLoginAt: new Date() },
    });

    // 5. Generate JWT token
    const payload = {
      sub: login.id,
      email: login.email,
      companyCode: login.companyCode,
      accountType: login.accountType,
    };
    
    const jwtToken = this.jwtService.sign(payload);

    // 6. Return success with proper user data
    return {
      success: true,
      token: jwtToken,
      redirectUrl: '/dashboard',
      user: {
        id: login.id,
        email: login.email,
        displayName: login.email.split('@')[0], // Default display name
        role: login.accountType,
        companyCode: login.companyCode,
      },
    };
  }

  /**
   * Resend MFA token
   */
  async resendMfa(resendMfaDto: ResendMfaDto): Promise<ResendResponse> {
    const { companyCode, email } = resendMfaDto;

    // 1. Validate organization
    const company = await this.prisma.company.findUnique({
      where: { companyCode },
    });

    if (!company) {
      throw new UnauthorizedException('Invalid organization code');
    }

    // 2. Find user by email AND company code
    const login = await this.prisma.login.findFirst({
      where: { 
        email,
        companyCode,
      },
    });

    if (!login) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // 3. Generate and send new OTP
    const otp = await this.mfaService.generateOtpToken(login.id);
    await this.mfaService.sendOtpEmail(login.email, otp);

    return {
      success: true,
      message: 'Verification code sent',
      maskedEmail: this.mfaService.maskEmail(login.email),
    };
  }
}
