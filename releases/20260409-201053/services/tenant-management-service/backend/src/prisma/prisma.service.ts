/* prismaservice.ts
   services/tenant-management-service/backend/src/prisma/prisma.service.ts
    Main Prisma service for tenant management service, 
    responsible for providing Prisma clients connected to 
    the appropriate tenant databases based on 
    routing information stored in the central database.
*/
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient as CentralPrismaClient } from '@os/prisma-tools/central';
import { PrismaClient as TenantPrismaClient } from '@os/prisma-tools/tenant';
import { decryptTenantDbPassword } from './tenant-db-password.crypto';

type TenantDbConfig = {
  companyCode: string;
  version: number;
  connectionKey: string;
  url: string;
  source: 'tenant_db_endpoint' | 'tenant_db_connection' | 'legacy_env';
};

type RoutingSchemaSupport = {
  endpointVariant: 'tenant_id' | 'tenant_code' | 'absent';
  connectionTableExists: boolean;
  connectionUsesTenantId: boolean;
  connectionUsesCompanyCode: boolean;
};

type CachedTenantClient = {
  client: TenantPrismaClient;
  lastUsedAt: number;
  draining: boolean;
  drainTimer: NodeJS.Timeout | null;
};

type CentralTenantDbEndpointRow = {
  company_code: string | null;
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

type CentralTenantRegistryCompatRow = {
  id: string;
  company_code: string;
  max_accounts: number | bigint | string | null;
  status: string;
};

type CentralUserIdRow = {
  id: string;
};

type EnsureCentralTenantRoutingInput = {
  actorId?: string | null;
  actorEmail?: string | null;
  contactEmail?: string | null;
  contactName?: string | null;
  phoneNumber?: string | null;
};

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly tenantClients = new Map<string, CachedTenantClient>();
  private readonly tenantCodeToClientKey = new Map<string, string>();
  private readonly tenantDbConfigCache = new Map<string, TenantDbConfig>();
  private readonly centralTableExistsCache = new Map<string, boolean>();
  private readonly centralColumnExistsCache = new Map<string, boolean>();

  private readonly centralClient?: CentralPrismaClient;

  private readonly pollIntervalMs: number;
  private readonly allowLegacyFallback: boolean;
  private readonly drainMs: number;
  private readonly idleTtlMs: number;
  private readonly cleanupIntervalMs: number;

  private pollTimer: NodeJS.Timeout | null = null;
  private cleanupTimer: NodeJS.Timeout | null = null;
  private readonly centralConnectionTarget: string | null = null;

  constructor() {
    const centralUrl = process.env.CENTRAL_DATABASE_URL;
    if (centralUrl) {
      this.centralConnectionTarget = this.describeConnectionTarget(centralUrl);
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
      this.logger.log(`Central database target: ${this.centralConnectionTarget}`);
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

    if (this.getCurrentConnectionCount() >= this.globalConnectionLimit) {
  throw new Error(
    `Global tenant DB connection limit exceeded (${this.globalConnectionLimit})`,
  );
}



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

  private readonly configCacheTtlMs = this.parsePositiveInt(
  process.env.TENANT_DB_CONFIG_CACHE_TTL_MS,
  60000,
);

  private describeConnectionTarget(connectionString: string): string {
    try {
      const parsed = new URL(connectionString);
      const host = parsed.hostname || 'unknown-host';
      const port = parsed.port || 'implicit-port';
      const database = parsed.pathname.replace(/^\/+/, '') || 'postgres';
      return `${host}:${port}/${database}`;
    } catch {
      return 'unparseable-central-database-url';
    }
  }

  private readonly configCacheTimestamp = new Map<string, number>();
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
    const enhanced = await this.centralClient
      .$queryRaw<CentralTenantRegistryCompatRow[]>`
        SELECT
          tr.id,
          tr.company_code,
          tr.number_of_authorized_accounts AS max_accounts,
          tr.status::text AS status
        FROM tenant_registry tr
        WHERE UPPER(tr.company_code) = UPPER(${normalizedCode})
          AND tr.is_deleted = FALSE
        LIMIT 1
      `
      .catch((error: any) => {
        const message = error?.message || String(error);
        if (!message.includes('does not exist')) {
          throw error;
        }
        return [] as CentralTenantRegistryCompatRow[];
      });

    const legacy =
      enhanced[0]
        ? enhanced
        : await this.centralClient.$queryRaw<CentralTenantRegistryCompatRow[]>`
            SELECT
              tr.id,
              tr.company_code,
              tr.max_accounts,
              tr.status::text AS status
            FROM tenant_registry tr
            WHERE UPPER(tr.company_code) = UPPER(${normalizedCode})
              AND tr.is_deleted = FALSE
            LIMIT 1
          `;

    const tenant = legacy[0];
    if (!tenant) {
      return null;
    }

    return {
      id: tenant.id,
      companyCode: tenant.company_code,
      numberOfAuthorizedAccounts: this.toSafeInt(tenant.max_accounts, 10),
      status: String(tenant.status || ''),
    };
  }

  async getTenantRegistryByTenantIdOrCompanyCode(tenantIdOrCompanyCode: string): Promise<{
    id: string;
    companyCode: string;
    numberOfAuthorizedAccounts: number;
    status: string;
  } | null> {
    if (!this.centralClient) {
      return null;
    }

    const lookup = String(tenantIdOrCompanyCode || '').trim();
    if (!lookup) {
      return null;
    }

    const normalizedCode = this.normalizeCompanyCode(lookup);
    const enhanced = await this.centralClient
      .$queryRaw<CentralTenantRegistryCompatRow[]>`
        SELECT
          tr.id,
          tr.company_code,
          tr.number_of_authorized_accounts AS max_accounts,
          tr.status::text AS status
        FROM tenant_registry tr
        WHERE tr.is_deleted = FALSE
          AND (
            tr.id = ${lookup}
            OR UPPER(tr.company_code) = UPPER(${normalizedCode})
          )
        ORDER BY
          CASE
            WHEN tr.id = ${lookup} THEN 0
            WHEN UPPER(tr.company_code) = UPPER(${normalizedCode}) THEN 1
            ELSE 2
          END,
          tr.created_at ASC
        LIMIT 1
      `
      .catch((error: any) => {
        const message = error?.message || String(error);
        if (!message.includes('does not exist')) {
          throw error;
        }
        return [] as CentralTenantRegistryCompatRow[];
      });

    const legacy =
      enhanced[0]
        ? enhanced
        : await this.centralClient.$queryRaw<CentralTenantRegistryCompatRow[]>`
            SELECT
              tr.id,
              tr.company_code,
              tr.max_accounts,
              tr.status::text AS status
            FROM tenant_registry tr
            WHERE tr.is_deleted = FALSE
              AND (
                tr.id = ${lookup}
                OR UPPER(tr.company_code) = UPPER(${normalizedCode})
              )
            ORDER BY
              CASE
                WHEN tr.id = ${lookup} THEN 0
                WHEN UPPER(tr.company_code) = UPPER(${normalizedCode}) THEN 1
                ELSE 2
              END,
              tr.created_at ASC
            LIMIT 1
          `;

    const tenant = legacy[0];
    if (!tenant) {
      return null;
    }

    return {
      id: tenant.id,
      companyCode: tenant.company_code,
      numberOfAuthorizedAccounts: this.toSafeInt(tenant.max_accounts, 10),
      status: String(tenant.status || ''),
    };
  }

  async ensureCentralTenantRouting(
    companyCode: string,
    input: EnsureCentralTenantRoutingInput = {},
  ): Promise<{ tenantId: string | null; companyCode: string } | null> {
    if (!this.centralClient) {
      return null;
    }

    const normalizedCode = this.normalizeCompanyCode(companyCode);
    const derived = this.deriveBootstrapRoute(normalizedCode);
    if (!derived) {
      return null;
    }

    const actorId = await this.resolveCentralActorId(input.actorId, input.actorEmail);
    const hasTenantSeqColumn = await this.hasCentralColumn('tenant_registry', 'tenant_seq');
    const existingRows =
      hasTenantSeqColumn && derived.tenantSeq !== null
        ? await this.centralClient.$queryRaw<Array<{ id: string }>>`
            SELECT id
            FROM tenant_registry
            WHERE is_deleted = FALSE
              AND (
                UPPER(company_code) = UPPER(${normalizedCode})
                OR tenant_seq = ${derived.tenantSeq}
              )
            ORDER BY
              CASE WHEN UPPER(company_code) = UPPER(${normalizedCode}) THEN 0 ELSE 1 END,
              created_at ASC
            LIMIT 1
          `
        : await this.centralClient.$queryRaw<Array<{ id: string }>>`
            SELECT id
            FROM tenant_registry
            WHERE is_deleted = FALSE
              AND UPPER(company_code) = UPPER(${normalizedCode})
            ORDER BY
              CASE WHEN UPPER(company_code) = UPPER(${normalizedCode}) THEN 0 ELSE 1 END,
              created_at ASC
            LIMIT 1
          `;

    const tenantProfile = this.buildBootstrapTenantProfile(normalizedCode, input);
    const tenantId =
      existingRows[0]?.id ??
      (
        await this.centralClient.$queryRaw<Array<{ id: string }>>`
          INSERT INTO tenant_registry (
            company_code,
            company_legal_name,
            company_local_name,
            primary_domain,
            country_region,
            business_account_number,
            registered_address,
            contact_person_name,
            contact_position,
            contact_phone_number,
            contact_email,
            company_website,
            plan,
            max_accounts,
            subscription_years,
            storage_quota_gb,
            enabled_modules,
            db_architecture,
            db_ownership,
            pg_version,
            tenant_seq,
            connection_verified_at,
            status,
            provisioned_at,
            created_by,
            updated_by
          )
          VALUES (
            ${normalizedCode},
            ${tenantProfile.companyLegalName},
            ${tenantProfile.companyLocalName},
            ${tenantProfile.primaryDomain},
            ${tenantProfile.countryRegion},
            ${tenantProfile.businessAccountNumber},
            ${tenantProfile.registeredAddress},
            ${tenantProfile.contactPersonName},
            ${tenantProfile.contactPosition},
            ${tenantProfile.contactPhoneNumber},
            ${tenantProfile.contactEmail},
            ${tenantProfile.companyWebsite},
            'enterprise'::tenant_plan_enum,
            100,
            1,
            100,
            '{}'::jsonb,
            'standard'::db_architecture_enum,
            'provider'::db_ownership_enum,
            '18',
            ${derived.tenantSeq},
            NOW(),
            'active'::tenant_status_enum,
            NOW(),
            ${actorId},
            ${actorId}
          )
          RETURNING id
        `
      )[0]?.id;

    if (!tenantId) {
      throw new Error(`Failed to bootstrap tenant_registry row for ${normalizedCode}`);
    }

    await this.centralClient.$executeRaw`
      UPDATE tenant_registry
      SET
        company_code = ${normalizedCode},
        tenant_seq = ${derived.tenantSeq},
        connection_verified_at = NOW(),
        status = 'active'::tenant_status_enum,
        updated_by = ${actorId},
        updated_at = NOW(),
        deleted_by = NULL,
        deleted_at = NULL,
        is_deleted = FALSE
      WHERE id = ${tenantId}
    `;

    const activeEndpointConfig = await this.loadSingleFromEndpoint(normalizedCode);
    if (activeEndpointConfig) {
      this.tenantDbConfigCache.set(normalizedCode, activeEndpointConfig);
      this.configCacheTimestamp.set(normalizedCode, Date.now());
      return { tenantId, companyCode: normalizedCode };
    }

    const endpointKeyColumn = await this.resolveEndpointTenantKeyColumn();
    if (endpointKeyColumn === 'tenant_id') {
      await this.centralClient.$executeRaw`
        INSERT INTO tenant_db_endpoint (
          tenant_id,
          db_host,
          db_port,
          db_name,
          db_user,
          db_password,
          credential_ref,
          ssl_mode,
          tls_min_version,
          tls_verify_server_cert,
          connect_timeout_ms,
          pool_min,
          pool_max,
          status,
          version,
          created_at,
          created_by,
          updated_at,
          updated_by,
          is_deleted
        )
        VALUES (
          ${tenantId},
          ${derived.dbHost},
          ${derived.dbPort},
          ${derived.dbName},
          ${derived.dbUser},
          ${derived.dbPassword},
          'inline_encrypted',
          'disable'::db_ssl_mode_enum,
          'tlsv1_3'::tls_min_version_enum,
          FALSE,
          3000,
          1,
          20,
          'active'::tenant_db_endpoint_status_enum,
          1,
          NOW(),
          ${actorId},
          NOW(),
          COALESCE(${actorId}, 'system'),
          FALSE
        )
        ON CONFLICT (tenant_id) DO UPDATE
        SET
          db_host = EXCLUDED.db_host,
          db_port = EXCLUDED.db_port,
          db_name = EXCLUDED.db_name,
          db_user = EXCLUDED.db_user,
          db_password = EXCLUDED.db_password,
          credential_ref = EXCLUDED.credential_ref,
          ssl_mode = EXCLUDED.ssl_mode,
          tls_min_version = EXCLUDED.tls_min_version,
          tls_verify_server_cert = EXCLUDED.tls_verify_server_cert,
          connect_timeout_ms = EXCLUDED.connect_timeout_ms,
          pool_min = EXCLUDED.pool_min,
          pool_max = EXCLUDED.pool_max,
          status = EXCLUDED.status,
          updated_by = EXCLUDED.updated_by,
          updated_at = NOW(),
          deleted_at = NULL,
          is_deleted = FALSE,
          version = CASE
            WHEN tenant_db_endpoint.db_host IS DISTINCT FROM EXCLUDED.db_host
              OR tenant_db_endpoint.db_port IS DISTINCT FROM EXCLUDED.db_port
              OR tenant_db_endpoint.db_name IS DISTINCT FROM EXCLUDED.db_name
              OR tenant_db_endpoint.db_user IS DISTINCT FROM EXCLUDED.db_user
              OR tenant_db_endpoint.db_password IS DISTINCT FROM EXCLUDED.db_password
              OR tenant_db_endpoint.credential_ref IS DISTINCT FROM EXCLUDED.credential_ref
              OR tenant_db_endpoint.ssl_mode IS DISTINCT FROM EXCLUDED.ssl_mode
              OR tenant_db_endpoint.tls_min_version IS DISTINCT FROM EXCLUDED.tls_min_version
              OR tenant_db_endpoint.tls_verify_server_cert IS DISTINCT FROM EXCLUDED.tls_verify_server_cert
              OR tenant_db_endpoint.connect_timeout_ms IS DISTINCT FROM EXCLUDED.connect_timeout_ms
              OR tenant_db_endpoint.pool_min IS DISTINCT FROM EXCLUDED.pool_min
              OR tenant_db_endpoint.pool_max IS DISTINCT FROM EXCLUDED.pool_max
              OR tenant_db_endpoint.status IS DISTINCT FROM EXCLUDED.status
              OR tenant_db_endpoint.is_deleted IS DISTINCT FROM FALSE
            THEN tenant_db_endpoint.version + 1
            ELSE tenant_db_endpoint.version
          END
      `;
    } else if (endpointKeyColumn === 'tenant_code') {
      await this.centralClient.$executeRaw`
        INSERT INTO tenant_db_endpoint (
          tenant_code,
          db_host,
          db_port,
          db_name,
          db_user,
          db_password,
          credential_ref,
          ssl_mode,
          tls_min_version,
          tls_verify_server_cert,
          connect_timeout_ms,
          pool_min,
          pool_max,
          status,
          version,
          created_at,
          created_by,
          updated_at,
          updated_by,
          is_deleted
        )
        VALUES (
          ${normalizedCode},
          ${derived.dbHost},
          ${derived.dbPort},
          ${derived.dbName},
          ${derived.dbUser},
          ${derived.dbPassword},
          'inline_encrypted',
          'disable'::db_ssl_mode_enum,
          'tlsv1_3'::tls_min_version_enum,
          FALSE,
          3000,
          1,
          20,
          'active'::tenant_db_endpoint_status_enum,
          1,
          NOW(),
          ${actorId},
          NOW(),
          COALESCE(${actorId}, 'system'),
          FALSE
        )
        ON CONFLICT (tenant_code) DO UPDATE
        SET
          db_host = EXCLUDED.db_host,
          db_port = EXCLUDED.db_port,
          db_name = EXCLUDED.db_name,
          db_user = EXCLUDED.db_user,
          db_password = EXCLUDED.db_password,
          credential_ref = EXCLUDED.credential_ref,
          ssl_mode = EXCLUDED.ssl_mode,
          tls_min_version = EXCLUDED.tls_min_version,
          tls_verify_server_cert = EXCLUDED.tls_verify_server_cert,
          connect_timeout_ms = EXCLUDED.connect_timeout_ms,
          pool_min = EXCLUDED.pool_min,
          pool_max = EXCLUDED.pool_max,
          status = EXCLUDED.status,
          updated_by = EXCLUDED.updated_by,
          updated_at = NOW(),
          deleted_at = NULL,
          is_deleted = FALSE,
          version = CASE
            WHEN tenant_db_endpoint.db_host IS DISTINCT FROM EXCLUDED.db_host
              OR tenant_db_endpoint.db_port IS DISTINCT FROM EXCLUDED.db_port
              OR tenant_db_endpoint.db_name IS DISTINCT FROM EXCLUDED.db_name
              OR tenant_db_endpoint.db_user IS DISTINCT FROM EXCLUDED.db_user
              OR tenant_db_endpoint.db_password IS DISTINCT FROM EXCLUDED.db_password
              OR tenant_db_endpoint.credential_ref IS DISTINCT FROM EXCLUDED.credential_ref
              OR tenant_db_endpoint.ssl_mode IS DISTINCT FROM EXCLUDED.ssl_mode
              OR tenant_db_endpoint.tls_min_version IS DISTINCT FROM EXCLUDED.tls_min_version
              OR tenant_db_endpoint.tls_verify_server_cert IS DISTINCT FROM EXCLUDED.tls_verify_server_cert
              OR tenant_db_endpoint.connect_timeout_ms IS DISTINCT FROM EXCLUDED.connect_timeout_ms
              OR tenant_db_endpoint.pool_min IS DISTINCT FROM EXCLUDED.pool_min
              OR tenant_db_endpoint.pool_max IS DISTINCT FROM EXCLUDED.pool_max
              OR tenant_db_endpoint.status IS DISTINCT FROM EXCLUDED.status
              OR tenant_db_endpoint.is_deleted IS DISTINCT FROM FALSE
            THEN tenant_db_endpoint.version + 1
            ELSE tenant_db_endpoint.version
          END
      `;
    } else {
      throw new Error('tenant_db_endpoint table is missing both tenant_id and tenant_code keys');
    }

    this.tenantDbConfigCache.delete(normalizedCode);
    this.configCacheTimestamp.delete(normalizedCode);
    return { tenantId, companyCode: normalizedCode };
  }

  async ensureCentralUserRecord(input: {
    companyCode: string;
    email: string;
    fullName?: string | null;
    phoneNumber?: string | null;
    tenantId?: string | null;
    roleName?: string | null;
    actorId?: string | null;
    actorEmail?: string | null;
  }): Promise<{ id: string } | null> {
    if (!this.centralClient) {
      return null;
    }

    const normalizedCode = this.normalizeCompanyCode(input.companyCode);
    const normalizedEmail = String(input.email || '').trim().toLowerCase();
    if (!normalizedCode || !normalizedEmail) {
      return null;
    }

    const actorId = await this.resolveCentralActorId(input.actorId, input.actorEmail);
    const rows = await this.centralClient.$queryRaw<CentralUserIdRow[]>`
      SELECT id
      FROM central_user
      WHERE LOWER(email) = LOWER(${normalizedEmail})
        AND UPPER(company_code) = UPPER(${normalizedCode})
        AND is_deleted = FALSE
      LIMIT 1
    `;

    const existingId = rows[0]?.id ?? null;
    if (existingId) {
      await this.centralClient.$executeRaw`
        UPDATE central_user
        SET
          full_name = COALESCE(${input.fullName ?? null}, full_name),
          display_name = COALESCE(${input.fullName ?? null}, display_name),
          phone_number = COALESCE(${input.phoneNumber ?? null}, phone_number),
          tenant_id = COALESCE(${input.tenantId ?? null}, tenant_id),
          updated_by = ${actorId},
          updated_at = NOW(),
          deleted_by = NULL,
          deleted_at = NULL,
          is_deleted = FALSE
        WHERE id = ${existingId}
      `;
      return { id: existingId };
    }

    const username = await this.buildUniqueCentralUsername(normalizedCode, normalizedEmail);
    const inserted = await this.centralClient.$queryRaw<CentralUserIdRow[]>`
      INSERT INTO central_user (
        username,
        company_code,
        email,
        display_name,
        full_name,
        phone_number,
        tenant_id,
        role,
        status,
        created_by,
        updated_by,
        updated_at
      )
      VALUES (
        ${username},
        ${normalizedCode},
        ${normalizedEmail},
        ${input.fullName ?? null},
        ${input.fullName ?? null},
        ${input.phoneNumber ?? null},
        ${input.tenantId ?? null},
        ${this.resolveCentralUserRole(input.roleName)}::central_user_role_enum,
        'inactive'::central_user_status_enum,
        ${actorId},
        ${actorId},
        NOW()
      )
      RETURNING id
    `;

    return inserted[0] ? { id: inserted[0].id } : null;
  }

  private async resolveTenantDbConfig(companyCode: string): Promise<TenantDbConfig> {
    const cached = this.tenantDbConfigCache.get(companyCode);
    const ts = this.configCacheTimestamp.get(companyCode);

    if (cached && ts && Date.now() - ts < this.configCacheTtlMs) {
      return cached;
    }

    const loaded = await this.loadSingleTenantDbConfig(companyCode);
    this.tenantDbConfigCache.set(companyCode, loaded);
    this.configCacheTimestamp.set(companyCode, Date.now());
    return loaded;
  }

  private async refreshTenantConfigCache(isStartup: boolean): Promise<void> {
    if (!this.centralClient) {
      return;
    }

    const schemaSupport = await this.getRoutingSchemaSupport();

    const endpointConfigs =
      schemaSupport.endpointVariant === 'absent'
        ? null
        : await this.loadAllFromEndpointTable(schemaSupport);
    if (endpointConfigs && endpointConfigs.length > 0) {
      this.replaceConfigCache(endpointConfigs);
      return;
    }

    const connectionConfigs = schemaSupport.connectionTableExists
      ? await this.loadAllFromConnectionTable(schemaSupport)
      : null;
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
    this.configCacheTimestamp.clear();
    for (const [companyCode, config] of next.entries()) {
      this.tenantDbConfigCache.set(companyCode, config);
      this.configCacheTimestamp.set(companyCode, Date.now());
    }
  }

  private async loadAllFromEndpointTable(
    schemaSupport: RoutingSchemaSupport,
  ): Promise<TenantDbConfig[] | null> {
    if (!this.centralClient) {
      return null;
    }

    try {
      const rows =
        schemaSupport.endpointVariant === 'tenant_id'
          ? await this.centralClient.$queryRaw<CentralTenantDbEndpointRow[]>`
              SELECT
                tr.company_code,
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
              JOIN tenant_registry tr ON tr.id = tde.tenant_id
              WHERE tde.status = 'active'
                AND tde.is_deleted = FALSE
                AND tr.status = 'active'
                AND tr.is_deleted = FALSE
            `
          : await this.centralClient.$queryRaw<CentralTenantDbEndpointRow[]>`
              SELECT
                COALESCE(tr.company_code, tde.tenant_code) AS company_code,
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
              LEFT JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
              WHERE tde.status = 'active'
                AND tde.is_deleted = FALSE
                AND (tr.id IS NULL OR (tr.status = 'active' AND tr.is_deleted = FALSE))
            `;

      return await Promise.all(rows.map((row) => this.toConfigFromEndpointRow(row)));
    } catch (error: any) {
      const message = error?.message || String(error);
      if (!message.includes('does not exist')) {
        console.warn(`[PrismaService] loadAllFromEndpointTable failed: ${message}`);
      }
      return null;
    }
  }

  private async loadAllFromConnectionTable(
    schemaSupport: RoutingSchemaSupport,
  ): Promise<TenantDbConfig[] | null> {
    if (!this.centralClient) {
      return null;
    }

    if (!(await this.hasCentralTable('tenant_db_connection'))) {
      return null;
    }

    try {
      const rows =
        schemaSupport.connectionUsesTenantId && schemaSupport.connectionUsesCompanyCode
          ? await this.centralClient.$queryRaw<CentralTenantDbConnectionRow[]>`
              SELECT
                COALESCE(tdc.company_code, tr.company_code) AS company_code,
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
            `
          : schemaSupport.connectionUsesTenantId
            ? await this.centralClient.$queryRaw<CentralTenantDbConnectionRow[]>`
                SELECT
                  tr.company_code,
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
              `
            : await this.centralClient.$queryRaw<CentralTenantDbConnectionRow[]>`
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
                JOIN tenant_registry tr ON tr.company_code = tdc.company_code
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

    const bootstrapped = await this.bootstrapMissingTenantRouting(companyCode);
    if (bootstrapped) {
      const reloadedEndpoint = await this.loadSingleFromEndpoint(companyCode);
      if (reloadedEndpoint) {
        return reloadedEndpoint;
      }

      const reloadedConnection = await this.loadSingleFromConnection(companyCode);
      if (reloadedConnection) {
        return reloadedConnection;
      }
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
      const schemaSupport = await this.getRoutingSchemaSupport();
      if (schemaSupport.endpointVariant === 'absent') {
        return null;
      }

      const rows =
        schemaSupport.endpointVariant === 'tenant_id'
          ? await this.centralClient.$queryRaw<CentralTenantDbEndpointRow[]>`
              SELECT
                tr.company_code,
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
              JOIN tenant_registry tr ON tr.id = tde.tenant_id
              WHERE UPPER(tr.company_code) = UPPER(${companyCode})
                AND tde.status = 'active'
                AND tde.is_deleted = FALSE
                AND tr.status = 'active'
                AND tr.is_deleted = FALSE
              LIMIT 1
            `
          : await this.centralClient.$queryRaw<CentralTenantDbEndpointRow[]>`
              SELECT
                COALESCE(tr.company_code, tde.tenant_code) AS company_code,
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
              LEFT JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
              WHERE UPPER(COALESCE(tr.company_code, tde.tenant_code)) = UPPER(${companyCode})
                AND tde.status = 'active'
                AND tde.is_deleted = FALSE
                AND (tr.id IS NULL OR (tr.status = 'active' AND tr.is_deleted = FALSE))
              LIMIT 1
            `;

      const row = rows[0];
      if (!row) {
        return null;
      }

      return await this.toConfigFromEndpointRow(row);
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

    if (!(await this.hasCentralTable('tenant_db_connection'))) {
      return null;
    }

    try {
      const schemaSupport = await this.getRoutingSchemaSupport();
      if (!schemaSupport.connectionTableExists) {
        return null;
      }

      const rows =
        schemaSupport.connectionUsesTenantId && schemaSupport.connectionUsesCompanyCode
          ? await this.centralClient.$queryRaw<CentralTenantDbConnectionRow[]>`
              SELECT
                COALESCE(tdc.company_code, tr.company_code) AS company_code,
                tdc.db_host,
                tdc.db_port,
                tdc.db_name,
                tdc.db_user,
                tdc.db_password,
                tdc.db_schema,
                tdc.ssl_mode
              FROM tenant_db_connection tdc
              JOIN tenant_registry tr ON tr.id = tdc.tenant_id
              WHERE UPPER(COALESCE(tdc.company_code, tr.company_code)) = ${companyCode}
                AND tdc.connection_name = 'primary'
                AND tdc.is_active = TRUE
                AND tdc.is_deleted = FALSE
                AND tr.status = 'active'
                AND tr.is_deleted = FALSE
              ORDER BY tdc.updated_at DESC
              LIMIT 1
            `
          : schemaSupport.connectionUsesTenantId
            ? await this.centralClient.$queryRaw<CentralTenantDbConnectionRow[]>`
                SELECT
                  tr.company_code,
                  tdc.db_host,
                  tdc.db_port,
                  tdc.db_name,
                  tdc.db_user,
                  tdc.db_password,
                  tdc.db_schema,
                  tdc.ssl_mode
                FROM tenant_db_connection tdc
                JOIN tenant_registry tr ON tr.id = tdc.tenant_id
                WHERE UPPER(tr.company_code) = ${companyCode}
                  AND tdc.connection_name = 'primary'
                  AND tdc.is_active = TRUE
                  AND tdc.is_deleted = FALSE
                  AND tr.status = 'active'
                  AND tr.is_deleted = FALSE
                ORDER BY tdc.updated_at DESC
                LIMIT 1
              `
            : await this.centralClient.$queryRaw<CentralTenantDbConnectionRow[]>`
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
                JOIN tenant_registry tr ON tr.company_code = tdc.company_code
                WHERE UPPER(tdc.company_code) = ${companyCode}
                  AND tdc.connection_name = 'primary'
                  AND tdc.is_active = TRUE
                  AND tdc.is_deleted = FALSE
                  AND tr.status = 'active'
                  AND tr.is_deleted = FALSE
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

  private async toConfigFromEndpointRow(
    row: CentralTenantDbEndpointRow,
  ): Promise<TenantDbConfig> {
    const companyCode = this.normalizeCompanyCode(row.company_code || '');
    const sslMode = this.mapSslModeToUrlValue(row.ssl_mode, 'require');

    const url = this.buildDbUrl({
      dbHost: row.db_host,
      dbPort: this.parsePositiveInt(row.db_port, 5432),
      dbName: row.db_name,
      dbUser: row.db_user,
      dbPassword: await this.resolveDbPassword(
        companyCode,
        row.credential_ref,
        row.db_password,
      ),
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

private async resolveDbPassword(
  companyCode: string,
  credentialRefRaw: string | null,
  dbPassword: string | null,
): Promise<string> {
  const credentialRef = (credentialRefRaw || '').trim();

  // 🔥 NEW: Secret Manager support
  if (credentialRef.startsWith('env:')) {
    const envVar = credentialRef.slice(4);
    const value = process.env[envVar];
    if (!value) {
      throw new Error(`Missing env secret: ${envVar}`);
    }
    return value;
  }

  if (credentialRef.startsWith('secret:')) {
    return this.fetchFromSecretManager(credentialRef);
  }

  // ❌ fallback (should be removed in production)
  if (!dbPassword) {
    throw new Error(`No DB credential for ${companyCode}`);
  }

  return decryptTenantDbPassword(dbPassword);
}

private async fetchFromSecretManager(ref: string): Promise<string> {
  // example: secret:tenant/ECTEST/db_password

  if (process.env.TENANT_DB_SECRET_PROVIDER === 'env') {
    const key = ref.replace('secret:', '').toUpperCase().replace(/\//g, '_');
    const value = process.env[key];
    if (!value) {
      throw new Error(`Secret not found: ${key}`);
    }
    return value;
  }

  // TODO: AWS Secrets Manager / Vault
  throw new Error('Secret provider not implemented');
}

private readonly globalConnectionLimit = this.parsePositiveInt(
  process.env.TENANT_DB_GLOBAL_MAX,
  50,
);

private getCurrentConnectionCount(): number {
  return this.tenantClients.size;
}

  private async bootstrapMissingTenantRouting(companyCode: string): Promise<boolean> {
    const bootstrapped = await this.ensureCentralTenantRouting(companyCode);
    return Boolean(bootstrapped?.tenantId);
  }

  private async resolveCentralActorId(
    actorId?: string | null,
    actorEmail?: string | null,
  ): Promise<string | null> {
    if (!this.centralClient) {
      return null;
    }

    const normalizedActorId = String(actorId || '').trim();
    if (normalizedActorId) {
      const rows = await this.centralClient.$queryRaw<CentralUserIdRow[]>`
        SELECT id
        FROM central_user
        WHERE id = ${normalizedActorId}
          AND is_deleted = FALSE
        LIMIT 1
      `;
      if (rows[0]?.id) {
        return rows[0].id;
      }
    }

    const emailCandidates = [
      String(actorEmail || '').trim().toLowerCase(),
      'admin@hq.local',
      'root@hq.local',
      'system@internal.local',
    ].filter(Boolean);

    for (const email of emailCandidates) {
      const rows = await this.centralClient.$queryRaw<CentralUserIdRow[]>`
        SELECT id
        FROM central_user
        WHERE LOWER(email) = LOWER(${email})
          AND is_deleted = FALSE
        ORDER BY created_at ASC
        LIMIT 1
      `;
      if (rows[0]?.id) {
        return rows[0].id;
      }
    }

    return null;
  }

  private deriveBootstrapRoute(companyCode: string): {
    companyCode: string;
    dbHost: string;
    dbPort: number;
    dbName: string;
    dbUser: string;
    dbPassword: string;
    tenantSeq: number | null;
  } | null {
    try {
      const legacy = this.resolveFromLegacyEnv(companyCode);
      const parsed = new URL(legacy.url);
      const dbName = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
      if (!dbName) {
        return null;
      }

      const tenantSeqMatch = dbName.match(/^tenant_(\d{5})$/);
      const tenantSeq = tenantSeqMatch ? Number(tenantSeqMatch[1]) : null;
      const runtimeDbUser =
        companyCode === 'ADMIN' || !tenantSeq ? parsed.username || 'postgres' : `u_${dbName}`;

      return {
        companyCode,
        dbHost: parsed.hostname,
        dbPort: this.toSafeInt(parsed.port || 5432, 5432),
        dbName,
        dbUser: runtimeDbUser,
        dbPassword: decodeURIComponent(parsed.password || 'postgres'),
        tenantSeq,
      };
    } catch {
      return null;
    }
  }

  private buildBootstrapTenantProfile(
    companyCode: string,
    input: EnsureCentralTenantRoutingInput,
  ): {
    companyLegalName: string;
    companyLocalName: string;
    primaryDomain: string;
    countryRegion: string;
    businessAccountNumber: string;
    registeredAddress: string;
    contactPersonName: string;
    contactPosition: string;
    contactPhoneNumber: string;
    contactEmail: string;
    companyWebsite: string;
  } {
    const normalizedCode = this.normalizeCompanyCode(companyCode);
    const fallbackName = normalizedCode || 'TENANT';
    const contactEmail =
      String(input.contactEmail || '').trim().toLowerCase() || `${normalizedCode.toLowerCase()}@local`;

    return {
      companyLegalName: fallbackName,
      companyLocalName: fallbackName,
      primaryDomain: `${normalizedCode.toLowerCase()}.local`,
      countryRegion: 'TW',
      businessAccountNumber: `${normalizedCode}-AUTO`,
      registeredAddress: fallbackName,
      contactPersonName: String(input.contactName || '').trim() || `${fallbackName} Admin`,
      contactPosition: 'Tenant Admin',
      contactPhoneNumber: String(input.phoneNumber || '').trim() || '+886000000000',
      contactEmail,
      companyWebsite: 'http://localhost:40000',
    };
  }

  private resolveCentralUserRole(roleName?: string | null): 'admin' | 'operator' {
    const normalized = String(roleName || '').trim().toLowerCase();
    if (normalized.includes('admin')) {
      return 'admin';
    }
    return 'operator';
  }

  private async buildUniqueCentralUsername(
    companyCode: string,
    email: string,
  ): Promise<string> {
    const emailBase = email
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'tenant_user';
    const companyBase = companyCode.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 12) || 'tenant';
    const base = `${emailBase}_${companyBase}`.slice(0, 60);

    if (!this.centralClient) {
      return base;
    }

    for (let attempt = 0; attempt < 100; attempt++) {
      const candidate = attempt === 0 ? base : `${base}_${attempt + 1}`.slice(0, 63);
      const rows = await this.centralClient.$queryRaw<CentralUserIdRow[]>`
        SELECT id
        FROM central_user
        WHERE username = ${candidate}
        LIMIT 1
      `;
      if (!rows[0]?.id) {
        return candidate;
      }
    }

    return `${base}_${Date.now()}`.slice(0, 80);
  }

  private resolveFromLegacyEnv(companyCode: string): TenantDbConfig {
    const dbUrls: Record<string, string> = {
      ECTEST:
        process.env.POSTGRES_TENANT_A_URL ||
        'postgresql://postgres:postgres@tenant_a_db:5432/tenant_a_db?schema=public',
      ONE:
        process.env.POSTGRES_TENANT_00002_URL ||
        'postgresql://u_tenant_00002:postgres@tenant_00002_db:5432/tenant_00002?schema=public',
      GDC:
        process.env.POSTGRES_TENANT_00003_URL ||
        process.env.POSTGRES_TENANT_C_URL ||
        'postgresql://u_tenant_00003:postgres@tenant_00003_db:5432/tenant_00003?schema=public',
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

  private async hasCentralTable(tableName: string): Promise<boolean> {
    if (!this.centralClient) {
      return false;
    }

    const cacheKey = tableName.trim().toLowerCase();
    if (this.centralTableExistsCache.has(cacheKey)) {
      return this.centralTableExistsCache.get(cacheKey) ?? false;
    }

    const rows = await this.centralClient.$queryRaw<Array<{ exists: boolean }>>`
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
    if (!this.centralClient) {
      return false;
    }

    const normalizedTable = tableName.trim().toLowerCase();
    const normalizedColumn = columnName.trim().toLowerCase();
    const cacheKey = `${normalizedTable}.${normalizedColumn}`;

    if (this.centralColumnExistsCache.has(cacheKey)) {
      return this.centralColumnExistsCache.get(cacheKey) ?? false;
    }

    const rows = await this.centralClient.$queryRaw<Array<{ exists: boolean }>>`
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

  private async getRoutingSchemaSupport(): Promise<RoutingSchemaSupport> {
    if (!this.centralClient) {
      return {
        endpointVariant: 'absent',
        connectionTableExists: false,
        connectionUsesTenantId: false,
        connectionUsesCompanyCode: false,
      };
    }

    const rows = await this.centralClient.$queryRaw<Array<{ table_name: string; column_name: string }>>`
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

      const columns = columnsByTable.get(tableName) ?? new Set<string>();
      columns.add(columnName);
      columnsByTable.set(tableName, columns);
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

  private parsePositiveInt(raw: number | bigint | string | undefined | null, fallback: number): number {
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) {
      return fallback;
    }
    return Math.trunc(value);
  }

  private toSafeInt(raw: number | bigint | string | undefined | null, fallback: number): number {
    const value = Number(raw);
    if (!Number.isFinite(value)) {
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
    this.configCacheTimestamp.clear();
    this.tenantCodeToClientKey.clear();
  }

  onModuleDestroy() {
    return this.disconnect();
  }
}
