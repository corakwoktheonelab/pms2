export type TenantDatabaseProvisionRequestedEvent = {
  requestId: string;
  correlationId?: string | null;
  tenantId: string;
  companyCode: string;
  databaseHostingType: 'self-hosted' | 'service-provider';
  databaseConnectionDetails?: Record<string, unknown> | null;
  requestedBy?: string | null;
};
