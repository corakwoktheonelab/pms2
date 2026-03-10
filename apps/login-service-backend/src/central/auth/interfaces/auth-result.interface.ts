export enum AuthStatus {
  SUCCESS = 'SUCCESS',
  MFA_REQUIRED = 'MFA_REQUIRED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED = 'ACCOUNT_LOCKED',
  ACCOUNT_DISABLED = 'ACCOUNT_DISABLED',
  TENANT_INACTIVE = 'TENANT_INACTIVE',
  USER_NOT_ONBOARDED = 'USER_NOT_ONBOARDED',
}

export interface AuthResult {
  status: AuthStatus;
  userId?: string;
  email?: string;
  requiresMfa?: boolean;
  lockTimeRemaining?: number;
  message?: string;
}
