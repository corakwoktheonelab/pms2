export enum TenantUserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

export interface TenantUserValidation {
  exists: boolean;
  status?: TenantUserStatus;
  userId?: string;
  personalInfo?: {
    firstName: string;
    lastName?: string;
    displayName?: string;
  };
  message?: string;
}
