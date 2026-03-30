import {
  BadGatewayException,
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { QueryChangeLogsDto } from './dto/query-change-logs.dto';
import { UpdateEndpointDto } from './dto/update-endpoint.dto';

type HeaderMap = Record<string, string | undefined>;
type RegistryTenant = {
  id: string;
  companyCode?: string | null;
  tenantSeq?: number | null;
};

@Injectable()
export class ControlPlaneService {
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl =
      process.env.CENTRAL_CONTROL_BASE_URL ||
      process.env.CENTRAL_ADMIN_BASE_URL ||
      'http://login-service-backend:5002';
  }

  listEndpoints(headers: HeaderMap, status?: 'active' | 'draining' | 'disabled') {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return this.forward('GET', `/api/admin/tenant-db-endpoints${query}`, headers);
  }

  listRegistryTenants(
    headers: HeaderMap,
    query?: { status?: string; companyCode?: string; limit?: number },
  ) {
    const params = new URLSearchParams();
    if (query?.status) params.set('status', query.status);
    if (query?.companyCode) params.set('companyCode', query.companyCode);
    if (query?.limit) params.set('limit', String(query.limit));
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return this.forward('GET', `/api/services/tenant-registry/tenants${suffix}`, headers);
  }

  async getEndpoint(headers: HeaderMap, tenantRef: string) {
    const tenantId = await this.resolveTenantId(headers, tenantRef);
    return this.forward('GET', `/api/admin/tenant-db-endpoints/${encodeURIComponent(tenantId)}`, headers);
  }

  async updateEndpoint(headers: HeaderMap, tenantRef: string, body: UpdateEndpointDto) {
    const tenantId = await this.resolveTenantId(headers, tenantRef);
    return this.forward(
      'PATCH',
      `/api/admin/tenant-db-endpoints/${encodeURIComponent(tenantId)}`,
      headers,
      body,
    );
  }

  async activateEndpoint(headers: HeaderMap, tenantRef: string) {
    const tenantId = await this.resolveTenantId(headers, tenantRef);
    return this.forward('POST', `/api/admin/tenant-db-endpoints/${encodeURIComponent(tenantId)}/activate`, headers);
  }

  async drainEndpoint(headers: HeaderMap, tenantRef: string) {
    const tenantId = await this.resolveTenantId(headers, tenantRef);
    return this.forward('POST', `/api/admin/tenant-db-endpoints/${encodeURIComponent(tenantId)}/drain`, headers);
  }

  async testConnection(
    headers: HeaderMap,
    tenantRef: string,
    body?: { dbPassword?: string; credentialRef?: string },
  ) {
    const tenantId = await this.resolveTenantId(headers, tenantRef);
    return this.forward(
      'POST',
      `/api/admin/tenant-db-endpoints/${encodeURIComponent(tenantId)}/test-connection`,
      headers,
      body || {},
    );
  }

  queryChangeLogs(headers: HeaderMap, query: QueryChangeLogsDto) {
    const params = new URLSearchParams();

    if (query.tenantId) params.set('tenantId', query.tenantId);
    if (query.companyCode) params.set('tenantCode', query.companyCode);
    else if (query.tenantCode) params.set('tenantCode', query.tenantCode);
    if (query.from) params.set('from', query.from);
    if (query.to) params.set('to', query.to);
    if (query.page) params.set('page', String(query.page));
    if (query.limit) params.set('limit', String(query.limit));

    const suffix = params.toString() ? `?${params.toString()}` : '';

    return this.forward('GET', `/api/admin/tenant-db-change-logs${suffix}`, headers);
  }

  submitTenantUserApprovals(
    headers: HeaderMap,
    body: {
      tenantId: string;
      companyCode: string;
      requestedBy?: string;
      requestedByEmail?: string;
      batchName?: string;
      batchNotes?: string;
      users: Array<{
        fullName: string;
        contactEmail: string;
        phoneNumber?: string;
        roleAssignment?: string;
        permissions?: string[];
        notes?: string;
        passwordOption?: 'auto' | 'manual';
        manualPassword?: string;
      }>;
    },
  ) {
    return this.forward('POST', '/api/services/tenant-registry/tenant-user-approvals', headers, body);
  }

  decideTenantUserApproval(
    headers: HeaderMap,
    requestId: string,
    body: {
      status: 'approved' | 'rejected';
      reviewedBy?: string;
      reviewedByEmail?: string;
      reviewComment?: string;
    },
  ) {
    return this.forward(
      'POST',
      `/api/services/tenant-registry/tenant-user-approvals/${encodeURIComponent(requestId)}/decision`,
      headers,
      body,
    );
  }

  provisionTenantUser(
    headers: HeaderMap,
    body: {
      tenantId: string;
      companyCode: string;
      requestedBy?: string;
      requestedByEmail?: string;
      fullName: string;
      contactEmail: string;
      phoneNumber?: string;
      roleAssignment?: string;
      permissions?: string[];
      notes?: string;
      passwordOption?: 'auto' | 'manual';
      manualPassword?: string;
    },
  ) {
    return this.forward('POST', '/api/services/tenant-registry/tenant-users/provision', headers, body);
  }

  private async forward(
    method: 'GET' | 'POST' | 'PATCH',
    path: string,
    incomingHeaders: HeaderMap,
    body?: unknown,
  ) {
    const auth = this.extractAuthHeader(incomingHeaders);

    const url = `${this.baseUrl}${path}`;
    const response = await fetch(url, {
      method,
      headers: {
        Authorization: auth,
        'Content-Type': 'application/json',
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }).catch((error) => {
      throw new BadGatewayException(`Failed to reach central control-plane API: ${error}`);
    });

    const text = await response.text();
    const payload = this.parseJson(text);

    if (!response.ok) {
      const normalized =
        payload && typeof payload === 'object'
          ? payload
          : {
              message: `Central control-plane API returned ${response.status}`,
              upstreamBody: payload ?? text,
            };
      throw new HttpException(normalized as Record<string, unknown>, response.status);
    }

    return payload ?? text;
  }

  private extractAuthHeader(headers: HeaderMap): string {
    const raw = headers.authorization || headers.Authorization;
    if (!raw) {
      throw new UnauthorizedException('Authorization header is required');
    }
    return raw;
  }

  private async resolveTenantId(headers: HeaderMap, tenantRef: string): Promise<string> {
    const normalizedRef = String(tenantRef || '').trim();
    if (!normalizedRef) {
      throw new UnauthorizedException('Tenant reference is required');
    }

    const tenantsPayload = await this.listRegistryTenants(headers, { limit: 500 });
    const tenants = this.extractRegistryTenants(tenantsPayload);
    const normalizedCode = normalizedRef.toUpperCase();
    const matched = tenants.find((tenant) => {
      if (tenant.id === normalizedRef) return true;
      if (String(tenant.companyCode || '').trim().toUpperCase() === normalizedCode) return true;
      const tenantSeq = Number(tenant.tenantSeq);
      if (Number.isFinite(tenantSeq) && tenantSeq > 0) {
        return normalizedRef.toLowerCase() === `tenant_${String(tenantSeq).padStart(5, '0')}`;
      }
      return false;
    });

    if (!matched) {
      throw new UnauthorizedException(`Tenant not found: ${tenantRef}`);
    }

    return matched.id;
  }

  private extractRegistryTenants(payload: unknown): RegistryTenant[] {
    const rows =
      payload &&
      typeof payload === 'object' &&
      Array.isArray((payload as { tenants?: unknown[] }).tenants)
        ? ((payload as { tenants: RegistryTenant[] }).tenants ?? [])
        : [];

    return rows.filter((row) => row && typeof row === 'object' && typeof row.id === 'string');
  }

  private parseJson(raw: string): unknown {
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
}
