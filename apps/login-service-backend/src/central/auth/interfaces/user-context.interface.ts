export enum UserRole {
  CENTRAL_ADMIN = 'CENTRAL_ADMIN',
  TENANT_ADMIN = 'TENANT_ADMIN',
  TENANT_USER = 'TENANT_USER',
}

export interface UserContext {
  userId: string;
  email: string;
  role?: UserRole | string;
  sid?: string;
  companyCode?: string;
  accountType?: string;
  systemRole?: string | null;
  roles?: string[];
  tenantId?: string;
  redirectUrl?: string;
}

export interface JwtPayload {
  sid?: string;
  sub: string;           // User ID
  email: string;
  companyCode?: string;
  accountType?: string;
  role?: UserRole | string;
  systemRole?: string | null;
  roles?: string[];
  tenantId?: string;
  iat?: number;          // Issued at
  exp?: number;          // Expiration
}
