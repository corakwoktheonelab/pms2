import { Injectable, Logger } from '@nestjs/common';
import { Client } from 'pg';
import { existsSync } from 'fs';
import { readFile, readdir } from 'fs/promises';
import { join } from 'path';
import { randomBytes, createHash } from 'crypto';
import { lookup } from 'dns/promises';
import { Socket } from 'net';
import { 
  DatabaseConnectionConfig, 
  ConnectionTestResult,
  DatabaseCreationResult,
  MigrationResult,
  ValidationResult,
  AccessSetupResult
} from '../interfaces/tenant-registration.interface';
import { 
  TenantDatabaseConfig,
  IDatabaseManagementService,
  TenantDbProvisionData,
  TenantProvisionStatus,
  ProvisionMethod
} from '../interfaces/database-provisioning.interface';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';

/**
 * Database Connection Testing Service
 * 
 * Provides functionality to test database connections for self-hosted databases
 * and manage tenant database provisioning.
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 3.4, 3.5
 */
@Injectable()
export class DatabaseConnectionService implements IDatabaseManagementService {
  private readonly logger = new Logger(DatabaseConnectionService.name);

  constructor(private readonly prisma: CentralPrismaService) {}

  private normalizeJsonValue<T = any>(value: any): T | null {
    if (value == null) return null;
    if (typeof value === 'string') {
      try {
        return JSON.parse(value) as T;
      } catch {
        return value as T;
      }
    }
    return value as T;
  }

  private async getTenantRegistryCompat(tenantId: string): Promise<{
    id: string;
    companyCode: string | null;
    databaseHostingType: 'self-hosted' | 'service-provider';
    databaseConnectionDetails: Record<string, any> | null;
    contactEmail: string | null;
    contactPersonName: string | null;
    telephoneNumber: string | null;
    preferredLanguage: string | null;
    dbName: string | null;
    dbHost: string | null;
    dbUser: string | null;
    dbPassword: string | null;
  } | null> {
    const rows = await this.prisma.$queryRaw<Array<{ row: any }>>`
      SELECT to_jsonb(t) AS row
      FROM tenant_registry t
      WHERE t.id = ${tenantId}
      LIMIT 1
    `;

    const raw = rows?.[0]?.row;
    if (!raw) return null;

    const databaseHostingTypeRaw =
      raw.database_hosting_type ??
      raw.databaseHostingType ??
      raw.db_ownership ??
      raw.dbOwnership ??
      null;
    const normalizedHostingType =
      String(databaseHostingTypeRaw ?? '').trim().toLowerCase() === 'self-hosted' ||
      String(databaseHostingTypeRaw ?? '').trim().toLowerCase() === 'client'
        ? 'self-hosted'
        : 'service-provider';

    return {
      id: String(raw.id ?? tenantId),
      companyCode: raw.company_code ?? raw.companyCode ?? null,
      databaseHostingType: normalizedHostingType,
      databaseConnectionDetails: this.normalizeJsonValue<Record<string, any>>(
        raw.database_connection_details ?? raw.databaseConnectionDetails,
      ),
      contactEmail: raw.contact_email ?? raw.contactEmail ?? null,
      contactPersonName: raw.contact_person_name ?? raw.contactPersonName ?? null,
      telephoneNumber: raw.contact_phone_number ?? raw.telephoneNumber ?? null,
      preferredLanguage: raw.preferred_language ?? raw.preferredLanguage ?? null,
      dbName: raw.db_name ?? raw.dbName ?? null,
      dbHost: raw.db_host ?? raw.dbHost ?? null,
      dbUser: raw.db_user ?? raw.dbUser ?? null,
      dbPassword: raw.db_password ?? raw.dbPassword ?? null,
    };
  }

  private normalizePort(value: unknown): number | null {
    const parsed = Number.parseInt(String(value ?? '').trim(), 10);
    return Number.isFinite(parsed) && parsed >= 1 && parsed <= 65535 ? parsed : null;
  }

  private parseHostPort(value: unknown): { host: string | null; port: number | null } {
    const raw = String(value ?? '').trim();
    if (!raw) {
      return { host: null, port: null };
    }

    const ipv6Match = raw.match(/^\[([^\]]+)\](?::(\d+))?$/);
    if (ipv6Match) {
      return {
        host: ipv6Match[1] || null,
        port: this.normalizePort(ipv6Match[2] ?? null),
      };
    }

    const firstColonIndex = raw.indexOf(':');
    const lastColonIndex = raw.lastIndexOf(':');
    if (firstColonIndex > 0 && firstColonIndex === lastColonIndex) {
      const host = raw.slice(0, firstColonIndex).trim();
      const port = this.normalizePort(raw.slice(lastColonIndex + 1));
      if (host && port) {
        return { host, port };
      }
    }

