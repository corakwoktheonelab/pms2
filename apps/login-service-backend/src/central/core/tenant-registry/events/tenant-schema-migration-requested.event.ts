export type TenantSchemaMigrationRequestedEvent = {
  requestId: string;
  correlationId?: string | null;
  tenantId: string;
  companyCode: string;
  dbName?: string | null;
  dbHost?: string | null;
  requestedBy?: string | null;
};
