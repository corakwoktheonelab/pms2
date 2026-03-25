import axios from 'axios';

export const apiClient = axios.create({
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function resolveRuntimeBaseUrl(): string {
  if (typeof window === 'undefined') {
    return process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:31001';
  }

  const runtimeConfigUrl =
    (window as any).__TENANT_MGMT_CONFIG__ &&
    typeof (window as any).__TENANT_MGMT_CONFIG__.backendUrl === 'string'
      ? String((window as any).__TENANT_MGMT_CONFIG__.backendUrl).trim()
      : '';
  if (runtimeConfigUrl && !runtimeConfigUrl.includes('localhost') && !runtimeConfigUrl.includes('127.0.0.1')) {
    return runtimeConfigUrl;
  }

  const envUrl = String(process.env.NEXT_PUBLIC_BACKEND_URL || '').trim();
  if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
    return envUrl;
  }

  // UAT topology: FE on VM1(10.14.1.22), BE on VM2(10.14.1.21)
  if (window.location.hostname === '10.14.1.22') {
    return `${window.location.protocol}//10.14.1.21:31001`;
  }

  return `${window.location.protocol}//${window.location.hostname}:31001`;
}

apiClient.interceptors.request.use((config) => {
  config.baseURL = resolveRuntimeBaseUrl();

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token') || localStorage.getItem('authToken');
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
  getTenant: (tenantCode: string) => apiClient.get(`/api/central-admin/tenants/${tenantCode}`),
  updateTenantConnection: (tenantCode: string, data: any) =>
    apiClient.patch(`/api/central-admin/tenants/${tenantCode}/connection`, data),
  testTenantConnection: (tenantCode: string, data: any = {}) =>
    apiClient.post(`/api/central-admin/tenants/${tenantCode}/test-connection`, data),
  listTenantUsers: (tenantCode: string) => apiClient.get(`/api/central-admin/tenants/${tenantCode}/users`),
};
