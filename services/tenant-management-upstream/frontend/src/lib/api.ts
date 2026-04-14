import axios from 'axios';

export const apiClient = axios.create({
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

function isLoopbackUrl(raw: string): boolean {
  const value = String(raw || '').trim();
  if (!value) return false;
  try {
    const u = new URL(value);
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '::1';
  } catch {
    return value.includes('localhost') || value.includes('127.0.0.1');
  }
}

function resolveRuntimeBaseUrl(): string {
  if (typeof window === 'undefined') {
    const ssrUrl = String(process.env.NEXT_PUBLIC_BACKEND_URL || '').trim();
    return ssrUrl || 'http://localhost:31001';
  }

  const servicePort =
    Number((window as any).__SERVICE_CONFIG__?.services?.['tenant-mgmt-backend']?.port) || 31001;

  const runtimeConfigUrl =
    (window as any).__TENANT_MGMT_CONFIG__ &&
    typeof (window as any).__TENANT_MGMT_CONFIG__.backendUrl === 'string'
      ? String((window as any).__TENANT_MGMT_CONFIG__.backendUrl).trim()
      : '';
  if (runtimeConfigUrl && !isLoopbackUrl(runtimeConfigUrl)) return runtimeConfigUrl;

  const envUrl = String(process.env.NEXT_PUBLIC_BACKEND_URL || '').trim();
  if (envUrl && !isLoopbackUrl(envUrl)) {
    return envUrl;
  }

  // Legacy UAT topology: FE VM1(10.14.1.22), BE VM2(10.14.1.21:31002)
  if (window.location.hostname === '10.14.1.22' && servicePort === 31002) {
    return `${window.location.protocol}//10.14.1.21:${servicePort}`;
  }

  // Default: same host as frontend, backend port from service config.
  return `${window.location.protocol}//${window.location.hostname}:${servicePort}`;
}

apiClient.interceptors.request.use((config) => {
  config.baseURL = resolveRuntimeBaseUrl();
  return config;
});

export const authAPI = {
  exchange: (ticket: string) => apiClient.post('/api/auth/exchange', { ticket }),
  sessionContext: () => apiClient.get('/api/session/context'),
};

// Add company code to all requests
export const setCompanyCode = (companyCode: string) => {
  apiClient.defaults.headers['x-company-code'] = companyCode;
};

// Users API
export const usersAPI = {
  getAll: () => apiClient.get('/api/users'),
  getById: (id: string) => apiClient.get(`/api/users/${id}`),
  create: (data: any) => apiClient.post('/api/users', data),
  update: (id: string, data: any) => apiClient.put(`/api/users/${id}`, data),
  delete: (id: string) => apiClient.delete(`/api/users/${id}`),
};

// Tenant API
export const tenantAPI = {
  getSettings: () => apiClient.get('/api/tenant/settings'),
  getDepartments: () => apiClient.get('/api/tenant/departments'),
  getRoles: () => apiClient.get('/api/tenant/roles'),
};

export const centralAdminAPI = {
  listTenants: () => apiClient.get('/api/central-admin/tenants'),
  getTenant: (tenantCode: string) => apiClient.get(`/api/central-admin/tenants/${tenantCode}`),
  updateTenantConnection: (tenantCode: string, data: any) =>
    apiClient.patch(`/api/central-admin/tenants/${tenantCode}/connection`, data),
  testTenantConnection: (tenantCode: string, data: any = {}) =>
    apiClient.post(`/api/central-admin/tenants/${tenantCode}/test-connection`, data),
  listTenantUsers: (tenantCode: string) => apiClient.get(`/api/central-admin/tenants/${tenantCode}/users`),
};
