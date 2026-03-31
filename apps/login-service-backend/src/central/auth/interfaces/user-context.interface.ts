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
  displayRoleKey?: string;
  systemRole?: string | null;
  tenantRoleName?: string | null;
  roles?: string[];
  tenantId?: string;
  serviceKey?: string | null;
  redirectUrl?: string;
}

export interface JwtPayload {
  sid?: string;
  sub: string;           // User ID
  email: string;
  companyCode?: string;
  accountType?: string;
  role?: UserRole | string;
  displayRoleKey?: string;
  systemRole?: string | null;
  tenantRoleName?: string | null;
  roles?: string[];
  tenantId?: string;
  serviceKey?: string | null;
  iat?: number;          // Issued at
  exp?: number;          // Expiration
}
