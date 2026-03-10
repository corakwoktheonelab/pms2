export enum TenantUserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  PENDING = 'PENDING',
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
