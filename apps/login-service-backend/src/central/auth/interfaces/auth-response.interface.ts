export interface LoginResponse {
  success: boolean;
  mfaRequired: boolean;
  passwordChangeRequired?: boolean;
  message?: string;
  maskedEmail?: string;
  token?: string;
  ticket?: string;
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
  ticket?: string;
  redirectUrl: string;
  passwordChangeRequired?: boolean;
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
  expiresAt?: string;
}

export interface ServiceTicketResponse {
  success: boolean;
  ticket: string;
  expiresInSeconds: number;
  expiresAt: string;
  serviceKey: string | null;
}

export interface ExchangeTicketResponse {
  success: boolean;
  sessionToken: string;
  expiresInSeconds: number;
  expiresAt: string;
  context: {
    contextVersion: number;
    user: {
      id: string;
      email: string;
      companyCode: string;
      accountType: string;
    };
    role: {
      displayRoleKey: string;
      tenantRoleName: string | null;
      permissions: string[];
    };
    serviceContext: {
      accessModel: string;
      serviceKey: string;
    };
  };
}

export interface ErrorResponse {
  success: false;
  message: string;
  code?: string;
  details?: any;
}
