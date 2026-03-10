/**
 * account-security.service.ts
 * Service to handle account security features such as account lockout and failed login attempt tracking.
 * It locks accounts after a certain number of failed attempts and automatically unlocks them after a specified duration.
 * It also resets failed attempts after a certain time has passed since the last failed attempt.
 */
import { Injectable } from '@nestjs/common';
import { CentralPrismaService } from '../../../lib/prisma/central.prisma.service';

@Injectable()
export class AccountSecurityService {
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCK_DURATION_MINUTES = 5;
  private readonly RESET_ATTEMPTS_AFTER_MINUTES = 5; // Reset failed attempts after 15 minutes

  constructor(private readonly prisma: CentralPrismaService) {}

  /**
   * Check if account is locked and should remain locked
   * @param loginId - Login ID
   * @returns Object with isLocked flag and remaining lock time in seconds
   */
  async checkAccountLock(loginId: string): Promise<{ isLocked: boolean; remainingSeconds?: number }> {
    const login = await this.prisma.login.findUnique({
      where: { id: loginId },
      select: { status: true, lockedAt: true, failedAttempts: true },
    });

    if (!login || login.status !== 'locked' || !login.lockedAt) {
      return { isLocked: false };
    }

    const lockExpiry = new Date(login.lockedAt);
    lockExpiry.setMinutes(lockExpiry.getMinutes() + this.LOCK_DURATION_MINUTES);

    const now = new Date();
    if (now > lockExpiry) {
      // Lock has expired, auto-unlock
      await this.unlockAccount(loginId);
      return { isLocked: false };
    }

    const remainingSeconds = Math.ceil((lockExpiry.getTime() - now.getTime()) / 1000);
    return { isLocked: true, remainingSeconds };
  }

  /**
   * Check and reset failed attempts if enough time has passed
   * @param loginId - Login ID
   * @returns Whether failed attempts were reset
   */
  async checkAndResetFailedAttempts(loginId: string): Promise<boolean> {
    const login = await this.prisma.login.findUnique({
      where: { id: loginId },
      select: { failedAttempts: true },
    });

    if (!login || login.failedAttempts === 0) {
      return false;
    }

    // Find the most recent failed login attempt from login history
    const lastFailedAttempt = await this.prisma.centralLoginHistory.findFirst({
      where: {
        loginId: loginId,
        success: false,
      },
      orderBy: { loginAt: 'desc' },
      select: { loginAt: true },
    });

    if (!lastFailedAttempt) {
      // No failed attempts in history, reset counter
      console.log(`Resetting failed attempts for ${loginId}: No failed attempts in history`);
      await this.prisma.login.update({
        where: { id: loginId },
        data: { failedAttempts: 0 },
      });
      return true;
    }

    const now = new Date();
    const timeSinceLastFailure = now.getTime() - lastFailedAttempt.loginAt.getTime();
    const resetThresholdMs = this.RESET_ATTEMPTS_AFTER_MINUTES * 60 * 1000;
    const minutesSinceLastFailure = Math.floor(timeSinceLastFailure / (60 * 1000));

    console.log(`Login ${loginId}: ${minutesSinceLastFailure} minutes since last failure (threshold: ${this.RESET_ATTEMPTS_AFTER_MINUTES} minutes)`);

    if (timeSinceLastFailure > resetThresholdMs) {
      // Reset failed attempts due to time passage
      console.log(`Resetting failed attempts for ${loginId}: ${minutesSinceLastFailure} minutes > ${this.RESET_ATTEMPTS_AFTER_MINUTES} minutes`);
      await this.prisma.login.update({
        where: { id: loginId },
        data: { failedAttempts: 0 },
      });
      return true;
    }

    return false;
  }
  /**
   * Increment failed login attempts and lock if threshold reached
   * @param loginId - Login ID
   */
  async incrementFailedAttempts(loginId: string): Promise<void> {
    // First, check if we should reset failed attempts due to time passage
    await this.checkAndResetFailedAttempts(loginId);

    const login = await this.prisma.login.findUnique({
      where: { id: loginId },
      select: { failedAttempts: true },
    });

    if (!login) return;

    const newFailedAttempts = login.failedAttempts + 1;

    if (newFailedAttempts >= this.MAX_FAILED_ATTEMPTS) {
      await this.lockAccount(loginId);
    } else {
      await this.prisma.login.update({
        where: { id: loginId },
        data: { failedAttempts: newFailedAttempts },
      });
    }
  }

  /**
   * Lock an account
   * @param loginId - Login ID
   */
  async lockAccount(loginId: string): Promise<void> {
    await this.prisma.login.update({
      where: { id: loginId },
      data: {
        status: 'locked',
        lockedAt: new Date(),
        failedAttempts: this.MAX_FAILED_ATTEMPTS,
      },
    });
  }

  /**
   * Unlock an account and reset failed attempts
   * @param loginId - Login ID
   */
  async unlockAccount(loginId: string): Promise<void> {
    await this.prisma.login.update({
      where: { id: loginId },
      data: {
        status: 'active',
        lockedAt: null,
        failedAttempts: 0,
      },
    });
  }

  /**
   * Reset failed attempts counter on successful login
   * @param loginId - Login ID
   */
  async resetFailedAttempts(loginId: string): Promise<void> {
    await this.prisma.login.update({
      where: { id: loginId },
      data: {
        failedAttempts: 0,
        lastLoginAt: new Date(),
      },
    });
  }
}
