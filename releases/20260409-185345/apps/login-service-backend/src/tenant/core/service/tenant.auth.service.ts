/*
 * tenantAuth.service.ts (TEMPORARILY DISABLED)
 * --------------------------------------------------
 * NOTE: This service was using login and mfaToken models from the wrong database.
 * Authentication is now handled by the central auth system.
 * This service needs to be refactored or removed.
 * --------------------------------------------------
 */

import { Injectable } from '@nestjs/common';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';

@Injectable()
export class TenantAuthService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
  ) {}

  /**
   * ==================================================
   * LOGIN (TEMPORARILY DISABLED)
   * ==================================================
   */
  async login(input: {
    connection: {
      dbName: string;
      host: string;
      username: string;
      password: string;
    };
    email: string;
    password: string;
    ip: string;
  }) {
    throw new Error('This service is deprecated. Use central auth system instead.');
  }

  /**
   * ==================================================
   * VERIFY MFA (TEMPORARILY DISABLED)
   * ==================================================
   */
  async verifyMfa(
    connection: {
      dbName: string;
      host: string;
      username: string;
      password: string;
    },
    email: string,
    otp: string,
  ) {
    throw new Error('This service is deprecated. Use central auth system instead.');
  }
}

