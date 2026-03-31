/* tenant-db-endpoint.service.ts 
 * purpose: 提供租戶資料庫連線端點的 CRUD 和測試連線功能，並記錄變更歷史。
 * main features:
 * - listEndpoints: 列出所有租戶資料庫連線端點，支援依狀態過濾。
 * - getEndpoint: 根據 tenantId 或 tenantCode 取得特定租戶的資料庫連線資訊。
 * - updateEndpoint: 更新租戶資料庫連線資訊，並記錄變更歷史。
 * - setStatus: 設定租戶資料庫連線端點的狀態（active、draining、disabled）。
 * - testConnection: 測試與租戶資料庫的連線是否成功，並回傳測試結果和相關資訊。
 * - queryChangeLogs: 查詢租戶資料庫連線資訊的變更歷史紀錄，支援分頁和條件過濾。
 * 
 * implementation details:
 * - 使用 Prisma 的 $queryRaw 和 $executeRaw 方法直接執行 SQL 查詢和命令，以便靈活處理複雜的查詢邏輯和變更紀錄。
 * - 在更新資料庫連線資訊時，會將變更前後的資料以 JSON 格式記錄在 tenant_db_change_log 表中，以便追蹤歷史紀錄。
 * - 提供了內部方法 resolveDbPassword 和 buildTlsOptions 來處理資料庫密碼的解析和 TLS 連線選項的建構。
 * - 在測試連線時，會根據租戶資料庫端點的設定動態建構 PostgreSQL 客戶端的連線配置，並嘗試連線以驗證設定是否正確。
 * - 在查詢變更歷史紀錄時，支援根據 tenantId、tenantCode、時間範圍等條件過濾，並提供分頁功能以便於瀏覽大量紀錄。
 */
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Client } from 'pg';
import type { ConnectionOptions as TlsConnectionOptions } from 'tls';

import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';
import { decryptTenantDbPassword } from '@/shared/utils/tenant-db-password.crypto';
import { QueryTenantDbChangeLogDto } from '../dto/query-tenant-db-change-log.dto';
import { TestTenantDbConnectionDto } from '../dto/test-tenant-db-connection.dto';
import { UpdateTenantDbEndpointDto } from '../dto/update-tenant-db-endpoint.dto';

type EndpointStatus = 'active' | 'draining' | 'disabled';
type SslMode = 'disable' | 'require' | 'verify_ca' | 'verify_full';
type TlsMinVersion = 'tlsv1_2' | 'tlsv1_3';

type Actor = {
  userId?: string;
  email?: string;
  accountType?: string;
  systemRole?: string;
};

type EndpointRow = {
  tenant_id: string;
  tenant_code: string;
  db_host: string;
  db_port: number;
  db_name: string;
  db_user: string;
  db_password: string | null;
  credential_ref: string;
  ssl_mode: SslMode;
  tls_min_version: TlsMinVersion;
  tls_verify_server_cert: boolean;
  tls_server_name: string | null;
  ca_cert_ref: string | null;
  tls_ca_cert_pem: string | null;
  connect_timeout_ms: number;
  pool_min: number;
  pool_max: number;
  status: EndpointStatus;
  version: string | number;
  updated_at: Date;
  updated_by: string;
};

type RegistryEndpointSeed = {
  tenantId: string;
  tenantCode: string;
  dbHost: string | null;
  dbPort: number | null;
  dbName: string | null;
  dbUser: string | null;
  dbPassword: string | null;
  databaseConnectionDetails: Record<string, any> | null;
};

@Injectable()
export class TenantDbEndpointService {
  constructor(private readonly prisma: CentralPrismaService) {}

