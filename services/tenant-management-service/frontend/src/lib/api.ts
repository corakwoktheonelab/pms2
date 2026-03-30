import axios from 'axios';

export const apiClient = axios.create({
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function isLikelyDockerServiceHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return false;
  if (host === 'localhost' || host === '127.0.0.1') return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return false;
  return !host.includes('.');
}

function isBrowserReachableUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;

  try {
    const parsed = new URL(value);
    const host = parsed.hostname.trim().toLowerCase();

    if (!host) return false;
    if (typeof window === 'undefined') return true;
    if (host === window.location.hostname.toLowerCase()) return true;
    if (host === 'localhost' || host === '127.0.0.1') return true;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return true;
    if (isLikelyDockerServiceHost(host)) return false;
    return true;
  } catch {
    return false;
  }
}

function resolveRuntimeBaseUrl(): string {
  const localDefault = 'http://localhost:3101';

  if (typeof window === 'undefined') {
    return process.env.NEXT_PUBLIC_BACKEND_URL || localDefault;
  }

  const runtimeConfigUrl =
    (window as any).__TENANT_MGMT_CONFIG__ &&
    typeof (window as any).__TENANT_MGMT_CONFIG__.backendUrl === 'string'
      ? String((window as any).__TENANT_MGMT_CONFIG__.backendUrl).trim()
      : '';
  if (isBrowserReachableUrl(runtimeConfigUrl)) {
    return runtimeConfigUrl;
  }

  const envUrl = String(process.env.NEXT_PUBLIC_BACKEND_URL || '').trim();
  if (isBrowserReachableUrl(envUrl)) {
    return envUrl;
  }

  // UAT topology: FE on VM1(10.14.1.22), BE on VM2(10.14.1.21)
  if (window.location.hostname === '10.14.1.22') {
    return `${window.location.protocol}//10.14.1.21:31001`;
  }

  return `${window.location.protocol}//${window.location.hostname}:3101`;
}

apiClient.interceptors.request.use((config) => {
  config.baseURL = resolveRuntimeBaseUrl();

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('authToken') || localStorage.getItem('access_token');
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Add company code to all requests
export const setCompanyCode = (companyCode: string) => {
  apiClient.defaults.headers['x-company-code'] = companyCode;
};

// Users API
export const usersAPI = {
  getAll: () => apiClient.get('/api/users'),
  getById: (id: string) => apiClient.get(`/api/users/${id}`),
  create: (data: any) => apiClient.post('/api/users', data),
  createRequests: (data: any) => apiClient.post('/api/users/requests', data),
  listRequests: (status?: string) =>
    apiClient.get('/api/users/requests', {
      params: status ? { status } : undefined,
    }),
  selfApproveRequest: (id: string, data: any) => apiClient.post(`/api/users/requests/${id}/self-approve`, data),
  activate: (id: string, data: any) => apiClient.post(`/api/users/${id}/activate`, data),
  deactivate: (id: string, data: any) => apiClient.post(`/api/users/${id}/deactivate`, data),
  suspend: (id: string, data: any) => apiClient.post(`/api/users/${id}/suspend`, data),
  update: (id: string, data: any) => apiClient.put(`/api/users/${id}`, data),
  delete: (id: string) => apiClient.delete(`/api/users/${id}`),
};

// Tenant API
export const tenantAPI = {
  getSettings: () => apiClient.get('/api/tenant/settings'),
  getDepartments: () => apiClient.get('/api/tenant/departments'),
  getRoles: () => apiClient.get('/api/tenant/roles'),
  createDepartment: (data: any) => apiClient.post('/api/tenant/departments', data),
  createRole: (data: any) => apiClient.post('/api/tenant/roles', data),
};

export const centralAdminAPI = {
  listTenants: () => apiClient.get('/api/central-admin/tenants'),
  getTenant: (tenantId: string) => apiClient.get(`/api/central-admin/tenants/${tenantId}`),
  updateTenantConnection: (tenantId: string, data: any) =>
    apiClient.patch(`/api/central-admin/tenants/${tenantId}/connection`, data),
  testTenantConnection: (tenantId: string, data: any = {}) =>
    apiClient.post(`/api/central-admin/tenants/${tenantId}/test-connection`, data),
  listTenantUsers: (tenantId: string) => apiClient.get(`/api/central-admin/tenants/${tenantId}/users`),
};
