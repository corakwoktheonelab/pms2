import type { Request } from 'express';

export interface ServiceJwtPayload {
  typ?: string;
  iss?: string;
  aud?: string | string[];
  iat?: number;
  nbf?: number;
  jti?: string;
  serviceKey?: string;
  sub?: string;
  email?: string;
  companyCode?: string;
  accountType?: string;
  displayRoleKey?: string;
  systemRole?: string;
  tenantRoleName?: string | null;
  roles?: string[];
  exp?: number;
  [key: string]: unknown;
}

export interface AuthenticatedRequest extends Request {
  token?: string;
  user?: ServiceJwtPayload;
}