  async listEndpoints(status?: EndpointStatus) {
    const rows = status
      ? await this.prisma.$queryRaw<EndpointRow[]>`
          SELECT
            tde.tenant_id,
            tr.company_code AS tenant_code,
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
            tde.status,
            tde.version,
            tde.updated_at,
            tde.updated_by
          FROM tenant_db_endpoint tde
          JOIN tenant_registry tr ON tr.id = tde.tenant_id
          WHERE tde.is_deleted = FALSE
            AND tr.is_deleted = FALSE
            AND tde.status = ${status}
          ORDER BY tr.company_code ASC
        `
      : await this.prisma.$queryRaw<EndpointRow[]>`
          SELECT
            tde.tenant_id,
            tr.company_code AS tenant_code,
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
            tde.status,
            tde.version,
            tde.updated_at,
            tde.updated_by
          FROM tenant_db_endpoint tde
          JOIN tenant_registry tr ON tr.id = tde.tenant_id
          WHERE tde.is_deleted = FALSE
            AND tr.is_deleted = FALSE
          ORDER BY tr.company_code ASC
        `;

    return rows.map((row) => this.toPublicEndpoint(row));
  }

  async getEndpoint(tenantRef: string) {
    const row = await this.fetchEndpointOrThrow(tenantRef);
    return this.toPublicEndpoint(row);
  }

  async updateEndpoint(
    tenantRef: string, 
    dto: UpdateTenantDbEndpointDto, 
    actor: Actor) {
    const current = await this.fetchEndpointOrThrow(tenantRef);

    const merged = {
    
        tenant_id: current.tenant_id,
        db_host: dto.dbHost ?? current.db_host,
        db_port: dto.dbPort ?? current.db_port ?? 5432,
        db_name: dto.dbName ?? current.db_name,
        db_user: dto.dbUser ?? current.db_user,
        db_password: dto.dbPassword ?? current.db_password,
        credential_ref: dto.credentialRef ?? current.credential_ref ?? 'inline_encrypted',
        ssl_mode: this.normalizeSslMode(dto.sslMode ?? current.ssl_mode ?? 'disable'),
        tls_min_version: this.normalizeTlsMinVersion(dto.tlsMinVersion ?? current.tls_min_version ?? 'tlsv1_3'),
        tls_verify_server_cert: dto.tlsVerifyServerCert ?? current.tls_verify_server_cert ?? false,
        tls_server_name: dto.tlsServerName ?? current.tls_server_name,
        ca_cert_ref: dto.caCertRef ?? current.ca_cert_ref,
        connect_timeout_ms: dto.connectTimeoutMs ?? current.connect_timeout_ms ?? 3000,
        pool_min: dto.poolMin ?? current.pool_min ?? 1,
        pool_max: dto.poolMax ?? current.pool_max ?? 20,
    
    };

    if (!merged.db_host) {
      throw new BadRequestException('Database host is required');
    }
    if (!merged.db_name) {
      throw new BadRequestException('Database name is required');
    }
    if (!merged.db_user) {
      throw new BadRequestException('Database username is required');
    }
    if (!merged.db_password && !String(merged.credential_ref ?? '').trim().startsWith('env:')) {
      throw new BadRequestException('Database password is required');
    }
    if (merged.pool_max < merged.pool_min) {
      throw new BadRequestException('poolMax must be greater than or equal to poolMin');
    }

    await this.prisma.$executeRaw`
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
        tls_server_name,
        ca_cert_ref,
        connect_timeout_ms,
        pool_min,
        pool_max,
        status,
        created_by,
        updated_by,
        is_deleted,
        deleted_at
      )
      VALUES (
        ${merged.tenant_id},
        ${merged.db_host},
        ${merged.db_port},
        ${merged.db_name},
        ${merged.db_user},
        ${merged.db_password},
        ${merged.credential_ref},
        ${merged.ssl_mode}::db_ssl_mode_enum,
        ${merged.tls_min_version}::tls_min_version_enum,
        ${merged.tls_verify_server_cert},
        ${merged.tls_server_name},
        ${merged.ca_cert_ref},
        ${merged.connect_timeout_ms},
        ${merged.pool_min},
        ${merged.pool_max},
        'active'::tenant_db_endpoint_status_enum,
        ${this.resolveActor(actor)},
        ${this.resolveActor(actor)},
        false,
        null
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
        tls_server_name = EXCLUDED.tls_server_name,
        ca_cert_ref = EXCLUDED.ca_cert_ref,
        connect_timeout_ms = EXCLUDED.connect_timeout_ms,
        pool_min = EXCLUDED.pool_min,
        pool_max = EXCLUDED.pool_max,
        updated_by = EXCLUDED.updated_by,
        updated_at = NOW(),
        is_deleted = false,
        deleted_at = null
    `;

    const updated = await this.fetchEndpointOrThrow(current.tenant_id);
    return this.toPublicEndpoint(updated);
  }

