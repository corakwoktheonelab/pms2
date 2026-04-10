export type TenantAdminProvisionRequestedEvent = {
  requestId: string;
  correlationId?: string | null;
  tenantId: string;
  companyCode: string;
  contactEmail: string;
  contactPersonName: string;
  telephoneNumber?: string | null;
  requestedBy?: string | null;
};
