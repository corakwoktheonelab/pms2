export interface LoginResponse {
  success: boolean;
  mfaRequired: boolean;
  message?: string;
  maskedEmail?: string;
  token?: string;
  redirectUrl?: string;
  user?: {
    id: string;
    email: string;
    displayName?: string;
    role: string;
    roleKey?: string;
    tenantRoleName?: string;
    accountType?: string;
    systemRole?: string | null;
    roles?: string[];
    companyCode: string;
    tenantId?: string;
  };
}

export interface AuthResponse {
  success: boolean;
  token: string;
  redirectUrl: string;
  user: {
    id: string;
    email: string;
    displayName?: string;
    role: string;
    roleKey?: string;
    tenantRoleName?: string;
    accountType?: string;
    systemRole?: string | null;
    roles?: string[];
    companyCode: string;
    tenantId?: string;
  };
}

export interface ResendResponse {
  success: boolean;
  message: string;
  maskedEmail: string;
}

export interface ErrorResponse {
  success: false;
  message: string;
  code?: string;
  details?: any;
}
