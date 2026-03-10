/**
 * Tenant Database Provision Data Interface
 */
export interface TenantDbProvisionData {
  id: string;                          // Unique provision record ID
  tenantId: string;                    // Reference to tenant
  companyCode: string;                 // Tenant code for quick reference
  dbName: string;                      // Database name
  dbHost?: string;                     // Database host (for self-hosted)
  provisionMethod: 'automated' | 'manual'; // Provisioning method
  status: 'pending' | 'provisioning' | 'ready' | 'failed' | 'suspended'; // Provision status
  initSqlVersion?: string;             // SQL script version used
  initSqlChecksum?: string;            // Checksum for integrity verification
  startedAt?: Date;                    // Provisioning start timestamp
  completedAt?: Date;                  // Provisioning completion timestamp
  failedAt?: Date;                     // Failure timestamp
  failureReason?: string;              // Detailed failure reason
  executedBy?: string;                 // Who executed the provisioning
  createdAt: Date;                     // Record creation timestamp
  updatedAt: Date;                     // Last update timestamp
}

/**
 * Tenant Provision Status Enum
 */
export enum TenantProvisionStatus {
  PENDING = 'pending',
  PROVISIONING = 'provisioning',
  READY = 'ready',
  FAILED = 'failed',
  SUSPENDED = 'suspended'
}

/**
 * Provision Method Enum
 */
export enum ProvisionMethod {
  AUTOMATED = 'automated',
  MANUAL = 'manual'
}

/**
 * Tenant Database Configuration
 */
export interface TenantDatabaseConfig {
  tenantId: string;
  companyCode: string;
  databaseName: string;
  hostingType: 'self-hosted' | 'service-provider';
  connectionDetails?: DatabaseConnectionConfig;
  contactEmail?: string | null;
  contactPersonName?: string | null;
  telephoneNumber?: string | null;
  tenantAdminCentralUserId?: string | null;
  tenantAdminDisplayName?: string | null;
  tenantAdminFirstName?: string | null;
  tenantAdminLastName?: string | null;
  selectedServices: string[];
  preferredLanguage: string;
}

/**
 * Database Management Service Interface
 */
export interface IDatabaseManagementService {
  testConnection(config: DatabaseConnectionConfig): Promise<ConnectionTestResult>;
  createTenantDatabase(tenantConfig: TenantDatabaseConfig): Promise<DatabaseCreationResult>;
  executeMigrationScripts(tenantId: string, services: string[]): Promise<MigrationResult>;
  validateDatabaseStructure(tenantId: string): Promise<ValidationResult>;
  setupDatabaseAccess(tenantId: string, adminUserId: string): Promise<AccessSetupResult>;
}

// Import related interfaces
import { DatabaseConnectionConfig, ConnectionTestResult, DatabaseCreationResult, MigrationResult, ValidationResult, AccessSetupResult } from './tenant-registration.interface';