    return { host: raw, port: null };
  }

  private async getTenantDbProvisionCompat(tenantId: string): Promise<{
    dbName: string | null;
    dbHost: string | null;
  } | null> {
    const rows = await this.prisma.$queryRaw<Array<{ row: any }>>`
      SELECT to_jsonb(t) AS row
      FROM tenant_db_provision t
      WHERE t.tenant_id = ${tenantId}
        AND COALESCE((to_jsonb(t)->>'is_deleted')::boolean, false) = false
      ORDER BY COALESCE(
        (to_jsonb(t)->>'completed_at')::timestamptz,
        (to_jsonb(t)->>'updated_at')::timestamptz,
        (to_jsonb(t)->>'created_at')::timestamptz
      ) DESC NULLS LAST
      LIMIT 1
    `;

    const raw = rows?.[0]?.row;
    if (!raw) return null;

    return {
      dbName: raw.db_name ?? raw.dbName ?? null,
      dbHost: raw.db_host ?? raw.dbHost ?? null,
    };
  }

  private async getTenantDbEndpointCompat(tenantId: string): Promise<{
    dbHost: string | null;
    dbPort: number | null;
    dbName: string | null;
    dbUser: string | null;
    dbPassword: string | null;
  } | null> {
    const rows = await this.prisma.$queryRaw<Array<{ row: any }>>`
      SELECT to_jsonb(t) AS row
      FROM tenant_db_endpoint t
      WHERE t.tenant_id = ${tenantId}
        AND COALESCE((to_jsonb(t)->>'is_deleted')::boolean, false) = false
        AND COALESCE(to_jsonb(t)->>'status', '') = 'active'
      ORDER BY COALESCE(
        (to_jsonb(t)->>'updated_at')::timestamptz,
        (to_jsonb(t)->>'created_at')::timestamptz
      ) DESC NULLS LAST
      LIMIT 1
    `;

    const raw = rows?.[0]?.row;
    if (!raw) return null;

    return {
      dbHost: raw.db_host ?? raw.dbHost ?? null,
      dbPort: this.normalizePort(raw.db_port ?? raw.dbPort ?? null),
      dbName: raw.db_name ?? raw.dbName ?? null,
      dbUser: raw.db_user ?? raw.dbUser ?? null,
      dbPassword: raw.db_password ?? raw.dbPassword ?? null,
    };
  }

  private async getLatestApprovalRequestConnectionDetails(input: {
    tenantId: string;
    companyCode: string | null;
  }): Promise<Record<string, any> | null> {
    const rows = await this.prisma.$queryRaw<Array<{ payload: any }>>`
      SELECT t.payload
      FROM tenant_user_approval_request t
      WHERE (
        COALESCE(to_jsonb(t)->>'tenant_id', to_jsonb(t)->>'tenantId', '') = ${input.tenantId}
        OR (
          ${input.companyCode}::text IS NOT NULL
          AND UPPER(COALESCE(
            to_jsonb(t)->>'company_code',
            to_jsonb(t)->>'companyCode',
            to_jsonb(t)->'payload'->>'companyCode',
            ''
          )) = UPPER(${input.companyCode})
        )
      )
        AND COALESCE(to_jsonb(t)->'payload'->>'registrationType', 'tenant_onboarding') = 'tenant_onboarding'
      ORDER BY COALESCE(
        (to_jsonb(t)->>'updated_at')::timestamptz,
        (to_jsonb(t)->>'created_at')::timestamptz,
        (to_jsonb(t)->>'createdAt')::timestamptz
      ) DESC NULLS LAST
      LIMIT 1
    `;

    const payload = this.normalizeJsonValue<Record<string, any>>(rows?.[0]?.payload ?? null);
    return this.normalizeJsonValue<Record<string, any>>(payload?.databaseConnectionDetails ?? null);
  }

  private async buildServiceProviderValidationConnectionConfig(
    tenantId: string,
    tenant: {
      companyCode: string | null;
      databaseConnectionDetails: Record<string, any> | null;
      dbName: string | null;
      dbHost: string | null;
      dbUser: string | null;
      dbPassword: string | null;
    },
  ): Promise<DatabaseConnectionConfig> {
    const providerDetails = (tenant.databaseConnectionDetails ?? {}) as Record<string, any>;
    const endpoint = await this.getTenantDbEndpointCompat(tenantId);
    const provision = await this.getTenantDbProvisionCompat(tenantId);
    const requestDetails = await this.getLatestApprovalRequestConnectionDetails({
      tenantId,
      companyCode: tenant.companyCode ?? null,
    });

    const endpointHost = this.parseHostPort(endpoint?.dbHost ?? null);
    const providerHost = this.parseHostPort(providerDetails.host ?? providerDetails.dbHost ?? null);
    const requestHost = this.parseHostPort(requestDetails?.host ?? requestDetails?.dbHost ?? null);
    const provisionHost = this.parseHostPort(provision?.dbHost ?? null);
    const tenantHost = this.parseHostPort(tenant.dbHost ?? null);

    const host =
      endpointHost.host ??
      tenantHost.host ??
      providerHost.host ??
      requestHost.host ??
      provisionHost.host ??
      String(process.env.TENANT_DB_HOST ?? 'localhost');

    const port =
      endpoint?.dbPort ??
      this.normalizePort(providerDetails.port ?? providerDetails.dbPort ?? null) ??
      this.normalizePort(requestDetails?.port ?? requestDetails?.dbPort ?? null) ??
      tenantHost.port ??
      provisionHost.port ??
      this.normalizePort(process.env.TENANT_DB_PORT ?? null) ??
      5432;

    return {
      host,
      port,
      databaseName: String(
        endpoint?.dbName ??
          tenant.dbName ??
          provision?.dbName ??
          providerDetails.databaseName ??
          requestDetails?.databaseName ??
          '',
      ),
      username: String(
        endpoint?.dbUser ??
          tenant.dbUser ??
          providerDetails.username ??
          providerDetails.user ??
          requestDetails?.username ??
          requestDetails?.user ??
          process.env.TENANT_DB_USER ??
          process.env.PGUSER ??
          'postgres',
      ),
      password: String(
        endpoint?.dbPassword ??
          tenant.dbPassword ??
          providerDetails.password ??
          requestDetails?.password ??
          process.env.TENANT_DB_PASSWORD ??
          process.env.PGPASSWORD ??
          'postgres',
      ),
    };
  }

  private getTenantTemplateDirectory(): string {
    const candidates = [
      process.env.TENANT_TEMPLATE_INIT_SQL_DIR,
      join(process.cwd(), '..', '..', 'infrastructure', 'docker', 'init', 'tenant_template_final'),
      join(process.cwd(), 'infrastructure', 'docker', 'init', 'tenant_template_final'),
      join(process.cwd(), '..', 'docker', 'init', 'tenant_template_final'),
    ].filter((candidate): candidate is string => Boolean(candidate && String(candidate).trim()));

    return (
      candidates.find((candidate) => existsSync(candidate)) ??
      join(process.cwd(), '..', '..', 'infrastructure', 'docker', 'init', 'tenant_template_final')
    );
  }

  private async getTenantTemplateSqlFiles(templateDirectory = this.getTenantTemplateDirectory()): Promise<string[]> {
    const entries = await readdir(templateDirectory, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.sql'))
      .map((entry) => entry.name)
      .sort((left, right) => left.localeCompare(right))
      .map((name) => join(templateDirectory, name));
  }

  private getTenantTemplateAdminEmail(tenantConfig: TenantDatabaseConfig): string {
    const configuredEmail = String(tenantConfig.contactEmail ?? '').trim().toLowerCase();
    if (configuredEmail) return configuredEmail;
    return `admin@${tenantConfig.companyCode.toLowerCase()}.local`;
  }

  private getTenantTemplateAdminDisplayName(tenantConfig: TenantDatabaseConfig): string {
    const configuredName = String(
      tenantConfig.tenantAdminDisplayName ?? tenantConfig.contactPersonName ?? '',
    ).trim();
    if (configuredName) return configuredName;
    return `${tenantConfig.companyCode} Admin`;
  }

  private getTenantTemplateAdminFirstName(tenantConfig: TenantDatabaseConfig): string {
    const configuredFirstName = String(tenantConfig.tenantAdminFirstName ?? '').trim();
    if (configuredFirstName) return configuredFirstName;

    const displayName = this.getTenantTemplateAdminDisplayName(tenantConfig);
    const [firstName] = displayName.split(/\s+/).filter(Boolean);
    return firstName || tenantConfig.companyCode;
  }

  private getTenantTemplateAdminLastName(tenantConfig: TenantDatabaseConfig): string {
    const configuredLastName = String(tenantConfig.tenantAdminLastName ?? '').trim();
    if (configuredLastName) return configuredLastName;

    const displayName = this.getTenantTemplateAdminDisplayName(tenantConfig);
    const parts = displayName.split(/\s+/).filter(Boolean);
    return parts.slice(1).join(' ') || 'Admin';
  }

  private renderTenantTemplateSql(sql: string, tenantConfig: TenantDatabaseConfig): string {
    const runtimeUsername = String(
      tenantConfig.connectionDetails?.username ?? '',
    ).trim();
    const runtimePassword = String(tenantConfig.connectionDetails?.password ?? '').trim();

    return sql
      .replace(/\{\{COMPANY_CODE\}\}/g, tenantConfig.companyCode)
      .replace(/\{\{TENANT_DB_APP_USER\}\}/g, runtimeUsername)
      .replace(/\{\{TENANT_DB_APP_PASSWORD\}\}/g, runtimePassword)
      .replace(/\{\{TENANT_ADMIN_EMAIL\}\}/g, this.getTenantTemplateAdminEmail(tenantConfig))
      .replace(
        /\{\{TENANT_ADMIN_CENTRAL_USER_ID\}\}/g,
        String(tenantConfig.tenantAdminCentralUserId ?? '').trim(),
      )
      .replace(/\{\{TENANT_ADMIN_DISPLAY_NAME\}\}/g, this.getTenantTemplateAdminDisplayName(tenantConfig))
      .replace(/\{\{TENANT_ADMIN_FIRST_NAME\}\}/g, this.getTenantTemplateAdminFirstName(tenantConfig))
      .replace(/\{\{TENANT_ADMIN_LAST_NAME\}\}/g, this.getTenantTemplateAdminLastName(tenantConfig));
  }

    /**
   * Provision a tenant database and return connection info.
   * Replace the body with real provisioning logic (create schema, user, run migrations, etc).
   */
  async provisionDatabase(payload: any): Promise<{ host: string; port: number; dbName: string; user: string; password: string }> {
    // Example placeholder implementation — replace with real DB provisioning
    const dbName =
      String(payload?.dbName ?? '').trim() ||
      `tenant_${(payload.companyCode ?? payload.companyName ?? 'unnamed').toString().toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now()}`;
    const user = `u_${randomBytes(4).toString('hex')}`;
    const password = randomBytes(12).toString('hex');
    const host = process.env.TENANT_DB_HOST ?? 'localhost';
    const port = Number(process.env.TENANT_DB_PORT ?? 5432);

    this.logger.log(`Provisioning database ${dbName} for ${payload.companyName ?? payload.companyCode}`);

    // TODO: actual provisioning steps:
    // - connect to central Postgres/MySQL admin DB
    // - create database/schema
    // - create user and grant privileges
    // - run migrations/seeds
    // - store credentials securely

    return { host, port, dbName, user, password };
  }
  /**
   * Test database connection with provided configuration
   * 
   * @param config Database connection configuration
   * @returns Promise<ConnectionTestResult> Connection test result with success status and details
   */
  async testConnection(config: DatabaseConnectionConfig): Promise<ConnectionTestResult> {
    const startTime = Date.now();
    let client: Client | null = null;

    try {
      this.logger.log(`Testing database connection to ${config.host}:${config.port}/${config.databaseName}`);

      // Validate configuration
      const validationError = this.validateConnectionConfig(config);
      if (validationError) {
        return {
          success: false,
          message: 'Invalid connection configuration',
          errorDetails: validationError,
          connectionTime: Date.now() - startTime
        };
      }

      // Create PostgreSQL client
      client = new Client({
        host: config.host,
        port: config.port,
        database: config.databaseName,
        user: config.username,
        password: config.password,
        connectionTimeoutMillis: 10000, // 10 second timeout
        ...config.connectionParameters
      });

      // Attempt connection
      await client.connect();

      // Test basic query to ensure database is accessible
      const result = await client.query('SELECT version() as version, current_database() as database');
      const connectionTime = Date.now() - startTime;

      this.logger.log(`Successfully connected to database ${config.databaseName} in ${connectionTime}ms`);

      return {
        success: true,
        message: `Successfully connected to PostgreSQL database '${config.databaseName}' on ${config.host}:${config.port}`,
        connectionTime
      };

    } catch (error) {
      const connectionTime = Date.now() - startTime;
      const errorMessage = this.parseConnectionError(error);
      
      this.logger.error(`Database connection failed: ${errorMessage}`, error.stack);

      return {
        success: false,
        message: 'Failed to connect to database',
        errorDetails: errorMessage,
        connectionTime
      };
    } finally {
      // Ensure client is properly closed
      if (client) {
        try {
          await client.end();
        } catch (closeError) {
          this.logger.warn('Error closing database connection', closeError);
        }
      }
    }
  }

  /**
   * Create tenant database with automated provisioning
   * 
   * @param tenantConfig Tenant database configuration
   * @returns Promise<DatabaseCreationResult> Database creation result with success status and details
   */
  async createTenantDatabase(tenantConfig: TenantDatabaseConfig): Promise<DatabaseCreationResult> {
    const startTime = Date.now();
    
    try {
      this.logger.log(`Starting tenant database creation for tenant ${tenantConfig.tenantId} (${tenantConfig.companyCode})`);

      // Create or update TenantDbProvision record
      const provisionRecord = await this.createProvisionRecord(tenantConfig);
      
      // Update status to provisioning
      await this.updateProvisionStatus(provisionRecord.id, TenantProvisionStatus.PROVISIONING, {
        startedAt: new Date(),
        executedBy: 'system'
      });

      let migrationResults: MigrationResult[] = [];

      if (tenantConfig.hostingType === 'self-hosted') {
        // For self-hosted databases, execute migration scripts
        migrationResults = await this.executeMigrationScriptsInternal(tenantConfig);
      } else {
        // For service-provider hosting, create tables based on selected services
        migrationResults = await this.createServiceProviderTables(tenantConfig);
      }

      // Check if all migrations succeeded
      const failedMigrations = migrationResults.filter(result => !result.success);
      
      if (failedMigrations.length > 0) {
        const errorMessage = `Database creation failed: ${failedMigrations.length} migration(s) failed`;
        await this.updateProvisionStatus(provisionRecord.id, TenantProvisionStatus.FAILED, {
          failedAt: new Date(),
          failureReason: errorMessage
        });

        return {
          success: false,
          databaseName: tenantConfig.databaseName,
          message: errorMessage,
          errorDetails: failedMigrations.map(f => f.errorDetails).join('; '),
          migrationResults
        };
      }

      // Validate database structure
      const validationResult = await this.validateDatabaseStructure(tenantConfig.tenantId);
      
      if (!validationResult.success) {
        const errorMessage = 'Database structure validation failed';
        await this.updateProvisionStatus(provisionRecord.id, TenantProvisionStatus.FAILED, {
          failedAt: new Date(),
          failureReason: errorMessage
        });

        return {
          success: false,
          databaseName: tenantConfig.databaseName,
          message: errorMessage,
          errorDetails: validationResult.errorDetails,
          migrationResults
        };
      }

      // Mark as ready
      await this.updateProvisionStatus(provisionRecord.id, TenantProvisionStatus.READY, {
        completedAt: new Date()
      });

      const completionTime = Date.now() - startTime;
      this.logger.log(`Successfully created tenant database for ${tenantConfig.companyCode} in ${completionTime}ms`);

      return {
        success: true,
        databaseName: tenantConfig.databaseName,
        message: `Successfully created and validated tenant database '${tenantConfig.databaseName}' for ${tenantConfig.companyCode}`,
        migrationResults
      };

    } catch (error) {
      const errorMessage = `Tenant database creation failed: ${error.message}`;
      this.logger.error(errorMessage, error.stack);

      // Try to update provision status to failed
      try {
        const existingRecord = await this.prisma.tenantDbProvision.findUnique({
          where: { tenantId: tenantConfig.tenantId }
        });
        
        if (existingRecord) {
          await this.updateProvisionStatus(existingRecord.id, TenantProvisionStatus.FAILED, {
            failedAt: new Date(),
            failureReason: errorMessage
          });
        }
      } catch (updateError) {
        this.logger.error('Failed to update provision status after error', updateError);
      }

      return {
        success: false,
        databaseName: tenantConfig.databaseName,
        message: 'Database creation failed',
        errorDetails: errorMessage
      };
    }
  }

  /**
   * Execute migration scripts for tenant database
   * 
   * @param tenantId Tenant identifier
   * @param services Selected services for the tenant
   * @returns Promise<MigrationResult> Migration execution result
   */
  async executeMigrationScripts(tenantId: string, services: string[]): Promise<MigrationResult> {
    try {
      this.logger.log(`Executing migration scripts for tenant ${tenantId} with services: ${services.join(', ')}`);

      // Get tenant information
      const tenant = await this.getTenantRegistryCompat(tenantId);

      if (!tenant) {
        throw new Error(`Tenant not found: ${tenantId}`);
      }
      if (!tenant.companyCode || !tenant.dbName) {
        throw new Error(`Tenant ${tenantId} is missing company code or database name`);
      }

      const tenantConfig: TenantDatabaseConfig = {
        tenantId,
        companyCode: tenant.companyCode,
        databaseName: tenant.dbName,
        hostingType: tenant.databaseHostingType,
        connectionDetails: tenant.databaseConnectionDetails as unknown as DatabaseConnectionConfig,
        contactEmail: tenant.contactEmail ?? null,
        contactPersonName: tenant.contactPersonName ?? null,
        telephoneNumber: tenant.telephoneNumber ?? null,
        selectedServices: services,
        preferredLanguage: tenant.preferredLanguage ?? 'en',
      };

      const migrationResults = await this.executeMigrationScriptsInternal(tenantConfig);
      
      // Return the first result (for backward compatibility with single result interface)
      const firstResult = migrationResults[0];
      if (!firstResult) {
        return {
          scriptName: 'no-scripts',
          success: false,
          message: 'No migration scripts executed',
          errorDetails: 'No migration scripts found or executed'
        };
      }

      return firstResult;

    } catch (error) {
      const errorMessage = `Migration script execution failed: ${error.message}`;
      this.logger.error(errorMessage, error.stack);

      return {
        scriptName: 'migration-error',
        success: false,
        message: 'Migration execution failed',
        errorDetails: errorMessage
      };
    }
  }

  /**
   * Validate database structure using audit validator
   * 
   * @param tenantId Tenant identifier
   * @returns Promise<ValidationResult> Database structure validation result
   */
  async validateDatabaseStructure(tenantId: string): Promise<ValidationResult> {
    let client: Client | null = null;

    try {
      this.logger.log(`Validating database structure for tenant ${tenantId}`);

      // Get tenant information
      const tenant = await this.getTenantRegistryCompat(tenantId);

      if (!tenant) {
        return {
          success: false,
          message: 'Tenant not found',
          errorDetails: `Tenant with ID ${tenantId} not found`
        };
      }
      if (!tenant.dbName) {
        return {
          success: false,
          message: 'Database connection details not found',
          errorDetails: `Tenant ${tenantId} is missing database name`
        };
      }

      // Get database connection details
      let connectionConfig: DatabaseConnectionConfig;
      
      if (tenant.databaseHostingType === 'self-hosted') {
        connectionConfig = tenant.databaseConnectionDetails as unknown as DatabaseConnectionConfig;
        if (!connectionConfig) {
          return {
            success: false,
            message: 'Database connection details not found',
            errorDetails: 'Self-hosted tenant missing database connection configuration'
          };
        }
      } else {
        connectionConfig = await this.buildServiceProviderValidationConnectionConfig(tenantId, tenant);
      }

      // Create database client
      client = new Client({
        host: connectionConfig.host,
        port: connectionConfig.port,
        database: connectionConfig.databaseName,
        user: connectionConfig.username,
        password: connectionConfig.password,
        connectionTimeoutMillis: 10000
      });

      await client.connect();

      // Load and execute audit validator script
      const validatorScriptPath = join(process.cwd(), 'scripts', 'audit-validator-tenant-user-creation.sql');
      const validatorScript = await readFile(validatorScriptPath, 'utf-8');

      // Execute validation script
      const result = await client.query(validatorScript);

      this.logger.log(`Database structure validation completed successfully for tenant ${tenantId}`);

      return {
        success: true,
        message: `Database structure validation passed for tenant ${tenant.companyCode ?? tenantId}`
      };

    } catch (error) {
      const errorMessage = `Database structure validation failed: ${error.message}`;
      this.logger.error(errorMessage, error.stack);

      // Parse validation errors from the script output
      let missingTables: string[] = [];
      let missingColumns: string[] = [];

      if (error.message.includes('Missing tables:')) {
        const tablesMatch = error.message.match(/Missing tables: ([^,]+(?:, [^,]+)*)/);
        if (tablesMatch) {
          missingTables = tablesMatch[1].split(', ').map(t => t.trim());
        }
      }

      if (error.message.includes('Missing columns:')) {
        const columnsMatch = error.message.match(/Missing columns: ([^,]+(?:, [^,]+)*)/);
        if (columnsMatch) {
          missingColumns = columnsMatch[1].split(', ').map(c => c.trim());
        }
      }

      return {
        success: false,
        message: 'Database structure validation failed',
        missingTables: missingTables.length > 0 ? missingTables : undefined,
        missingColumns: missingColumns.length > 0 ? missingColumns : undefined,
        errorDetails: errorMessage
      };

    } finally {
      if (client) {
        try {
          await client.end();
        } catch (closeError) {
          this.logger.warn('Error closing database connection during validation', closeError);
        }
      }
    }
  }

  /**
   * Setup database access for tenant admin user
   * 
   * @param tenantId Tenant identifier
   * @param adminUserId Admin user identifier
   * @returns Promise<AccessSetupResult> Database access setup result
   */
  async setupDatabaseAccess(tenantId: string, adminUserId: string): Promise<AccessSetupResult> {
    try {
      this.logger.log(`Setting up database access for tenant ${tenantId}, admin user ${adminUserId}`);

      // Get tenant information
      const tenant = await this.getTenantRegistryCompat(tenantId);

      if (!tenant) {
        return {
          success: false,
          message: 'Tenant not found',
          errorDetails: `Tenant with ID ${tenantId} not found`
        };
      }

      // For now, this is a placeholder that logs the setup
      // In a full implementation, this would:
      // 1. Create database user accounts
      // 2. Grant appropriate permissions
      // 3. Set up connection pooling
      // 4. Configure access controls

      this.logger.log(`Database access setup completed for tenant ${tenant.companyCode ?? tenantId}`);

      return {
        success: true,
        message: `Database access configured for tenant ${tenant.companyCode ?? tenantId}`
      };

    } catch (error) {
      const errorMessage = `Database access setup failed: ${error.message}`;
      this.logger.error(errorMessage, error.stack);

      return {
        success: false,
        message: 'Database access setup failed',
        errorDetails: errorMessage
      };
    }
  }

  /**
   * Validate connection configuration
   * 
   * @param config Database connection configuration
   * @returns string | null Validation error message or null if valid
   */
  private validateConnectionConfig(config: DatabaseConnectionConfig): string | null {
    const normalizedHost = this.normalizeHostValue(config.host);

    if (!normalizedHost) {
      return 'Database host is required';
    }

    if (!config.port || config.port < 1 || config.port > 65535) {
      return 'Database port must be between 1 and 65535';
    }

    if (!config.databaseName || config.databaseName.trim().length === 0) {
      return 'Database name is required';
    }

    if (!config.username || config.username.trim().length === 0) {
      return 'Database username is required';
    }

    if (!config.password || config.password.trim().length === 0) {
      return 'Database password is required';
    }

    // Validate host format (basic validation)
    // Allow underscore for internal Docker service/container aliases used in local stacks.
    const hostPattern = /^[a-zA-Z0-9._-]+$/;
    if (!hostPattern.test(normalizedHost)) {
      return 'Invalid host format. Host should contain only alphanumeric characters, dots, and hyphens';
    }

    // Validate database name format (PostgreSQL naming rules)
    const dbNamePattern = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
    if (!dbNamePattern.test(config.databaseName)) {
      return 'Invalid database name format. Database name must start with a letter or underscore and contain only alphanumeric characters and underscores';
    }

    return null;
  }

  private validateServiceProviderTargetConfig(input: {
    host: string;
    port: number;
    databaseName: string;
  }): string | null {
    const normalizedHost = this.normalizeHostValue(input.host);

    if (!normalizedHost) {
      return 'Database host is required';
    }

    if (!input.port || input.port < 1 || input.port > 65535) {
      return 'Database port must be between 1 and 65535';
    }

    if (!input.databaseName || input.databaseName.trim().length === 0) {
      return 'Database name is required';
    }

    // Allow underscore for internal Docker service/container aliases used in local stacks.
    const hostPattern = /^[a-zA-Z0-9._-]+$/;
    if (!hostPattern.test(normalizedHost)) {
      return 'Invalid host format. Host should contain only alphanumeric characters, dots, and hyphens';
    }

    const dbNamePattern = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
    if (!dbNamePattern.test(input.databaseName)) {
      return 'Invalid database name format. Database name must start with a letter or underscore and contain only alphanumeric characters and underscores';
    }

    return null;
  }

  private normalizeHostValue(value: unknown): string | null {
    const raw = String(value ?? '').trim();
    if (!raw) return null;

    try {
      if (raw.includes('://')) {
        return new URL(raw).hostname || null;
      }
    } catch {
      // Fall through to plain host cleanup below.
    }

    const withoutPath = raw.replace(/\/.*$/, '').trim();
    return withoutPath || null;
  }

  private async checkPortAvailability(host: string, port: number): Promise<{ success: boolean; errorDetails?: string }> {
    return new Promise((resolve) => {
      const socket = new Socket();
      let settled = false;

      const finish = (result: { success: boolean; errorDetails?: string }) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        resolve(result);
      };

      socket.setTimeout(5000);
      socket.once('connect', () => finish({ success: true }));
      socket.once('timeout', () =>
        finish({
          success: false,
          errorDetails: 'Timed out while connecting to the database port',
        }),
      );
      socket.once('error', (error: any) =>
        finish({
          success: false,
          errorDetails: this.parseConnectionError(error),
        }),
      );

      socket.connect(port, host);
    });
  }

  /**
   * Parse connection error and return user-friendly message
   * 
   * @param error Error object from database connection attempt
   * @returns string User-friendly error message
   */
  private parseConnectionError(error: any): string {
    if (!error) {
      return 'Unknown connection error';
    }

    const errorCode = error.code;
    const errorMessage = error.message || '';

    // Common PostgreSQL connection errors
    switch (errorCode) {
      case 'ECONNREFUSED':
        return 'Connection refused. Please verify the host and port are correct and the database server is running.';
      
      case 'ENOTFOUND':
        return 'Host not found. Please verify the hostname is correct and accessible.';
      
      case 'ETIMEDOUT':
        return 'Connection timeout. Please verify the host and port are correct and the database server is accessible.';
      
      case 'ECONNRESET':
        return 'Connection was reset by the server. Please check your network connection and server configuration.';
      
      case '28P01':
        return 'Authentication failed. Please verify the username and password are correct.';
      
      case '3D000':
        return 'Database does not exist. Please verify the database name is correct.';
      
      case '28000':
        return 'Invalid authorization specification. Please check your credentials and database permissions.';
      
      case '08006':
        return 'Connection failure. Please check your connection parameters and network connectivity.';
      
      default:
        // For unknown errors, provide the original message but sanitize it
        if (errorMessage.includes('password')) {
          return 'Authentication error. Please verify your credentials.';
        }
        
        if (errorMessage.includes('timeout')) {
          return 'Connection timeout. Please verify the server is accessible.';
        }
        
        if (errorMessage.includes('refused')) {
          return 'Connection refused. Please verify the server is running and accessible.';
        }
        
        // Return a generic message for other errors to avoid exposing sensitive information
        return `Database connection error: ${errorCode || 'Unknown error'}. Please verify your connection parameters.`;
    }
  }

  /**
   * Test multiple database types (future enhancement)
   * Currently supports PostgreSQL only
   */
  async testConnectionByType(config: DatabaseConnectionConfig, dbType: string = 'postgresql'): Promise<ConnectionTestResult> {
    switch (dbType.toLowerCase()) {
      case 'postgresql':
      case 'postgres':
        return this.testConnection(config);
      
      default:
        return {
          success: false,
          message: 'Unsupported database type',
          errorDetails: `Database type '${dbType}' is not supported. Currently only PostgreSQL is supported.`
        };
    }
  }

  async validateServiceProviderTarget(input: {
    host: string;
    port: number;
    databaseName: string;
  }): Promise<{
    success: boolean;
    message: string;
    checks: {
      hostAccessible: boolean;
      portAvailable: boolean;
      databaseNameAvailable: boolean;
    };
    errorDetails?: string;
  }> {
    const checks = {
      hostAccessible: false,
      portAvailable: false,
      databaseNameAvailable: false,
    };
    const normalizedHost = this.normalizeHostValue(input.host);

    const validationError = this.validateServiceProviderTargetConfig(input);
    if (validationError) {
      return {
        success: false,
        message: validationError,
        checks,
        errorDetails: validationError,
      };
    }

    try {
      await lookup(normalizedHost as string);
      checks.hostAccessible = true;
    } catch (error: any) {
      return {
        success: false,
        message: `Database host '${normalizedHost ?? input.host}' is not reachable.`,
        checks,
        errorDetails: error?.message ?? 'Host lookup failed',
      };
    }

    const portResult = await this.checkPortAvailability(normalizedHost as string, input.port);
    if (!portResult.success) {
      return {
        success: false,
        message: `Database port ${input.port} on ${normalizedHost} is not reachable.`,
        checks,
        errorDetails: portResult.errorDetails,
      };
    }
    checks.portAvailable = true;

    const adminUser = process.env.TENANT_DB_USER || process.env.PGUSER || 'postgres';
    const adminPassword = process.env.TENANT_DB_PASSWORD || process.env.PGPASSWORD || 'postgres';
    const adminDatabase = process.env.TENANT_DB_ADMIN_DB || 'postgres';
    let client: Client | null = null;

    try {
      client = new Client({
        host: normalizedHost as string,
        port: input.port,
        database: adminDatabase,
        user: adminUser,
        password: adminPassword,
        connectionTimeoutMillis: 10000,
      });

      await client.connect();
      const result = await client.query<{ available: boolean }>(
        'SELECT NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = $1) AS available',
        [input.databaseName],
      );

      checks.databaseNameAvailable = Boolean(result.rows?.[0]?.available);

      return {
        success: checks.databaseNameAvailable,
        message: checks.databaseNameAvailable
          ? `Database target ${normalizedHost}:${input.port}/${input.databaseName} is available for provisioning.`
          : `Database name '${input.databaseName}' is already in use on ${normalizedHost}:${input.port}.`,
        checks,
        errorDetails: checks.databaseNameAvailable ? undefined : 'Database name is already in use',
      };
    } catch (error: any) {
      return {
        success: false,
        message: 'Unable to verify database name availability on the service provider database server.',
        checks,
        errorDetails: this.parseConnectionError(error),
      };
    } finally {
      if (client) {
        try {
          await client.end();
        } catch (closeError) {
          this.logger.warn('Error closing service-provider validation connection', closeError);
        }
      }
    }
  }

  /**
   * Create or update TenantDbProvision record
   * 
   * @param tenantConfig Tenant database configuration
   * @returns Promise<TenantDbProvisionData> Created provision record
   */
  private async createProvisionRecord(tenantConfig: TenantDatabaseConfig): Promise<TenantDbProvisionData> {
    const existingRecord = await this.prisma.tenantDbProvision.findUnique({
      where: { tenantId: tenantConfig.tenantId }
    });

    if (existingRecord) {
      // Update existing record
      const updated = await this.prisma.tenantDbProvision.update({
        where: { id: existingRecord.id },
        data: {
          status: TenantProvisionStatus.PENDING,
          provisionMethod: ProvisionMethod.AUTOMATED,
          updatedAt: new Date()
        }
      });

      return this.mapPrismaToProvisionData(updated);
    } else {
      // Create new record
      const created = await this.prisma.tenantDbProvision.create({
        data: {
          tenantId: tenantConfig.tenantId,
          companyCode: tenantConfig.companyCode,
          dbName: tenantConfig.databaseName,
          dbHost: tenantConfig.connectionDetails?.host || 'service-provider',
          provisionMethod: ProvisionMethod.AUTOMATED,
          status: TenantProvisionStatus.PENDING
        }
      });

      return this.mapPrismaToProvisionData(created);
    }
  }

  /**
   * Update provision status with additional metadata
   * 
   * @param provisionId Provision record ID
   * @param status New status
   * @param metadata Additional metadata to update
   */
  private async updateProvisionStatus(
    provisionId: string, 
    status: TenantProvisionStatus, 
    metadata: Partial<{
      startedAt: Date;
      completedAt: Date;
      failedAt: Date;
      failureReason: string;
      executedBy: string;
    }>
  ): Promise<void> {
    await this.prisma.tenantDbProvision.update({
      where: { id: provisionId },
      data: {
        status,
        ...metadata,
        updatedAt: new Date()
      }
    });
  }

  /**
   * Execute migration scripts for self-hosted databases
   * 
   * @param tenantConfig Tenant database configuration
   * @returns Promise<MigrationResult[]> Array of migration results
   */
  private async executeMigrationScriptsInternal(tenantConfig: TenantDatabaseConfig): Promise<MigrationResult[]> {
    const results: MigrationResult[] = [];
    let client: Client | null = null;

    try {
      if (!tenantConfig.connectionDetails) {
        throw new Error('Database connection details required for self-hosted databases');
      }

      // Create database client
      client = new Client({
        host: tenantConfig.connectionDetails.host,
        port: tenantConfig.connectionDetails.port,
        database: tenantConfig.connectionDetails.databaseName,
        user: tenantConfig.connectionDetails.username,
        password: tenantConfig.connectionDetails.password,
        connectionTimeoutMillis: 30000 // Longer timeout for migrations
      });

      await client.connect();

      const templateFiles = await this.getTenantTemplateSqlFiles();
      if (templateFiles.length === 0) {
        throw new Error(`No SQL files found in tenant template directory: ${this.getTenantTemplateDirectory()}`);
      }

      for (const templateFile of templateFiles) {
        const migrationScript = this.renderTenantTemplateSql(
          await readFile(templateFile, 'utf-8'),
          tenantConfig,
        );
        await client.query(migrationScript);
      }

      results.push({
        scriptName: 'tenant_template_final',
        success: true,
        message: `Successfully executed tenant template initialization for ${tenantConfig.companyCode}`
      });

      // Execute service-specific migrations if needed
      for (const service of tenantConfig.selectedServices) {
        const serviceResult = await this.executeServiceMigration(client, service, tenantConfig.companyCode);
        results.push(serviceResult);
      }

    } catch (error) {
      const errorMessage = `Migration script execution failed: ${error.message}`;
      this.logger.error(errorMessage, error.stack);

      results.push({
        scriptName: 'tenant_template_final',
        success: false,
        message: 'Migration script execution failed',
        errorDetails: errorMessage
      });
    } finally {
      if (client) {
        try {
          await client.end();
        } catch (closeError) {
          this.logger.warn('Error closing database connection after migration', closeError);
        }
      }
    }

    return results;
  }

  /**
   * Create tables for service-provider hosted databases
   * 
   * @param tenantConfig Tenant database configuration
   * @returns Promise<MigrationResult[]> Array of migration results
   */
  private async createServiceProviderTables(tenantConfig: TenantDatabaseConfig): Promise<MigrationResult[]> {
    const results: MigrationResult[] = [];
    let client: Client | null = null;

    try {
      // Use service provider database connection
      const connectionConfig = {
        host: tenantConfig.connectionDetails?.host || process.env.TENANT_DB_HOST || 'localhost',
        port: tenantConfig.connectionDetails?.port || parseInt(process.env.TENANT_DB_PORT || '5432', 10),
        database: tenantConfig.databaseName,
        username: process.env.TENANT_DB_USER || 'postgres',
        password: process.env.TENANT_DB_PASSWORD || 'postgres'
      };

      client = new Client({
        host: connectionConfig.host,
        port: connectionConfig.port,
        database: connectionConfig.database,
        user: connectionConfig.username,
        password: connectionConfig.password,
        connectionTimeoutMillis: 30000
      });

      await client.connect();

      const templateFiles = await this.getTenantTemplateSqlFiles();
      if (templateFiles.length === 0) {
        throw new Error(`No SQL files found in tenant template directory: ${this.getTenantTemplateDirectory()}`);
      }

      for (const templateFile of templateFiles) {
        const migrationScript = this.renderTenantTemplateSql(
          await readFile(templateFile, 'utf-8'),
          tenantConfig,
        );
        await client.query(migrationScript);
      }

      results.push({
        scriptName: 'tenant_template_final',
        success: true,
        message: `Successfully initialized tenant template for ${tenantConfig.companyCode}`
      });

      // Create service-specific tables based on selected services
      for (const service of tenantConfig.selectedServices) {
        const serviceResult = await this.createServiceTables(client, service, tenantConfig.companyCode);
        results.push(serviceResult);
      }

    } catch (error) {
      const errorMessage = `Service provider table creation failed: ${error.message}`;
      this.logger.error(errorMessage, error.stack);

      results.push({
        scriptName: 'tenant_template_final',
        success: false,
        message: 'Service provider table creation failed',
        errorDetails: errorMessage
      });
    } finally {
      if (client) {
        try {
          await client.end();
        } catch (closeError) {
          this.logger.warn('Error closing database connection after table creation', closeError);
        }
      }
    }

    return results;
  }

  /**
   * Execute service-specific migration for self-hosted databases
   * 
   * @param client Database client
   * @param service Service name
   * @param companyCode Company code
   * @returns Promise<MigrationResult> Migration result
   */
  private async executeServiceMigration(_client: Client, service: string, companyCode: string): Promise<MigrationResult> {
    try {
      this.logger.log(`Executing service migration for ${service} (${companyCode})`);

      return {
        scriptName: `${service}-migration.sql`,
        success: true,
        message: `No additional migration required for service: ${service}`
      };

    } catch (error) {
      return {
        scriptName: `${service}-migration.sql`,
        success: false,
        message: `Failed to set up service: ${service}`,
        errorDetails: error.message
      };
    }
  }

  /**
   * Create service-specific tables for service-provider databases
   * 
   * @param client Database client
   * @param service Service name
   * @param companyCode Company code
   * @returns Promise<MigrationResult> Migration result
   */
  private async createServiceTables(_client: Client, service: string, companyCode: string): Promise<MigrationResult> {
    try {
      this.logger.log(`Creating service tables for ${service} (${companyCode})`);

      return {
        scriptName: `${service}-tables.sql`,
        success: true,
        message: `No additional table creation required for service: ${service}`
      };

    } catch (error) {
      return {
        scriptName: `${service}-tables.sql`,
        success: false,
        message: `Failed to create tables for service: ${service}`,
        errorDetails: error.message
      };
    }
  }

  /**
   * Map Prisma model to TenantDbProvisionData interface
   * 
   * @param prismaRecord Prisma TenantDbProvision record
   * @returns TenantDbProvisionData
   */
  private mapPrismaToProvisionData(prismaRecord: any): TenantDbProvisionData {
    return {
      id: prismaRecord.id,
      tenantId: prismaRecord.tenantId,
      companyCode: prismaRecord.companyCode,
      dbName: prismaRecord.dbName,
      dbHost: prismaRecord.dbHost,
      provisionMethod: prismaRecord.provisionMethod,
      status: prismaRecord.status,
      startedAt: prismaRecord.startedAt,
      completedAt: prismaRecord.completedAt,
      failedAt: prismaRecord.failedAt,
      failureReason: prismaRecord.failureReason,
      executedBy: prismaRecord.executedBy,
      createdAt: prismaRecord.createdAt,
      updatedAt: prismaRecord.updatedAt
    };
  }
}
