/* tenand-db-routing.service.ts
 * TenantDbRoutingService is responsible for resolving the database connection configuration for a given tenant (company code).
 * It primarily looks up the tenant_db_endpoint and tenant_db_connection tables in the central database to find active routing configurations.
 * The service maintains an in-memory cache of resolved configurations for performance, which is periodically refreshed from the central database.
 * If no active configuration is found for a tenant, and legacy fallback is enabled, it will attempt to use the deprecated fields in tenant_registry as a last resort.
 *  tenant-db-routing.service.ts
 * TenantDbRoutingService 負責依 company code 解析 tenant 資料庫連線設定。
 * 主要來源為 central database 中的 tenant_db_endpoint。
 * 在過渡期間，若 endpoint 尚未存在，可 fallback 到 tenant_db_connection。
 * 不再使用 tenant_registry 的舊式 db_* 欄位。
 */
 
import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { ConnectionOptions as TlsConnectionOptions } from 'tls';

import { CentralPrismaService } from './central.prisma.service';
import { decryptTenantDbPassword } from '@/shared/utils/tenant-db-password.crypto';

type DbSslMode = 'disable' | 'require' | 'verify_ca' | 'verify_full';
type TlsMinVersion = 'tlsv1_2' | 'tlsv1_3';

type TenantDbEndpointRow = {
  company_code: string;
  db_host: string;
  db_port: number | bigint | string;
  db_name: string;
  db_user: string;
  db_password: string | null;
  credential_ref: string | null;
  ssl_mode: string | null;
  tls_min_version: string | null;
  tls_verify_server_cert: boolean | null;
  tls_server_name: string | null;
  ca_cert_ref: string | null;
  tls_ca_cert_pem: string | null;
  connect_timeout_ms: number | bigint | string | null;
  pool_min: number | bigint | string | null;
  pool_max: number | bigint | string | null;
  version: number | bigint | string | null;
};

type TenantDbConnectionRow = {
  company_code: string;
  connection_name: string;
  db_host: string;
  db_port: number | bigint | string;
  db_name: string;
  db_user: string;
  db_password: string;
  db_schema: string | null;
  ssl_mode: string | null;
  tls_min_version: string | null;
  tls_verify_server_cert: boolean | null;
  tls_server_name: string | null;
  tls_ca_cert_pem: string | null;
  updated_at?: Date | string | null;
};

type TenantRegistryLegacyRow = {
  company_code: string;
  db_host: string;
  db_user: string;
  db_password: string;
  db_name: string;
};

export type TenantDbClientConfig = {
  companyCode: string;
  version: number;
  cacheKey: string;
  connectionString: string;
  ssl: TlsConnectionOptions | false;
  connectTimeoutMs: number;
  poolMin: number;
  poolMax: number;
  source: 'tenant_db_endpoint' | 'tenant_db_connection' | 'tenant_registry_legacy';
};

type RoutingSchemaSupport = {
  endpointVariant: 'tenant_id' | 'tenant_code' | 'absent';
  connectionTableExists: boolean;
  connectionUsesTenantId: boolean;
  connectionUsesCompanyCode: boolean;
};