  async setStatus(tenantRef: string, status: EndpointStatus, actor: Actor) {
    const current = await this.fetchEndpointOrThrow(tenantRef);

    const changed = await this.prisma.$executeRaw`
      UPDATE tenant_db_endpoint
      SET
        status = ${status}::tenant_db_endpoint_status_enum,
        updated_by = ${this.resolveActor(actor)}
      WHERE tenant_id = ${current.tenant_id}
    `;

    if (!changed) {
      throw new NotFoundException(`Tenant DB endpoint not found: ${tenantRef}`);
    }

    const updated = await this.fetchEndpointOrThrow(current.tenant_id);
    return {
      tenantId: updated.tenant_id,
      tenantCode: updated.tenant_code,
      status: updated.status,
      version: Number(updated.version),
      updatedAt: updated.updated_at,
      updatedBy: updated.updated_by,
    };
  }

  async testConnection(
    tenantRef: string,
    dto: TestTenantDbConnectionDto | undefined,
    actor: Actor,
  ) {
    const endpoint = await this.fetchEndpointOrThrow(tenantRef);

    const effectiveCredentialRef = dto?.credentialRef ?? endpoint.credential_ref;
    const effectivePassword = dto?.dbPassword ?? endpoint.db_password;
    const dbPassword = this.resolveDbPassword(
      endpoint.tenant_id,
      effectiveCredentialRef,
      effectivePassword,
    );

    const sslMode = this.normalizeSslMode(endpoint.ssl_mode);
    const tlsMinVersion = this.normalizeTlsMinVersion(endpoint.tls_min_version);

    const ssl = this.buildTlsOptions({
      sslMode,
      tlsMinVersion,
      tlsVerifyServerCert: endpoint.tls_verify_server_cert,
      tlsServerName: endpoint.tls_server_name,
      caCertRef: endpoint.ca_cert_ref,
      inlineCaPem: endpoint.tls_ca_cert_pem,
    });

    const client = new Client({
      host: endpoint.db_host,
      port: endpoint.db_port,
      database: endpoint.db_name,
      user: endpoint.db_user,
      password: dbPassword,
      connectionTimeoutMillis: endpoint.connect_timeout_ms,
      ssl,
    });

    const startedAt = Date.now();

    try {
      await client.connect();
      const ping = await client.query('select now() as db_time');
      const durationMs = Date.now() - startedAt;

      await this.prisma.$executeRaw`
        UPDATE tenant_db_endpoint
        SET updated_by = ${this.resolveActor(actor)}
        WHERE tenant_id = ${endpoint.tenant_id}
      `;

      return {
        ok: true,
        tenantId: endpoint.tenant_id,
        tenantCode: endpoint.tenant_code,
        durationMs,
        dbTime: ping.rows[0]?.db_time,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new BadRequestException({
        ok: false,
        tenantId: endpoint.tenant_id,
        tenantCode: endpoint.tenant_code,
        error: message,
      });
    } finally {
      await client.end().catch(() => undefined);
    }
  }

  async queryChangeLogs(query: QueryTenantDbChangeLogDto) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(200, Number(query.limit || 20)));
    const offset = (page - 1) * limit;

