import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient as CentralPrismaClient } from '@os/prisma-tools/generated/central';
import { PrismaClient as TenantPrismaClient } from '@os/prisma-tools/generated/tenant';
import { decryptTenantDbPassword } from './tenant-db-password.crypto';

type TenantDbConfig = {
  companyCode: string;
  version: number;
  connectionKey: string;
  url: string;
  source: 'tenant_db_endpoint' | 'tenant_db_connection' | 'legacy_env';
};

type CachedTenantClient = {
  client: TenantPrismaClient;
  lastUsedAt: number;
  draining: boolean;
  drainTimer: NodeJS.Timeout | null;
};

type CentralTenantDbEndpointRow = {
  tenant_code: string;
  db_host: string;
  db_port: number | bigint | string;
  db_name: string;
  db_user: string;
  db_password: string | null;
  credential_ref: string | null;
  ssl_mode: string | null;
  connect_timeout_ms: number | bigint | string | null;
  pool_max: number | bigint | string | null;
  version: number | bigint | string | null;
};

type CentralTenantDbConnectionRow = {
  company_code: string;
  db_host: string;
  db_port: number | bigint | string;
  db_name: string;
  db_user: string;
  db_password: string;
  db_schema: string | null;
  ssl_mode: string | null;
};

type CentralUserProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone_number: string | null;
};

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly tenantClients = new Map<string, CachedTenantClient>();
  private readonly tenantCodeToClientKey = new Map<string, string>();
  private readonly tenantDbConfigCache = new Map<string, TenantDbConfig>();

  private readonly centralClient?: CentralPrismaClient;

  private readonly pollIntervalMs: number;
  private readonly allowLegacyFallback: boolean;
  private readonly drainMs: number;
  private readonly idleTtlMs: number;
  private readonly cleanupIntervalMs: number;

  private pollTimer: NodeJS.Timeout | null = null;
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor() {
    const centralUrl = process.env.CENTRAL_DATABASE_URL;
    if (centralUrl) {
      this.centralClient = new CentralPrismaClient({
        adapter: new PrismaPg({ connectionString: centralUrl }),
      });
    }

    this.pollIntervalMs = this.parsePositiveInt(
      process.env.TENANT_DB_CONFIG_POLL_INTERVAL_MS,
      15_000,
    );
    this.allowLegacyFallback = process.env.TENANT_DB_ALLOW_LEGACY_FALLBACK === 'true';
    this.drainMs = this.parsePositiveInt(process.env.TENANT_DB_CLIENT_DRAIN_MS, 30_000);
    this.idleTtlMs = this.parsePositiveInt(process.env.TENANT_DB_CLIENT_IDLE_TTL_MS, 10 * 60_000);
    this.cleanupIntervalMs = Math.max(30_000, Math.floor(this.idleTtlMs / 2));
  }

  async onModuleInit(): Promise<void> {
    if (this.centralClient) {
      await this.refreshTenantConfigCache(true);

      this.pollTimer = setInterval(() => {
        void this.refreshTenantConfigCache(false);
      }, this.pollIntervalMs);

      this.pollTimer.unref?.();
    }

    this.cleanupTimer = setInterval(() => {
      void this.cleanupIdleClients();
    }, this.cleanupIntervalMs);

    this.cleanupTimer.unref?.();
  }

  /**
   * Create or retrieve a Prisma client for a specific tenant (company code).
   * Source of truth: central tenant_db_endpoint (fallback: tenant_db_connection / env mapping).
   */
  async getTenantClient(companyCode: string): Promise<TenantPrismaClient> {
    const normalizedCode = this.normalizeCompanyCode(companyCode);
    const targetConfig = await this.resolveTenantDbConfig(normalizedCode);

    const previousKey = this.tenantCodeToClientKey.get(normalizedCode);
    if (previousKey && previousKey !== targetConfig.connectionKey) {
      this.scheduleDrain(previousKey);
    }

    this.tenantCodeToClientKey.set(normalizedCode, targetConfig.connectionKey);

    const existing = this.tenantClients.get(targetConfig.connectionKey);
    if (existing) {
      existing.lastUsedAt = Date.now();
      if (existing.draining) {
        this.cancelDrain(targetConfig.connectionKey, existing);
      }
      return existing.client;
    }

    const client = new TenantPrismaClient({
      adapter: new PrismaPg({ connectionString: targetConfig.url }),
    });

    this.tenantClients.set(targetConfig.connectionKey, {
      client,
      lastUsedAt: Date.now(),
      draining: false,
      drainTimer: null,
    });

    return client;
  }

  async getCentralUserProfile(centralUserId: string): Promise<{
    id: string;
    email: string | null;
    fullName: string | null;
    phoneNumber: string | null;
  } | null> {
    if (!this.centralClient) {
      return null;
    }

    const rows = await this.centralClient.$queryRaw<CentralUserProfileRow[]>`
      SELECT
        cu.id,
        cu.email,
        cu.full_name,
        cu.phone_number
      FROM central_user cu
      WHERE cu.id = ${centralUserId}
        AND cu.is_deleted = FALSE
      LIMIT 1
    `;

    const row = rows[0];
    if (!row) {
      return null;
    }

    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      phoneNumber: row.phone_number,
    };
  }

  async getTenantRegistryByCompanyCode(companyCode: string): Promise<{
    id: string;
    companyCode: string;
    numberOfAuthorizedAccounts: number;
    status: string;
  } | null> {
    if (!this.centralClient) {
      return null;
    }

    const normalizedCode = this.normalizeCompanyCode(companyCode);
    const tenant = await this.centralClient.tenantRegistry.findUnique({
      where: { companyCode: normalizedCode },
      select: {
        id: true,
        companyCode: true,
        numberOfAuthorizedAccounts: true,
        status: true,
      },
    });

    if (!tenant) {
      return null;
    }

    return {
      id: tenant.id,
      companyCode: tenant.companyCode,
      numberOfAuthorizedAccounts: tenant.numberOfAuthorizedAccounts,
      status: String(tenant.status),
    };
  }

  private async resolveTenantDbConfig(companyCode: string): Promise<TenantDbConfig> {
    const cached = this.tenantDbConfigCache.get(companyCode);
    if (cached) {
      return cached;
    }

    const loaded = await this.loadSingleTenantDbConfig(companyCode);
    this.tenantDbConfigCache.set(companyCode, loaded);
    return loaded;
  }

  private async refreshTenantConfigCache(isStartup: boolean): Promise<void> {
    if (!this.centralClient) {
      return;
    }

    const endpointConfigs = await this.loadAllFromEndpointTable();
    if (endpointConfigs && endpointConfigs.length > 0) {
      this.replaceConfigCache(endpointConfigs);
      return;
    }

    const connectionConfigs = await this.loadAllFromConnectionTable();
    if (connectionConfigs && connectionConfigs.length > 0) {
      this.replaceConfigCache(connectionConfigs);
      return;
    }

    if (isStartup) {
      console.warn(
        '[PrismaService] No active tenant DB route preloaded from central tables. Falling back to on-demand lookups.',
      );
    }
  }

  private replaceConfigCache(configs: TenantDbConfig[]): void {
    const next = new Map<string, TenantDbConfig>();
    for (const config of configs) {
      next.set(config.companyCode, config);
    }

    this.tenantDbConfigCache.clear();
    for (const [companyCode, config] of next.entries()) {
      this.tenantDbConfigCache.set(companyCode, config);
    }
  }

  private async loadAllFromEndpointTable(): Promise<TenantDbConfig[] | null> {
    if (!this.centralClient) {
      return null;
    }

    try {
      const rows = await this.centralClient.$queryRaw<CentralTenantDbEndpointRow[]>`
        SELECT
          tde.tenant_code,
          tde.db_host,
          tde.db_port,
          tde.db_name,
          tde.db_user,
          tde.db_password,
          tde.credential_ref,
          tde.ssl_mode,
          tde.connect_timeout_ms,
          tde.pool_max,
          tde.version
        FROM tenant_db_endpoint tde
        JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
        WHERE tde.status = 'active'
          AND tde.is_deleted = FALSE
          AND tr.status = 'active'
          AND tr.is_deleted = FALSE
      `;

      return rows.map((row) => this.toConfigFromEndpointRow(row));
    } catch (error: any) {
      const message = error?.message || String(error);
      if (!message.includes('does not exist')) {
        console.warn(`[PrismaService] loadAllFromEndpointTable failed: ${message}`);
      }
      return null;
    }
  }

  private async loadAllFromConnectionTable(): Promise<TenantDbConfig[] | null> {
    if (!this.centralClient) {
      return null;
    }

    try {
      const rows = await this.centralClient.$queryRaw<CentralTenantDbConnectionRow[]>`
        SELECT
          tdc.company_code,
          tdc.db_host,
          tdc.db_port,
          tdc.db_name,
          tdc.db_user,
          tdc.db_password,
          tdc.db_schema,
          tdc.ssl_mode
        FROM tenant_db_connection tdc
        JOIN tenant_registry tr ON tr.id = tdc.tenant_id
        WHERE tdc.connection_name = 'primary'
          AND tdc.is_active = TRUE
          AND tdc.is_deleted = FALSE
          AND tr.status = 'active'
          AND tr.is_deleted = FALSE
      `;

      return rows.map((row) => this.toConfigFromConnectionRow(row));
    } catch (error: any) {
      const message = error?.message || String(error);
      if (!message.includes('does not exist')) {
        console.warn(`[PrismaService] loadAllFromConnectionTable failed: ${message}`);
      }
      return null;
    }
  }

  private async loadSingleTenantDbConfig(companyCode: string): Promise<TenantDbConfig> {
    const endpointConfig = await this.loadSingleFromEndpoint(companyCode);
    if (endpointConfig) {
      return endpointConfig;
    }

    const connectionConfig = await this.loadSingleFromConnection(companyCode);
    if (connectionConfig) {
      return connectionConfig;
    }

    if (this.allowLegacyFallback) {
      return this.resolveFromLegacyEnv(companyCode);
    }

    throw new Error(`No active DB routing config found for company code: ${companyCode}`);
  }

  private async loadSingleFromEndpoint(companyCode: string): Promise<TenantDbConfig | null> {
    if (!this.centralClient) {
      return null;
    }

    try {
      const rows = await this.centralClient.$queryRaw<CentralTenantDbEndpointRow[]>`
        SELECT
          tde.tenant_code,
          tde.db_host,
          tde.db_port,
          tde.db_name,
          tde.db_user,
          tde.db_password,
          tde.credential_ref,
          tde.ssl_mode,
          tde.connect_timeout_ms,
          tde.pool_max,
          tde.version
        FROM tenant_db_endpoint tde
        JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
        WHERE tde.tenant_code = ${companyCode}
          AND tde.status = 'active'
          AND tde.is_deleted = FALSE
          AND tr.status = 'active'
          AND tr.is_deleted = FALSE
        LIMIT 1
      `;

      const row = rows[0];
      if (!row) {
        return null;
      }

      return this.toConfigFromEndpointRow(row);
    } catch (error: any) {
      const message = error?.message || String(error);
      if (!message.includes('does not exist')) {
        console.warn(`[PrismaService] loadSingleFromEndpoint failed for ${companyCode}: ${message}`);
      }
      return null;
    }
  }

  private async loadSingleFromConnection(companyCode: string): Promise<TenantDbConfig | null> {
    if (!this.centralClient) {
      return null;
    }

    try {
      const rows = await this.centralClient.$queryRaw<CentralTenantDbConnectionRow[]>`
        SELECT
          tdc.company_code,
          tdc.db_host,
          tdc.db_port,
          tdc.db_name,
          tdc.db_user,
          tdc.db_password,
          tdc.db_schema,
          tdc.ssl_mode
        FROM tenant_db_connection tdc
        WHERE tdc.company_code = ${companyCode}
          AND tdc.connection_name = 'primary'
          AND tdc.is_active = TRUE
          AND tdc.is_deleted = FALSE
        ORDER BY tdc.updated_at DESC
        LIMIT 1
      `;

      const row = rows[0];
      if (!row) {
        return null;
      }

      return this.toConfigFromConnectionRow(row);
    } catch (error: any) {
      const message = error?.message || String(error);
      if (!message.includes('does not exist')) {
        console.warn(`[PrismaService] loadSingleFromConnection failed for ${companyCode}: ${message}`);
      }
      return null;
    }
  }

  private toConfigFromEndpointRow(row: CentralTenantDbEndpointRow): TenantDbConfig {
    const companyCode = this.normalizeCompanyCode(row.tenant_code);
    const sslMode = this.mapSslModeToUrlValue(row.ssl_mode, 'require');

    const url = this.buildDbUrl({
      dbHost: row.db_host,
      dbPort: this.parsePositiveInt(row.db_port, 5432),
      dbName: row.db_name,
      dbUser: row.db_user,
      dbPassword: this.resolveDbPassword(companyCode, row.credential_ref, row.db_password),
      dbSchema: 'public',
      sslMode,
      connectTimeoutMs: this.parsePositiveInt(row.connect_timeout_ms, 3000),
      poolMax: this.parsePositiveInt(row.pool_max, 20),
    });

    const version = this.parsePositiveInt(row.version, 1);

    return {
      companyCode,
      version,
      connectionKey: `${companyCode}|v${version}|${row.db_host}:${this.parsePositiveInt(row.db_port, 5432)}/${row.db_name}|${row.db_user}|${sslMode}`,
      url,
      source: 'tenant_db_endpoint',
    };
  }

  private toConfigFromConnectionRow(row: CentralTenantDbConnectionRow): TenantDbConfig {
    const companyCode = this.normalizeCompanyCode(row.company_code);
    const sslMode = this.mapSslModeToUrlValue(row.ssl_mode, 'disable');

    const dbPort = this.parsePositiveInt(row.db_port, 5432);
    const dbSchema = row.db_schema || 'public';

    const url = this.buildDbUrl({
      dbHost: row.db_host,
      dbPort,
      dbName: row.db_name,
      dbUser: row.db_user,
      dbPassword: decryptTenantDbPassword(row.db_password),
      dbSchema,
      sslMode,
      connectTimeoutMs: 3000,
      poolMax: 20,
    });

    return {
      companyCode,
      version: 1,
      connectionKey: `${companyCode}|v1|${row.db_host}:${dbPort}/${row.db_name}|${row.db_user}|${dbSchema}|${sslMode}`,
      url,
      source: 'tenant_db_connection',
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
        throw new Error(`credential_ref ${credentialRef} is not available for ${companyCode}`);
      }
      return envValue;
    }

    if (!dbPassword) {
      throw new Error(`No DB credential payload found for ${companyCode}`);
    }

    return decryptTenantDbPassword(dbPassword);
  }

  private resolveFromLegacyEnv(companyCode: string): TenantDbConfig {
    const dbUrls: Record<string, string> = {
      ECTEST:
        process.env.POSTGRES_TENANT_A_URL ||
        'postgresql://postgres:postgres@tenant_a_db:5432/tenant_a_db?schema=public',
      ONE:
        process.env.POSTGRES_TENANT_B_URL ||
        'postgresql://postgres:postgres@tenant_b_db:5432/tenant_b_db?schema=public',
      GDC:
        process.env.POSTGRES_TENANT_C_URL ||
        'postgresql://postgres:password@tenant_c_db:5432/tenant_c_db?schema=public',
    };

    const url = dbUrls[companyCode];
    if (!url) {
      throw new Error(`Unknown company code: ${companyCode}`);
    }

    return {
      companyCode,
      version: 1,
      connectionKey: `${companyCode}|legacy|${url}`,
      url,
      source: 'legacy_env',
    };
  }

  private buildDbUrl(input: {
    dbHost: string;
    dbPort: number;
    dbName: string;
    dbUser: string;
    dbPassword: string;
    dbSchema: string;
    sslMode: string;
    connectTimeoutMs: number;
    poolMax: number;
  }): string {
    const params = new URLSearchParams();
    params.set('schema', input.dbSchema || 'public');
    params.set('sslmode', input.sslMode);
    params.set('connect_timeout', String(Math.max(1, Math.ceil(input.connectTimeoutMs / 1000))));
    params.set('connection_limit', String(Math.max(1, input.poolMax)));

    const user = encodeURIComponent(input.dbUser);
    const pass = encodeURIComponent(input.dbPassword);

    return `postgresql://${user}:${pass}@${input.dbHost}:${input.dbPort}/${input.dbName}?${params.toString()}`;
  }

  private mapSslModeToUrlValue(raw: string | null | undefined, fallback: string): string {
    switch ((raw || '').toLowerCase()) {
      case 'verify_ca':
      case 'verify-ca':
        return 'verify-ca';
      case 'verify_full':
      case 'verify-full':
        return 'verify-full';
      case 'require':
        return 'require';
      case 'disable':
        return 'disable';
      default:
        return fallback;
    }
  }

  private scheduleDrain(cacheKey: string): void {
    const cached = this.tenantClients.get(cacheKey);
    if (!cached || cached.draining) {
      return;
    }

    cached.draining = true;
    cached.drainTimer = setTimeout(() => {
      void this.closeClient(cacheKey);
    }, this.drainMs);

    cached.drainTimer.unref?.();
  }

  private cancelDrain(cacheKey: string, cached: CachedTenantClient): void {
    if (cached.drainTimer) {
      clearTimeout(cached.drainTimer);
      cached.drainTimer = null;
    }
    cached.draining = false;
    this.tenantClients.set(cacheKey, cached);
  }

  private async cleanupIdleClients(): Promise<void> {
    const now = Date.now();
    const activeKeys = new Set(this.tenantCodeToClientKey.values());

    for (const [cacheKey, cached] of this.tenantClients.entries()) {
      if (activeKeys.has(cacheKey)) {
        continue;
      }

      if (cached.draining) {
        continue;
      }

      if (now - cached.lastUsedAt >= this.idleTtlMs) {
        await this.closeClient(cacheKey);
      }
    }
  }

  private async closeClient(cacheKey: string): Promise<void> {
    const cached = this.tenantClients.get(cacheKey);
    if (!cached) {
      return;
    }

    if (cached.drainTimer) {
      clearTimeout(cached.drainTimer);
      cached.drainTimer = null;
    }

    await cached.client.$disconnect().catch(() => {});
    this.tenantClients.delete(cacheKey);

    for (const [tenantCode, key] of this.tenantCodeToClientKey.entries()) {
      if (key === cacheKey) {
        this.tenantCodeToClientKey.delete(tenantCode);
      }
    }
  }

  private normalizeCompanyCode(value: string): string {
    return value.trim().toUpperCase();
  }

  private parsePositiveInt(raw: number | bigint | string | undefined | null, fallback: number): number {
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) {
      return fallback;
    }
    return Math.trunc(value);
  }

  /**
   * Clean up all Prisma client instances.
   */
  async disconnect() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }

    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }

    for (const [cacheKey, cached] of this.tenantClients.entries()) {
      if (cached.drainTimer) {
        clearTimeout(cached.drainTimer);
      }
      await cached.client.$disconnect().catch(() => {});
      this.tenantClients.delete(cacheKey);
    }

    if (this.centralClient) {
      await this.centralClient.$disconnect();
    }

    this.tenantDbConfigCache.clear();
    this.tenantCodeToClientKey.clear();
  }

  onModuleDestroy() {
    return this.disconnect();
  }
}