@Injectable()
export class TenantDbRoutingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TenantDbRoutingService.name);
  private readonly cache = new Map<string, TenantDbClientConfig>();
  private readonly pollingIntervalMs: number;
  private pollTimer: NodeJS.Timeout | null = null;
  private readonly allowLegacyFallback: boolean;

  constructor(private readonly centralDb: CentralPrismaService) {
    this.allowLegacyFallback =
      process.env.TENANT_DB_ALLOW_LEGACY_FALLBACK === 'true';
    this.pollingIntervalMs = this.parsePositiveInt(
      process.env.TENANT_DB_CONFIG_POLL_INTERVAL_MS,
      15_000,
    );
  }

  async onModuleInit(): Promise<void> {
    await this.refreshCacheFromCentral(true);

    this.pollTimer = setInterval(() => {
      void this.refreshCacheFromCentral(false);
    }, this.pollingIntervalMs);

    this.pollTimer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  async resolvePrimaryConnection(companyCode: string): Promise<TenantDbClientConfig> {
    const normalizedCode = this.normalizeCompanyCode(companyCode);
    this.logger.warn(`Resolving DB for companyCode=${companyCode}`);
    if (!normalizedCode) {
      throw new NotFoundException('Tenant company code is required');
    }

    const cached = this.cache.get(normalizedCode);
    if (cached) {
      return cached;
    }

    const resolved = await this.fetchSingleConnection(normalizedCode);
    this.cache.set(normalizedCode, resolved);
    return resolved;
  }

  invalidate(companyCode?: string): void {
    if (!companyCode) {
      this.cache.clear();
      return;
    }

    const normalizedCode = this.normalizeCompanyCode(companyCode);
    if (normalizedCode) {
      this.cache.delete(normalizedCode);
    }
  }

  private async refreshCacheFromCentral(isStartup: boolean): Promise<void> {
    const schemaSupport = await this.getRoutingSchemaSupport();
    let fromEndpoint: TenantDbClientConfig[] | null = null;
    if (schemaSupport.endpointVariant !== 'absent') {
      try {
        fromEndpoint = await this.loadAllFromEndpointTable(schemaSupport.endpointVariant);
      } catch (error) {
        this.warnLookupFailure('tenant_db_endpoint', error, isStartup);
      }
    } else if (isStartup) {
      this.logger.log('tenant_db_endpoint not available yet; fallback lookup remains enabled.');
    }

    if (fromEndpoint && fromEndpoint.length > 0) {
      this.replaceCache(fromEndpoint);
      return;
    }


    let fromConnectionTable: TenantDbClientConfig[] | null = null;
    if (schemaSupport.connectionTableExists) {
      try {
        fromConnectionTable = await this.loadAllFromConnectionTable(schemaSupport);
      } catch (error) {
        this.warnLookupFailure('tenant_db_connection', error, isStartup);
      }
    } else if (isStartup) {
      this.logger.log('tenant_db_connection not available yet; fallback lookup remains enabled.');
    }

    if (fromConnectionTable && fromConnectionTable.length > 0) {
      this.logger.warn(
        'Tenant DB routing cache loaded from deprecated tenant_db_connection. Please migrate to tenant_db_endpoint.',
      );
      this.replaceCache(fromConnectionTable);
      return;
    }

    if (isStartup) {
      this.logger.warn(
        'No active tenant DB route preloaded from central tables at startup. Runtime lookups will resolve on demand.',
      );
    }
  }

  private replaceCache(rows: TenantDbClientConfig[]): void {
    const next = new Map<string, TenantDbClientConfig>();
    for (const row of rows) {
      next.set(row.companyCode, row);
    }

    this.cache.clear();
    for (const [companyCode, config] of next.entries()) {
      this.cache.set(companyCode, config);
    }
  }

  private async loadAllFromConnectionTable(
    schemaSupport: RoutingSchemaSupport,
  ): Promise<TenantDbClientConfig[] | null> {
    const rows =
      schemaSupport.connectionUsesTenantId && schemaSupport.connectionUsesCompanyCode
        ? await this.centralDb.$queryRaw<TenantDbConnectionRow[]>`
            SELECT
              COALESCE(tdc.company_code, tr.company_code) AS company_code,
              tdc.connection_name,
              tdc.db_host,
              tdc.db_port,
              tdc.db_name,
              tdc.db_user,
              tdc.db_password,
              tdc.db_schema,
              tdc.ssl_mode,
              tdc.tls_min_version,
              tdc.tls_verify_server_cert,
              tdc.tls_server_name,
              tdc.tls_ca_cert_pem
            FROM tenant_db_connection tdc
            JOIN tenant_registry tr ON tr.id = tdc.tenant_id
            WHERE tdc.connection_name = 'primary'
              AND tdc.is_active = TRUE
              AND tdc.is_deleted = FALSE
              AND tr.status = 'active'
              AND tr.is_deleted = FALSE
          `
        : schemaSupport.connectionUsesTenantId
          ? await this.centralDb.$queryRaw<TenantDbConnectionRow[]>`
              SELECT
                tr.company_code,
                tdc.connection_name,
                tdc.db_host,
                tdc.db_port,
                tdc.db_name,
                tdc.db_user,
                tdc.db_password,
                tdc.db_schema,
                tdc.ssl_mode,
                tdc.tls_min_version,
                tdc.tls_verify_server_cert,
                tdc.tls_server_name,
                tdc.tls_ca_cert_pem
              FROM tenant_db_connection tdc
              JOIN tenant_registry tr ON tr.id = tdc.tenant_id
              WHERE tdc.connection_name = 'primary'
                AND tdc.is_active = TRUE
                AND tdc.is_deleted = FALSE
                AND tr.status = 'active'
                AND tr.is_deleted = FALSE
            `
          : schemaSupport.connectionUsesCompanyCode
            ? await this.centralDb.$queryRaw<TenantDbConnectionRow[]>`
                SELECT
                  tdc.company_code,
                  tdc.connection_name,
                  tdc.db_host,
                  tdc.db_port,
                  tdc.db_name,
                  tdc.db_user,
                  tdc.db_password,
                  tdc.db_schema,
                  tdc.ssl_mode,
                  tdc.tls_min_version,
                  tdc.tls_verify_server_cert,
                  tdc.tls_server_name,
                  tdc.tls_ca_cert_pem
                FROM tenant_db_connection tdc
                JOIN tenant_registry tr ON tr.company_code = tdc.company_code
                WHERE tdc.connection_name = 'primary'
                  AND tdc.is_active = TRUE
                  AND tdc.is_deleted = FALSE
                  AND tr.status = 'active'
                  AND tr.is_deleted = FALSE
              `
            : [];

    return rows.length > 0 ? rows.map((row) => this.toConfigFromConnectionTable(row)) : null;
  }

  private async loadAllFromEndpointTable(
    endpointVariant: RoutingSchemaSupport['endpointVariant'],
  ): Promise<TenantDbClientConfig[] | null> {
    // `tenant_id` is the current routing key; `tenant_code` remains as a compatibility fallback.
    const rows =
      endpointVariant === 'tenant_id'
        ? await this.centralDb.$queryRaw<TenantDbEndpointRow[]>`
            SELECT
              tr.company_code,
              tde.db_host,
              tde.db_port,
              tde.db_name,
              tde.db_user,
              tde.db_password,
              tde.credential_ref,
              tde.ssl_mode,
              tde.tls_min_version,
              tde.tls_verify_server_cert,
              tde.tls_server_name,
              tde.ca_cert_ref,
              tde.tls_ca_cert_pem,
              tde.connect_timeout_ms,
              tde.pool_min,
              tde.pool_max,
              tde.version
            FROM tenant_db_endpoint tde
            JOIN tenant_registry tr ON tr.id = tde.tenant_id
            WHERE tde.status = 'active'
              AND tde.is_deleted = FALSE
              AND tr.status = 'active'
              AND tr.is_deleted = FALSE
          `
        : await this.centralDb.$queryRaw<TenantDbEndpointRow[]>`
            SELECT
              COALESCE(tr.company_code, tde.tenant_code) AS company_code,
              tde.db_host,
              tde.db_port,
              tde.db_name,
              tde.db_user,
              tde.db_password,
              tde.credential_ref,
              tde.ssl_mode,
              tde.tls_min_version,
              tde.tls_verify_server_cert,
              tde.tls_server_name,
              tde.ca_cert_ref,
              tde.tls_ca_cert_pem,
              tde.connect_timeout_ms,
              tde.pool_min,
              tde.pool_max,
              tde.version
            FROM tenant_db_endpoint tde
            LEFT JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
            WHERE tde.status = 'active'
              AND tde.is_deleted = FALSE
              AND (tr.id IS NULL OR (tr.status = 'active' AND tr.is_deleted = FALSE))
          `;

    return rows.map((row) => this.toConfigFromEndpoint(row));
  }

  private async fetchSingleConnection(companyCode: string): Promise<TenantDbClientConfig> {
    const schemaSupport = await this.getRoutingSchemaSupport();
    const normalizedCompanyCode = this.normalizeCompanyCode(companyCode);

    if (schemaSupport.endpointVariant !== 'absent') {
      try {
        const endpointRows =
          schemaSupport.endpointVariant === 'tenant_id'
            ? await this.centralDb.$queryRaw<TenantDbEndpointRow[]>`
                SELECT
                  tr.company_code,
                  tde.db_host,
                  tde.db_port,
                  tde.db_name,
                  tde.db_user,
                  tde.db_password,
                  tde.credential_ref,
                  tde.ssl_mode,
                  tde.tls_min_version,
                  tde.tls_verify_server_cert,
                  tde.tls_server_name,
                  tde.ca_cert_ref,
                  tde.tls_ca_cert_pem,
                  tde.connect_timeout_ms,
                  tde.pool_min,
                  tde.pool_max,
                  tde.version
                FROM tenant_db_endpoint tde
                JOIN tenant_registry tr ON tr.id = tde.tenant_id
                WHERE UPPER(tr.company_code) = ${normalizedCompanyCode}
                  AND tde.status = 'active'
                  AND tde.is_deleted = FALSE
                  AND tr.status = 'active'
                  AND tr.is_deleted = FALSE
                LIMIT 1
              `
            : await this.centralDb.$queryRaw<TenantDbEndpointRow[]>`
                SELECT
                  COALESCE(tr.company_code, tde.tenant_code) AS company_code,
                  tde.db_host,
                  tde.db_port,
                  tde.db_name,
                  tde.db_user,
                  tde.db_password,
                  tde.credential_ref,
                  tde.ssl_mode,
                  tde.tls_min_version,
                  tde.tls_verify_server_cert,
                  tde.tls_server_name,
                  tde.ca_cert_ref,
                  tde.tls_ca_cert_pem,
                  tde.connect_timeout_ms,
                  tde.pool_min,
                  tde.pool_max,
                  tde.version
                FROM tenant_db_endpoint tde
                LEFT JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
                WHERE UPPER(COALESCE(tr.company_code, tde.tenant_code)) = ${normalizedCompanyCode}
                  AND tde.status = 'active'
                  AND tde.is_deleted = FALSE
                  AND (tr.id IS NULL OR (tr.status = 'active' AND tr.is_deleted = FALSE))
                LIMIT 1
              `;

        const endpointRow = endpointRows[0];
        if (endpointRow) {
          return this.toConfigFromEndpoint(endpointRow);
        }
      } catch (error) {
        this.warnLookupFailure('tenant_db_endpoint', error, false);
      }
    }

    if (schemaSupport.connectionTableExists) {
      try {
        const connectionRows =
          schemaSupport.connectionUsesTenantId && schemaSupport.connectionUsesCompanyCode
            ? await this.centralDb.$queryRaw<TenantDbConnectionRow[]>`
                SELECT
                  COALESCE(tdc.company_code, tr.company_code) AS company_code,
                  tdc.connection_name,
                  tdc.db_host,
                  tdc.db_port,
                  tdc.db_name,
                  tdc.db_user,
                  tdc.db_password,
                  tdc.db_schema,
                  tdc.ssl_mode,
                  tdc.tls_min_version,
                  tdc.tls_verify_server_cert,
                  tdc.tls_server_name,
                  tdc.tls_ca_cert_pem
                FROM tenant_db_connection tdc
                JOIN tenant_registry tr ON tr.id = tdc.tenant_id
                WHERE UPPER(COALESCE(tdc.company_code, tr.company_code)) = ${normalizedCompanyCode}
                  AND tdc.connection_name = 'primary'
                  AND tdc.is_active = TRUE
                  AND tdc.is_deleted = FALSE
                  AND tr.status = 'active'
                  AND tr.is_deleted = FALSE
                ORDER BY tdc.updated_at DESC
                LIMIT 1
              `
            : schemaSupport.connectionUsesTenantId
              ? await this.centralDb.$queryRaw<TenantDbConnectionRow[]>`
                  SELECT
                    tr.company_code,
                    tdc.connection_name,
                    tdc.db_host,
                    tdc.db_port,
                    tdc.db_name,
                    tdc.db_user,
                    tdc.db_password,
                    tdc.db_schema,
                    tdc.ssl_mode,
                    tdc.tls_min_version,
                    tdc.tls_verify_server_cert,
                    tdc.tls_server_name,
                    tdc.tls_ca_cert_pem
                  FROM tenant_db_connection tdc
                  JOIN tenant_registry tr ON tr.id = tdc.tenant_id
                  WHERE UPPER(tr.company_code) = ${normalizedCompanyCode}
                    AND tdc.connection_name = 'primary'
                    AND tdc.is_active = TRUE
                    AND tdc.is_deleted = FALSE
                    AND tr.status = 'active'
                    AND tr.is_deleted = FALSE
                  ORDER BY tdc.updated_at DESC
                  LIMIT 1
                `
              : schemaSupport.connectionUsesCompanyCode
                ? await this.centralDb.$queryRaw<TenantDbConnectionRow[]>`
                    SELECT
                      tdc.company_code,
                      tdc.connection_name,
                      tdc.db_host,
                      tdc.db_port,
                      tdc.db_name,
                      tdc.db_user,
                      tdc.db_password,
                      tdc.db_schema,
                      tdc.ssl_mode,
                      tdc.tls_min_version,
                      tdc.tls_verify_server_cert,
                      tdc.tls_server_name,
                      tdc.tls_ca_cert_pem
                    FROM tenant_db_connection tdc
                    JOIN tenant_registry tr ON tr.company_code = tdc.company_code
                    WHERE UPPER(tdc.company_code) = ${normalizedCompanyCode}
                      AND tdc.connection_name = 'primary'
                      AND tdc.is_active = TRUE
                      AND tdc.is_deleted = FALSE
                      AND tr.status = 'active'
                      AND tr.is_deleted = FALSE
                    ORDER BY tdc.updated_at DESC
                    LIMIT 1
                  `
                : [];

        const connectionRow = connectionRows[0];
        if (connectionRow) {
          return this.toConfigFromConnectionTable(connectionRow);
        }
      } catch (error) {
        this.warnLookupFailure('tenant_db_connection', error, false);
      }
    }

    if (this.allowLegacyFallback) {
      const legacyColumns = await this.centralDb.$queryRaw<Array<{ column_name: string }>>`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'tenant_registry'
          AND column_name IN ('db_host', 'db_user', 'db_password', 'db_name')
      `;

      const availableColumns = new Set(
        legacyColumns.map((row) => String(row.column_name ?? '').trim().toLowerCase()),
      );

      if (
        availableColumns.has('db_host') &&
        availableColumns.has('db_user') &&
        availableColumns.has('db_password') &&
        availableColumns.has('db_name')
      ) {
        const legacyRows = await this.centralDb.$queryRaw<TenantRegistryLegacyRow[]>`
          SELECT
            company_code,
            db_host,
            db_user,
            db_password,
            db_name
          FROM tenant_registry
          WHERE UPPER(company_code) = ${normalizedCompanyCode}
            AND is_deleted = FALSE
            AND status = 'active'
          LIMIT 1
        `;

        const legacy = legacyRows[0];
        if (legacy?.db_host && legacy.db_user && legacy.db_password && legacy.db_name) {
          return this.toConfig({
            companyCode: normalizedCompanyCode,
            version: 1,
            dbHost: legacy.db_host,
            dbPort: 5432,
            dbName: legacy.db_name,
            dbUser: legacy.db_user,
            dbPassword: decryptTenantDbPassword(legacy.db_password),
            dbSchema: 'public',
            sslMode: 'disable',
            tlsMinVersion: 'tlsv1_3',
            tlsVerifyServerCert: false,
            tlsServerName: null,
            tlsCaCertPem: null,
            connectTimeoutMs: 3000,
            poolMin: 1,
            poolMax: 20,
            source: 'tenant_registry_legacy',
          });
        }
      }
    }

    throw new NotFoundException(
      `No active tenant DB routing config found for company code: ${normalizedCompanyCode}`,
    );
  }

  private toConfigFromEndpoint(row: TenantDbEndpointRow): TenantDbClientConfig {
    const companyCode = this.normalizeCompanyCode(row.company_code);
    const dbPassword = this.resolveDbPassword(companyCode, row.credential_ref, row.db_password);

    return this.toConfig({
      companyCode,
      version: this.toPositiveInt(row.version, 1),
      dbHost: row.db_host,
      dbPort: this.toPositiveInt(row.db_port, 5432),
      dbName: row.db_name,
      dbUser: row.db_user,
      dbPassword,
      dbSchema: 'public',
      sslMode: this.toDbSslMode(row.ssl_mode, 'require'),
      tlsMinVersion: this.toTlsMinVersion(row.tls_min_version),
      tlsVerifyServerCert: row.tls_verify_server_cert !== false,
      tlsServerName: row.tls_server_name,
      tlsCaCertPem: this.resolveCaPem(row.ca_cert_ref, row.tls_ca_cert_pem),
      connectTimeoutMs: this.toPositiveInt(row.connect_timeout_ms, 3000),
      poolMin: this.toPositiveInt(row.pool_min, 1),
      poolMax: this.toPositiveInt(row.pool_max, 20),
      source: 'tenant_db_endpoint',
    });
  }

  private toConfigFromConnectionTable(row: TenantDbConnectionRow): TenantDbClientConfig {
    return this.toConfig({
      companyCode: this.normalizeCompanyCode(row.company_code),
      version: 1,
      dbHost: row.db_host,
      dbPort: this.toPositiveInt(row.db_port, 5432),
      dbName: row.db_name,
      dbUser: row.db_user,
      dbPassword: decryptTenantDbPassword(row.db_password),
      dbSchema: row.db_schema || 'public',
      sslMode: this.toDbSslMode(row.ssl_mode, 'disable'),
      tlsMinVersion: this.toTlsMinVersion(row.tls_min_version),
      tlsVerifyServerCert: row.tls_verify_server_cert !== false,
      tlsServerName: row.tls_server_name,
      tlsCaCertPem: row.tls_ca_cert_pem,
      connectTimeoutMs: 3000,
      poolMin: 1,
      poolMax: 20,
      source: 'tenant_db_connection',
    });
  }

  private toConfig(input: {
    companyCode: string;
    version: number;
    dbHost: string;
    dbPort: number;
    dbName: string;
    dbUser: string;
    dbPassword: string;
    dbSchema: string;
    sslMode: DbSslMode;
    tlsMinVersion: TlsMinVersion;
    tlsVerifyServerCert: boolean;
    tlsServerName: string | null;
    tlsCaCertPem: string | null;
    connectTimeoutMs: number;
    poolMin: number;
    poolMax: number;
    source: TenantDbClientConfig['source'];
  }): TenantDbClientConfig {
    const dbSchema = input.dbSchema || 'public';
    const connectionString = this.buildConnectionString({
      dbHost: input.dbHost,
      dbPort: input.dbPort,
      dbName: input.dbName,
      dbUser: input.dbUser,
      dbPassword: input.dbPassword,
      dbSchema,
      sslMode: input.sslMode,
      connectTimeoutMs: input.connectTimeoutMs,
    });

    const sslOptions = this.buildTlsOptions({
      sslMode: input.sslMode,
      tlsMinVersion: input.tlsMinVersion,
      tlsVerifyServerCert: input.tlsVerifyServerCert,
      tlsServerName: input.tlsServerName,
      tlsCaCertPem: input.tlsCaCertPem,
    });

    const safePoolMin = Math.max(0, input.poolMin);
    const safePoolMax = Math.max(safePoolMin || 1, input.poolMax);

    const cacheKey = [
      input.companyCode,
      `v${input.version}`,
      `${input.dbHost}:${input.dbPort}/${input.dbName}`,
      input.dbUser,
      dbSchema,
      input.sslMode,
      input.tlsMinVersion,
      input.tlsVerifyServerCert ? 'verify' : 'no-verify',
      input.tlsServerName || '',
      input.tlsCaCertPem ? 'has-ca' : 'no-ca',
      `ct${input.connectTimeoutMs}`,
      `pool${safePoolMin}-${safePoolMax}`,
    ].join('|');

    return {
      companyCode: input.companyCode,
      version: input.version,
      cacheKey,
      connectionString,
      ssl: sslOptions,
      connectTimeoutMs: input.connectTimeoutMs,
      poolMin: safePoolMin,
      poolMax: safePoolMax,
      source: input.source,
    };
  }

  private resolveDbPassword(
    companyCode: string,
    credentialRefRaw: string | null,
    dbPassword: string | null,
  ): string {
    const credentialRef = (credentialRefRaw || '').trim();

    if (credentialRef.startsWith('env:')) {
      const envVarName = credentialRef.slice('env:'.length).trim();
      const envValue = process.env[envVarName];
      if (!envVarName || !envValue) {
        throw new NotFoundException(
          `credential_ref ${credentialRef} is not available for tenant ${companyCode}`,
        );
      }
      return envValue;
    }

    if (dbPassword) {
      return decryptTenantDbPassword(dbPassword);
    }

    throw new NotFoundException(
      `No usable DB credential for tenant ${companyCode}. credential_ref=${credentialRef || '(empty)'}`,
    );
  }

  private resolveCaPem(caCertRefRaw: string | null, inlineCaPem: string | null): string | null {
    const caCertRef = (caCertRefRaw || '').trim();

    if (caCertRef.startsWith('env:')) {
      const envVarName = caCertRef.slice('env:'.length).trim();
      return process.env[envVarName] || null;
    }

    return inlineCaPem || null;
  }

  private buildConnectionString(input: {
    dbHost: string;
    dbPort: number;
    dbName: string;
    dbUser: string;
    dbPassword: string;
    dbSchema: string;
    sslMode: DbSslMode;
    connectTimeoutMs: number;
  }): string {
    const params = new URLSearchParams();
    params.set('schema', input.dbSchema || 'public');
    params.set('sslmode', this.mapSslMode(input.sslMode));

    const connectTimeoutSeconds = Math.max(1, Math.ceil(input.connectTimeoutMs / 1000));
    params.set('connect_timeout', String(connectTimeoutSeconds));

    const user = encodeURIComponent(input.dbUser);
    const pass = encodeURIComponent(input.dbPassword);

    return `postgresql://${user}:${pass}@${input.dbHost}:${input.dbPort}/${input.dbName}?${params.toString()}`;
  }

  private mapSslMode(mode: DbSslMode): string {
    switch (mode) {
      case 'verify_ca':
        return 'verify-ca';
      case 'verify_full':
        return 'verify-full';
      case 'require':
        return 'require';
      case 'disable':
      default:
        return 'disable';
    }
  }

  private toDbSslMode(raw: string | null, fallback: DbSslMode): DbSslMode {
    switch ((raw || '').toLowerCase()) {
      case 'verify-ca':
      case 'verify_ca':
        return 'verify_ca';
      case 'verify-full':
      case 'verify_full':
        return 'verify_full';
      case 'require':
        return 'require';
      case 'disable':
        return 'disable';
      default:
        return fallback;
    }
  }

  private toTlsMinVersion(raw: string | null): TlsMinVersion {
    return raw === 'tlsv1_2' ? 'tlsv1_2' : 'tlsv1_3';
  }

  private buildTlsOptions(input: {
    sslMode: DbSslMode;
    tlsMinVersion: TlsMinVersion;
    tlsVerifyServerCert: boolean;
    tlsServerName: string | null;
    tlsCaCertPem: string | null;
  }): TlsConnectionOptions | false {
    if (input.sslMode === 'disable') {
      return false;
    }

    const tls: TlsConnectionOptions = {
      minVersion: input.tlsMinVersion === 'tlsv1_2' ? 'TLSv1.2' : 'TLSv1.3',
      rejectUnauthorized: input.tlsVerifyServerCert,
    };

    if (input.tlsServerName) {
      tls.servername = input.tlsServerName;
    }

    if (input.tlsCaCertPem) {
      tls.ca = input.tlsCaCertPem;
    }

    return tls;
  }

  private parsePositiveInt(raw: string | undefined, fallback: number): number {
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) {
      return fallback;
    }
    return Math.trunc(value);
  }

  private toPositiveInt(value: number | bigint | string | null, fallback: number): number {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return fallback;
    }
    return Math.trunc(numeric);
  }

  private normalizeCompanyCode(value: string): string {
    return value.trim().toUpperCase();
  }

  private async getRoutingSchemaSupport(): Promise<RoutingSchemaSupport> {
    const rows = await this.centralDb.$queryRaw<Array<{ table_name: string; column_name: string }>>`
      SELECT table_name, column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name IN ('tenant_db_endpoint', 'tenant_db_connection')
    `;

    const columnsByTable = new Map<string, Set<string>>();
    for (const row of rows) {
      const tableName = String(row.table_name ?? '').trim();
      const columnName = String(row.column_name ?? '').trim();
      if (!tableName || !columnName) continue;

      const tableColumns = columnsByTable.get(tableName) ?? new Set<string>();
      tableColumns.add(columnName);
      columnsByTable.set(tableName, tableColumns);
    }

    const endpointColumns = columnsByTable.get('tenant_db_endpoint') ?? new Set<string>();
    const connectionColumns = columnsByTable.get('tenant_db_connection') ?? new Set<string>();

    return {
      endpointVariant: endpointColumns.has('tenant_id')
        ? 'tenant_id'
        : endpointColumns.has('tenant_code')
          ? 'tenant_code'
          : 'absent',
      connectionTableExists: connectionColumns.size > 0,
      connectionUsesTenantId: connectionColumns.has('tenant_id'),
      connectionUsesCompanyCode: connectionColumns.has('company_code'),
    };
  }

  private warnLookupFailure(tableName: string, error: unknown, isStartup: boolean): void {
    const message = error instanceof Error ? error.message : String(error);

    if (message.includes('does not exist')) {
      if (isStartup) {
        this.logger.log(`${tableName} not available yet; fallback lookup remains enabled.`);
      }
      return;
    }

    this.logger.warn(`Failed to query ${tableName}: ${message}`);
  }
}
