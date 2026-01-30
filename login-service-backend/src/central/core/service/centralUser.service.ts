/* centralUser.service.ts
*/

import { Injectable } from '@nestjs/common';
import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';
import * as bcrypt from 'bcrypt';

const MAX_FAILED_ATTEMPTS = 3;
const LOCK_DURATION_SECONDS = 5 * 60; // 5 min

@Injectable()
export class CentralUserService {
  constructor(private readonly centralDb: CentralPrismaService) {}

  /**
   * Central admin login
   */
  async login(usernameOrEmail: string, password: string) {
    const user = await this.centralDb.centralUser.findFirst({
      where: {
        OR: [
          { username: usernameOrEmail },
          { email: usernameOrEmail },
        ],
      },
    });

    if (!user) throw new Error('Invalid username or password');

    // 1️⃣ Check lockout
    await this.checkLock(user);

    // 2️⃣ Verify password
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return this.failedLogin(user.id, user.failedAttempts);

    // 3️⃣ Successful login
    await this.centralDb.centralUser.update({
      where: { id: user.id },
      data: {
        failedAttempts: 0,
        lockedAt: null,
        status: 'active',
      },
    });

    return {
      success: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
      },
    };
  }

  /**
   * Account lock check
   */
  private async checkLock(user) {
    if (user.status !== 'locked' || !user.locked_at) return;

    const diff =
      (Date.now() - new Date(user.locked_at).getTime()) / 1000;

    if (diff < LOCK_DURATION_SECONDS) {
      throw new Error(
        `Account locked. Try again in ${Math.ceil(
          LOCK_DURATION_SECONDS - diff
        )} seconds.`,
      );
    }

    // Auto-unlock
    await this.centralDb.centralUser.update({
      where: { id: user.id },
      data: { status: 'active', lockedAt: null, failedAttempts: 0 },
    });
  }

  /**
   * Handle incorrect password
   */
  private async failedLogin(id: string, attempts: number) {
    const next = attempts + 1;

    if (next >= MAX_FAILED_ATTEMPTS) {
      await this.centralDb.centralUser.update({
        where: { id },
        data: {
          failedAttempts: next,
          lockedAt: new Date(),
          status: 'locked',
        },
      });

      throw new Error('Account locked for 5 minutes.');
    }

    await this.centralDb.centralUser.update({
      where: { id },
      data: { failedAttempts: next },
    });

    throw new Error('Invalid username or password');
  }
}
