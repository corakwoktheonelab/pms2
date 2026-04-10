import { Injectable } from '@nestjs/common';
import { DataServiceClientService } from '../data-service-client/data-service-client.service';
import { TenantAccessService } from './tenant-access.service';
import type { ServiceJwtPayload } from './interfaces/service-session.interface';

type ResolvedCraTeamMember = {
  craRole: 'PRODUCT_LINE_MANAGER' | 'PSIRT_MANAGER' | 'COMPLIANCE_MANAGER';
} | null;

@Injectable()
export class CraTeamRoleService {
  constructor(
    private readonly tenantAccessService: TenantAccessService,
    private readonly dataServiceClient: DataServiceClientService,
  ) {}

  async resolveMember(
    payload: ServiceJwtPayload,
    requestedCompanyCode?: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        payload,
        requestedCompanyCode,
      );
    const email = String(payload.email || '').trim().toLowerCase();

    if (!email) {
      return {
        companyCode,
        member: null as ResolvedCraTeamMember,
      };
    }

    return {
      companyCode,
      member: await this.dataServiceClient.findCraTeamMemberByEmail(
        companyCode,
        email,
      ),
    };
  }

  async listMembers(
    payload: ServiceJwtPayload,
    requestedCompanyCode?: string,
  ) {
    const companyCode =
      await this.tenantAccessService.resolveEffectiveCompanyCode(
        payload,
        requestedCompanyCode,
      );

    return {
      companyCode,
      members: await this.dataServiceClient.listCraTeamMembers(companyCode),
    };
  }

  overrideRoleContext(
    baseRole: {
      displayRoleKey: string;
      tenantRoleName: string | null;
      permissions: string[];
    },
    member: ResolvedCraTeamMember,
  ) {
    if (!member) {
      return baseRole;
    }

    const mapped = this.mapRole(member.craRole);
    return {
      displayRoleKey: mapped.displayRoleKey,
      tenantRoleName: mapped.tenantRoleName,
      permissions: [
        ...baseRole.permissions,
        `cra_role:${member.craRole.toLowerCase()}`,
      ],
    };
  }

  private mapRole(craRole: 'PRODUCT_LINE_MANAGER' | 'PSIRT_MANAGER' | 'COMPLIANCE_MANAGER') {
    switch (craRole) {
      case 'PSIRT_MANAGER':
        return {
          displayRoleKey: 'psirt_manager',
          tenantRoleName: 'PSIRT Manager',
        };
      case 'COMPLIANCE_MANAGER':
        return {
          displayRoleKey: 'compliance_manager',
          tenantRoleName: 'Compliance Manager',
        };
      case 'PRODUCT_LINE_MANAGER':
      default:
        return {
          displayRoleKey: 'product_line_manager',
          tenantRoleName: 'Product Line Manager',
        };
    }
  }
}
