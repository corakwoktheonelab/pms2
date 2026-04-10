export type TenantUserProvisionRequestedEvent = {
  requestId?: string;
  tenantId?: string;
  companyCode?: string;
  requestedBy?: string;
  requestedByEmail?: string;
  fullName?: string;
  contactEmail?: string;
  phoneNumber?: string;
  roleAssignment?: string;
  permissions?: string[];
  notes?: string;
  passwordOption?: 'auto' | 'manual';
  manualPassword?: string;
  requestedAt?: string;
};

export type TenantUserProvisionResultEvent = {
  success: boolean;
  requestId?: string | null;
  companyCode?: string | null;
  tenantId?: string | null;
  centralUserId?: string | null;
  loginId?: string | null;
  email?: string | null;
  credentialDelivery?: string | null;
  credentialEmail?: string | null;
  fullName?: string | null;
  roleAssignment?: string | null;
  permissions?: string[];
  alreadyProvisioned?: boolean;
  message?: string;
  statusCode?: number;
  error?: string;
  completedAt?: string;
};
