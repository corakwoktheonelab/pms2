export interface User {
  id: string;
  centralUserId?: string;
  fullName: string;
  contactEmail: string;
  phoneNumber?: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  status: string;
  role: string;
  department?: string;
  isActive?: boolean;
  createdAt: Date;
  updatedAt?: Date;
}

export interface UserRequest {
  id: string;
  tenantCode: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  personalId?: string;
  departmentId?: string;
  department?: string;
  roleIds?: string[];
  roleName?: string;
  permissionCodes?: string[];
  status: string;
  requestSource: 'manual' | 'excel_import' | 'api' | 'sync';
  submittedBy?: string;
  reviewedBy?: string;
  reviewedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface CreateUserPayload {
  fullName: string;
  contactEmail: string;
  phoneNumber?: string;
  departmentId?: string;
  roleId?: string;
  roleName?: string;
  permissions?: string[];
  notes?: string;
  requestSource?: 'manual' | 'excel_import' | 'api' | 'sync';
  requestedBy?: string;
  requestedByEmail?: string;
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
