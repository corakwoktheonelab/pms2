import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { ServiceJwtPayload } from './interfaces/service-session.interface';

type AccessAssignment = {
  companyCode: string;
  accessRole: string | null;
  isDefault: boolean;
};

@Injectable()
export class TenantAccessService {
  private readonly centralCompanyCodes = new Set(['ADMIN', 'HQ', 'CENTRAL']);

  constructor(private readonly prisma: PrismaService) {}

  async resolveEffectiveCompanyCode(
    payload: ServiceJwtPayload,
    requestedCompanyCode?: string,
  ) {
    const requested = this.normalizeCompanyCode(requestedCompanyCode);
    const sessionCompanyCode = this.normalizeCompanyCode(payload.companyCode);
    const accountType = this.normalizeAccountType(payload.accountType);
    const email = this.normalizeEmail(payload.email);
    const userSub = this.normalizeString(payload.sub);

    if (!email && !userSub) {
      throw new UnauthorizedException('Session is missing a CRA user identity.');
    }

    if (!this.isCentralAccount(accountType, sessionCompanyCode)) {
      if (!sessionCompanyCode) {
        throw new BadRequestException(
          'Tenant-scoped session is missing companyCode.',
        );
      }

      if (requested && requested !== sessionCompanyCode) {
        throw new ForbiddenException(
          `Tenant-scoped accounts cannot switch from ${sessionCompanyCode} to ${requested}.`,
        );
      }

      return sessionCompanyCode;
    }

    const assignments = await this.listAssignments(email, userSub);
    if (requested) {
      if (!assignments.some((assignment) => assignment.companyCode === requested)) {
        throw new ForbiddenException(
          `This central account is not assigned to tenant ${requested}.`,
        );
      }
      return requested;
    }

    if (assignments.length === 0) {
      throw new ForbiddenException(
        'This central account does not have any CRA tenant access assignment.',
      );
    }

    const defaultAssignment =
      assignments.find((assignment) => assignment.isDefault) ||
      (assignments.length === 1 ? assignments[0] : null);

    if (!defaultAssignment) {
      throw new BadRequestException(
        'Multiple CRA tenant assignments are available. Specify x-target-company-code.',
      );
    }

    return defaultAssignment.companyCode;
  }

  async describeSessionAccess(
    payload: ServiceJwtPayload,
    requestedCompanyCode?: string,
  ) {
    const requested = this.normalizeCompanyCode(requestedCompanyCode) || null;
    const sessionCompanyCode = this.normalizeCompanyCode(payload.companyCode) || null;
    const accountType = this.normalizeAccountType(payload.accountType);
    const email = this.normalizeEmail(payload.email);
    const userSub = this.normalizeString(payload.sub);
    const isCentral = this.isCentralAccount(accountType, sessionCompanyCode);

    const assignments = isCentral
      ? await this.listAssignments(email, userSub)
      : sessionCompanyCode
        ? [
            {
              companyCode: sessionCompanyCode,
              accessRole: 'session-company',
              isDefault: true,
            },
          ]
        : [];

    let effectiveCompanyCode: string | null = null;
    let selectionRequired = false;
    let resolutionMessage: string | null = null;

    try {
      effectiveCompanyCode = await this.resolveEffectiveCompanyCode(
        payload,
        requested || undefined,
      );
    } catch (error) {
      selectionRequired =
        error instanceof BadRequestException || assignments.length > 1;
      resolutionMessage =
        error instanceof Error ? error.message : 'Tenant access is unavailable.';
    }

    return {
      routingMode: isCentral ? 'central-access-map' : 'session-company',
      sessionCompanyCode,
      requestedCompanyCode: requested,
      effectiveCompanyCode,
      selectionRequired,
      resolutionMessage,
      availableCompanies: assignments.map((assignment) => ({
        companyCode: assignment.companyCode,
        accessRole: assignment.accessRole,
        isDefault: assignment.isDefault,
      })),
    };
  }

  private async listAssignments(email: string, userSub: string | null) {
    const orClauses = [
      ...(email ? [{ userEmail: email }] : []),
      ...(userSub ? [{ userSub }] : []),
    ];

    if (!orClauses.length) {
      return [] as AccessAssignment[];
    }

    const rows = await this.prisma.client.craUserTenantAccess?.findMany({
      where: {
        status: 'active',
        OR: orClauses,
      },
      orderBy: [{ isDefault: 'desc' }, { targetCompanyCode: 'asc' }],
    });

    return rows.map((row) => ({
      companyCode: this.normalizeCompanyCode(row.targetCompanyCode),
      accessRole: row.accessRole,
      isDefault: row.isDefault,
    }));
  }

  private isCentralAccount(accountType: string, companyCode: string) {
    return (
      accountType.startsWith('central_') ||
      this.centralCompanyCodes.has(companyCode)
    );
  }

  private normalizeCompanyCode(value: unknown) {
    return String(value || '').trim().toUpperCase();
  }

  private normalizeAccountType(value: unknown) {
    return String(value || '').trim().toLowerCase();
  }

  private normalizeEmail(value: unknown) {
    return String(value || '').trim().toLowerCase();
  }

  private normalizeString(value: unknown) {
    const normalized = String(value || '').trim();
    return normalized || null;
  }
}
