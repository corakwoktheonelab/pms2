export interface User {
  id: string;
  centralUserId: string;
  firstName: string;
  lastName?: string;
  displayName?: string;
  status: string;
  role: string;
  department?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface CreateUserPayload {
  centralUserId: string;
  firstName: string;
  lastName?: string;
  displayName?: string;
  role?: string;
  departmentId?: string;
}

export interface TenantSettings {
  id: string;
  companyCode: string;
  maxAccountNo: number;
  defaultTimezone: string;
  defaultLocale: string;
}

export interface Department {
  id: string;
  departmentName: string;
  parentId?: string;
  status: string;
}

export interface Role {
  id: string;
  roleName: string;
  roleType: string;
}