    const clauses: string[] = [];
    const args: unknown[] = [];

    if (query.tenantId) {
      args.push(this.normalizeTenantId(query.tenantId));
      clauses.push(`tcl.tenant_id = $${args.length}`);
    }
    if (query.tenantCode) {
      args.push(this.normalizeTenantCode(query.tenantCode));
      clauses.push(`tr.company_code = $${args.length}`);
    }
    if (query.from) {
      args.push(new Date(query.from));
      clauses.push(`tcl.changed_at >= $${args.length}`);
    }
    if (query.to) {
      args.push(new Date(query.to));
      clauses.push(`tcl.changed_at <= $${args.length}`);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

    const totalSql = `
      SELECT COUNT(*)::int AS total
      FROM tenant_db_change_log tcl
      JOIN tenant_registry tr ON tr.id = tcl.tenant_id
      ${where}
    `;
    const listSql = `
      SELECT
        tcl.id,
        tcl.tenant_id,
        tr.company_code AS tenant_code,
        tcl.version,
        tcl.action,
        tcl.changed_by,
        tcl.changed_at,
        tcl.before_data,
        tcl.after_data
      FROM tenant_db_change_log tcl
      JOIN tenant_registry tr ON tr.id = tcl.tenant_id
      ${where}
      ORDER BY tcl.changed_at DESC
      LIMIT $${args.length + 1}
      OFFSET $${args.length + 2}
    `;

    const totalRows = await this.prisma.$queryRawUnsafe<{ total: number }[]>(totalSql, ...args);
    const items = await this.prisma.$queryRawUnsafe<any[]>(listSql, ...args, limit, offset);

    return {
      page,
      limit,
      total: totalRows[0]?.total || 0,
      items: items.map((row) => ({
        id: row.id,
        tenantId: row.tenant_id,
        tenantCode: row.tenant_code,
        version: Number(row.version),
        action: row.action,
        changedBy: row.changed_by,
        changedAt: row.changed_at,
        beforeData: row.before_data,
        afterData: row.after_data,
      })),
    };
  }

  private async fetchEndpointOrThrow(tenantRef: string): Promise<EndpointRow> {
    const normalizedRef = this.normalizeTenantId(tenantRef);

    const rowsByTenantId = await this.prisma.$queryRaw<EndpointRow[]>`
      SELECT
        tde.tenant_id,
        tr.company_code AS tenant_code,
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
        tde.status,
        tde.version,
        tde.updated_at,
        tde.updated_by
      FROM tenant_db_endpoint tde
      JOIN tenant_registry tr ON tr.id = tde.tenant_id
      WHERE tde.tenant_id = ${normalizedRef}
        AND tde.is_deleted = FALSE
        AND tr.is_deleted = FALSE
      LIMIT 1
    `;

    const rowByTenantId = rowsByTenantId[0];
    if (rowByTenantId) {
      return rowByTenantId;
    }

    let normalizedCompanyCode: string | null = null;
    try {
      normalizedCompanyCode = this.normalizeTenantCode(tenantRef);
    } catch {
      normalizedCompanyCode = null;
    }

    if (normalizedCompanyCode) {
      const rowsByTenantCode = await this.prisma.$queryRaw<EndpointRow[]>`
        SELECT
          tde.tenant_id,
          tr.company_code AS tenant_code,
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
          tde.status,
          tde.version,
          tde.updated_at,
          tde.updated_by
        FROM tenant_db_endpoint tde
        JOIN tenant_registry tr ON tr.id = tde.tenant_id
        WHERE UPPER(tr.company_code) = ${normalizedCompanyCode}
          AND tde.is_deleted = FALSE
          AND tr.is_deleted = FALSE
        LIMIT 1
      `;

      const rowByTenantCode = rowsByTenantCode[0];
      if (rowByTenantCode) {
        return rowByTenantCode;
      }
    }

    throw new NotFoundException(`Tenant DB endpoint not found: ${normalizedRef}`);
  }

