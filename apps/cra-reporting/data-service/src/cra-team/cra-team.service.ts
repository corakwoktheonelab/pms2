import { BadRequestException, Injectable } from '@nestjs/common';
import type { CraTeamMember, CraTeamRole } from '@os/prisma-tools/tenant';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CraTeamService {
  constructor(private readonly prisma: PrismaService) {}

  async listMembers(companyCode: string) {
    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await prisma.tenant.findUnique({
      where: {
        companyCode,
      },
    });

    if (!tenant) {
      return [];
    }

    return prisma.craTeamMember.findMany({
      where: {
        tenantId: tenant.id,
        status: 'active',
      },
      orderBy: [{ craRole: 'asc' }, { displayName: 'asc' }, { userEmail: 'asc' }],
    });
  }

  async findMemberByEmail(companyCode: string, email: string) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      return null;
    }

    const prisma = await this.prisma.getTenantClient(companyCode);
    const tenant = await prisma.tenant.findUnique({
      where: {
        companyCode,
      },
    });

    if (!tenant) {
      return null;
    }

    return prisma.craTeamMember.findFirst({
      where: {
        tenantId: tenant.id,
        userEmail: normalizedEmail,
        status: 'active',
      },
    });
  }

  async resolveActiveMemberEmail(
    companyCode: string,
    value?: string | null,
  ) {
    const normalized = this.normalizeOptional(value);
    if (!normalized) {
      return null;
    }

    const members = await this.listMembers(companyCode);
    if (!members.length) {
      throw new BadRequestException(
        `Tenant ${companyCode} does not have any active CRA team members.`,
      );
    }

    const directMatch = this.findDirectMemberMatch(members, normalized);
    if (directMatch) {
      return directMatch.userEmail;
    }

    const roleMatch = this.findRoleAliasMatch(members, normalized);
    if (roleMatch) {
      return roleMatch.userEmail;
    }

    throw new BadRequestException(
      `Owner ${value} is not an active CRA team member in tenant ${companyCode}.`,
    );
  }

  private findDirectMemberMatch(
    members: CraTeamMember[],
    normalized: string,
  ) {
    const emailToken = this.extractEmailToken(normalized);
    if (emailToken) {
      const byEmail = members.find((item) => item.userEmail === emailToken);
      if (byEmail) {
        return byEmail;
      }
    }

    const byDisplayName = members.find(
      (item) => this.normalizeOptional(item.displayName) === normalized,
    );
    if (byDisplayName) {
      return byDisplayName;
    }

    return null;
  }

  private findRoleAliasMatch(
    members: CraTeamMember[],
    normalized: string,
  ) {
    const matches = members.filter((item) =>
      this.getRoleAliases(item.craRole).includes(normalized),
    );

    if (matches.length > 1) {
      throw new BadRequestException(
        `Owner ${normalized} matches multiple active CRA team members. Select a specific tenant member email instead.`,
      );
    }

    return matches[0] || null;
  }

  private getRoleAliases(role: CraTeamRole) {
    const label =
      role === 'PSIRT_MANAGER'
        ? 'psirt manager'
        : role === 'COMPLIANCE_MANAGER'
          ? 'compliance manager'
          : 'product line manager';

    return [
      String(role).trim().toLowerCase(),
      String(role).trim().toLowerCase().replace(/_/g, ' '),
      label,
    ];
  }

  private extractEmailToken(value: string) {
    const match = String(value || '')
      .trim()
      .toLowerCase()
      .match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/);
    return match?.[0] || '';
  }

  private normalizeOptional(value: string | null | undefined) {
    return String(value || '').trim().toLowerCase() || null;
  }
}
