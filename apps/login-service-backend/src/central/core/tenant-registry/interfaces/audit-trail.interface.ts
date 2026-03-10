/**
 * Audit Trail Entry Interface
 */
export interface AuditTrailEntry {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  workflowType: string;
  timestamp: Date;
  ipAddress: string;
  userAgent: string;
  details?: Record<string, any>;
  complianceFlags?: string[];
  sessionId?: string;
}

/**
 * Central Audit Log Interface
 */
export interface CentralAuditLog extends AuditTrailEntry {
  tenantId?: string;
  companyCode?: string;
}

/**
 * Tenant Audit Log Interface
 */
export interface TenantAuditLog extends AuditTrailEntry {
  tenantId: string;
  companyCode: string;
}

/**
 * Audit Trail Service Interface
 */
export interface IAuditTrailService {
  logCentralAction(entry: Omit<CentralAuditLog, 'id' | 'timestamp'>): Promise<void>;
  logTenantAction(entry: Omit<TenantAuditLog, 'id' | 'timestamp'>): Promise<void>;
  getAuditTrail(filters: AuditTrailFilters): Promise<AuditTrailEntry[]>;
  exportAuditTrail(filters: AuditTrailFilters, format: 'json' | 'csv' | 'pdf'): Promise<Buffer>;
}

/**
 * Audit Trail Filters
 */
export interface AuditTrailFilters {
  userId?: string;
  action?: string;
  entityType?: string;
  workflowType?: string;
  tenantId?: string;
  companyCode?: string;
  dateFrom?: Date;
  dateTo?: Date;
  ipAddress?: string;
  sessionId?: string;
  complianceFlags?: string[];
}

/**
 * Compliance Audit Report
 */
export interface ComplianceAuditReport {
  reportId: string;
  generatedAt: Date;
  generatedBy: string;
  reportPeriod: {
    from: Date;
    to: Date;
  };
  totalEntries: number;
  entriesByWorkflow: Record<string, number>;
  entriesByUser: Record<string, number>;
  complianceFlags: Record<string, number>;
  summary: string;
}