  private toPublicEndpoint(row: EndpointRow) {
    return {
      tenantId: row.tenant_id,
      tenantCode: row.tenant_code,
      dbHost: row.db_host,
      dbPort: row.db_port,
      dbName: row.db_name,
      dbUser: row.db_user,
      credentialRef: row.credential_ref,
      sslMode: row.ssl_mode,
      tlsMinVersion: row.tls_min_version,
      tlsVerifyServerCert: row.tls_verify_server_cert,
      tlsServerName: row.tls_server_name,
      caCertRef: row.ca_cert_ref,
      connectTimeoutMs: row.connect_timeout_ms,
      poolMin: row.pool_min,
      poolMax: row.pool_max,
      status: row.status,
      version: Number(row.version),
      updatedAt: row.updated_at,
      updatedBy: row.updated_by,
    };
  }

  private resolveDbPassword(
    tenantRef: string,
    credentialRefRaw: string | null,
    dbPasswordRaw: string | null,
  ): string {
    const credentialRef = String(credentialRefRaw || '').trim();

    if (credentialRef.startsWith('env:')) {
      const envVarName = credentialRef.slice(4).trim();
      const envValue = process.env[envVarName];
      if (!envVarName || !envValue) {
        throw new InternalServerErrorException(
          `credential_ref ${credentialRef} is not available for tenant ${tenantRef}`,
        );
      }
      return envValue;
    }

    if (!dbPasswordRaw) {
      throw new InternalServerErrorException(
        `No DB credential payload found for tenant ${tenantRef}`,
      );
    }

    return decryptTenantDbPassword(dbPasswordRaw);
  }

  private buildTlsOptions(input: {
    sslMode: SslMode;
    tlsMinVersion: TlsMinVersion;
    tlsVerifyServerCert: boolean;
    tlsServerName: string | null;
    caCertRef: string | null;
    inlineCaPem: string | null;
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

    const resolvedCa = this.resolveCaPem(input.caCertRef, input.inlineCaPem);
    if (resolvedCa) {
      tls.ca = resolvedCa;
    }

    return tls;
  }

  private resolveCaPem(caCertRefRaw: string | null, inlineCaPem: string | null): string | null {
    const caCertRef = String(caCertRefRaw || '').trim();
    if (caCertRef.startsWith('env:')) {
      const envVarName = caCertRef.slice(4).trim();
      return process.env[envVarName] || null;
    }
    return inlineCaPem || null;
  }

  private normalizeTenantCode(tenantCode: string): string {
    const normalized = String(tenantCode || '').trim().toUpperCase();
    if (!normalized) {
      throw new BadRequestException('tenantCode is required');
    }
    if (!/^[A-Z0-9_-]+$/.test(normalized)) {
      throw new BadRequestException('tenantCode format is invalid');
    }
    return normalized;
  }

  private normalizeTenantId(tenantId: string): string {
    const normalized = String(tenantId || '').trim();
    if (!normalized) {
      throw new BadRequestException('tenantId is required');
    }
    if (normalized.length > 100) {
      throw new BadRequestException('tenantId format is invalid');
    }
    return normalized;
  }

  private normalizeSslMode(mode: string): SslMode {
    const normalized = String(mode || '').toLowerCase();
    if (normalized === 'verify-ca') return 'verify_ca';
    if (normalized === 'verify-full') return 'verify_full';
    if (
      normalized === 'verify_ca' ||
      normalized === 'verify_full' ||
      normalized === 'require' ||
      normalized === 'disable'
    ) {
      return normalized as SslMode;
    }
    return 'disable';
  }

  private normalizeTlsMinVersion(version: string): TlsMinVersion {
    return version === 'tlsv1_2' ? 'tlsv1_2' : 'tlsv1_3';
  }

  private resolveActor(actor: Actor): string {
    return actor.email || actor.userId || actor.systemRole || actor.accountType || 'system';
  }
}
