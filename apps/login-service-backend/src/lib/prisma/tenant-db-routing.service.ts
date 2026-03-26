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

export type TenantDbClientConfig = {
  companyCode: string;
  version: number;
  cacheKey: string;
  connectionString: string;
  ssl: TlsConnectionOptions | false;
  connectTimeoutMs: number;
  poolMin: number;
  poolMax: number;
  source: 'tenant_db_endpoint' | 'tenant_db_connection';
};

@Injectable()
export class TenantDbRoutingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TenantDbRoutingService.name);
  private readonly cache = new Map<string, TenantDbClientConfig>();
  private readonly pollingIntervalMs: number;
  private pollTimer: NodeJS.Timeout | null = null;
  private readonly centralTableExistsCache = new Map<string, boolean>();
  private readonly centralColumnExistsCache = new Map<string, boolean>();

  constructor(private readonly centralDb: CentralPrismaService) {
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
    let fromEndpoint: TenantDbClientConfig[] | null = null;

    try {
      fromEndpoint = await this.loadAllFromEndpointTable();
    } catch (error) {
      this.warnLookupFailure('tenant_db_endpoint', error, isStartup);
    }

    if (fromEndpoint && fromEndpoint.length > 0) {
      this.replaceCache(fromEndpoint);
      return;
    }

    let fromConnectionTable: TenantDbClientConfig[] | null = null;

    try {
      fromConnectionTable = await this.loadAllFromConnectionTable();
    } catch (error) {
      this.warnLookupFailure('tenant_db_connection', error, isStartup);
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

  private async loadAllFromEndpointTable(): Promise<TenantDbClientConfig[] | null> {
    const endpointKeyColumn = await this.resolveEndpointTenantKeyColumn();
    if (!endpointKeyColumn) {
      return null;
    }

    const rows =
      endpointKeyColumn === 'tenant_id'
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
            JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
            WHERE tde.status = 'active'
              AND tde.is_deleted = FALSE
              AND tr.status = 'active'
              AND tr.is_deleted = FALSE
          `;

    return rows.map((row) => this.toConfigFromEndpoint(row));
  }

  private async loadAllFromConnectionTable(): Promise<TenantDbClientConfig[] | null> {
    if (!(await this.hasCentralTable('tenant_db_connection'))) {
      return null;
    }

    const rows = await this.centralDb.$queryRaw<TenantDbConnectionRow[]>`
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
        tdc.tls_ca_cert_pem,
        tdc.updated_at
      FROM tenant_db_connection tdc
      JOIN tenant_registry tr ON tr.id = tdc.tenant_id
      WHERE tdc.connection_name = 'primary'
        AND tdc.is_active = TRUE
        AND tdc.is_deleted = FALSE
        AND tr.status = 'active'
        AND tr.is_deleted = FALSE
    `;

    return rows.map((row) => this.toConfigFromConnectionTable(row));
  }

  private async fetchSingleConnection(companyCode: string): Promise<TenantDbClientConfig> {
    try {
      const endpointKeyColumn = await this.resolveEndpointTenantKeyColumn();
      const endpointRows =
        endpointKeyColumn === 'tenant_id'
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
              WHERE tr.company_code = ${companyCode}
                AND tde.status = 'active'
                AND tde.is_deleted = FALSE
                AND tr.status = 'active'
                AND tr.is_deleted = FALSE
              LIMIT 1
            `
          : endpointKeyColumn === 'tenant_code'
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
                JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
                WHERE tr.company_code = ${companyCode}
                  AND tde.status = 'active'
                  AND tde.is_deleted = FALSE
                  AND tr.status = 'active'
                  AND tr.is_deleted = FALSE
                LIMIT 1
              `
            : [];

      const endpointRow = endpointRows[0];
      if (endpointRow) {
        return this.toConfigFromEndpoint(endpointRow);
      }
    } catch (error) {
      this.warnLookupFailure('tenant_db_endpoint', error, false);
    }

    try {
      if (!(await this.hasCentralTable('tenant_db_connection'))) {
        throw new NotFoundException('tenant_db_connection not available');
      }

      const connectionRows = await this.centralDb.$queryRaw<TenantDbConnectionRow[]>`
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
          tdc.tls_ca_cert_pem,
          tdc.updated_at
        FROM tenant_db_connection tdc
        JOIN tenant_registry tr ON tr.id = tdc.tenant_id
        WHERE tdc.company_code = ${companyCode}
          AND tdc.connection_name = 'primary'
          AND tdc.is_active = TRUE
          AND tdc.is_deleted = FALSE
          AND tr.status = 'active'
          AND tr.is_deleted = FALSE
        ORDER BY tdc.updated_at DESC
        LIMIT 1
      `;

      const connectionRow = connectionRows[0];
      if (connectionRow) {
        this.logger.warn(
          `Tenant ${companyCode} resolved from deprecated tenant_db_connection. Please patch tenant_db_endpoint.`,
        );
        return this.toConfigFromConnectionTable(connectionRow);
      }
    } catch (error) {
      this.warnLookupFailure('tenant_db_connection', error, false);
    }

    throw new NotFoundException(
      `No active tenant DB routing config found for company code: ${companyCode}`,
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

  private async hasCentralTable(tableName: string): Promise<boolean> {
    const cacheKey = tableName.trim().toLowerCase();
    if (this.centralTableExistsCache.has(cacheKey)) {
      return this.centralTableExistsCache.get(cacheKey) ?? false;
    }

    const rows = await this.centralDb.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = ${cacheKey}
      ) AS exists
    `;

    const exists = rows[0]?.exists === true;
    this.centralTableExistsCache.set(cacheKey, exists);
    return exists;
  }

  private async hasCentralColumn(tableName: string, columnName: string): Promise<boolean> {
    const normalizedTable = tableName.trim().toLowerCase();
    const normalizedColumn = columnName.trim().toLowerCase();
    const cacheKey = `${normalizedTable}.${normalizedColumn}`;

    if (this.centralColumnExistsCache.has(cacheKey)) {
      return this.centralColumnExistsCache.get(cacheKey) ?? false;
    }

    const rows = await this.centralDb.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = ${normalizedTable}
          AND column_name = ${normalizedColumn}
      ) AS exists
    `;

    const exists = rows[0]?.exists === true;
    this.centralColumnExistsCache.set(cacheKey, exists);
    return exists;
  }

  private async resolveEndpointTenantKeyColumn(): Promise<'tenant_id' | 'tenant_code' | null> {
    if (!(await this.hasCentralTable('tenant_db_endpoint'))) {
      return null;
    }

    if (await this.hasCentralColumn('tenant_db_endpoint', 'tenant_id')) {
      return 'tenant_id';
    }

    if (await this.hasCentralColumn('tenant_db_endpoint', 'tenant_code')) {
      return 'tenant_code';
    }

    return null;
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
