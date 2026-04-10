export enum UserRole {
  CENTRAL_ADMIN = 'CENTRAL_ADMIN',
  TENANT_ADMIN = 'TENANT_ADMIN',
  TENANT_USER = 'TENANT_USER',
}

export interface UserContext {
  userId: string;
  email: string;
  role: UserRole;
  tenantId?: string;
  redirectUrl: string;
}

export interface JwtPayload {
  sub: string;           // User ID
  email: string;
  role: UserRole;
  tenantId?: string;
  iat?: number;          // Issued at
  exp?: number;          // Expiration
}
