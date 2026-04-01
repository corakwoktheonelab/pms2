/* central-admin-creation.service.ts
 * @description: 中央管理员创建服务，处理中央管理员用户的创建和相关操作
 */
import { Injectable, ConflictException, BadRequestException, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';
import { PasswordService } from './password.service';
import { DatabaseConnectionService } from './database-connection.service';
import { QuotaManagementService } from './quota-management.service';
import { CompanyCodeValidationService } from './company-code-validation.service';
import { ValidationService } from './validation.service';
import { PhoneValidator } from '../utils/validation.util';
import { CreateCentralAdminDto } from '../dto/create-central-admin.dto';
import { CreatedUser } from '../interfaces/user-creation.interface';
import { MfaService } from '../../../auth/services/mfa.service';
import * as bcrypt from 'bcrypt';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { join } from 'path';
import { existsSync } from 'fs';
import { Client } from 'pg';
import {
  ProvisionTenantUserAccountInput,
  TenantUserProvisionService,
} from './tenant-user-provision.service';

const execFileAsync = promisify(execFile);

/**
 * Central Admin Creation Service
 * Handles creation of central_admin users with self-approval workflow
 * 
 * Requirements:
 * - Implement CentralAdminCreationService with self-approval workflow (Req 2.3, 3.1, 3.3, 6.1)
 * - Add central_user table operations for central_admin accounts
 * - Integrate with existing authentication and authorization systems
 * - Create administrative privilege assignment and management
 */
@Injectable()
export class CentralAdminCreationService {
   private readonly logger = new Logger(CentralAdminCreationService.name);
constructor(
    private readonly prisma: CentralPrismaService,
    private readonly validation: ValidationService,
    private readonly dbConn: DatabaseConnectionService,
    private readonly quota: QuotaManagementService,
    private readonly passwordService: PasswordService,
    private readonly companyCodeValidation: CompanyCodeValidationService,
    private readonly mfaService: MfaService,
    private readonly tenantUserProvisionService: TenantUserProvisionService,
  ) {}

  
   /**
   * Validate central admin creation data
   */
  private async validateCentralAdminData(createDto: CreateCentralAdminDto): Promise<void> {
    // Use this.validation instead of this.validationService
    const emailValidation = await this.validation.validateEmail({
      email: createDto.contactEmail,
      companyCode: 'CENTRAL',
    });
    
    if (!emailValidation.isValid) {
      throw new BadRequestException(emailValidation.message);
    }

    const phoneValidation = await this.validation.validatePhone({
      phoneNumber: createDto.phoneNumber,
    });
    
    if (!phoneValidation.isValid) {
      throw new BadRequestException(phoneValidation.message);
    }

    if (createDto.fullName.length < 2 || createDto.fullName.length > 50) {
      throw new BadRequestException('Full name must be between 2 and 50 characters');
    }

    // ...rest of validation...
  }
  private normalizePlan(plan: unknown): 'starter' | 'professional' | 'enterprise' {
    const normalized = String(plan ?? '').toLowerCase();
    if (normalized === 'professional') return 'professional';
    if (normalized === 'enterprise' || normalized === 'premium') return 'enterprise';
    return 'starter'; // also maps "basic" and unknown values
  }

  private normalizeDatabaseHostingType(payload: any): 'self-hosted' | 'service-provider' {
    const raw = String(payload?.databaseHostingType ?? payload?.pgOwnership ?? '').toLowerCase();
    if (raw === 'self-hosted' || raw === 'client') {
      return 'self-hosted';
    }
    return 'service-provider';
  }

  private normalizePort(value: unknown, fallback = 5432): number {
    const parsed = Number.parseInt(String(value ?? fallback), 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 65535) {
      return parsed;
    }
    return fallback;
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

  private normalizeTenantSequence(value: unknown): number | null {
    if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) {
      return value;
    }
    if (typeof value === 'bigint') {
      const asNumber = Number(value);
      return Number.isSafeInteger(asNumber) && asNumber > 0 ? asNumber : null;
    }

    const normalized = String(value ?? '').trim();
    if (!normalized) return null;

    const parsed = Number.parseInt(normalized, 10);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }

  private formatTenantDatabaseName(tenantSeq: number): string {
    return `tenant_${String(tenantSeq).padStart(5, '0')}`;
  }

  private formatTenantDatabaseRuntimeUserFromName(dbName: string | null | undefined): string | null {
    const normalizedDbName = String(dbName ?? '').trim().toLowerCase();
    const match = normalizedDbName.match(/^tenant_(\d{5,})$/);
    return match ? `u_tenant_${match[1]}` : null;
  }

  private buildCanonicalTenantDbHost(dbName: string | null | undefined): string | null {
    const normalizedDbName = String(dbName ?? '').trim().toLowerCase();
    return normalizedDbName ? `${normalizedDbName}_db` : null;
  }

  private buildProviderManagedConnectionString(input: {
    dbHost: string | null;
    dbPort: number;
    dbName: string;
    dbUser: string | null;
    dbPassword: string | null;
  }): string | null {
    if (!input.dbHost || !input.dbUser || !input.dbPassword || !input.dbName) {
      return null;
    }

    return (
      `postgresql://${encodeURIComponent(input.dbUser)}:${encodeURIComponent(input.dbPassword)}` +
      `@${input.dbHost}:${input.dbPort}/${encodeURIComponent(input.dbName)}?sslmode=disable&schema=public`
    );
  }

  private getConfiguredProviderDbHost(): string | null {
    return this.normalizeHostValue(
      process.env.PROVIDER_DB_HOST_DEFAULT ?? process.env.TENANT_DB_HOST ?? null,
    );
  }

  private getConfiguredProviderDbPort(): number | null {
    const preferred = String(process.env.PROVIDER_DB_PORT_DEFAULT ?? '').trim();
    if (preferred) {
      return this.normalizePort(preferred, 5432);
    }

    const fallback = String(process.env.TENANT_DB_PORT ?? '').trim();
    return fallback ? this.normalizePort(fallback, 5432) : null;
  }

  private normalizePersistedTenantRouting(input: {
    databaseHostingType: 'self-hosted' | 'service-provider';
    tenantSeq?: number | null;
    dbName: string;
    dbHost: string | null;
    dbPort?: number | null;
    dbUser: string | null;
    dbPassword: string | null;
    databaseConnectionDetails?: Record<string, any> | null;
  }): {
    tenantSeq: number | null;
    dbName: string;
    dbHost: string | null;
    dbPort: number;
    dbUser: string | null;
    dbPassword: string | null;
    databaseConnectionDetails: Record<string, any>;
  } {
    const details = { ...(input.databaseConnectionDetails ?? {}) };
    const normalizedTenantSeq =
      this.normalizeTenantSequence(input.tenantSeq ?? details.tenantSeq) ??
      this.extractTenantSequenceReservation({ dbName: input.dbName })?.tenantSeq ??
      null;
    const normalizedDbName = String(input.dbName ?? '').trim();

    if (input.databaseHostingType !== 'service-provider') {
      const dbPort =
        this.normalizePort(input.dbPort ?? details.port ?? details.dbPort ?? null) ?? 5432;

      return {
        tenantSeq: normalizedTenantSeq,
        dbName: normalizedDbName,
        dbHost: input.dbHost,
        dbPort,
        dbUser: input.dbUser,
        dbPassword: input.dbPassword,
        databaseConnectionDetails: {
          ...details,
          tenantSeq: normalizedTenantSeq,
          host: input.dbHost,
          dbHost: input.dbHost,
          port: dbPort,
          dbPort,
          databaseName: normalizedDbName,
          dbName: normalizedDbName,
          username: input.dbUser,
          user: input.dbUser,
          password: input.dbPassword ?? details.password ?? null,
        },
      };
    }

    const canonicalDbName = normalizedTenantSeq
      ? this.formatTenantDatabaseName(normalizedTenantSeq)
      : normalizedDbName;
    const configuredProviderHost = this.getConfiguredProviderDbHost();
    const configuredProviderPort = this.getConfiguredProviderDbPort();
    const selectedDbHost =
      configuredProviderHost ??
      this.normalizeHostValue(
        input.dbHost ?? details.host ?? details.dbHost ?? details.ip ?? null,
      ) ??
      this.buildCanonicalTenantDbHost(canonicalDbName);
    const selectedDbUser =
      String(
        input.dbUser ??
          details.username ??
          details.user ??
          this.formatTenantDatabaseRuntimeUserFromName(canonicalDbName) ??
          '',
      ).trim() || null;
    const selectedDbPort =
      configuredProviderPort ??
      this.normalizePort(input.dbPort ?? details.port ?? details.dbPort ?? null) ??
      5432;
    const canonicalConnectionString = this.buildProviderManagedConnectionString({
      dbHost: selectedDbHost,
      dbPort: selectedDbPort,
      dbName: canonicalDbName,
      dbUser: selectedDbUser,
      dbPassword: input.dbPassword,
    });

    return {
      tenantSeq: normalizedTenantSeq,
      dbName: canonicalDbName,
      dbHost: selectedDbHost,
      dbPort: selectedDbPort,
      dbUser: selectedDbUser,
      dbPassword: input.dbPassword,
      databaseConnectionDetails: {
        ...details,
        tenantSeq: normalizedTenantSeq,
        host: selectedDbHost,
        dbHost: selectedDbHost,
        port: selectedDbPort,
        dbPort: selectedDbPort,
        databaseName: canonicalDbName,
        dbName: canonicalDbName,
        username: selectedDbUser,
        user: selectedDbUser,
        password: input.dbPassword ?? details.password ?? null,
        connectionString: canonicalConnectionString ?? details.connectionString ?? null,
      },
    };
  }

  private resolveTenantTemplateDirectory(): string {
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

  private extractTenantSequenceReservation(payload: any): { tenantSeq: number; dbName: string } | null {
    const candidateDbName = String(
      payload?.databaseConnectionDetails?.databaseName ??
        payload?.databaseConnectionDetails?.dbName ??
        payload?.dbName ??
        '',
    ).trim();
    const sequenceFromDbName = candidateDbName.match(/^tenant_(\d{5,})$/)?.[1] ?? null;
    const tenantSeq = this.normalizeTenantSequence(
      payload?.tenantSeq ?? payload?.databaseConnectionDetails?.tenantSeq ?? sequenceFromDbName,
    );

    if (!tenantSeq) return null;

    return {
      tenantSeq,
      dbName: this.formatTenantDatabaseName(tenantSeq),
    };
  }

  private async findExistingTenantSequenceReservation(input: {
    tenantId?: string | null;
    companyCode?: string | null;
  }): Promise<{ tenantId: string; tenantSeq: number; dbName: string; dbHost: string | null } | null> {
    const tenantId = String(input?.tenantId ?? '').trim();
    const companyCode = String(input?.companyCode ?? '').trim().toUpperCase();

    if (!tenantId && !companyCode) {
      return null;
    }

    const hasDeletedColumn = await this.hasColumn('tenant_registry', 'is_deleted');
    const hasTenantSeqColumn = await this.hasColumn('tenant_registry', 'tenant_seq');
    const hasEndpointTenantId = await this.hasColumn('tenant_db_endpoint', 'tenant_id');
    const hasEndpointTenantCode = await this.hasColumn('tenant_db_endpoint', 'tenant_code');
    const hasEndpointDbName = await this.hasColumn('tenant_db_endpoint', 'db_name');
    const hasEndpointDbHost = await this.hasColumn('tenant_db_endpoint', 'db_host');
    const hasEndpointDeleted = await this.hasColumn('tenant_db_endpoint', 'is_deleted');
    const hasEndpointStatus = await this.hasColumn('tenant_db_endpoint', 'status');

    if (!hasTenantSeqColumn) {
      return null;
    }

    const endpointJoinClause = hasEndpointTenantId
      ? `
        LEFT JOIN tenant_db_endpoint tde
          ON tde.tenant_id = tr.id
          ${hasEndpointDeleted ? 'AND (tde.is_deleted = false OR tde.is_deleted IS NULL)' : ''}
      `
      : hasEndpointTenantCode
        ? `
        LEFT JOIN tenant_db_endpoint tde
          ON UPPER(tde.tenant_code) = UPPER(tr.company_code)
          ${hasEndpointDeleted ? 'AND (tde.is_deleted = false OR tde.is_deleted IS NULL)' : ''}
      `
        : '';

    const endpointStatusOrdering = hasEndpointStatus
      ? `CASE WHEN tde.status::text = 'active' THEN 0 ELSE 1 END,`
      : '';

    const rows = await this.prisma.$queryRawUnsafe<
      Array<{
        tenantId: string;
        companyCode: string;
        tenantSeq: unknown;
        isDeleted: boolean | null;
        dbName: string | null;
        dbHost: string | null;
      }>
    >(
      `
        SELECT
          tr.id AS "tenantId",
          tr.company_code AS "companyCode",
          tr.tenant_seq AS "tenantSeq",
          ${hasDeletedColumn ? 'tr.is_deleted' : 'NULL'} AS "isDeleted",
          ${hasEndpointDbName ? 'tde.db_name' : 'NULL'} AS "dbName",
          ${hasEndpointDbHost ? 'tde.db_host' : 'NULL'} AS "dbHost"
        FROM tenant_registry tr
        ${endpointJoinClause}
        WHERE ${
          hasDeletedColumn ? '(tr.is_deleted = false OR tr.is_deleted IS NULL) AND ' : ''
        }(${tenantId ? 'tr.id = $1' : 'UPPER(tr.company_code) = $1'})
        ORDER BY
          ${endpointStatusOrdering}
          tr.created_at DESC NULLS LAST
        LIMIT 1
      `,
      tenantId || companyCode,
    );

    const tenant = rows?.[0];
    if (!tenant || tenant.isDeleted) {
      return null;
    }

    const tenantSeq =
      this.normalizeTenantSequence(tenant.tenantSeq) ??
      this.extractTenantSequenceReservation({ dbName: tenant.dbName })?.tenantSeq ??
      null;

    if (!tenantSeq) {
      return null;
    }

    return {
      tenantId: tenant.tenantId,
      tenantSeq,
      dbName: String(tenant.dbName ?? '').trim() || this.formatTenantDatabaseName(tenantSeq),
      dbHost: tenant.dbHost ?? null,
    };
  }

  private async findTenantSequenceReservationClaim(input: {
    tenantSeq?: number | null;
    dbName?: string | null;
  }): Promise<{ tenantId: string; companyCode: string; tenantSeq: number; dbName: string; dbHost: string | null } | null> {
    const tenantSeq = this.normalizeTenantSequence(input?.tenantSeq ?? null);
    const dbName = String(input?.dbName ?? '').trim();

    if (!tenantSeq && !dbName) {
      return null;
    }

    const hasTenantSeqColumn = await this.hasColumn('tenant_registry', 'tenant_seq');
    const hasDbNameColumn = await this.hasColumn('tenant_registry', 'db_name');
    const hasDeletedColumn = await this.hasColumn('tenant_registry', 'is_deleted');

    const predicates: string[] = [];
    const params: Array<number | string> = [];
    const addPredicate = (column: string, value: number | string) => {
      params.push(value);
      predicates.push(`${column} = $${params.length}`);
    };

    if (tenantSeq && hasTenantSeqColumn) {
      addPredicate('tenant_seq', tenantSeq);
    }

    if (dbName && hasDbNameColumn) {
      addPredicate('db_name', dbName);
    }

    if (predicates.length === 0) {
      return null;
    }

    const rows = await this.prisma.$queryRawUnsafe<
      Array<{
        tenantId: string;
        companyCode: string;
        tenantSeq: unknown;
        dbName: string | null;
        dbHost: string | null;
      }>
    >(
      `
        SELECT
          id AS "tenantId",
          company_code AS "companyCode",
          tenant_seq AS "tenantSeq",
          db_name AS "dbName",
          db_host AS "dbHost"
        FROM tenant_registry
        WHERE ${hasDeletedColumn ? '(is_deleted = false OR is_deleted IS NULL) AND ' : ''}(${predicates.join(' OR ')})
        ORDER BY created_at DESC NULLS LAST
        LIMIT 1
      `,
      ...params,
    );

    const row = rows?.[0];
    if (!row?.tenantId) {
      return null;
    }

    const normalizedSeq =
      this.normalizeTenantSequence(row.tenantSeq) ??
      this.extractTenantSequenceReservation({ dbName: row.dbName })?.tenantSeq ??
      tenantSeq ??
      null;

    if (!normalizedSeq) {
      return null;
    }

    return {
      tenantId: row.tenantId,
      companyCode: String(row.companyCode ?? '').trim().toUpperCase(),
      tenantSeq: normalizedSeq,
      dbName: String(row.dbName ?? '').trim() || this.formatTenantDatabaseName(normalizedSeq),
      dbHost: row.dbHost ?? null,
    };
  }

  private applyTenantSequenceReservation<T extends Record<string, any>>(
    payload: T,
    reservation: { tenantSeq: number; dbName: string } | null,
  ): T {
    if (!reservation) return payload;

    return {
      ...payload,
      tenantSeq: reservation.tenantSeq,
      databaseConnectionDetails: {
        ...(payload?.databaseConnectionDetails ?? {}),
        tenantSeq: reservation.tenantSeq,
        databaseName: reservation.dbName,
        dbName: reservation.dbName,
      },
    };
  }

  private async ensureTenantSequenceTrackerSeed(): Promise<void> {
    const hasCompanyCodeColumn = await this.hasColumn('id_sequence_tracker', 'company_code');

    if (hasCompanyCodeColumn) {
      await this.prisma.$executeRawUnsafe(`
        INSERT INTO id_sequence_tracker (table_name, company_code, current_seq, updated_at)
        SELECT 'tenant', NULL, 0, NOW()
        WHERE NOT EXISTS (
          SELECT 1
          FROM id_sequence_tracker
          WHERE table_name = 'tenant'
            AND company_code IS NULL
        )
      `);
      return;
    }

    await this.prisma.$executeRawUnsafe(`
      INSERT INTO id_sequence_tracker (table_name, current_seq, updated_at)
      SELECT 'tenant', 0, NOW()
      WHERE NOT EXISTS (
        SELECT 1
        FROM id_sequence_tracker
        WHERE table_name = 'tenant'
      )
    `);
  }

  private async calculateNextTenantSequence(): Promise<number> {
    await this.ensureTenantSequenceTrackerSeed();
    const hasCompanyCodeColumn = await this.hasColumn('id_sequence_tracker', 'company_code');

    const trackerRows = await this.prisma.$queryRawUnsafe<Array<{ current_seq: unknown }>>(
      `
        SELECT current_seq
        FROM id_sequence_tracker
        WHERE table_name = 'tenant'
          ${hasCompanyCodeColumn ? 'AND company_code IS NULL' : ''}
        LIMIT 1
      `,
    );
    const trackerNextSeq =
      (this.normalizeTenantSequence(trackerRows?.[0]?.current_seq) ?? 0) + 1;
    const hasTenantSeqColumn = await this.hasColumn('tenant_registry', 'tenant_seq');
    if (!hasTenantSeqColumn) {
      return trackerNextSeq;
    }

    const hasDeletedColumn = await this.hasColumn('tenant_registry', 'is_deleted');
    const tenantRows = await this.prisma.$queryRawUnsafe<Array<{ max_seq: unknown }>>(
      `
        SELECT MAX(tenant_seq) AS max_seq
        FROM tenant_registry
        ${hasDeletedColumn ? 'WHERE is_deleted = false OR is_deleted IS NULL' : ''}
      `,
    );
    const persistedNextSeq =
      (this.normalizeTenantSequence(tenantRows?.[0]?.max_seq) ?? 0) + 1;

    return Math.max(trackerNextSeq, persistedNextSeq, 1);
  }

  private async peekNextTenantSequence(): Promise<{ tenantSeq: number; dbName: string }> {
    const tenantSeq = await this.calculateNextTenantSequence();

    return {
      tenantSeq,
      dbName: this.formatTenantDatabaseName(tenantSeq),
    };
  }

  private async reserveNextTenantSequence(): Promise<{ tenantSeq: number; dbName: string }> {
    const tenantSeq = await this.calculateNextTenantSequence();
    await this.ensureTenantSequenceTrackerSeed();
    const hasCompanyCodeColumn = await this.hasColumn('id_sequence_tracker', 'company_code');

    const rows = await this.prisma.$queryRawUnsafe<Array<{ current_seq: unknown }>>(
      `
        UPDATE id_sequence_tracker
        SET current_seq = GREATEST(current_seq + 1, $1),
            updated_at = NOW()
        WHERE table_name = 'tenant'
          ${hasCompanyCodeColumn ? 'AND company_code IS NULL' : ''}
        RETURNING current_seq
      `,
      tenantSeq,
    );
    const reservedTenantSeq = this.normalizeTenantSequence(rows?.[0]?.current_seq);

    if (!reservedTenantSeq) {
      throw new InternalServerErrorException('Failed to reserve tenant sequence');
    }

    return {
      tenantSeq: reservedTenantSeq,
      dbName: this.formatTenantDatabaseName(reservedTenantSeq),
    };
  }

  private async resolveTenantSequenceReservation(
    payload: any,
    options?: { consume?: boolean; tenantId?: string | null; companyCode?: string | null },
  ): Promise<{ tenantSeq: number; dbName: string }> {
    const persisted = await this.findExistingTenantSequenceReservation({
      tenantId: options?.tenantId ?? null,
      companyCode: options?.companyCode ?? String(payload?.companyCode ?? '').trim().toUpperCase(),
    });
    if (persisted) {
      return {
        tenantSeq: persisted.tenantSeq,
        dbName: persisted.dbName,
      };
    }

    const existing = this.extractTenantSequenceReservation(payload);
    if (existing) {
      const claimed = await this.findTenantSequenceReservationClaim(existing);
      const reservationCompanyCode = String(
        options?.companyCode ?? payload?.companyCode ?? '',
      )
        .trim()
        .toUpperCase();

      if (!claimed || !claimed.companyCode || claimed.companyCode === reservationCompanyCode) {
        return existing;
      }
    }

    return options?.consume ? this.reserveNextTenantSequence() : this.peekNextTenantSequence();
  }

  private parseConnectionString(connectionString?: string | null): {
    host: string | null;
    port: number | null;
    databaseName: string | null;
    username: string | null;
    password: string | null;
  } {
    if (!connectionString || typeof connectionString !== 'string') {
      return {
        host: null,
        port: null,
        databaseName: null,
        username: null,
        password: null,
      };
    }

    try {
      const parsed = new URL(connectionString);
      return {
        host: parsed.hostname || null,
        port: parsed.port ? this.normalizePort(parsed.port) : 5432,
        databaseName: parsed.pathname?.replace(/^\//, '') || null,
        username: parsed.username || null,
        password: parsed.password || null,
      };
    } catch {
      return {
        host: null,
        port: null,
        databaseName: null,
        username: null,
        password: null,
      };
    }
  }

  private normalizeDatabaseConnectionDetails(payload: any, companyCode: string, databaseHostingType: 'self-hosted' | 'service-provider') {
    const incomingDetails = payload?.databaseConnectionDetails ?? {};
    const parsedConnection = this.parseConnectionString(
      incomingDetails?.connectionString ?? payload?.pgConnectionString ?? null,
    );
    const reservedTenant = this.extractTenantSequenceReservation(payload);

    if (databaseHostingType === 'self-hosted') {
      const connectionString = String(incomingDetails?.connectionString ?? payload?.pgConnectionString ?? '').trim() || null;

      return {
        ...incomingDetails,
        connectionString,
        host: this.normalizeHostValue(incomingDetails?.host ?? parsedConnection.host),
        port: this.normalizePort(incomingDetails?.port ?? parsedConnection.port ?? 5432),
        databaseName:
          String(incomingDetails?.databaseName ?? incomingDetails?.dbName ?? parsedConnection.databaseName ?? '')
            .trim() || null,
        username: String(incomingDetails?.username ?? parsedConnection.username ?? '').trim() || null,
        password: String(incomingDetails?.password ?? parsedConnection.password ?? '').trim() || null,
        pgVersion: incomingDetails?.pgVersion ?? payload?.pgVersion ?? null,
        connectionVerified: Boolean(incomingDetails?.connectionVerified ?? payload?.pgOwnershipConfirmed),
      };
    }

    return {
      ...incomingDetails,
      host:
        this.normalizeHostValue(
          incomingDetails?.host ??
            incomingDetails?.dbHost ??
            incomingDetails?.ip ??
            payload?.providerDbHost ??
            null,
        ) ??
        this.getConfiguredProviderDbHost() ??
        this.normalizeHostValue(process.env.TENANT_DB_HOST),
      port:
        this.normalizePort(
          incomingDetails?.port ??
            incomingDetails?.dbPort ??
            payload?.providerDbPort ??
            null,
        ) ??
        this.getConfiguredProviderDbPort() ??
        this.normalizePort(process.env.TENANT_DB_PORT ?? 5432),
      databaseName:
        String(incomingDetails?.databaseName ?? incomingDetails?.dbName ?? reservedTenant?.dbName ?? '').trim() ||
        reservedTenant?.dbName ||
        null,
      tenantSeq: reservedTenant?.tenantSeq ?? this.normalizeTenantSequence(incomingDetails?.tenantSeq),
      pgVersion: incomingDetails?.pgVersion ?? payload?.pgVersion ?? null,
      connectionVerified: Boolean(incomingDetails?.connectionVerified),
      validationStatus: incomingDetails?.validationStatus ?? incomingDetails?.providerChecks ?? null,
    };
  }

  private normalizeAuthorizedAccounts(value: unknown): number {
    const normalized = String(value ?? '').trim().toLowerCase();
    if (normalized === 'unlimited') {
      return 1000000;
    }
    const parsed = Number.parseInt(normalized || '10', 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
    return 10;
  }

  private normalizeSubmitPayload(payload: any) {
    const companyCode = String(payload?.companyCode ?? '').trim().toUpperCase();
    const contactEmail = payload?.contactEmail ?? payload?.email ?? '';
    const databaseHostingType = this.normalizeDatabaseHostingType(payload);
    const normalizeOptionalText = (value: unknown) => {
      const normalized = String(value ?? '').trim();
      return normalized || null;
    };

    const coreServices =
      payload?.coreServices ??
      {
        projectManagementSystem: payload?.projectManagement ?? true,
        basicWorkflowManagementSystem: payload?.limsCore ?? true,
      };

    const additionalServices =
      payload?.additionalServices ??
      {
        documentManagementSystem: Boolean(payload?.dms),
        equipmentManagementSystem: Boolean(payload?.ems),
        sampleManagementSystem: Boolean(payload?.sms),
        testSuiteManagementSystem: Boolean(payload?.testSuite),
        customizeWorkflowManagementSystem: false,
      };

    const connectionDetails = this.normalizeDatabaseConnectionDetails(payload, companyCode, databaseHostingType);

    return {
      companyCode,
      companyNameEn:
        payload?.companyNameEn ??
        payload?.companyLegalNameEn ??
        payload?.companyLegalName ??
        payload?.companyName ??
        'Company',
      companyNameZh: payload?.companyNameZh ?? payload?.companyLocalName ?? payload?.companyName ?? 'Company',
      businessAccountNumber: payload?.ubn ?? payload?.businessAccountNumber ?? payload?.businessNumber ?? `BAN-${Date.now()}`,
      primaryDomainName: payload?.primaryDomain ?? payload?.primaryDomainName ?? companyCode.toLowerCase(),
      countryRegion: payload?.country ?? payload?.countryRegion ?? 'US',
      registeredAddress: payload?.registeredAddress ?? 'Address',
      contactPersonName: payload?.contactPersonName ?? payload?.contactName ?? 'Contact',
      contactPosition: payload?.contactPosition ?? payload?.contactRole ?? null,
      telephoneNumber: payload?.contactTelephone ?? payload?.telephoneNumber ?? payload?.contactPhone ?? '+1234567890',
      officePhone: normalizeOptionalText(payload?.officePhone ?? payload?.office_phone),
      officeExt: normalizeOptionalText(payload?.officeExt ?? payload?.office_ext),
      mobilePhone: normalizeOptionalText(payload?.mobilePhone ?? payload?.mobile_phone),
      contactEmail,
      website: payload?.website ?? null,
      registrationPlan: this.normalizePlan(payload?.plan ?? payload?.registrationPlan),
      subscriptionPeriod: String(payload?.subscriptionPeriod ?? '12 months'),
      numberOfAuthorizedAccounts: this.normalizeAuthorizedAccounts(
        payload?.numberOfUsers ?? payload?.numberOfAuthorizedAccounts ?? payload?.authorizedAccounts
      ),
      storageQuota: (() => {
        const q = Number.parseInt(String(payload?.storageQuota ?? '100'), 10);
        return Number.isFinite(q) && q > 0 ? q : 100;
      })(),
      dbArchitecture: String(payload?.dbArchitecture ?? 'standard').toLowerCase() === 'external' ? 'external' : 'standard',
      coreServices,
      additionalServices,
      databaseHostingType,
      tenantSeq: this.normalizeTenantSequence(payload?.tenantSeq ?? connectionDetails?.tenantSeq),
      databaseConnectionDetails: connectionDetails,
      preferredLanguage: payload?.preferredLanguage ?? payload?.locale ?? 'en',
      createdBy: payload?.createdBy ?? null,
      password: payload?.password ?? null,
      createLoginAccount: Boolean(payload?.createLoginAccount),
    };
  }

  private async hasColumn(tableName: string, columnName: string): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = ${tableName}
          AND column_name = ${columnName}
      ) AS "exists"
    `;
    return Boolean(rows?.[0]?.exists);
  }

  private async hasTrigger(tableName: string, triggerName: string): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.triggers
        WHERE event_object_schema = 'public'
          AND event_object_table = ${tableName}
          AND trigger_name = ${triggerName}
      ) AS "exists"
    `;
    return Boolean(rows?.[0]?.exists);
  }

  private async isColumnNullable(tableName: string, columnName: string): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<Array<{ isNullable: string }>>`
      SELECT is_nullable AS "isNullable"
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = ${tableName}
        AND column_name = ${columnName}
      LIMIT 1
    `;
    return String(rows?.[0]?.isNullable ?? 'NO').toUpperCase() === 'YES';
  }

  private quoteIdentifier(identifier: string): string {
    return `"${identifier.replace(/"/g, '""')}"`;
  }

  private async ensureColumnNullableForPendingFlow(tableName: string, columnName: string): Promise<boolean> {
    if (await this.isColumnNullable(tableName, columnName)) {
      return true;
    }

    const sql = `ALTER TABLE ${this.quoteIdentifier(tableName)} ALTER COLUMN ${this.quoteIdentifier(columnName)} DROP NOT NULL`;
    try {
      await this.prisma.$executeRawUnsafe(sql);
      this.logger.warn(
        `[COMPAT] Relaxed NOT NULL constraint on ${tableName}.${columnName} for pending registration flow`,
      );
    } catch (error: any) {
      this.logger.error(
        `[COMPAT] Failed to relax NOT NULL constraint on ${tableName}.${columnName}: ${error?.message ?? error}`,
      );
      return false;
    }

    return this.isColumnNullable(tableName, columnName);
  }

  private async resolveColumnName(tableName: string, candidates: string[]): Promise<string | null> {
    for (const candidate of candidates) {
      if (await this.hasColumn(tableName, candidate)) {
        return candidate;
      }
    }
    return null;
  }

  private async resolveExistingTenantIdByCompanyCode(companyCode: string): Promise<string | null> {
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM tenant_registry
      WHERE UPPER(company_code) = UPPER(${companyCode})
      LIMIT 1
    `;
    return rows?.[0]?.id ?? null;
  }

  private async findActiveCentralUserIdByEmail(input: {
    email?: string | null;
    companyCode?: string | null;
  }): Promise<string | null> {
    const normalizedEmail = String(input.email ?? '').trim().toLowerCase();
    if (!normalizedEmail) return null;

    const hasCompanyCode = await this.hasColumn('central_user', 'company_code');
    const normalizedCompanyCode = String(input.companyCode ?? '').trim().toUpperCase();

    if (hasCompanyCode && normalizedCompanyCode) {
      const byCompany = await this.prisma.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM central_user
        WHERE LOWER(email) = ${normalizedEmail}
          AND UPPER(company_code) = ${normalizedCompanyCode}
          AND COALESCE(is_deleted, FALSE) = FALSE
        ORDER BY created_at DESC
        LIMIT 1
      `;
      if (byCompany?.[0]?.id) {
        return byCompany[0].id;
      }
    }

    const byEmail = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM central_user
      WHERE LOWER(email) = ${normalizedEmail}
        AND COALESCE(is_deleted, FALSE) = FALSE
      ORDER BY created_at DESC
      LIMIT 1
    `;
    return byEmail?.[0]?.id ?? null;
  }

  private async findCentralUserIdByEmail(email?: string | null, companyCode?: string | null): Promise<string | null> {
    return this.findActiveCentralUserIdByEmail({ email, companyCode });
  }

  private async resolveRequestedByUserId(createdBy?: string | null): Promise<string | null> {
    const actorId = createdBy?.trim() || null;
    if (actorId) {
      const byId = await this.prisma.centralUser.findUnique({
        where: { id: actorId },
        select: { id: true },
      });
      if (byId?.id) return byId.id;

      const login = await this.prisma.login.findUnique({
        where: { id: actorId },
        select: { email: true, companyCode: true },
      });
      if (login?.email) {
        const byLoginEmail = await this.findCentralUserIdByEmail(login.email, login.companyCode);
        if (byLoginEmail) return byLoginEmail;
      }
    }
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM central_user
      LIMIT 1
    `;
    return rows?.[0]?.id ?? null;
  }

  private async sendInitialCredentialEmail(params: {
    email: string;
    loginId: string;
    companyCode: string;
    accountType: 'tenant_admin' | 'tenant_user' | 'central_admin';
  }): Promise<{ delivery: 'email'; maskedEmail: string }> {
    try {
      await this.mfaService.sendPasswordSetupLinkEmail({
        email: params.email,
        loginId: params.loginId,
        companyCode: params.companyCode,
        accountType: params.accountType,
      });
    } catch (error: any) {
      this.logger.error(
        `[CREDENTIAL EMAIL] Failed to send initial credential to ${params.email}: ${error?.message ?? error}`,
      );
      throw new InternalServerErrorException('Failed to send initial credential email');
    }
    return {
      delivery: 'email',
      maskedEmail: this.mfaService.maskEmail(params.email),
    };
  }

  private normalizeTenantUserRole(role: unknown): string {
    const normalized = String(role ?? '').trim();
    return normalized.length > 0 ? normalized.slice(0, 50) : 'tenant_user';
  }

  private normalizeTenantUserPermissions(permissions: unknown): string[] {
    if (!Array.isArray(permissions)) return [];
    return permissions
      .map((permission) => String(permission ?? '').trim())
      .filter((permission, index, arr) => permission.length > 0 && arr.indexOf(permission) === index)
      .slice(0, 100);
  }

  private async centralUserUsernameExists(username: string): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM central_user
        WHERE username = ${username}
      ) AS "exists"
    `;
    return Boolean(rows?.[0]?.exists);
  }

  private async generateUniqueUsername(email: string, companyCode: string, maxLength = 50): Promise<string> {
    const usernameBase = (email.split('@')[0] ?? 'user').toLowerCase().replace(/[^a-z0-9._-]/g, '');
    let username = `${usernameBase}_${companyCode.toLowerCase()}`.slice(0, maxLength);
    let usernameCounter = 1;

    while (await this.centralUserUsernameExists(username)) {
      const suffix = `${usernameCounter++}`;
      username = `${usernameBase}_${companyCode.toLowerCase()}_${suffix}`.slice(0, maxLength);
    }

    return username;
  }

  private async resolveCentralUserIdFromActor(input: {
    actorId?: string | null;
    actorEmail?: string | null;
    actorCompanyCode?: string | null;
  }): Promise<string | null> {
    const actorId = input.actorId?.trim() || null;
    const actorEmail = input.actorEmail?.trim().toLowerCase() || null;
    const actorCompanyCode = input.actorCompanyCode?.trim().toUpperCase() || null;

    if (actorId) {
      const byId = await this.prisma.centralUser.findUnique({
        where: { id: actorId },
        select: { id: true },
      });
      if (byId?.id) return byId.id;

      const login = await this.prisma.login.findUnique({
        where: { id: actorId },
        select: { email: true, companyCode: true },
      });
      if (login?.email) {
        const byLoginEmail = await this.findCentralUserIdByEmail(login.email, login.companyCode);
        if (byLoginEmail) return byLoginEmail;
      }
    }

    if (actorEmail) {
      const byEmail = await this.findCentralUserIdByEmail(actorEmail, actorCompanyCode);
      if (byEmail) return byEmail;
    }

    return this.resolveRequestedByUserId(null);
  }

  private async resolveTenantContext(input: { tenantId?: string | null; companyCode?: string | null }): Promise<{
    tenantId: string;
    companyCode: string;
  }> {
    const providedTenantId = input.tenantId?.trim() || null;
    const providedCompanyCode = input.companyCode?.trim().toUpperCase() || null;

    if (providedTenantId && providedCompanyCode) {
      return { tenantId: providedTenantId, companyCode: providedCompanyCode };
    }

    if (providedTenantId && !providedCompanyCode) {
      const rows = await this.prisma.$queryRaw<Array<{ companyCode: string | null }>>`
        SELECT company_code AS "companyCode"
        FROM tenant_registry
        WHERE id = ${providedTenantId}
        LIMIT 1
      `;
      const companyCode = String(rows?.[0]?.companyCode ?? '').trim().toUpperCase();
      if (!companyCode) {
        throw new BadRequestException(`Tenant registry not found for tenantId: ${providedTenantId}`);
      }
      return { tenantId: providedTenantId, companyCode };
    }

    if (!providedCompanyCode) {
      throw new BadRequestException('tenantId or companyCode is required');
    }

    const tenantId = await this.resolveExistingTenantIdByCompanyCode(providedCompanyCode);
    if (!tenantId) {
      throw new BadRequestException(`Tenant not found for company code: ${providedCompanyCode}`);
    }

    return { tenantId, companyCode: providedCompanyCode };
  }

  private async getEnumLabels(enumTypeName: string): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<Array<{ label: string }>>`
      SELECT e.enumlabel AS label
      FROM pg_type t
      JOIN pg_enum e ON e.enumtypid = t.oid
      WHERE t.typname = ${enumTypeName}
      ORDER BY e.enumsortorder
    `;
    return rows.map((row) => String(row.label ?? '').trim()).filter((value) => value.length > 0);
  }

  private async resolveEnumValue(enumTypeName: string, preferred: string[], fallback: string): Promise<string> {
    const labels = await this.getEnumLabels(enumTypeName);
    const lowered = new Set(labels.map((label) => label.toLowerCase()));
    for (const candidate of preferred) {
      if (lowered.has(candidate.toLowerCase())) {
        return labels.find((label) => label.toLowerCase() === candidate.toLowerCase()) ?? candidate;
      }
    }
    if (labels.length > 0) return labels[0];
    return fallback;
  }

  private async resolveTenantStatusValue(preferred: string[] = ['active', 'provisioning', 'pending']): Promise<string> {
    return this.resolveEnumValue('tenant_status_enum', preferred, 'active');
  }

  private async resolveCentralUserRoleValue(
    preferred: string[] = ['admin', 'operator', 'superadmin', 'tenant_admin', 'user'],
  ): Promise<string> {
    return this.resolveEnumValue('central_user_role_enum', preferred, 'admin');
  }

  private async resolveCentralUserStatusValue(preferred: string[] = ['active', 'enabled']): Promise<string> {
    return this.resolveEnumValue('central_user_status_enum', preferred, 'active');
  }

  private async getColumnUdtName(tableName: string, columnName: string): Promise<string | null> {
    const rows = await this.prisma.$queryRaw<Array<{ udtName: string }>>`
      SELECT udt_name AS "udtName"
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = ${tableName}
        AND column_name = ${columnName}
      LIMIT 1
    `;
    const udtName = String(rows?.[0]?.udtName ?? '').trim();
    return udtName || null;
  }

  private async upsertCentralUserCompat(input: {
    companyCode?: string | null;
    email: string;
    username: string;
    loginId?: string | null;
    displayName: string;
    fullName?: string | null;
    phoneNumber?: string | null;
    roleCandidates?: string[];
    statusCandidates?: string[];
    tenantId?: string | null;
    notes?: string | null;
    createdBy?: string | null;
    updatedBy?: string | null;
  }): Promise<{ id: string }> {
    const companyCode = String(input.companyCode ?? '').trim().toUpperCase();
    const email = String(input.email ?? '').trim().toLowerCase();
    if (!email) {
      throw new BadRequestException('central_user email is required');
    }

    const [
      hasUsername,
      hasLoginId,
      hasCompanyCode,
      hasEmail,
      hasDisplayName,
      hasFullName,
      hasPhoneNumber,
      hasRole,
      hasStatus,
      hasTenantId,
      hasNotes,
      hasCreatedBy,
      hasCreatedAt,
      hasUpdatedBy,
      hasUpdatedAt,
    ] = await Promise.all([
      this.hasColumn('central_user', 'username'),
      this.hasColumn('central_user', 'login_id'),
      this.hasColumn('central_user', 'company_code'),
      this.hasColumn('central_user', 'email'),
      this.hasColumn('central_user', 'display_name'),
      this.hasColumn('central_user', 'full_name'),
      this.hasColumn('central_user', 'phone_number'),
      this.hasColumn('central_user', 'role'),
      this.hasColumn('central_user', 'status'),
      this.hasColumn('central_user', 'tenant_id'),
      this.hasColumn('central_user', 'notes'),
      this.hasColumn('central_user', 'created_by'),
      this.hasColumn('central_user', 'created_at'),
      this.hasColumn('central_user', 'updated_by'),
      this.hasColumn('central_user', 'updated_at'),
    ]);

    if (!hasEmail) {
      throw new InternalServerErrorException('Unsupported central_user schema: email column is missing');
    }
    if (hasCompanyCode && !companyCode) {
      throw new BadRequestException('central_user company_code is required');
    }

    const roleUdt = hasRole ? await this.getColumnUdtName('central_user', 'role') : null;
    const statusUdt = hasStatus ? await this.getColumnUdtName('central_user', 'status') : null;
    const roleCast =
      roleUdt && !['text', 'varchar', 'bpchar'].includes(roleUdt) ? roleUdt : undefined;
    const statusCast =
      statusUdt && !['text', 'varchar', 'bpchar'].includes(statusUdt) ? statusUdt : undefined;
    const roleValue = hasRole
      ? await this.resolveCentralUserRoleValue(input.roleCandidates ?? ['admin', 'operator', 'superadmin', 'user'])
      : null;
    const statusValue = hasStatus
      ? await this.resolveCentralUserStatusValue(input.statusCandidates ?? ['active'])
      : null;

    const existingRows = hasCompanyCode
      ? await this.prisma.$queryRaw<Array<{ id: string }>>`
          SELECT id
          FROM central_user
          WHERE LOWER(email) = LOWER(${email})
            AND UPPER(company_code) = UPPER(${companyCode})
          LIMIT 1
        `
      : await this.prisma.$queryRaw<Array<{ id: string }>>`
          SELECT id
          FROM central_user
          WHERE LOWER(email) = LOWER(${email})
          LIMIT 1
        `;
    const existingId = existingRows?.[0]?.id ?? null;

    const addBinding = (
      fragments: string[],
      bindings: any[],
      column: string,
      value: any,
      cast?: string,
    ) => {
      bindings.push(value);
      const suffix = cast ? `::${cast}` : '';
      fragments.push(`${column} = $${bindings.length}${suffix}`);
    };

    if (existingId) {
      const setFragments: string[] = [];
      const bindings: any[] = [];

      if (hasDisplayName) addBinding(setFragments, bindings, 'display_name', input.displayName);
      if (hasLoginId && input.loginId) addBinding(setFragments, bindings, 'login_id', input.loginId);
      if (hasCompanyCode) addBinding(setFragments, bindings, 'company_code', companyCode);
      if (hasFullName) addBinding(setFragments, bindings, 'full_name', input.fullName ?? input.displayName);
      if (hasPhoneNumber) addBinding(setFragments, bindings, 'phone_number', input.phoneNumber ?? null);
      if (hasRole && roleValue) addBinding(setFragments, bindings, 'role', roleValue, roleCast);
      if (hasStatus && statusValue) addBinding(setFragments, bindings, 'status', statusValue, statusCast);
      if (hasTenantId && input.tenantId) addBinding(setFragments, bindings, 'tenant_id', input.tenantId);
      if (hasNotes && input.notes !== undefined) addBinding(setFragments, bindings, 'notes', input.notes);
      if (hasUpdatedBy) addBinding(setFragments, bindings, 'updated_by', input.updatedBy ?? input.createdBy ?? null);
      if (hasUpdatedAt) addBinding(setFragments, bindings, 'updated_at', new Date());

      if (setFragments.length === 0) {
        return { id: existingId };
      }

      bindings.push(existingId);
      const sql = `
        UPDATE central_user
        SET ${setFragments.join(', ')}
        WHERE id = $${bindings.length}
        RETURNING id
      `;
      const rows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(sql, ...bindings);
      const id = rows?.[0]?.id ?? existingId;
      return { id };
    }

    const columns: string[] = [];
    const placeholders: string[] = [];
    const values: any[] = [];
    const pushInsert = (column: string, value: any, cast?: string) => {
      columns.push(column);
      values.push(value);
      placeholders.push(`$${values.length}${cast ? `::${cast}` : ''}`);
    };

    if (hasUsername) pushInsert('username', input.username);
    if (hasLoginId && input.loginId) pushInsert('login_id', input.loginId);
    if (hasCompanyCode) pushInsert('company_code', companyCode);
    pushInsert('email', email);
    if (hasDisplayName) pushInsert('display_name', input.displayName);
    if (hasFullName) pushInsert('full_name', input.fullName ?? input.displayName);
    if (hasPhoneNumber) pushInsert('phone_number', input.phoneNumber ?? null);
    if (hasRole && roleValue) pushInsert('role', roleValue, roleCast);
    if (hasStatus && statusValue) pushInsert('status', statusValue, statusCast);
    if (hasTenantId && input.tenantId) pushInsert('tenant_id', input.tenantId);
    if (hasNotes && input.notes !== undefined) pushInsert('notes', input.notes);
    if (hasCreatedBy) pushInsert('created_by', input.createdBy ?? null);
    if (hasCreatedAt) pushInsert('created_at', new Date());
    if (hasUpdatedAt) pushInsert('updated_at', new Date());

    if (columns.length === 0) {
      throw new InternalServerErrorException('Unsupported central_user schema: no insertable columns');
    }

    const sql = `
      INSERT INTO central_user (
        ${columns.join(', ')}
      )
      VALUES (
        ${placeholders.join(', ')}
      )
      RETURNING id
    `;
    const rows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(sql, ...values);
    const id = rows?.[0]?.id;
    if (!id) {
      throw new InternalServerErrorException('Failed to create central_user record');
    }
    return { id };
  }

  private splitDisplayName(displayName: string): { firstName: string; lastName: string } {
    const parts = String(displayName ?? '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return { firstName: 'Tenant', lastName: 'Admin' };
    }
    if (parts.length === 1) {
      return { firstName: parts[0], lastName: 'Admin' };
    }
    return {
      firstName: parts[0],
      lastName: parts.slice(1).join(' '),
    };
  }

  private buildTenantAdminSeedContext(input: {
    contactEmail: string;
    contactPersonName: string;
    telephoneNumber?: string | null;
    centralUserId?: string | null;
    username?: string | null;
  }) {
    const displayName = String(input.contactPersonName ?? '').trim() || 'Tenant Admin';
    const { firstName, lastName } = this.splitDisplayName(displayName);

    return {
      email: String(input.contactEmail ?? '').trim().toLowerCase(),
      displayName,
      firstName,
      lastName,
      phoneNumber: String(input.telephoneNumber ?? '').trim(),
      centralUserId: String(input.centralUserId ?? '').trim() || null,
      username: String(input.username ?? '').trim() || null,
    };
  }

  async reconcileTenantAdminProfileInTenantDatabase(input: {
    companyCode: string;
    email: string;
    connectionString: string;
    centralUserId?: string | null;
  }): Promise<{ tenantUserId: string; personalId: string | null } | null> {
    const companyCode = String(input.companyCode ?? '').trim().toUpperCase();
    const email = String(input.email ?? '').trim().toLowerCase();
    if (!companyCode || !email) {
      return null;
    }

    const tenantId = await this.resolveExistingTenantIdByCompanyCode(companyCode);
    if (!tenantId) {
      this.logger.warn(
        `[TENANT_ADMIN_REPAIR] Skipped: tenant registry not found for ${companyCode}/${email}`,
      );
      return null;
    }

    const centralUser = await this.findTenantAdminCentralUserProfileCompat({
      tenantId,
      companyCode,
      email,
      preferredCentralUserId: String(input.centralUserId ?? '').trim() || null,
    });

    if (!centralUser?.id) {
      this.logger.warn(
        `[TENANT_ADMIN_REPAIR] Skipped: central_user not found for ${companyCode}/${email}`,
      );
      return null;
    }

    const parsedConnection = this.parseConnectionString(input.connectionString);
    if (
      !parsedConnection.host ||
      !parsedConnection.port ||
      !parsedConnection.databaseName ||
      !parsedConnection.username ||
      parsedConnection.password == null
    ) {
      this.logger.warn(
        `[TENANT_ADMIN_REPAIR] Skipped: incomplete tenant connection details for ${companyCode}/${email}`,
      );
      return null;
    }

    const displayName =
      String(centralUser.displayName ?? '').trim() ||
      String(centralUser.fullName ?? '').trim() ||
      this.deriveFallbackDisplayNameFromEmail(email);

    const seedContext = this.buildTenantAdminSeedContext({
      contactEmail: email,
      contactPersonName: displayName,
      telephoneNumber: String(centralUser.phoneNumber ?? '').trim() || null,
      centralUserId: centralUser.id,
      username: String(centralUser.username ?? '').trim() || null,
    });

    this.logger.log(
      `[TENANT_ADMIN_REPAIR] Re-syncing tenant-admin profile into tenant DB for ${companyCode}/${email}`,
    );

    return this.syncTenantAdminToTenantDatabase({
      host: parsedConnection.host,
      port: parsedConnection.port,
      dbName: parsedConnection.databaseName,
      username: parsedConnection.username,
      password: parsedConnection.password,
      centralUserId: seedContext.centralUserId!,
      email: seedContext.email,
      displayName: seedContext.displayName,
      firstName: seedContext.firstName,
      lastName: seedContext.lastName,
      phoneNumber: seedContext.phoneNumber,
      usernameAlias: seedContext.username,
    });
  }

  private deriveFallbackDisplayNameFromEmail(email: string): string {
    const localPart = String(email ?? '').split('@')[0] ?? 'Tenant Admin';
    const normalized = localPart.replace(/[._-]+/g, ' ').trim();
    return normalized || 'Tenant Admin';
  }

  private async findTenantAdminCentralUserProfileCompat(input: {
    tenantId: string;
    companyCode: string;
    email: string;
    preferredCentralUserId?: string | null;
  }): Promise<{
    id: string;
    email: string | null;
    username: string | null;
    displayName: string | null;
    fullName: string | null;
    phoneNumber: string | null;
  } | null> {
    const hasTenantId = await this.hasColumn('central_user', 'tenant_id');
    const hasCompanyCode = await this.hasColumn('central_user', 'company_code');
    const hasEmail = await this.hasColumn('central_user', 'email');
    const hasUsername = await this.hasColumn('central_user', 'username');
    const hasDisplayName = await this.hasColumn('central_user', 'display_name');
    const hasFullName = await this.hasColumn('central_user', 'full_name');
    const hasPhoneNumber = await this.hasColumn('central_user', 'phone_number');
    const hasUpdatedAt = await this.hasColumn('central_user', 'updated_at');
    const hasCreatedAt = await this.hasColumn('central_user', 'created_at');
    const hasIsDeleted = await this.hasColumn('central_user', 'is_deleted');

    const preferredCentralUserId = String(input.preferredCentralUserId ?? '').trim();
    const values: any[] = [];
    const whereFragments: string[] = [];

    if (preferredCentralUserId) {
      values.push(preferredCentralUserId);
      whereFragments.push(`id = $${values.length}`);
    }

    if (hasTenantId) {
      values.push(input.tenantId);
      whereFragments.push(`tenant_id = $${values.length}`);
    }
    if (hasCompanyCode) {
      values.push(input.companyCode);
      whereFragments.push(`UPPER(company_code) = UPPER($${values.length})`);
    }
    if (hasEmail) {
      values.push(input.email);
      whereFragments.push(`LOWER(email) = LOWER($${values.length})`);
    }

    if (!whereFragments.length) {
      return null;
    }

    const deletedFilter = hasIsDeleted ? 'AND COALESCE(is_deleted, false) = false' : '';
    const orderBy = hasUpdatedAt
      ? 'updated_at DESC NULLS LAST, id DESC'
      : hasCreatedAt
      ? 'created_at DESC NULLS LAST, id DESC'
      : 'id DESC';

    const rows = await this.prisma.$queryRawUnsafe<
      Array<{
        id: string;
        email: string | null;
        username: string | null;
        displayName: string | null;
        fullName: string | null;
        phoneNumber: string | null;
      }>
    >(
      `
        SELECT
          id,
          ${hasEmail ? 'email' : 'NULL::text'} AS "email",
          ${hasUsername ? 'username' : 'NULL::text'} AS "username",
          ${hasDisplayName ? 'display_name' : 'NULL::text'} AS "displayName",
          ${hasFullName ? 'full_name' : 'NULL::text'} AS "fullName",
          ${hasPhoneNumber ? 'phone_number' : 'NULL::text'} AS "phoneNumber"
        FROM central_user
        WHERE ${whereFragments.join(' AND ')}
          ${deletedFilter}
        ORDER BY ${orderBy}
        LIMIT 1
      `,
      ...values,
    );

    return rows?.[0] ?? null;
  }

  private async writeCentralAuditLogCompat(input: {
    tenantId?: string | null;
    userId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    workflowType?: string | null;
    tableName: string;
    recordId?: string | null;
    summary?: string | null;
    details?: Record<string, any> | null;
    createdBy?: string | null;
  }): Promise<void> {
    const [
      hasTenantId,
      hasUserId,
      hasAction,
      hasEntityType,
      hasEntityId,
      hasWorkflowType,
      hasTableName,
      hasRecordId,
      hasSummary,
      hasEventType,
      hasEventTime,
      hasMetadata,
      hasDetails,
      hasDescription,
      hasCreatedBy,
      hasCreatedAt,
      hasIsDeleted,
    ] = await Promise.all([
      this.hasColumn('central_audit_logs', 'tenant_id'),
      this.hasColumn('central_audit_logs', 'user_id'),
      this.hasColumn('central_audit_logs', 'action'),
      this.hasColumn('central_audit_logs', 'entity_type'),
      this.hasColumn('central_audit_logs', 'entity_id'),
      this.hasColumn('central_audit_logs', 'workflow_type'),
      this.hasColumn('central_audit_logs', 'table_name'),
      this.hasColumn('central_audit_logs', 'record_id'),
      this.hasColumn('central_audit_logs', 'summary'),
      this.hasColumn('central_audit_logs', 'event_type'),
      this.hasColumn('central_audit_logs', 'event_time'),
      this.hasColumn('central_audit_logs', 'metadata'),
      this.hasColumn('central_audit_logs', 'details'),
      this.hasColumn('central_audit_logs', 'description'),
      this.hasColumn('central_audit_logs', 'created_by'),
      this.hasColumn('central_audit_logs', 'created_at'),
      this.hasColumn('central_audit_logs', 'is_deleted'),
    ]);

    const columns: string[] = [];
    const placeholders: string[] = [];
    const values: any[] = [];
    const pushValue = (column: string, value: any, cast?: string) => {
      columns.push(column);
      values.push(value);
      placeholders.push(`$${values.length}${cast ? `::${cast}` : ''}`);
    };

    const summary =
      String(input.summary ?? '').trim() ||
      `${input.action.toUpperCase()} on ${input.tableName}${input.recordId ? ` (${input.recordId})` : ''}`;
    const metadata = {
      table: input.tableName,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? input.recordId ?? null,
      details: input.details ?? null,
    };

    if (hasTenantId) pushValue('tenant_id', input.tenantId ?? null);
    if (hasUserId) pushValue('user_id', input.userId ?? input.createdBy ?? null);
    if (hasAction) pushValue('action', input.action);
    if (hasEntityType) pushValue('entity_type', input.entityType);
    if (hasEntityId) pushValue('entity_id', input.entityId ?? input.recordId ?? null);
    if (hasWorkflowType) pushValue('workflow_type', input.workflowType ?? 'tenant_onboarding');
    if (hasTableName) pushValue('table_name', input.tableName);
    if (hasRecordId) pushValue('record_id', input.recordId ?? input.entityId ?? null);
    if (hasSummary) pushValue('summary', summary);
    if (hasEventType) pushValue('event_type', input.action.toUpperCase());
    if (hasEventTime) pushValue('event_time', new Date());
    if (hasMetadata) pushValue('metadata', JSON.stringify(metadata), 'jsonb');
    if (hasDetails) pushValue('details', JSON.stringify(input.details ?? metadata), 'jsonb');
    if (hasDescription) pushValue('description', summary);
    if (hasCreatedBy) pushValue('created_by', input.createdBy ?? null);
    if (hasCreatedAt) pushValue('created_at', new Date());
    if (hasIsDeleted) pushValue('is_deleted', false);

    if (columns.length === 0) return;

    const sql = `
      INSERT INTO central_audit_logs (${columns.join(', ')})
      VALUES (${placeholders.join(', ')})
    `;
    await this.prisma.$executeRawUnsafe(sql, ...values);
  }

  private async upsertTenantDbProvisionCompat(input: {
    tenantId: string;
    companyCode: string;
    dbName: string;
    dbHost: string | null;
    executedBy?: string | null;
    status?: 'pending' | 'provisioning' | 'ready' | 'failed' | 'suspended';
  }): Promise<void> {
    const hasAuditTrigger = await this.hasTrigger('tenant_db_provision', 'trg_tenant_db_provision_audit_log');
    const existing = await this.prisma.tenantDbProvision.findUnique({
      where: { tenantId: input.tenantId },
      select: { id: true },
    });

    const now = new Date();
    const status = input.status ?? 'ready';
    const isReady = status === 'ready';
    if (existing?.id) {
      await this.prisma.tenantDbProvision.update({
        where: { id: existing.id },
        data: {
          companyCode: input.companyCode,
          dbName: input.dbName,
          dbHost: input.dbHost ?? 'service-provider',
          provisionMethod: 'automated',
          status,
          startedAt: isReady ? now : null,
          completedAt: isReady ? now : null,
          executedBy: input.executedBy ?? null,
          updatedBy: input.executedBy ?? null,
          updatedAt: now,
          isDeleted: false,
          deletedAt: null,
          deletedBy: null,
        },
      });
      if (!hasAuditTrigger) {
        await this.writeCentralAuditLogCompat({
          tenantId: input.tenantId,
          userId: input.executedBy ?? null,
          action: 'update',
          entityType: 'tenant_db_provision',
          entityId: existing.id,
          tableName: 'tenant_db_provision',
          recordId: existing.id,
          summary: `Updated tenant DB provision record for ${input.companyCode}`,
          details: {
            companyCode: input.companyCode,
            dbName: input.dbName,
            dbHost: input.dbHost,
            status,
          },
          createdBy: input.executedBy ?? null,
        });
      }
      return;
    }

    const created = await this.prisma.tenantDbProvision.create({
      data: {
        tenantId: input.tenantId,
        companyCode: input.companyCode,
        dbName: input.dbName,
        dbHost: input.dbHost ?? 'service-provider',
        provisionMethod: 'automated',
        status,
        startedAt: isReady ? now : null,
        completedAt: isReady ? now : null,
        executedBy: input.executedBy ?? null,
        createdBy: input.executedBy ?? null,
        updatedBy: input.executedBy ?? null,
      },
      select: { id: true },
    });

    if (!hasAuditTrigger) {
      await this.writeCentralAuditLogCompat({
        tenantId: input.tenantId,
        userId: input.executedBy ?? null,
        action: 'insert',
        entityType: 'tenant_db_provision',
        entityId: created.id,
        tableName: 'tenant_db_provision',
        recordId: created.id,
        summary: `Created tenant DB provision record for ${input.companyCode}`,
        details: {
          companyCode: input.companyCode,
          dbName: input.dbName,
          dbHost: input.dbHost,
          status,
        },
        createdBy: input.executedBy ?? null,
      });
    }
  }

  private async rollbackPendingRegistrationArtifacts(input: {
    tenantId: string;
    companyCode: string;
    contactEmail?: string | null;
  }): Promise<void> {
    const tenantId = String(input.tenantId ?? '').trim();
    const companyCode = String(input.companyCode ?? '').trim().toUpperCase();
    const contactEmail = String(input.contactEmail ?? '').trim().toLowerCase();

    if (!tenantId || !companyCode) {
      return;
    }

    try {
      await this.prisma.tenantDbEndpoint.deleteMany({ where: { tenantId } });
      await this.prisma.tenantSchemaMigration.deleteMany({ where: { tenantId } });
      await this.prisma.tenantDbProvision.deleteMany({ where: { tenantId } });
      await this.prisma.tenantLicense.deleteMany({ where: { tenantId } });

      if (contactEmail) {
        const existingLogin = await this.prisma.login.findFirst({
          where: {
            companyCode,
            email: contactEmail,
          },
          select: { id: true },
        });

        if (!existingLogin?.id) {
          await this.prisma.centralUser.deleteMany({
            where: {
              companyCode,
              email: contactEmail,
              tenantId,
            },
          });
        }
      }

      await this.prisma.tenantRegistry.delete({
        where: { id: tenantId },
      });

      this.logger.warn(
        `[ROLLBACK] Removed pending onboarding artifacts for ${companyCode} (${tenantId}) after submit failure`,
      );
    } catch (rollbackError: any) {
      this.logger.error(
        `[ROLLBACK] Failed to remove pending onboarding artifacts for ${companyCode} (${tenantId}): ${rollbackError?.message ?? rollbackError}`,
      );
    }
  }

  private async ensurePendingRegistrationArtifacts(input: {
    normalized: any;
    preparedNormalized: any;
    existingTenantId: string | null;
  }): Promise<{
    tenant: {
      id: string;
      companyCode: string;
      registrationPlan: string;
      status: string;
      createdBy: string | null;
    };
    license: any;
    admin: { id: string; email: string } | null;
    dbInfo: {
      tenantSeq: number | null;
      dbName: string;
      dbHost: string | null;
      dbPort: number;
      dbUser: string | null;
      dbPassword: string | null;
      databaseConnectionDetails: Record<string, any>;
    };
  }> {
    const { normalized, preparedNormalized, existingTenantId } = input;
    const persistedDbInfo = this.normalizePersistedTenantRouting({
      databaseHostingType: preparedNormalized.databaseHostingType,
      tenantSeq:
        this.normalizeTenantSequence(preparedNormalized.tenantSeq) ??
        this.normalizeTenantSequence(preparedNormalized.databaseConnectionDetails?.tenantSeq) ??
        null,
      dbName:
        String(
          preparedNormalized.databaseConnectionDetails?.databaseName ??
            preparedNormalized.databaseConnectionDetails?.dbName ??
            '',
        ).trim() || String(preparedNormalized.dbName ?? '').trim(),
      dbHost:
        String(
          preparedNormalized.databaseConnectionDetails?.host ??
            preparedNormalized.databaseConnectionDetails?.dbHost ??
            '',
        ).trim() || null,
      dbPort:
        this.normalizePort(
          preparedNormalized.databaseConnectionDetails?.port ??
            preparedNormalized.databaseConnectionDetails?.dbPort ??
            null,
        ) ?? null,
      dbUser:
        String(
          preparedNormalized.databaseConnectionDetails?.username ??
            preparedNormalized.databaseConnectionDetails?.user ??
            '',
        ).trim() || null,
      dbPassword:
        String(preparedNormalized.databaseConnectionDetails?.password ?? '').trim() || null,
      databaseConnectionDetails: preparedNormalized.databaseConnectionDetails ?? {},
    });

    const provisioningStatus = await this.resolveTenantStatusValue([
      'provisioning',
      'active',
      'suspended',
      'terminated',
    ]);

    let tenantReg: {
      id: string;
      companyCode: string;
      registrationPlan: string;
      status: string;
      createdBy: string | null;
    } | null = null;
    let createdNewTenant = false;

    try {
      const hasEnhancedTenantRegistrySchema = await this.hasColumn('tenant_registry', 'company_legal_name_en');
      if (hasEnhancedTenantRegistrySchema) {
        const existingTenant =
          existingTenantId
            ? await this.getTenantRegistryRowById(existingTenantId)
            : null;
        const statusToPersist =
          existingTenant?.status === 'active' ? 'active' : (provisioningStatus as 'active' | 'provisioning' | 'suspended' | 'terminated');

        if (existingTenant?.id) {
          tenantReg = await this.prisma.tenantRegistry.update({
            where: { id: existingTenant.id },
            data: {
              companyLegalNameEn: preparedNormalized.companyNameEn,
              companyLocalName: preparedNormalized.companyNameZh,
              businessAccountNumber: preparedNormalized.businessAccountNumber,
              primaryDomainName: preparedNormalized.primaryDomainName,
              countryRegion: preparedNormalized.countryRegion,
              registeredAddress: preparedNormalized.registeredAddress,
              contactPersonName: preparedNormalized.contactPersonName,
              contactPosition: preparedNormalized.contactPosition,
              telephoneNumber: preparedNormalized.telephoneNumber,
              officePhone: preparedNormalized.officePhone,
              officeExt: preparedNormalized.officeExt,
              mobilePhone: preparedNormalized.mobilePhone,
              contactEmail: preparedNormalized.contactEmail,
              website: preparedNormalized.website,
              registrationPlan: preparedNormalized.registrationPlan,
              subscriptionPeriod: preparedNormalized.subscriptionPeriod,
              numberOfAuthorizedAccounts: preparedNormalized.numberOfAuthorizedAccounts,
              coreServices: preparedNormalized.coreServices,
              additionalServices: preparedNormalized.additionalServices,
              databaseHostingType: preparedNormalized.databaseHostingType,
              databaseConnectionDetails: persistedDbInfo.databaseConnectionDetails,
              preferredLanguage: preparedNormalized.preferredLanguage,
              tenantSeq: persistedDbInfo.tenantSeq != null ? BigInt(persistedDbInfo.tenantSeq) : null,
              status: statusToPersist,
              updatedBy: preparedNormalized.createdBy ?? null,
            },
            select: {
              id: true,
              companyCode: true,
              registrationPlan: true,
              status: true,
              createdBy: true,
            },
          });
        } else {
          tenantReg = await this.prisma.tenantRegistry.create({
            data: {
              companyCode: preparedNormalized.companyCode,
              companyLegalNameEn: preparedNormalized.companyNameEn,
              companyLocalName: preparedNormalized.companyNameZh,
              businessAccountNumber: preparedNormalized.businessAccountNumber,
              primaryDomainName: preparedNormalized.primaryDomainName,
              countryRegion: preparedNormalized.countryRegion,
              registeredAddress: preparedNormalized.registeredAddress,
              contactPersonName: preparedNormalized.contactPersonName,
              contactPosition: preparedNormalized.contactPosition,
              telephoneNumber: preparedNormalized.telephoneNumber,
              officePhone: preparedNormalized.officePhone,
              officeExt: preparedNormalized.officeExt,
              mobilePhone: preparedNormalized.mobilePhone,
              contactEmail: preparedNormalized.contactEmail,
              website: preparedNormalized.website,
              registrationPlan: preparedNormalized.registrationPlan,
              subscriptionPeriod: preparedNormalized.subscriptionPeriod,
              numberOfAuthorizedAccounts: preparedNormalized.numberOfAuthorizedAccounts,
              coreServices: preparedNormalized.coreServices,
              additionalServices: preparedNormalized.additionalServices,
              databaseHostingType: preparedNormalized.databaseHostingType,
              databaseConnectionDetails: persistedDbInfo.databaseConnectionDetails,
              preferredLanguage: preparedNormalized.preferredLanguage,
              tenantSeq: persistedDbInfo.tenantSeq != null ? BigInt(persistedDbInfo.tenantSeq) : undefined,
              status: provisioningStatus as 'active' | 'provisioning' | 'suspended' | 'terminated',
              createdBy: preparedNormalized.createdBy ?? null,
            },
            select: {
              id: true,
              companyCode: true,
              registrationPlan: true,
              status: true,
              createdBy: true,
            },
          });
          createdNewTenant = true;
        }
      } else if (existingTenantId) {
        const existingTenant = await this.getTenantRegistryRowById(existingTenantId);
        if (!existingTenant) {
          throw new InternalServerErrorException(
            `Tenant registry not found for pending registration submit: ${existingTenantId}`,
          );
        }
        tenantReg = {
          id: existingTenant.id,
          companyCode:
            String(existingTenant.companyCode ?? '').trim().toUpperCase() ||
            preparedNormalized.companyCode,
          registrationPlan:
            String(existingTenant.registrationPlan ?? '').trim() ||
            preparedNormalized.registrationPlan,
          status: String(existingTenant.status ?? '').trim() || String(provisioningStatus),
          createdBy:
            String(existingTenant.createdBy ?? '').trim() ||
            (preparedNormalized.createdBy ?? null),
        };
      } else {
        tenantReg = await this.createTenantRegistryLegacy(preparedNormalized, {
          host: persistedDbInfo.dbHost ?? 'localhost',
          port: persistedDbInfo.dbPort,
          dbName: persistedDbInfo.dbName,
          user: persistedDbInfo.dbUser ?? '',
          password: persistedDbInfo.dbPassword ?? '',
        });
        createdNewTenant = true;
      }

      if (!tenantReg?.id) {
        throw new InternalServerErrorException('Failed to create or load tenant registry during registration submit');
      }

      await this.updateTenantProvisioningDetails({
        tenantId: tenantReg.id,
        companyCode: preparedNormalized.companyCode,
        databaseHostingType: preparedNormalized.databaseHostingType,
        tenantSeq: persistedDbInfo.tenantSeq,
        dbName: persistedDbInfo.dbName,
        dbHost: persistedDbInfo.dbHost,
        dbPort: persistedDbInfo.dbPort,
        dbUser: persistedDbInfo.dbUser,
        dbPassword: persistedDbInfo.dbPassword,
        databaseConnectionDetails: persistedDbInfo.databaseConnectionDetails,
        updatedBy: preparedNormalized.createdBy ?? null,
        syncRoutingTables: false,
      });

      const normalizedForLicense = {
        registrationPlan: this.normalizePlan(preparedNormalized.registrationPlan),
        numberOfAuthorizedAccounts: this.normalizeAuthorizedAccounts(
          preparedNormalized.numberOfAuthorizedAccounts,
        ),
        coreServices: preparedNormalized.coreServices ?? {},
        additionalServices: preparedNormalized.additionalServices ?? {},
        subscriptionPeriod: String(preparedNormalized.subscriptionPeriod ?? '1'),
        createdBy: preparedNormalized.createdBy ?? null,
      };
      const license = await this.createTenantLicense(tenantReg.id, normalizedForLicense);
      if (!license?.id) {
        throw new InternalServerErrorException('Failed to create tenant license during registration submit');
      }

      const adminEmail = String(preparedNormalized.contactEmail ?? '').trim().toLowerCase();
      let admin: { id: string; email: string } | null = null;
      if (adminEmail) {
        const username = await this.generateUniqueUsername(
          adminEmail,
          preparedNormalized.companyCode,
          50,
        );
        const adminUser = await this.upsertCentralUserCompat({
          companyCode: preparedNormalized.companyCode,
          email: adminEmail,
          username,
          displayName: preparedNormalized.contactPersonName,
          fullName: preparedNormalized.contactPersonName,
          phoneNumber: preparedNormalized.telephoneNumber,
          roleCandidates: ['admin', 'tenant_admin', 'superadmin', 'operator'],
          statusCandidates: ['active'],
          tenantId: tenantReg.id,
          notes: JSON.stringify({
            source: 'tenant_registration_submit',
            approvalState: 'pending',
            accountType: 'tenant_admin',
          }),
          createdBy: preparedNormalized.createdBy ?? null,
          updatedBy: preparedNormalized.createdBy ?? null,
        });
        admin = {
          id: adminUser.id,
          email: adminEmail,
        };
      }

      await this.upsertTenantDbProvisionCompat({
        tenantId: tenantReg.id,
        companyCode: preparedNormalized.companyCode,
        dbName: persistedDbInfo.dbName,
        dbHost: persistedDbInfo.dbHost,
        executedBy: preparedNormalized.createdBy ?? null,
        status: 'pending',
      });

      return {
        tenant: tenantReg,
        license,
        admin,
        dbInfo: persistedDbInfo,
      };
    } catch (error) {
      if (createdNewTenant && tenantReg?.id) {
        await this.rollbackPendingRegistrationArtifacts({
          tenantId: tenantReg.id,
          companyCode: preparedNormalized.companyCode,
          contactEmail: preparedNormalized.contactEmail,
        });
      }
      throw error;
    }
  }

  private async syncTenantAdminToTenantDatabase(input: {
    host: string;
    port: number;
    dbName: string;
    username: string;
    password: string;
    centralUserId: string;
    email: string;
    displayName: string;
    firstName: string;
    lastName: string;
    phoneNumber?: string | null;
    usernameAlias?: string | null;
  }): Promise<{ tenantUserId: string; personalId: string | null }> {
    const client = new Client({
      host: input.host,
      port: input.port,
      database: input.dbName,
      user: input.username,
      password: input.password,
      connectionTimeoutMillis: 30000,
    });

    const getColumns = async (tableName: string): Promise<Set<string>> => {
      const rows = await client.query<{
        column_name: string;
      }>(
        `
          SELECT column_name
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = $1
        `,
        [tableName],
      );
      return new Set(rows.rows.map((row) => String(row.column_name ?? '')));
    };

    const getColumnType = async (
      tableName: string,
      columnName: string,
    ): Promise<{ dataType: string; udtName: string } | null> => {
      const rows = await client.query<{
        data_type: string;
        udt_name: string;
      }>(
        `
          SELECT data_type, udt_name
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = $1
            AND column_name = $2
          LIMIT 1
        `,
        [tableName, columnName],
      );
      if (!rows.rows.length) return null;
      return {
        dataType: String(rows.rows[0].data_type ?? ''),
        udtName: String(rows.rows[0].udt_name ?? ''),
      };
    };

    const resolveEnumValue = async (
      udtName: string | null,
      candidates: string[],
      fallback: string,
    ): Promise<{ value: string; cast?: string }> => {
      if (!udtName || ['text', 'varchar', 'bpchar'].includes(udtName)) {
        return { value: fallback };
      }

      const rows = await client.query<{ enumlabel: string }>(
        `
          SELECT e.enumlabel
          FROM pg_type t
          JOIN pg_enum e ON e.enumtypid = t.oid
          WHERE t.typname = $1
          ORDER BY e.enumsortorder
        `,
        [udtName],
      );
      const labels = rows.rows.map((row) => String(row.enumlabel ?? ''));
      for (const candidate of candidates) {
        const matched = labels.find((label) => label.toLowerCase() === candidate.toLowerCase());
        if (matched) return { value: matched, cast: udtName };
      }
      return { value: labels[0] ?? fallback, cast: udtName };
    };

    const pushValue = (
      columns: string[],
      values: any[],
      placeholders: string[],
      column: string,
      value: any,
      cast?: string,
    ) => {
      columns.push(column);
      values.push(value);
      placeholders.push(`$${values.length}${cast ? `::${cast}` : ''}`);
    };

    await client.connect();
    try {
      const tenantUserColumns = await getColumns('tenant_user');
      const personalColumns = await getColumns('personal');
      if (tenantUserColumns.size === 0) {
        throw new Error(`tenant_user table is missing in ${input.dbName}`);
      }

      const tenantUserRoleType = await getColumnType('tenant_user', 'role');
      const tenantUserStatusType = await getColumnType('tenant_user', 'status');
      const personalStatusType = await getColumnType('personal', 'status');

      const tenantRole = await resolveEnumValue(
        tenantUserRoleType?.udtName ?? null,
        ['tenant_admin', 'admin', 'ADMIN'],
        'ADMIN',
      );
      const tenantStatus = await resolveEnumValue(
        tenantUserStatusType?.udtName ?? null,
        ['active', 'ACTIVE', 'enabled'],
        'ACTIVE',
      );
      const personalStatus = await resolveEnumValue(
        personalStatusType?.udtName ?? null,
        ['active', 'ACTIVE'],
        'active',
      );

      let tenantUserId: string | null = null;
      if (tenantUserColumns.has('central_user_id')) {
        const rows = await client.query<{ id: string }>(
          'SELECT id FROM tenant_user WHERE central_user_id = $1 LIMIT 1',
          [input.centralUserId],
        );
        tenantUserId = rows.rows[0]?.id ?? null;
      }
      if (!tenantUserId && tenantUserColumns.has('central_user_email')) {
        const rows = await client.query<{ id: string }>(
          'SELECT id FROM tenant_user WHERE LOWER(central_user_email) = LOWER($1) LIMIT 1',
          [input.email],
        );
        tenantUserId = rows.rows[0]?.id ?? null;
      }

      if (tenantUserId) {
        const setFragments: string[] = [];
        const values: any[] = [];
        const addSet = (column: string, value: any, cast?: string) => {
          values.push(value);
          setFragments.push(`${this.quoteIdentifier(column)} = $${values.length}${cast ? `::${cast}` : ''}`);
        };

        if (tenantUserColumns.has('central_user_id')) addSet('central_user_id', input.centralUserId);
        if (tenantUserColumns.has('central_user_email')) addSet('central_user_email', input.email);
        if (tenantUserColumns.has('username') && input.usernameAlias) addSet('username', input.usernameAlias);
        if (tenantUserColumns.has('role')) addSet('role', tenantRole.value, tenantRole.cast);
        if (tenantUserColumns.has('status')) addSet('status', tenantStatus.value, tenantStatus.cast);
        if (tenantUserColumns.has('is_active')) addSet('is_active', true);
        if (tenantUserColumns.has('first_login')) addSet('first_login', false);
        if (tenantUserColumns.has('updated_by')) addSet('updated_by', input.centralUserId);
        if (tenantUserColumns.has('updated_at')) addSet('updated_at', new Date());

        values.push(tenantUserId);
        await client.query(
          `UPDATE tenant_user SET ${setFragments.join(', ')} WHERE id = $${values.length}`,
          values,
        );
      } else {
        const columns: string[] = [];
        const values: any[] = [];
        const placeholders: string[] = [];

        if (tenantUserColumns.has('central_user_id')) {
          pushValue(columns, values, placeholders, 'central_user_id', input.centralUserId);
        }
        if (tenantUserColumns.has('central_user_email')) {
          pushValue(columns, values, placeholders, 'central_user_email', input.email);
        }
        if (tenantUserColumns.has('username') && input.usernameAlias) {
          pushValue(columns, values, placeholders, 'username', input.usernameAlias);
        }
        if (tenantUserColumns.has('role')) {
          pushValue(columns, values, placeholders, 'role', tenantRole.value, tenantRole.cast);
        }
        if (tenantUserColumns.has('status')) {
          pushValue(columns, values, placeholders, 'status', tenantStatus.value, tenantStatus.cast);
        }
        if (tenantUserColumns.has('is_active')) {
          pushValue(columns, values, placeholders, 'is_active', true);
        }
        if (tenantUserColumns.has('first_login')) {
          pushValue(columns, values, placeholders, 'first_login', false);
        }
        if (tenantUserColumns.has('created_by')) {
          pushValue(columns, values, placeholders, 'created_by', input.centralUserId);
        }
        if (tenantUserColumns.has('updated_by')) {
          pushValue(columns, values, placeholders, 'updated_by', input.centralUserId);
        }
        if (tenantUserColumns.has('updated_at')) {
          pushValue(columns, values, placeholders, 'updated_at', new Date());
        }

        const rows = await client.query<{ id: string }>(
          `
            INSERT INTO tenant_user (${columns.map((column) => this.quoteIdentifier(column)).join(', ')})
            VALUES (${placeholders.join(', ')})
            RETURNING id
          `,
          values,
        );
        tenantUserId = rows.rows[0]?.id ?? null;
      }

      if (!tenantUserId) {
        throw new Error(`Failed to resolve tenant_user row in ${input.dbName}`);
      }

      let personalId: string | null = null;
      if (personalColumns.size > 0) {
        if (personalColumns.has('tenant_user_id')) {
          const rows = await client.query<{ id: string }>(
            'SELECT id FROM personal WHERE tenant_user_id = $1 LIMIT 1',
            [tenantUserId],
          );
          personalId = rows.rows[0]?.id ?? null;
        }
        if (!personalId && personalColumns.has('contact_email')) {
          const rows = await client.query<{ id: string }>(
            'SELECT id FROM personal WHERE LOWER(contact_email) = LOWER($1) LIMIT 1',
            [input.email],
          );
          personalId = rows.rows[0]?.id ?? null;
        }

        if (personalId) {
          const setFragments: string[] = [];
          const values: any[] = [];
          const addSet = (column: string, value: any, cast?: string) => {
            values.push(value);
            setFragments.push(`${this.quoteIdentifier(column)} = $${values.length}${cast ? `::${cast}` : ''}`);
          };

          if (personalColumns.has('full_name')) addSet('full_name', input.displayName);
          if (personalColumns.has('contact_email')) addSet('contact_email', input.email);
          if (personalColumns.has('phone_number')) addSet('phone_number', input.phoneNumber ?? '');
          if (personalColumns.has('tenant_user_id')) addSet('tenant_user_id', tenantUserId);
          if (personalColumns.has('first_name')) addSet('first_name', input.firstName);
          if (personalColumns.has('last_name')) addSet('last_name', input.lastName);
          if (personalColumns.has('display_name')) addSet('display_name', input.displayName);
          if (personalColumns.has('status')) addSet('status', personalStatus.value, personalStatus.cast);
          if (personalColumns.has('updated_by')) addSet('updated_by', input.centralUserId);
          if (personalColumns.has('updated_at')) addSet('updated_at', new Date());

          values.push(personalId);
          await client.query(
            `UPDATE personal SET ${setFragments.join(', ')} WHERE id = $${values.length}`,
            values,
          );
        } else {
          const columns: string[] = [];
          const values: any[] = [];
          const placeholders: string[] = [];

          if (personalColumns.has('full_name')) {
            pushValue(columns, values, placeholders, 'full_name', input.displayName);
          }
          if (personalColumns.has('contact_email')) {
            pushValue(columns, values, placeholders, 'contact_email', input.email);
          }
          if (personalColumns.has('phone_number')) {
            pushValue(columns, values, placeholders, 'phone_number', input.phoneNumber ?? '');
          }
          if (personalColumns.has('tenant_user_id')) {
            pushValue(columns, values, placeholders, 'tenant_user_id', tenantUserId);
          }
          if (personalColumns.has('first_name')) {
            pushValue(columns, values, placeholders, 'first_name', input.firstName);
          }
          if (personalColumns.has('last_name')) {
            pushValue(columns, values, placeholders, 'last_name', input.lastName);
          }
          if (personalColumns.has('display_name')) {
            pushValue(columns, values, placeholders, 'display_name', input.displayName);
          }
          if (personalColumns.has('status')) {
            pushValue(columns, values, placeholders, 'status', personalStatus.value, personalStatus.cast);
          }
          if (personalColumns.has('created_by')) {
            pushValue(columns, values, placeholders, 'created_by', input.centralUserId);
          }
          if (personalColumns.has('updated_by')) {
            pushValue(columns, values, placeholders, 'updated_by', input.centralUserId);
          }
          if (personalColumns.has('updated_at')) {
            pushValue(columns, values, placeholders, 'updated_at', new Date());
          }

          const rows = await client.query<{ id: string }>(
            `
              INSERT INTO personal (${columns.map((column) => this.quoteIdentifier(column)).join(', ')})
              VALUES (${placeholders.join(', ')})
              RETURNING id
            `,
            values,
          );
          personalId = rows.rows[0]?.id ?? null;
        }

        if (personalId && tenantUserColumns.has('personal_id')) {
          await client.query(
            `
              UPDATE tenant_user
              SET personal_id = $1,
                  updated_by = CASE WHEN EXISTS (
                    SELECT 1
                    FROM information_schema.columns
                    WHERE table_schema = 'public'
                      AND table_name = 'tenant_user'
                      AND column_name = 'updated_by'
                  ) THEN $2 ELSE updated_by END
              WHERE id = $3
            `,
            [personalId, input.centralUserId, tenantUserId],
          ).catch(async () => {
            await client.query('UPDATE tenant_user SET personal_id = $1 WHERE id = $2', [personalId, tenantUserId]);
          });
        }
      }

      return {
        tenantUserId,
        personalId,
      };
    } finally {
      await client.end().catch(() => {});
    }
  }

  private async createTenantRegistryEnhancedForApproval(input: {
    companyCode: string;
    payload: any;
    reviewerId: string | null;
    tenantSeq?: number | null;
    dbInfo: { dbName: string; host: string | null; user: string | null; password: string | null };
  }): Promise<string> {
    const normalizedPlan = this.normalizePlan(input.payload?.registrationPlan);
    const normalizedHostingType =
      String(input.payload?.databaseHostingType ?? '').toLowerCase() === 'self-hosted'
        ? 'self-hosted'
        : 'service-provider';

      if (normalizedHostingType === 'service-provider') {
        // 👉 用 system generated（你應該從 sequence 傳入）
          input.dbInfo.dbName = input.dbInfo.dbName;
          // 或：input.dbInfo.dbName = generatedTenantDbName;
      } else {
  // 👉 用 user input
        input.dbInfo.dbName = input.payload?.databaseConnectionDetails?.dbName ?? input.dbInfo.dbName;
    }
    const normalizedAccounts = this.normalizeAuthorizedAccounts(input.payload?.numberOfAuthorizedAccounts);
    const statusValue = await this.resolveTenantStatusValue(['provisioning', 'active', 'suspended', 'terminated']);
    const subscriptionYearsRaw = Number.parseInt(String(input.payload?.subscriptionPeriod ?? '1'), 10);
    const subscriptionYears = Number.isFinite(subscriptionYearsRaw) && subscriptionYearsRaw > 0 ? subscriptionYearsRaw : 1;
    const legacyDbOwnership = normalizedHostingType === 'self-hosted' ? 'client' : 'provider';
    const enabledModules = {
      projectManagementSystem: Boolean(input.payload?.coreServices?.projectManagementSystem),
      basicWorkflowManagementSystem: Boolean(input.payload?.coreServices?.basicWorkflowManagementSystem),
      documentManagementSystem: Boolean(input.payload?.additionalServices?.documentManagementSystem),
      equipmentManagementSystem: Boolean(input.payload?.additionalServices?.equipmentManagementSystem),
      sampleManagementSystem: Boolean(input.payload?.additionalServices?.sampleManagementSystem),
      testSuiteManagementSystem: Boolean(input.payload?.additionalServices?.testSuiteManagementSystem),
      customizeWorkflowManagementSystem: Boolean(input.payload?.additionalServices?.customizeWorkflowManagementSystem),
    };
    const safeCreatedBy = await this.resolveCentralUserIdFromActor({
      actorId: input.reviewerId ?? null,
      actorEmail: null,
      actorCompanyCode: input.companyCode,
    });

    const columns: string[] = [
      'company_code',
      'company_legal_name_en',
      'company_local_name',
      'business_account_number',
      'primary_domain_name',
      'country_region',
      'registered_address',
      'contact_person_name',
      'telephone_number',
      'registration_plan',
      'subscription_period',
      'number_of_authorized_accounts',
      'database_hosting_type',
      'preferred_language',
      'db_name',
      'status',
    ];
    const values: any[] = [
      input.companyCode,
      input.payload?.companyNameEn ?? 'Company',
      input.payload?.companyNameZh ?? input.payload?.companyNameEn ?? 'Company',
      input.payload?.businessAccountNumber ?? `BAN-${Date.now()}`,
      input.payload?.primaryDomainName ?? input.companyCode.toLowerCase(),
      input.payload?.countryRegion ?? 'US',
      input.payload?.registeredAddress ?? 'Address',
      input.payload?.contactPersonName ?? 'Contact',
      input.payload?.telephoneNumber ?? '+10000000000',
      normalizedPlan,
      String(input.payload?.subscriptionPeriod ?? '1'),
      normalizedAccounts,
      normalizedHostingType,
      input.payload?.preferredLanguage ?? 'en',
      input.dbInfo.dbName,
      statusValue,
    ];

    const optionalColumnValues: Array<{ column: string; value: any; cast?: string }> = [];
    if (await this.hasColumn('tenant_registry', 'contact_email')) {
      optionalColumnValues.push({ column: 'contact_email', value: input.payload?.contactEmail ?? null });
    }
    if (input.tenantSeq && (await this.hasColumn('tenant_registry', 'tenant_seq'))) {
      optionalColumnValues.push({ column: 'tenant_seq', value: input.tenantSeq });
    }
    if (await this.hasColumn('tenant_registry', 'contact_position')) {
      optionalColumnValues.push({ column: 'contact_position', value: input.payload?.contactPosition ?? null });
    }
    if (await this.hasColumn('tenant_registry', 'office_phone')) {
      optionalColumnValues.push({ column: 'office_phone', value: input.payload?.officePhone ?? null });
    }
    if (await this.hasColumn('tenant_registry', 'office_ext')) {
      optionalColumnValues.push({ column: 'office_ext', value: input.payload?.officeExt ?? null });
    }
    if (await this.hasColumn('tenant_registry', 'mobile_phone')) {
      optionalColumnValues.push({ column: 'mobile_phone', value: input.payload?.mobilePhone ?? null });
    }
    if (await this.hasColumn('tenant_registry', 'website')) {
      optionalColumnValues.push({ column: 'website', value: input.payload?.website ?? null });
    } else if (await this.hasColumn('tenant_registry', 'company_website')) {
      optionalColumnValues.push({ column: 'company_website', value: input.payload?.website ?? null });
    }
    if (await this.hasColumn('tenant_registry', 'company_legal_name')) {
      optionalColumnValues.push({ column: 'company_legal_name', value: input.payload?.companyNameEn ?? 'Company' });
    }
    if (await this.hasColumn('tenant_registry', 'primary_domain')) {
      optionalColumnValues.push({ column: 'primary_domain', value: input.payload?.primaryDomainName ?? input.companyCode.toLowerCase() });
    }
    if (await this.hasColumn('tenant_registry', 'contact_phone_number')) {
      optionalColumnValues.push({ column: 'contact_phone_number', value: input.payload?.telephoneNumber ?? '+10000000000' });
    }
    if (await this.hasColumn('tenant_registry', 'plan')) {
      optionalColumnValues.push({ column: 'plan', value: normalizedPlan, cast: 'tenant_plan_enum' });
    }
    if (await this.hasColumn('tenant_registry', 'max_accounts')) {
      optionalColumnValues.push({ column: 'max_accounts', value: normalizedAccounts });
    }
    if (await this.hasColumn('tenant_registry', 'subscription_years')) {
      optionalColumnValues.push({ column: 'subscription_years', value: subscriptionYears });
    }
    if (await this.hasColumn('tenant_registry', 'storage_quota_gb')) {
      optionalColumnValues.push({ column: 'storage_quota_gb', value: 100 });
    }
    if (await this.hasColumn('tenant_registry', 'enabled_modules')) {
      optionalColumnValues.push({ column: 'enabled_modules', value: JSON.stringify(enabledModules), cast: 'jsonb' });
    }
    if (await this.hasColumn('tenant_registry', 'features')) {
      optionalColumnValues.push({ column: 'features', value: JSON.stringify(enabledModules), cast: 'jsonb' });
    }
    if (await this.hasColumn('tenant_registry', 'db_architecture')) {
      optionalColumnValues.push({ column: 'db_architecture', value: 'standard', cast: 'db_architecture_enum' });
    }
    if (await this.hasColumn('tenant_registry', 'db_ownership')) {
      optionalColumnValues.push({ column: 'db_ownership', value: legacyDbOwnership, cast: 'db_ownership_enum' });
    }
    if (await this.hasColumn('tenant_registry', 'pg_version')) {
      optionalColumnValues.push({
        column: 'pg_version',
        value: input.payload?.databaseConnectionDetails?.pgVersion ?? null,
      });
    }
    if (await this.hasColumn('tenant_registry', 'provisioned_at')) {
      optionalColumnValues.push({ column: 'provisioned_at', value: new Date() });
    }
    if (await this.hasColumn('tenant_registry', 'core_services')) {
      optionalColumnValues.push({
        column: 'core_services',
        value: JSON.stringify(input.payload?.coreServices ?? {}),
        cast: 'jsonb',
      });
    }
    if (await this.hasColumn('tenant_registry', 'additional_services')) {
      optionalColumnValues.push({
        column: 'additional_services',
        value: JSON.stringify(input.payload?.additionalServices ?? {}),
        cast: 'jsonb',
      });
    }
    if (await this.hasColumn('tenant_registry', 'database_connection_details')) {
      optionalColumnValues.push({
        column: 'database_connection_details',
        value: input.payload?.databaseConnectionDetails
          ? JSON.stringify(input.payload.databaseConnectionDetails)
          : null,
        cast: 'jsonb',
      });
    }
    if (await this.hasColumn('tenant_registry', 'db_host')) {
      optionalColumnValues.push({ column: 'db_host', value: input.dbInfo.host });
    }
    if (await this.hasColumn('tenant_registry', 'db_user')) {
      optionalColumnValues.push({ column: 'db_user', value: input.dbInfo.user });
    }
    if (await this.hasColumn('tenant_registry', 'db_password')) {
      optionalColumnValues.push({ column: 'db_password', value: input.dbInfo.password });
    }
    if (safeCreatedBy && (await this.hasColumn('tenant_registry', 'created_by'))) {
      optionalColumnValues.push({ column: 'created_by', value: safeCreatedBy });
    }

    for (const item of optionalColumnValues) {
      columns.push(item.column);
      values.push(item.value);
    }

    const placeholderFor = (index: number, cast?: string) => `$${index + 1}${cast ? `::${cast}` : ''}`;
    const castsByColumn = new Map<string, string>([
      ['registration_plan', 'tenant_plan_enum'],
      ['status', 'tenant_status_enum'],
      ['core_services', 'jsonb'],
      ['additional_services', 'jsonb'],
      ['database_connection_details', 'jsonb'],
      ['plan', 'tenant_plan_enum'],
      ['enabled_modules', 'jsonb'],
      ['features', 'jsonb'],
      ['db_architecture', 'db_architecture_enum'],
      ['db_ownership', 'db_ownership_enum'],
    ]);

    const placeholders = columns.map((column, index) => placeholderFor(index, castsByColumn.get(column)));
    const sql = `
      INSERT INTO tenant_registry (
        ${columns.join(', ')}
      )
      VALUES (
        ${placeholders.join(', ')}
      )
      RETURNING id
    `;

    const rows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(sql, ...values);
    const id = rows?.[0]?.id;
    if (!id) {
      throw new InternalServerErrorException('Failed to create tenant registry record (enhanced schema mode)');
    }
    return id;
  }

  private async createTenantRegistryLegacy(
    normalized: any,
    dbInfo: { host: string; port: number; dbName: string; user: string; password: string },
  ) {
    const subscriptionYears = Number.parseInt(String(normalized.subscriptionPeriod ?? '1'), 10);
    const safeSubscriptionYears = Number.isFinite(subscriptionYears) && subscriptionYears > 0 ? subscriptionYears : 1;
    const dbOwnership = normalized.databaseHostingType === 'self-hosted' ? 'client' : 'provider';

    const enabledModules = {
      projectManagementSystem: Boolean(normalized.coreServices?.projectManagementSystem),
      basicWorkflowManagementSystem: Boolean(normalized.coreServices?.basicWorkflowManagementSystem),
      documentManagementSystem: Boolean(normalized.additionalServices?.documentManagementSystem),
      equipmentManagementSystem: Boolean(normalized.additionalServices?.equipmentManagementSystem),
      sampleManagementSystem: Boolean(normalized.additionalServices?.sampleManagementSystem),
      testSuiteManagementSystem: Boolean(normalized.additionalServices?.testSuiteManagementSystem),
      customizeWorkflowManagementSystem: Boolean(normalized.additionalServices?.customizeWorkflowManagementSystem),
    };
    const tenantStatusValue = await this.resolveTenantStatusValue(['provisioning', 'active', 'suspended', 'terminated']);
    const columns = [
      'company_code',
      'company_legal_name',
      'company_local_name',
      'primary_domain',
      'country_region',
      'business_account_number',
      'registered_address',
      'contact_person_name',
      'contact_position',
      'contact_phone_number',
      'contact_email',
      'company_website',
      'plan',
      'max_accounts',
      'subscription_years',
      'storage_quota_gb',
      'enabled_modules',
      'db_architecture',
      'db_ownership',
      'pg_version',
      'db_name',
      'db_host',
      'db_user',
      'db_password',
      'status',
      'created_by',
    ];
    const values: any[] = [
      normalized.companyCode,
      normalized.companyNameEn,
      normalized.companyNameZh,
      normalized.primaryDomainName,
      normalized.countryRegion,
      normalized.businessAccountNumber,
      normalized.registeredAddress,
      normalized.contactPersonName,
      normalized.contactPosition,
      normalized.telephoneNumber,
      normalized.contactEmail,
      normalized.website,
      normalized.registrationPlan,
      normalized.numberOfAuthorizedAccounts,
      safeSubscriptionYears,
      normalized.storageQuota,
      JSON.stringify(enabledModules),
      normalized.dbArchitecture,
      dbOwnership,
      normalized.databaseConnectionDetails?.pgVersion ?? null,
      dbInfo.dbName,
      dbInfo.host,
      dbInfo.user,
      dbInfo.password,
      tenantStatusValue,
      normalized.createdBy,
    ];

    if (normalized.tenantSeq && (await this.hasColumn('tenant_registry', 'tenant_seq'))) {
      columns.splice(1, 0, 'tenant_seq');
      values.splice(1, 0, normalized.tenantSeq);
    }
    if (await this.hasColumn('tenant_registry', 'office_phone')) {
      columns.push('office_phone');
      values.push(normalized.officePhone ?? null);
    }
    if (await this.hasColumn('tenant_registry', 'office_ext')) {
      columns.push('office_ext');
      values.push(normalized.officeExt ?? null);
    }
    if (await this.hasColumn('tenant_registry', 'mobile_phone')) {
      columns.push('mobile_phone');
      values.push(normalized.mobilePhone ?? null);
    }

    const castsByColumn = new Map<string, string>([
      ['plan', 'tenant_plan_enum'],
      ['enabled_modules', 'jsonb'],
      ['db_architecture', 'db_architecture_enum'],
      ['db_ownership', 'db_ownership_enum'],
      ['status', 'tenant_status_enum'],
    ]);
    const placeholders = columns.map((column, index) => `$${index + 1}${castsByColumn.get(column) ? `::${castsByColumn.get(column)}` : ''}`);

    const rows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(
      `
        INSERT INTO tenant_registry (
          ${columns.join(', ')}
        )
        VALUES (
          ${placeholders.join(', ')}
        )
        RETURNING id
      `,
      ...values,
    );

    const id = rows?.[0]?.id;
    if (!id) {
      throw new InternalServerErrorException('Failed to create tenant registry record (legacy schema mode)');
    }

    return {
      id,
      companyCode: normalized.companyCode,
      registrationPlan: normalized.registrationPlan,
      status: tenantStatusValue,
      dbName: dbInfo.dbName,
      dbHost: dbInfo.host,
      dbUser: dbInfo.user,
      dbPassword: dbInfo.password,
      createdBy: normalized.createdBy ?? null,
    };
  }

  private mapLicenseType(plan: 'starter' | 'professional' | 'enterprise'): string {
    if (plan === 'enterprise') return 'Enterprise';
    if (plan === 'professional') return 'Professional';
    return 'Starter';
  }

  private computeExpiryDate(subscriptionPeriod: string): Date {
    const years = Number.parseInt(subscriptionPeriod, 10);
    const safeYears = Number.isFinite(years) && years > 0 ? years : 1;
    const expiresAt = new Date();
    expiresAt.setFullYear(expiresAt.getFullYear() + safeYears);
    return expiresAt;
  }

  private async createRegistrationRequest(normalized: any, tenantId: string | null) {
    const tableName = 'tenant_user_approval_request';
    const tenantIdColumn = await this.resolveColumnName(tableName, ['tenant_id', 'tenantId']);
    const tenantUserIdColumn = await this.resolveColumnName(tableName, ['tenant_user_id', 'tenantUserId']);
    const requestedByColumn = await this.resolveColumnName(tableName, ['requested_by', 'requestedBy']);

    if (!tenantIdColumn || !tenantUserIdColumn || !requestedByColumn) {
      throw new InternalServerErrorException(
        'Unsupported tenant_user_approval_request schema: missing required columns for registration request',
      );
    }

    let tenantIdRequired = !(await this.isColumnNullable(tableName, tenantIdColumn));
    let requestedByRequired = !(await this.isColumnNullable(tableName, requestedByColumn));
    const requestedBy = await this.resolveRequestedByUserId(normalized.createdBy);

    if (tenantIdRequired && !tenantId) {
      const tenantColumnRelaxed = await this.ensureColumnNullableForPendingFlow(tableName, tenantIdColumn);
      tenantIdRequired = !tenantColumnRelaxed;
    }

    if (tenantIdRequired && !tenantId) {
      throw new BadRequestException(
        `Registration request cannot be created because ${tableName}.${tenantIdColumn} is required. ` +
          'Automatic compatibility migration failed. Run scripts/migrations/002-allow-pending-registration-without-tenant.sql.',
      );
    }

    if (requestedByRequired && !requestedBy) {
      const requestedByColumnRelaxed = await this.ensureColumnNullableForPendingFlow(tableName, requestedByColumn);
      requestedByRequired = !requestedByColumnRelaxed;
    }

    if (requestedByRequired && !requestedBy) {
      throw new BadRequestException(
        `Registration request cannot be created because ${tableName}.${requestedByColumn} is required and no central user is available. ` +
          'Run scripts/migrations/002-allow-pending-registration-without-tenant.sql.',
      );
    }

    const tenantUserId = `registration-${normalized.companyCode.toLowerCase()}-${Date.now()}`;
    const requestPayload = this.buildRegistrationRequestPayload(normalized);

    let rows: Array<{ id: string }>;
    if (
      tenantIdColumn === 'tenant_id' &&
      tenantUserIdColumn === 'tenant_user_id' &&
      requestedByColumn === 'requested_by'
    ) {
      rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
        INSERT INTO tenant_user_approval_request (
          tenant_id,
          company_code,
          tenant_user_id,
          requested_by,
          payload,
          status
        )
        VALUES (
          ${tenantId},
          ${normalized.companyCode},
          ${tenantUserId},
          ${requestedBy},
          ${JSON.stringify(requestPayload)}::jsonb,
          'pending'::tenant_user_approval_status_enum
        )
        RETURNING id
      `;
    } else if (
      tenantIdColumn === 'tenantId' &&
      tenantUserIdColumn === 'tenantUserId' &&
      requestedByColumn === 'requestedBy'
    ) {
      rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
        INSERT INTO tenant_user_approval_request (
          "tenantId",
          company_code,
          "tenantUserId",
          "requestedBy",
          payload,
          status
        )
        VALUES (
          ${tenantId},
          ${normalized.companyCode},
          ${tenantUserId},
          ${requestedBy},
          ${JSON.stringify(requestPayload)}::jsonb,
          'pending'::tenant_user_approval_status_enum
        )
        RETURNING id
      `;
    } else {
      throw new InternalServerErrorException(
        'Unsupported tenant_user_approval_request schema variant for registration request insert',
      );
    }

    const id = rows?.[0]?.id;
    if (!id) {
      throw new InternalServerErrorException('Failed to create tenant registration approval request');
    }

    return {
      id,
      tenantId,
      companyCode: normalized.companyCode,
      tenantUserId,
      requestedBy: requestedBy ?? null,
      status: 'pending',
      payload: requestPayload,
    };
  }

  private buildRegistrationRequestPayload(normalized: any) {
    return {
      registrationType: 'tenant_onboarding',
      companyCode: normalized.companyCode,
      companyNameEn: normalized.companyNameEn,
      companyNameZh: normalized.companyNameZh,
      businessAccountNumber: normalized.businessAccountNumber,
      primaryDomainName: normalized.primaryDomainName,
      countryRegion: normalized.countryRegion,
      registeredAddress: normalized.registeredAddress,
      contactPersonName: normalized.contactPersonName,
      contactPosition: normalized.contactPosition,
      telephoneNumber: normalized.telephoneNumber,
      officePhone: normalized.officePhone,
      officeExt: normalized.officeExt,
      mobilePhone: normalized.mobilePhone,
      contactEmail: normalized.contactEmail,
      website: normalized.website,
      registrationPlan: normalized.registrationPlan,
      subscriptionPeriod: normalized.subscriptionPeriod,
      numberOfAuthorizedAccounts: normalized.numberOfAuthorizedAccounts,
      coreServices: normalized.coreServices,
      additionalServices: normalized.additionalServices,
      databaseHostingType: normalized.databaseHostingType,
      tenantSeq: normalized.tenantSeq ?? normalized.databaseConnectionDetails?.tenantSeq ?? null,
      databaseConnectionDetails: normalized.databaseConnectionDetails,
      preferredLanguage: normalized.preferredLanguage,
      requestedAt: new Date().toISOString(),
    };
  }

  private async findPendingRegistrationRequestByCompanyCode(
    companyCode: string,
  ): Promise<{ id: string; payload: Record<string, any> | null } | null> {
    const rows = await this.prisma.$queryRaw<Array<{ id: string; payload: any }>>`
      SELECT
        t.id,
        t.payload
      FROM tenant_user_approval_request t
      WHERE
        UPPER(COALESCE(to_jsonb(t)->>'company_code', to_jsonb(t)->>'companyCode', '')) = UPPER(${companyCode})
        AND LOWER(COALESCE(to_jsonb(t)->>'status', 'pending')) = 'pending'
        AND COALESCE(to_jsonb(t)->'payload'->>'registrationType', 'tenant_onboarding') = 'tenant_onboarding'
      ORDER BY COALESCE(
        (to_jsonb(t)->>'created_at')::timestamptz,
        (to_jsonb(t)->>'createdAt')::timestamptz
      ) DESC NULLS LAST
      LIMIT 1
    `;
    const row = rows?.[0];
    if (!row?.id) return null;

    return {
      id: row.id,
      payload:
        row.payload == null
          ? null
          : typeof row.payload === 'string'
            ? JSON.parse(row.payload)
            : row.payload,
    };
  }

  private async updateRegistrationRequestPayload(
    requestId: string,
    payload: Record<string, any>,
  ): Promise<{ id: string }> {
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      UPDATE tenant_user_approval_request
      SET payload = ${JSON.stringify(payload)}::jsonb
      WHERE id = ${requestId}
      RETURNING id
    `;

    const id = rows?.[0]?.id;
    if (!id) {
      throw new InternalServerErrorException(`Failed to update tenant registration request: ${requestId}`);
    }

    return { id };
  }

  private async softDeleteDuplicateTenantLicenses(tenantId: string, keepLicenseId: string): Promise<void> {
    const tenantIdColumn = await this.resolveColumnName('tenant_license', ['tenant_id', 'tenantId']);
    if (!tenantIdColumn) return;

    const tenantColumnSql = tenantIdColumn === 'tenant_id' ? 'tenant_id' : `"tenantId"`;
    const affected = await this.prisma.$executeRawUnsafe(
      `
        UPDATE tenant_license
        SET
          status = 'revoked'::tenant_license_status_enum,
          is_deleted = true,
          deleted_at = NOW(),
          updated_at = NOW()
        WHERE ${tenantColumnSql} = $1
          AND id <> $2
          AND COALESCE(is_deleted, false) = false
      `,
      tenantId,
      keepLicenseId,
    );

    if (affected > 0) {
      this.logger.warn(
        `[LICENSE DEDUPE] Soft-deleted ${affected} duplicate tenant_license row(s) for tenant ${tenantId}; kept ${keepLicenseId}`,
      );
    }
  }

  private async createTenantLicense(tenantId: string | null, normalized: any) {
    if (!tenantId) {
      // Prevent orphan tenant_license rows. The approval request is the pending source of truth.
      this.logger.log('ℹ️ Skipped tenant_license write because tenantId is not available yet');
      return null;
    }

    const issuedAt = new Date();
    const expiresAt = this.computeExpiryDate(normalized.subscriptionPeriod);
    const modules = {
      core: normalized.coreServices,
      additional: normalized.additionalServices,
    };
    const tenantIdColumn = await this.resolveColumnName('tenant_license', ['tenant_id', 'tenantId']);
    if (!tenantIdColumn) {
      throw new InternalServerErrorException('Unsupported tenant_license schema: tenant id column not found');
    }
    const tenantColumnSql = tenantIdColumn === 'tenant_id' ? 'tenant_id' : `"tenantId"`;

    const hasEnhancedLicenseSchema =
      (await this.hasColumn('tenant_license', 'license_type')) &&
      (await this.hasColumn('tenant_license', 'quota_limit'));

    const licenseType = this.mapLicenseType(normalized.registrationPlan);

    if (hasEnhancedLicenseSchema) {
      let rows = await this.prisma.$queryRawUnsafe<Array<{ id: string; quotaUsed: number }>>(
        `
          WITH target AS (
            SELECT id
            FROM tenant_license
            WHERE ${tenantColumnSql} = $1
              AND COALESCE(is_deleted, false) = false
            ORDER BY COALESCE(updated_at, created_at, issued_at) DESC NULLS LAST
            LIMIT 1
          )
          UPDATE tenant_license l
          SET
            license_type = $2,
            quota_limit = $3,
            modules = $4::jsonb,
            issued_at = $5,
            expires_at = $6,
            status = 'active'::tenant_license_status_enum,
            updated_by = $7,
            updated_at = NOW(),
            is_deleted = false,
            deleted_at = NULL,
            deleted_by = NULL
          FROM target
          WHERE l.id = target.id
          RETURNING l.id, COALESCE(l.quota_used, 0) AS "quotaUsed"
        `,
        tenantId,
        licenseType,
        normalized.numberOfAuthorizedAccounts,
        JSON.stringify(modules),
        issuedAt,
        expiresAt,
        normalized.createdBy ?? null,
      );

      if (!rows?.length) {
        rows = await this.prisma.$queryRawUnsafe<Array<{ id: string; quotaUsed: number }>>(
          `
            INSERT INTO tenant_license (
              ${tenantColumnSql},
              license_type,
              quota_limit,
              quota_used,
              modules,
              issued_at,
              expires_at,
              status,
              created_by,
              updated_by
            )
            VALUES (
              $1,
              $2,
              $3,
              0,
              $4::jsonb,
              $5,
              $6,
              'active'::tenant_license_status_enum,
              $7,
              $7
            )
            RETURNING id, COALESCE(quota_used, 0) AS "quotaUsed"
          `,
          tenantId,
          licenseType,
          normalized.numberOfAuthorizedAccounts,
          JSON.stringify(modules),
          issuedAt,
          expiresAt,
          normalized.createdBy ?? null,
        );
      }

      const id = rows?.[0]?.id;
      if (!id) {
        throw new InternalServerErrorException('Failed to create tenant license record');
      }
      await this.softDeleteDuplicateTenantLicenses(tenantId, id);

      return {
        id,
        tenantId,
        licenseType,
        quotaLimit: normalized.numberOfAuthorizedAccounts,
        quotaUsed: rows[0]?.quotaUsed ?? 0,
        modules,
        issuedAt,
        expiresAt,
        status: 'active',
        createdBy: normalized.createdBy ?? null,
      };
    }

    // Legacy tenant_license schema compatibility path
    let rows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(
      `
        WITH target AS (
          SELECT id
          FROM tenant_license
          WHERE ${tenantColumnSql} = $1
            AND COALESCE(is_deleted, false) = false
          ORDER BY COALESCE(updated_at, created_at, issued_at) DESC NULLS LAST
          LIMIT 1
        )
        UPDATE tenant_license l
        SET
          max_users = $2,
          modules = $3::jsonb,
          issued_at = $4,
          expires_at = $5,
          status = 'active'::tenant_license_status_enum,
          updated_by = $6,
          updated_at = NOW(),
          is_deleted = false,
          deleted_at = NULL,
          deleted_by = NULL
        FROM target
        WHERE l.id = target.id
        RETURNING l.id
      `,
      tenantId,
      normalized.numberOfAuthorizedAccounts,
      JSON.stringify(modules),
      issuedAt,
      expiresAt,
      normalized.createdBy ?? null,
    );

    if (!rows?.length) {
      rows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(
        `
          INSERT INTO tenant_license (
            ${tenantColumnSql},
            max_users,
            modules,
            issued_at,
            expires_at,
            status,
            created_by,
            updated_by
          )
          VALUES (
            $1,
            $2,
            $3::jsonb,
            $4,
            $5,
            'active'::tenant_license_status_enum,
            $6,
            $6
          )
          RETURNING id
        `,
        tenantId,
        normalized.numberOfAuthorizedAccounts,
        JSON.stringify(modules),
        issuedAt,
        expiresAt,
        normalized.createdBy ?? null,
      );
    }

    const id = rows?.[0]?.id;
    if (!id) {
      throw new InternalServerErrorException('Failed to create tenant license record (legacy schema mode)');
    }
    await this.softDeleteDuplicateTenantLicenses(tenantId, id);

    return {
      id,
      tenantId,
      licenseType,
      quotaLimit: normalized.numberOfAuthorizedAccounts,
      quotaUsed: 0,
      modules,
      issuedAt,
      expiresAt,
      status: 'active',
      createdBy: normalized.createdBy ?? null,
    };
  }

  private normalizeTenantRegistryJsonValue(value: any): any {
    if (value == null) return null;
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  }

  private mapTenantRegistryRow(raw: any) {
    const companyCode = String(raw.company_code ?? raw.companyCode ?? '')
      .trim()
      .toUpperCase();

    return {
      id: raw.id,
      companyCode: companyCode || null,
      companyLegalNameEn:
        raw.company_legal_name_en ??
        raw.companyLegalNameEn ??
        raw.company_legal_name ??
        raw.companyLegalName ??
        null,
      companyLocalName: raw.company_local_name ?? raw.companyLocalName ?? null,
      countryRegion: raw.country_region ?? raw.countryRegion ?? null,
      businessAccountNumber: raw.business_account_number ?? raw.businessAccountNumber ?? null,
      primaryDomainName:
        raw.primary_domain_name ?? raw.primaryDomainName ?? raw.primary_domain ?? raw.primaryDomain ?? null,
      registeredAddress: raw.registered_address ?? raw.registeredAddress ?? null,
      contactPersonName: raw.contact_person_name ?? raw.contactPersonName ?? null,
      contactPosition: raw.contact_position ?? raw.contactPosition ?? null,
      telephoneNumber:
        raw.telephone_number ?? raw.telephoneNumber ?? raw.contact_phone_number ?? raw.contactPhoneNumber ?? null,
      officePhone: raw.office_phone ?? raw.officePhone ?? null,
      officeExt: raw.office_ext ?? raw.officeExt ?? null,
      mobilePhone: raw.mobile_phone ?? raw.mobilePhone ?? null,
      contactEmail: raw.contact_email ?? raw.contactEmail ?? null,
      website: raw.website ?? raw.company_website ?? raw.companyWebsite ?? null,
      registrationPlan: raw.registration_plan ?? raw.registrationPlan ?? raw.plan ?? null,
      subscriptionPeriod:
        raw.subscription_period ?? raw.subscriptionPeriod ?? raw.subscription_years ?? raw.subscriptionYears ?? null,
      numberOfAuthorizedAccounts:
        raw.number_of_authorized_accounts ??
        raw.numberOfAuthorizedAccounts ??
        raw.max_accounts ??
        raw.maxAccounts ??
        null,
      coreServices: this.normalizeTenantRegistryJsonValue(
        raw.core_services ?? raw.coreServices ?? raw.enabled_modules ?? raw.features,
      ),
      additionalServices: this.normalizeTenantRegistryJsonValue(
        raw.additional_services ?? raw.additionalServices,
      ),
      databaseHostingType:
        raw.database_hosting_type ?? raw.databaseHostingType ?? raw.db_ownership ?? raw.dbOwnership ?? null,
      tenantSeq: raw.tenant_seq ?? raw.tenantSeq ?? null,
      databaseConnectionDetails: this.normalizeTenantRegistryJsonValue(
        raw.database_connection_details ?? raw.databaseConnectionDetails,
      ),
      preferredLanguage: raw.preferred_language ?? raw.preferredLanguage ?? null,
      dbName: raw.db_name ?? raw.dbName ?? null,
      dbHost: raw.db_host ?? raw.dbHost ?? null,
      dbPort: this.normalizePort(raw.db_port ?? raw.dbPort ?? null),
      dbUser: raw.db_user ?? raw.dbUser ?? null,
      dbPassword: raw.db_password ?? raw.dbPassword ?? null,
      status: raw.status ?? null,
      provisionedAt: raw.provisioned_at ?? raw.provisionedAt ?? null,
      createdAt: raw.created_at ?? raw.createdAt ?? null,
      createdBy: raw.created_by ?? raw.createdBy ?? null,
      updatedAt: raw.updated_at ?? raw.updatedAt ?? null,
    };
  }

  private async getTenantRegistryRowById(tenantId: string) {
    const rows = await this.prisma.$queryRaw<Array<{ row: any }>>`
      SELECT to_jsonb(t) AS row
      FROM tenant_registry t
      WHERE t.id = ${tenantId}
        AND (
          (to_jsonb(t)->>'is_deleted' IS NULL OR (to_jsonb(t)->>'is_deleted')::boolean = false)
          AND (to_jsonb(t)->>'isDeleted' IS NULL OR (to_jsonb(t)->>'isDeleted')::boolean = false)
        )
      LIMIT 1
    `;

    const row = rows?.[0]?.row ?? null;
    return row ? this.mapTenantRegistryRow(row) : null;
  }

  private async findTenantAdminCentralUser(input: {
    tenantId: string;
    companyCode?: string | null;
    loginlessOnly?: boolean;
  }): Promise<{ id: string } | null> {
    const hasTenantId = await this.hasColumn('central_user', 'tenant_id');
    if (!hasTenantId) return null;

    const hasCompanyCode = await this.hasColumn('central_user', 'company_code');
    const hasLoginId = await this.hasColumn('central_user', 'login_id');
    const normalizedCompanyCode = String(input.companyCode ?? '').trim().toUpperCase();

    const values: any[] = [input.tenantId];
    const companyFilter =
      hasCompanyCode && normalizedCompanyCode
        ? `AND UPPER(company_code) = UPPER($${values.push(normalizedCompanyCode)})`
        : '';
    const loginFilter = hasLoginId && input.loginlessOnly ? `AND login_id IS NULL` : '';

    const rows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(
      `
        SELECT id
        FROM central_user
        WHERE tenant_id = $1
          ${companyFilter}
          ${loginFilter}
          AND COALESCE(is_deleted, false) = false
        ORDER BY created_at DESC
        LIMIT 1
      `,
      ...values,
    );

    const id = rows?.[0]?.id ?? null;
    return id ? { id } : null;
  }

  async updateTenantRegistryRecord(
    tenantId: string,
    input: {
      companyLegalNameEn?: string;
      companyLocalName?: string;
      primaryDomainName?: string;
      contactPersonName?: string;
      contactPosition?: string | null;
      telephoneNumber?: string;
      officePhone?: string | null;
      officeExt?: string | null;
      mobilePhone?: string | null;
      contactEmail?: string;
      website?: string | null;
      registrationPlan?: string;
      subscriptionPeriod?: string;
      numberOfAuthorizedAccounts?: number;
      preferredLanguage?: string;
    },
    updatedBy: string | null,
  ) {
    const existing = await this.getTenantRegistryRowById(tenantId);
    if (!existing) {
      throw new NotFoundException(`Tenant registry not found: ${tenantId}`);
    }

    const registryCentralUser = await this.findTenantAdminCentralUser({
      tenantId,
      companyCode: existing.companyCode,
    });
    const pendingCentralUser = await this.findTenantAdminCentralUser({
      tenantId,
      companyCode: existing.companyCode,
      loginlessOnly: true,
    });

    const normalizedPatch = {
      companyLegalNameEn:
        input.companyLegalNameEn !== undefined ? String(input.companyLegalNameEn ?? '').trim() : undefined,
      companyLocalName:
        input.companyLocalName !== undefined ? String(input.companyLocalName ?? '').trim() : undefined,
      primaryDomainName:
        input.primaryDomainName !== undefined ? String(input.primaryDomainName ?? '').trim() : undefined,
      contactPersonName:
        input.contactPersonName !== undefined ? String(input.contactPersonName ?? '').trim() : undefined,
      contactPosition:
        input.contactPosition !== undefined
          ? (() => {
              const value = String(input.contactPosition ?? '').trim();
              return value || null;
            })()
          : undefined,
      telephoneNumber:
        input.telephoneNumber !== undefined ? String(input.telephoneNumber ?? '').trim() : undefined,
      officePhone:
        input.officePhone !== undefined
          ? (() => {
              const value = String(input.officePhone ?? '').trim();
              return value || null;
            })()
          : undefined,
      officeExt:
        input.officeExt !== undefined
          ? (() => {
              const value = String(input.officeExt ?? '').trim();
              return value || null;
            })()
          : undefined,
      mobilePhone:
        input.mobilePhone !== undefined
          ? (() => {
              const value = String(input.mobilePhone ?? '').trim();
              return value || null;
            })()
          : undefined,
      contactEmail:
        input.contactEmail !== undefined ? String(input.contactEmail ?? '').trim().toLowerCase() : undefined,
      website:
        input.website !== undefined
          ? (() => {
              const value = String(input.website ?? '').trim();
              return value || null;
            })()
          : undefined,
      registrationPlan:
        input.registrationPlan !== undefined ? this.normalizePlan(input.registrationPlan) : undefined,
      subscriptionPeriod:
        input.subscriptionPeriod !== undefined ? String(input.subscriptionPeriod ?? '').trim() : undefined,
      numberOfAuthorizedAccounts:
        input.numberOfAuthorizedAccounts !== undefined
          ? this.normalizeAuthorizedAccounts(input.numberOfAuthorizedAccounts)
          : undefined,
      preferredLanguage:
        input.preferredLanguage !== undefined ? String(input.preferredLanguage ?? '').trim() : undefined,
    };

    const ensureNonEmpty = (value: string | undefined, field: string) => {
      if (value !== undefined && !value) {
        throw new BadRequestException(`${field} cannot be empty`);
      }
    };

    ensureNonEmpty(normalizedPatch.companyLegalNameEn, 'companyLegalNameEn');
    ensureNonEmpty(normalizedPatch.companyLocalName, 'companyLocalName');
    ensureNonEmpty(normalizedPatch.primaryDomainName, 'primaryDomainName');
    ensureNonEmpty(normalizedPatch.contactPersonName, 'contactPersonName');
    ensureNonEmpty(normalizedPatch.telephoneNumber, 'telephoneNumber');
    ensureNonEmpty(normalizedPatch.subscriptionPeriod, 'subscriptionPeriod');
    ensureNonEmpty(normalizedPatch.preferredLanguage, 'preferredLanguage');
    if (normalizedPatch.contactEmail !== undefined && !normalizedPatch.contactEmail) {
      throw new BadRequestException('contactEmail cannot be empty');
    }

    const normalizedExistingContactEmail = String(existing.contactEmail ?? '').trim().toLowerCase();

    if (
      normalizedPatch.contactEmail &&
      normalizedPatch.contactEmail !== normalizedExistingContactEmail
    ) {
      const emailValidation = await this.validation.validateEmail({
        email: normalizedPatch.contactEmail,
        companyCode: existing.companyCode ?? undefined,
        excludeUserId: registryCentralUser?.id ?? undefined,
      });
      if (!emailValidation.isValid) {
        throw new BadRequestException(emailValidation.message);
      }
      normalizedPatch.contactEmail = String(emailValidation.value ?? normalizedPatch.contactEmail)
        .trim()
        .toLowerCase();
    }

    const normalizedExistingTelephoneNumber = PhoneValidator.sanitize(
      String(existing.telephoneNumber ?? '').trim(),
    );

    if (
      normalizedPatch.telephoneNumber &&
      PhoneValidator.sanitize(normalizedPatch.telephoneNumber) !== normalizedExistingTelephoneNumber
    ) {
      const phoneValidation = await this.validation.validatePhone({
        phoneNumber: normalizedPatch.telephoneNumber,
        excludeUserId: registryCentralUser?.id ?? undefined,
      });
      if (!phoneValidation.isValid) {
        throw new BadRequestException(phoneValidation.message);
      }
      normalizedPatch.telephoneNumber = String(phoneValidation.value ?? normalizedPatch.telephoneNumber).trim();
    }

    const values: any[] = [];
    const setFragments: string[] = [];
    const addSet = (column: string, value: any, cast?: string) => {
      values.push(value);
      setFragments.push(`${column} = $${values.length}${cast ? `::${cast}` : ''}`);
    };

    const addIfDefined = async (candidates: string[], value: any, castFromColumn = false) => {
      if (value === undefined) return;
      const column = await this.resolveColumnName('tenant_registry', candidates);
      if (!column) return;
      let cast: string | undefined;
      if (castFromColumn) {
        const udtName = await this.getColumnUdtName('tenant_registry', column);
        if (udtName && !['text', 'varchar', 'bpchar', 'int4', 'int8', 'numeric'].includes(udtName)) {
          cast = udtName;
        }
      }
      addSet(column, value, cast);
    };

    await addIfDefined(['company_legal_name_en', 'company_legal_name'], normalizedPatch.companyLegalNameEn);
    await addIfDefined(['company_local_name'], normalizedPatch.companyLocalName);
    await addIfDefined(['primary_domain_name', 'primary_domain'], normalizedPatch.primaryDomainName);
    await addIfDefined(['contact_person_name'], normalizedPatch.contactPersonName);
    await addIfDefined(['contact_position'], normalizedPatch.contactPosition);
    await addIfDefined(['telephone_number', 'contact_phone_number'], normalizedPatch.telephoneNumber);
    await addIfDefined(['office_phone'], normalizedPatch.officePhone);
    await addIfDefined(['office_ext'], normalizedPatch.officeExt);
    await addIfDefined(['mobile_phone'], normalizedPatch.mobilePhone);
    await addIfDefined(['contact_email'], normalizedPatch.contactEmail);
    await addIfDefined(['website', 'company_website'], normalizedPatch.website);
    await addIfDefined(['registration_plan', 'plan'], normalizedPatch.registrationPlan, true);
    await addIfDefined(['subscription_period', 'subscription_years'], normalizedPatch.subscriptionPeriod);
    await addIfDefined(
      ['number_of_authorized_accounts', 'max_accounts'],
      normalizedPatch.numberOfAuthorizedAccounts,
    );
    await addIfDefined(['preferred_language'], normalizedPatch.preferredLanguage);
    await addIfDefined(['updated_by'], updatedBy ?? null);
    await addIfDefined(['updated_at'], new Date());

    if (setFragments.length === 0) {
      throw new BadRequestException('No editable tenant registry fields were provided');
    }

    values.push(tenantId);
    const updatedRows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(
      `
        UPDATE tenant_registry
        SET ${setFragments.join(', ')}
        WHERE id = $${values.length}
        RETURNING id
      `,
      ...values,
    );

    if (!updatedRows?.[0]?.id) {
      throw new InternalServerErrorException(`Failed to update tenant registry: ${tenantId}`);
    }

    const pendingRequest = existing.companyCode
      ? await this.findPendingRegistrationRequestByCompanyCode(existing.companyCode)
      : null;
    if (pendingRequest?.id) {
      const nextPayload = { ...(pendingRequest.payload ?? {}) } as Record<string, any>;
      if (normalizedPatch.companyLegalNameEn !== undefined) nextPayload.companyNameEn = normalizedPatch.companyLegalNameEn;
      if (normalizedPatch.companyLocalName !== undefined) nextPayload.companyNameZh = normalizedPatch.companyLocalName;
      if (normalizedPatch.primaryDomainName !== undefined) nextPayload.primaryDomainName = normalizedPatch.primaryDomainName;
      if (normalizedPatch.contactPersonName !== undefined) nextPayload.contactPersonName = normalizedPatch.contactPersonName;
      if (normalizedPatch.contactPosition !== undefined) nextPayload.contactPosition = normalizedPatch.contactPosition;
      if (normalizedPatch.telephoneNumber !== undefined) nextPayload.telephoneNumber = normalizedPatch.telephoneNumber;
      if (normalizedPatch.officePhone !== undefined) nextPayload.officePhone = normalizedPatch.officePhone;
      if (normalizedPatch.officeExt !== undefined) nextPayload.officeExt = normalizedPatch.officeExt;
      if (normalizedPatch.mobilePhone !== undefined) nextPayload.mobilePhone = normalizedPatch.mobilePhone;
      if (normalizedPatch.contactEmail !== undefined) nextPayload.contactEmail = normalizedPatch.contactEmail;
      if (normalizedPatch.website !== undefined) nextPayload.website = normalizedPatch.website;
      if (normalizedPatch.registrationPlan !== undefined) nextPayload.registrationPlan = normalizedPatch.registrationPlan;
      if (normalizedPatch.subscriptionPeriod !== undefined) nextPayload.subscriptionPeriod = normalizedPatch.subscriptionPeriod;
      if (normalizedPatch.numberOfAuthorizedAccounts !== undefined) {
        nextPayload.numberOfAuthorizedAccounts = normalizedPatch.numberOfAuthorizedAccounts;
      }
      if (normalizedPatch.preferredLanguage !== undefined) nextPayload.preferredLanguage = normalizedPatch.preferredLanguage;
      await this.updateRegistrationRequestPayload(pendingRequest.id, nextPayload);
    }

    if (pendingCentralUser?.id) {
      const centralUserData: {
        email?: string;
        username?: string;
        displayName?: string;
        fullName?: string;
        phoneNumber?: string;
        updatedBy?: string;
        updatedAt: Date;
      } = {
        updatedBy: updatedBy ?? undefined,
        updatedAt: new Date(),
      };

      if (normalizedPatch.contactEmail !== undefined) {
        centralUserData.email = normalizedPatch.contactEmail;
        if (normalizedPatch.contactEmail !== existing.contactEmail) {
          centralUserData.username = await this.generateUniqueUsername(
            normalizedPatch.contactEmail,
            existing.companyCode ?? 'TENANT',
            50,
          );
        }
      }
      if (normalizedPatch.contactPersonName !== undefined) {
        centralUserData.displayName = normalizedPatch.contactPersonName;
        centralUserData.fullName = normalizedPatch.contactPersonName;
      }
      if (normalizedPatch.telephoneNumber !== undefined) {
        centralUserData.phoneNumber = normalizedPatch.telephoneNumber;
      }

      await this.prisma.centralUser.update({
        where: { id: pendingCentralUser.id },
        data: centralUserData,
      });
    }

    const tenant = await this.getTenantRegistryRowById(tenantId);
    if (!tenant) {
      throw new InternalServerErrorException(`Tenant registry disappeared after update: ${tenantId}`);
    }

    return {
      success: true,
      tenant,
      message: 'Tenant registry updated successfully',
    };
  }

  async listTenants(filters?: { status?: string; companyCode?: string; limit?: number }) {
    const safeStatus = (filters?.status ?? '').trim().toLowerCase() || null;
    const safeCompanyCode = (filters?.companyCode ?? '').trim().toUpperCase() || null;
    const parsedLimit = Number.parseInt(String(filters?.limit ?? 100), 10);
    const safeLimit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 500) : 100;

    const rows = await this.prisma.$queryRaw<Array<{ row: any }>>`
      SELECT to_jsonb(t) AS row
      FROM tenant_registry t
      WHERE
        (${safeStatus}::text IS NULL OR LOWER(COALESCE(to_jsonb(t)->>'status', '')) = ${safeStatus})
        AND (
          ${safeCompanyCode}::text IS NULL
          OR UPPER(COALESCE(to_jsonb(t)->>'company_code', to_jsonb(t)->>'companyCode', '')) = ${safeCompanyCode}
        )
        AND (
          (to_jsonb(t)->>'is_deleted' IS NULL OR (to_jsonb(t)->>'is_deleted')::boolean = false)
          AND (to_jsonb(t)->>'isDeleted' IS NULL OR (to_jsonb(t)->>'isDeleted')::boolean = false)
        )
      ORDER BY COALESCE(
        (to_jsonb(t)->>'created_at')::timestamptz,
        (to_jsonb(t)->>'createdAt')::timestamptz,
        (to_jsonb(t)->>'provisioned_at')::timestamptz,
        (to_jsonb(t)->>'provisionedAt')::timestamptz
      ) DESC NULLS LAST
      LIMIT ${safeLimit}
    `;

    const tenants = rows.map((r) => this.mapTenantRegistryRow(r.row ?? {}));

    return {
      success: true,
      count: tenants.length,
      tenants,
    };
  }

  async listApprovalRequests(filters?: { status?: string; companyCode?: string; limit?: number }) {
    const safeStatus = (filters?.status ?? '').trim().toLowerCase() || null;
    const safeCompanyCode = (filters?.companyCode ?? '').trim().toUpperCase() || null;
    const parsedLimit = Number.parseInt(String(filters?.limit ?? 50), 10);
    const safeLimit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;

    const rows = await this.prisma.$queryRaw<Array<{ row: any }>>`
      SELECT to_jsonb(t) AS row
      FROM tenant_user_approval_request t
      WHERE
        (${safeStatus}::text IS NULL OR t.status::text = ${safeStatus})
        AND (${safeCompanyCode}::text IS NULL OR UPPER(t.company_code) = ${safeCompanyCode})
        AND COALESCE(to_jsonb(t)->'payload'->>'registrationType', 'tenant_onboarding') = 'tenant_onboarding'
        AND (
          (to_jsonb(t)->>'is_deleted' IS NULL OR (to_jsonb(t)->>'is_deleted')::boolean = false)
          AND (to_jsonb(t)->>'isDeleted' IS NULL OR (to_jsonb(t)->>'isDeleted')::boolean = false)
        )
      ORDER BY COALESCE(
        (to_jsonb(t)->>'created_at')::timestamptz,
        (to_jsonb(t)->>'createdAt')::timestamptz
      ) DESC NULLS LAST
      LIMIT ${safeLimit}
    `;

    const requests = await Promise.all(rows.map((r) => this.mapApprovalRequestRow(r.row ?? {})));

    return {
      success: true,
      count: requests.length,
      requests,
    };
  }

  private async mapApprovalRequestRow(raw: any) {
    const payload = raw.payload ?? {};
    const companyCode = String(raw.company_code ?? raw.companyCode ?? payload.companyCode ?? '')
      .trim()
      .toUpperCase();
    const status = String(raw.status ?? 'pending').toLowerCase();
    const registrationType = String(payload.registrationType ?? 'tenant_onboarding').toLowerCase();

    let actionRequired = true;
    let actionReason: string | null = null;

    if (status === 'pending' && registrationType === 'tenant_onboarding' && companyCode) {
      const existingTenantAdminLogin = await this.prisma.login.findFirst({
        where: {
          companyCode,
          accountType: 'tenant_admin',
          status: 'active',
        },
        select: { id: true },
      });
      if (existingTenantAdminLogin?.id) {
        actionRequired = false;
        actionReason = 'tenant_admin_login_exists';
      }
    }

    return {
      id: raw.id,
      tenantId: raw.tenant_id ?? raw.tenantId ?? null,
      companyCode: companyCode || null,
      tenantUserId: raw.tenant_user_id ?? raw.tenantUserId ?? null,
      requestedBy: raw.requested_by ?? raw.requestedBy ?? null,
      reviewedBy: raw.reviewed_by ?? raw.reviewedBy ?? null,
      payload,
      status: raw.status ?? 'pending',
      reviewedAt: raw.reviewed_at ?? raw.reviewedAt ?? null,
      reviewComment: raw.review_comment ?? raw.reviewComment ?? null,
      createdAt: raw.created_at ?? raw.createdAt ?? null,
      actionRequired,
      actionReason,
    };
  }

  async getApprovalRequestById(requestId: string) {
    const rows = await this.prisma.$queryRaw<Array<{ row: any }>>`
      SELECT to_jsonb(t) AS row
      FROM tenant_user_approval_request t
      WHERE t.id = ${requestId}
      LIMIT 1
    `;

    const raw = rows?.[0]?.row;
    if (!raw) {
      throw new NotFoundException(`Approval request not found: ${requestId}`);
    }

    const request = await this.mapApprovalRequestRow(raw);
    return {
      success: true,
      request,
    };
  }

  async updatePendingRegistrationRequest(
    requestId: string,
    payload: Record<string, unknown>,
    updatedBy: string | null,
  ) {
    const existingResponse = await this.getApprovalRequestById(requestId);
    const existingRequest = existingResponse?.request;
    if (!existingRequest) {
      throw new NotFoundException(`Approval request not found: ${requestId}`);
    }

    const existingStatus = String(existingRequest.status ?? '').trim().toLowerCase();
    if (existingStatus !== 'pending') {
      throw new BadRequestException('Only pending tenant registration requests can be updated');
    }

    const existingPayload =
      existingRequest.payload && typeof existingRequest.payload === 'object'
        ? (existingRequest.payload as Record<string, any>)
        : {};
    const existingCompanyCode = String(
      existingPayload.companyCode ?? existingRequest.companyCode ?? '',
    )
      .trim()
      .toUpperCase();
    if (!existingCompanyCode) {
      throw new BadRequestException('Pending tenant registration request is missing company code');
    }

    const mergedPayload = {
      ...existingPayload,
      ...payload,
      companyCode: payload?.companyCode ?? existingCompanyCode,
    };
    const normalized = this.normalizeSubmitPayload(mergedPayload);

    if (normalized.companyCode !== existingCompanyCode) {
      throw new BadRequestException(
        'Company code cannot be changed after the registration request is created',
      );
    }

    normalized.createdBy = await this.resolveCentralUserIdFromActor({
      actorId: updatedBy ?? normalized.createdBy ?? null,
      actorEmail: (payload as any)?.createdByEmail ?? null,
      actorCompanyCode: existingCompanyCode,
    });

    await this.validation.validateCreate({
      companyName: normalized.companyNameEn,
      companyCode: existingCompanyCode,
      email: normalized.contactEmail,
    });

    const existingTenantId =
      String(existingRequest.tenantId ?? '').trim() ||
      (await this.resolveExistingTenantIdByCompanyCode(existingCompanyCode));
    const registryCentralUser = existingTenantId
      ? await this.findTenantAdminCentralUser({
          tenantId: existingTenantId,
          companyCode: existingCompanyCode,
        })
      : null;
    const pendingCentralUser = existingTenantId
      ? await this.findTenantAdminCentralUser({
          tenantId: existingTenantId,
          companyCode: existingCompanyCode,
          loginlessOnly: true,
        })
      : null;
    const excludedCentralUserId =
      pendingCentralUser?.id ?? registryCentralUser?.id ?? undefined;

    const normalizedExistingContactEmail = String(
      existingPayload.contactEmail ?? '',
    )
      .trim()
      .toLowerCase();
    if (
      normalized.contactEmail &&
      normalized.contactEmail !== normalizedExistingContactEmail
    ) {
      const emailValidation = await this.validation.validateEmail({
        email: normalized.contactEmail,
        companyCode: existingCompanyCode,
        excludeUserId: excludedCentralUserId,
      });
      if (!emailValidation.isValid) {
        throw new BadRequestException(emailValidation.message);
      }
      normalized.contactEmail = String(emailValidation.value ?? normalized.contactEmail)
        .trim()
        .toLowerCase();
    }

    const normalizedExistingTelephoneNumber = PhoneValidator.sanitize(
      String(existingPayload.telephoneNumber ?? existingPayload.officePhone ?? '').trim(),
    );
    if (
      normalized.telephoneNumber &&
      PhoneValidator.sanitize(normalized.telephoneNumber) !== normalizedExistingTelephoneNumber
    ) {
      const phoneValidation = await this.validation.validatePhone({
        phoneNumber: normalized.telephoneNumber,
        excludeUserId: excludedCentralUserId,
      });
      if (!phoneValidation.isValid) {
        throw new BadRequestException(phoneValidation.message);
      }
      normalized.telephoneNumber = String(phoneValidation.value ?? normalized.telephoneNumber).trim();
    }

    let preparedNormalized = normalized;
    if (normalized.databaseHostingType === 'service-provider') {
      const existingReservation = this.extractTenantSequenceReservation(existingPayload);
      const persistedReservation = await this.findExistingTenantSequenceReservation({
        tenantId: existingTenantId,
        companyCode: existingCompanyCode,
      });
      const reservation = persistedReservation
        ? { tenantSeq: persistedReservation.tenantSeq, dbName: persistedReservation.dbName }
        : await this.resolveTenantSequenceReservation(existingPayload ?? normalized, {
            consume: !existingReservation,
            tenantId: existingTenantId,
            companyCode: existingCompanyCode,
          });
      preparedNormalized = this.applyTenantSequenceReservation(normalized, reservation);
    }

    const baseRequestPayload = this.buildRegistrationRequestPayload(preparedNormalized);
    const requestPayload = {
      ...baseRequestPayload,
      requestedAt: String(existingPayload.requestedAt ?? baseRequestPayload.requestedAt),
      updatedAt: new Date().toISOString(),
    };

    let pendingArtifacts:
      | {
          tenant: { id: string };
          license: any;
          admin: { id: string; email: string } | null;
          dbInfo: any;
        }
      | null = null;

    try {
      pendingArtifacts = await this.ensurePendingRegistrationArtifacts({
        normalized,
        preparedNormalized,
        existingTenantId,
      });

      const updated = await this.updateRegistrationRequestPayload(requestId, requestPayload);
      await this.attachTenantIdToApprovalRequest(updated.id, pendingArtifacts.tenant.id);

      return {
        success: true,
        message:
          'Pending tenant registration request updated successfully. Review remains pending with the latest registration details.',
        registrationId: updated.id,
        tenant: pendingArtifacts.tenant,
        registrationRequest: {
          id: updated.id,
          tenantId: pendingArtifacts.tenant.id,
          companyCode: existingCompanyCode,
          status: 'pending',
          payload: requestPayload,
        },
        license: pendingArtifacts.license,
        admin: pendingArtifacts.admin,
        dbInfo: pendingArtifacts.dbInfo,
      };
    } catch (error) {
      if (!existingTenantId && pendingArtifacts?.tenant?.id) {
        await this.rollbackPendingRegistrationArtifacts({
          tenantId: pendingArtifacts.tenant.id,
          companyCode: existingCompanyCode,
          contactEmail: preparedNormalized.contactEmail,
        });
      }
      throw error;
    }
  }

  async listTenantLicenses(limit?: number) {
    const parsedLimit = Number.parseInt(String(limit ?? 50), 10);
    const safeLimit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
    const tenantIdColumn = await this.resolveColumnName('tenant_license', ['tenant_id', 'tenantId']);

    const rows =
      tenantIdColumn === 'tenantId'
        ? await this.prisma.$queryRaw<Array<{ row: any; companyCode: string | null }>>`
            SELECT to_jsonb(l) AS row, tr.company_code AS "companyCode"
            FROM tenant_license l
            LEFT JOIN tenant_registry tr ON tr.id = l."tenantId"
            WHERE l."tenantId" IS NOT NULL
              AND (
                (to_jsonb(l)->>'is_deleted' IS NULL OR (to_jsonb(l)->>'is_deleted')::boolean = false)
                AND (to_jsonb(l)->>'isDeleted' IS NULL OR (to_jsonb(l)->>'isDeleted')::boolean = false)
              )
            ORDER BY COALESCE(
              (to_jsonb(l)->>'created_at')::timestamptz,
              (to_jsonb(l)->>'createdAt')::timestamptz
            ) DESC NULLS LAST
            LIMIT ${safeLimit}
          `
        : await this.prisma.$queryRaw<Array<{ row: any; companyCode: string | null }>>`
            SELECT to_jsonb(l) AS row, tr.company_code AS "companyCode"
            FROM tenant_license l
            LEFT JOIN tenant_registry tr ON tr.id = l.tenant_id
            WHERE l.tenant_id IS NOT NULL
              AND (
                (to_jsonb(l)->>'is_deleted' IS NULL OR (to_jsonb(l)->>'is_deleted')::boolean = false)
                AND (to_jsonb(l)->>'isDeleted' IS NULL OR (to_jsonb(l)->>'isDeleted')::boolean = false)
              )
            ORDER BY COALESCE(
              (to_jsonb(l)->>'created_at')::timestamptz,
              (to_jsonb(l)->>'createdAt')::timestamptz
            ) DESC NULLS LAST
            LIMIT ${safeLimit}
          `;

    const mappedLicenses = rows.map((r) => {
      const raw = r.row ?? {};
      const modulesRaw = raw.modules ?? null;
      let modules = modulesRaw;
      if (typeof modulesRaw === 'string') {
        try {
          modules = JSON.parse(modulesRaw);
        } catch {
          modules = modulesRaw;
        }
      }
      return {
        id: raw.id,
        tenantId: raw.tenant_id ?? raw.tenantId ?? null,
        companyCode: r.companyCode ?? null,
        status: raw.status ?? null,
        licenseType: raw.license_type ?? raw.licenseType ?? null,
        quotaLimit: raw.quota_limit ?? raw.quotaLimit ?? raw.max_users ?? null,
        quotaUsed: raw.quota_used ?? raw.quotaUsed ?? null,
        modules,
        expiresAt: raw.expires_at ?? raw.expiresAt ?? null,
        issuedAt: raw.issued_at ?? raw.issuedAt ?? null,
        createdAt: raw.created_at ?? raw.createdAt ?? null,
      };
    });

    // Keep one current license per tenant (latest by created_at from query ordering).
    const seenTenantIds = new Set<string>();
    const licenses = mappedLicenses.filter((license) => {
      const tenantId = String(license?.tenantId ?? '').trim();
      if (!tenantId || seenTenantIds.has(tenantId)) {
        return false;
      }
      seenTenantIds.add(tenantId);
      return true;
    });

    return {
      success: true,
      count: licenses.length,
      licenses,
    };
  }

  private async insertTenantUserApprovalRequest(input: {
    tenantId: string;
    companyCode: string;
    tenantUserId: string;
    requestedBy: string;
    payload: Record<string, any>;
    batchId?: string | null;
  }): Promise<string> {
    const tableName = 'tenant_user_approval_request';
    const tenantIdColumn = await this.resolveColumnName(tableName, ['tenant_id', 'tenantId']);
    const tenantUserIdColumn = await this.resolveColumnName(tableName, ['tenant_user_id', 'tenantUserId']);
    const requestedByColumn = await this.resolveColumnName(tableName, ['requested_by', 'requestedBy']);
    const companyCodeColumn = await this.resolveColumnName(tableName, ['company_code', 'companyCode']);
    const batchIdColumn = await this.resolveColumnName(tableName, ['batch_id', 'batchId']);

    if (!tenantIdColumn || !tenantUserIdColumn || !requestedByColumn || !companyCodeColumn) {
      throw new InternalServerErrorException(
        'Unsupported tenant_user_approval_request schema for tenant user approval insert',
      );
    }

    if (
      !['tenant_id', 'tenantId'].includes(tenantIdColumn) ||
      !['tenant_user_id', 'tenantUserId'].includes(tenantUserIdColumn) ||
      !['requested_by', 'requestedBy'].includes(requestedByColumn) ||
      !['company_code', 'companyCode'].includes(companyCodeColumn)
    ) {
      throw new InternalServerErrorException(
        'Unsupported tenant_user_approval_request column naming variant for insert',
      );
    }

    if (batchIdColumn && !['batch_id', 'batchId'].includes(batchIdColumn)) {
      throw new InternalServerErrorException(
        'Unsupported tenant_user_approval_request batch_id column naming variant for insert',
      );
    }

    const toColumnSql = (column: string) => (column.includes('_') ? column : `"${column}"`);
    const columns = [
      toColumnSql(tenantIdColumn),
      toColumnSql(companyCodeColumn),
      toColumnSql(tenantUserIdColumn),
      toColumnSql(requestedByColumn),
      'payload',
    ];
    const values: Array<string | null> = [
      input.tenantId,
      input.companyCode,
      input.tenantUserId,
      input.requestedBy,
      JSON.stringify(input.payload),
    ];

    if (batchIdColumn) {
      columns.push(toColumnSql(batchIdColumn));
      values.push(input.batchId ?? null);
    }

    const valuePlaceholders = values.map((_, index) => (index === 4 ? `$${index + 1}::jsonb` : `$${index + 1}`));
    const sql = `
      INSERT INTO tenant_user_approval_request (
        ${columns.join(', ')},
        status
      )
      VALUES (
        ${valuePlaceholders.join(', ')},
        'pending'::tenant_user_approval_status_enum
      )
      RETURNING id
    `;

    const rows = await this.prisma.$queryRawUnsafe<Array<{ id: string }>>(sql, ...values);

    const requestId = rows?.[0]?.id;
    if (!requestId) {
      throw new InternalServerErrorException('Failed to insert tenant user approval request');
    }

    return requestId;
  }

  async submitTenantUserCreationRequests(payload: {
    tenantId?: string;
    companyCode?: string;
    requestedBy?: string;
    requestedByEmail?: string;
    batchName?: string;
    batchNotes?: string;
    users?: Array<{
      fullName?: string;
      contactEmail?: string;
      phoneNumber?: string;
      roleAssignment?: string;
      permissions?: string[];
      notes?: string;
      passwordOption?: 'auto' | 'manual';
      manualPassword?: string;
    }>;
  }) {
    const users = Array.isArray(payload?.users) ? payload.users : [];
    if (users.length === 0) {
      throw new BadRequestException('At least one user is required');
    }

    if (users.length > 500) {
      throw new BadRequestException('Batch size exceeds the maximum limit of 500 users');
    }

    const tenantContext = await this.resolveTenantContext({
      tenantId: payload?.tenantId ?? null,
      companyCode: payload?.companyCode ?? null,
    });
    const requestedBy = await this.resolveCentralUserIdFromActor({
      actorId: payload?.requestedBy ?? null,
      actorEmail: payload?.requestedByEmail ?? null,
      actorCompanyCode: tenantContext.companyCode,
    });

    if (!requestedBy) {
      throw new BadRequestException('Unable to resolve requestedBy central user');
    }

    const batchId = `tenant-user-batch-${Date.now()}`;
    const createdRequests: Array<{
      requestId: string;
      tenantUserId: string;
      email: string;
      status: 'pending';
    }> = [];
    const errors: Array<{ rowNumber: number; field: string; message: string; value?: string }> = [];

    for (let index = 0; index < users.length; index++) {
      const row = users[index] ?? {};
      const rowNumber = index + 1;
      const fullName = String(row.fullName ?? '').trim();
      const contactEmail = String(row.contactEmail ?? '').trim().toLowerCase();
      const phoneNumber = String(row.phoneNumber ?? '').trim();
      const roleAssignment = this.normalizeTenantUserRole(row.roleAssignment);
      const permissions = this.normalizeTenantUserPermissions(row.permissions);
      const passwordOption = String(row.passwordOption ?? 'auto').toLowerCase() === 'manual' ? 'manual' : 'auto';
      const manualPassword = row.manualPassword ? String(row.manualPassword) : null;

      if (!fullName || fullName.length < 2) {
        errors.push({ rowNumber, field: 'fullName', message: 'Full name must be at least 2 characters', value: fullName });
        continue;
      }

      const emailValidation = await this.validation.validateEmail({
        email: contactEmail,
        companyCode: tenantContext.companyCode,
      });
      if (!emailValidation.isValid) {
        errors.push({
          rowNumber,
          field: 'contactEmail',
          message: emailValidation.message || 'Invalid email',
          value: contactEmail,
        });
        continue;
      }

      const phoneValidation = await this.validation.validatePhone({ phoneNumber });
      if (!phoneValidation.isValid) {
        errors.push({
          rowNumber,
          field: 'phoneNumber',
          message: phoneValidation.message || 'Invalid phone number',
          value: phoneNumber,
        });
        continue;
      }

      if (passwordOption === 'manual') {
        if (!manualPassword) {
          errors.push({
            rowNumber,
            field: 'manualPassword',
            message: 'Manual password is required when passwordOption is manual',
          });
          continue;
        }
        const passwordValidation = this.passwordService.validatePasswordStrength(manualPassword, 'tenant_user');
        if (!passwordValidation.isValid) {
          errors.push({
            rowNumber,
            field: 'manualPassword',
            message: passwordValidation.message || 'Manual password does not meet requirements',
          });
          continue;
        }
      }

      const tenantUserId = `tenant-user-${tenantContext.companyCode.toLowerCase()}-${Date.now()}-${rowNumber}`;
      const requestPayload = {
        registrationType: 'tenant_user_creation',
        tenantId: tenantContext.tenantId,
        companyCode: tenantContext.companyCode,
        fullName,
        contactEmail,
        phoneNumber,
        roleAssignment,
        permissions,
        notes: row.notes ? String(row.notes) : null,
        passwordOption,
        manualPassword: passwordOption === 'manual' ? manualPassword : null,
        batchName: payload?.batchName ?? null,
        batchNotes: payload?.batchNotes ?? null,
        requestedAt: new Date().toISOString(),
      };

      try {
        const requestId = await this.insertTenantUserApprovalRequest({
          tenantId: tenantContext.tenantId,
          companyCode: tenantContext.companyCode,
          tenantUserId,
          requestedBy,
          payload: requestPayload,
          batchId,
        });
        createdRequests.push({
          requestId,
          tenantUserId,
          email: contactEmail,
          status: 'pending',
        });
      } catch (error: any) {
        errors.push({
          rowNumber,
          field: 'request',
          message: error?.message || 'Failed to create approval request',
        });
      }
    }

    if (createdRequests.length === 0) {
      throw new BadRequestException({
        message: 'No valid tenant user request was created',
        errors,
      });
    }

    return {
      success: true,
      message: 'Tenant user creation requests submitted for central admin approval',
      batchId,
      totalUsers: users.length,
      successCount: createdRequests.length,
      failureCount: errors.length,
      requests: createdRequests,
      errors,
    };
  }

  async listTenantUserApprovalRequests(filters?: {
    status?: string;
    companyCode?: string;
    tenantId?: string;
    requestedBy?: string;
    limit?: number;
  }) {
    const safeStatus = (filters?.status ?? '').trim().toLowerCase() || null;
    const safeCompanyCode = (filters?.companyCode ?? '').trim().toUpperCase() || null;
    const safeTenantId = (filters?.tenantId ?? '').trim() || null;
    const safeRequestedBy = (filters?.requestedBy ?? '').trim() || null;
    const parsedLimit = Number.parseInt(String(filters?.limit ?? 100), 10);
    const safeLimit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 500) : 100;

    const rows = await this.prisma.$queryRaw<Array<{ row: any }>>`
      SELECT to_jsonb(t) AS row
      FROM tenant_user_approval_request t
      WHERE
        (${safeStatus}::text IS NULL OR t.status::text = ${safeStatus})
        AND (${safeCompanyCode}::text IS NULL OR UPPER(COALESCE(to_jsonb(t)->>'company_code', to_jsonb(t)->>'companyCode', '')) = ${safeCompanyCode})
        AND (${safeTenantId}::text IS NULL OR COALESCE(to_jsonb(t)->>'tenant_id', to_jsonb(t)->>'tenantId', '') = ${safeTenantId})
        AND (${safeRequestedBy}::text IS NULL OR COALESCE(to_jsonb(t)->>'requested_by', to_jsonb(t)->>'requestedBy', '') = ${safeRequestedBy})
        AND COALESCE(to_jsonb(t)->'payload'->>'registrationType', '') = 'tenant_user_creation'
        AND (
          (to_jsonb(t)->>'is_deleted' IS NULL OR (to_jsonb(t)->>'is_deleted')::boolean = false)
          AND (to_jsonb(t)->>'isDeleted' IS NULL OR (to_jsonb(t)->>'isDeleted')::boolean = false)
        )
      ORDER BY COALESCE(
        (to_jsonb(t)->>'created_at')::timestamptz,
        (to_jsonb(t)->>'createdAt')::timestamptz
      ) DESC NULLS LAST
      LIMIT ${safeLimit}
    `;

    const requests = rows.map((r) => {
      const raw = r.row ?? {};
      const requestPayload = raw.payload ?? {};
      return {
        id: raw.id,
        tenantId: raw.tenant_id ?? raw.tenantId ?? null,
        companyCode: raw.company_code ?? raw.companyCode ?? requestPayload.companyCode ?? null,
        tenantUserId: raw.tenant_user_id ?? raw.tenantUserId ?? null,
        requestedBy: raw.requested_by ?? raw.requestedBy ?? null,
        reviewedBy: raw.reviewed_by ?? raw.reviewedBy ?? null,
        status: raw.status ?? 'pending',
        reviewedAt: raw.reviewed_at ?? raw.reviewedAt ?? null,
        reviewComment: raw.review_comment ?? raw.reviewComment ?? null,
        createdAt: raw.created_at ?? raw.createdAt ?? null,
        batchId: raw.batch_id ?? raw.batchId ?? null,
        payload: requestPayload,
      };
    });

    return {
      success: true,
      count: requests.length,
      requests,
    };
  }

  async provisionTenantUserLogin(input: ProvisionTenantUserAccountInput) {
    return this.tenantUserProvisionService.provisionTenantUserLogin(input);
  }

  async reviewTenantUserApprovalRequest(
    requestId: string,
    decision: {
      status: 'approved' | 'rejected';
      reviewedBy?: string;
      reviewedByEmail?: string;
      reviewComment?: string;
    },
  ) {
    const requestedStatus = String(decision?.status ?? '').toLowerCase();
    if (requestedStatus !== 'approved' && requestedStatus !== 'rejected') {
      throw new BadRequestException('status must be either approved or rejected');
    }

    const rows = await this.prisma.$queryRaw<Array<{ row: any }>>`
      SELECT to_jsonb(t) AS row
      FROM tenant_user_approval_request t
      WHERE t.id = ${requestId}
      LIMIT 1
    `;

    if (!rows?.length) {
      throw new NotFoundException(`Approval request not found: ${requestId}`);
    }

    const request = rows[0].row ?? {};
    const requestPayload = request?.payload ?? {};
    const requestType = String(requestPayload?.registrationType ?? '').toLowerCase();
    if (requestType !== 'tenant_user_creation') {
      throw new BadRequestException(`Request ${requestId} is not a tenant user creation request`);
    }

    const currentStatus = String(request?.status ?? '').toLowerCase();
    if (currentStatus !== 'pending') {
      throw new BadRequestException(`Request ${requestId} is not pending (current: ${currentStatus})`);
    }

    if (requestedStatus === 'rejected') {
      const reviewerId = await this.resolveCentralUserIdFromActor({
        actorId: decision?.reviewedBy ?? null,
        actorEmail: decision?.reviewedByEmail ?? null,
      });
      if (!reviewerId) {
        throw new BadRequestException('Unable to resolve reviewedBy central user');
      }
      await this.markApprovalRequestStatus(
        requestId,
        'rejected',
        reviewerId,
        decision?.reviewComment ?? 'Rejected by central admin',
      );
      return {
        success: true,
        requestId,
        status: 'rejected',
        message: 'Tenant user creation request rejected',
      };
    }

    const tenantId = String(
      request?.tenant_id ?? request?.tenantId ?? requestPayload?.tenantId ?? '',
    ).trim();
    const companyCode = String(
      request?.company_code ?? request?.companyCode ?? requestPayload?.companyCode ?? '',
    )
      .trim()
      .toUpperCase();
    const reviewerId = await this.resolveCentralUserIdFromActor({
      actorId: decision?.reviewedBy ?? null,
      actorEmail: decision?.reviewedByEmail ?? null,
      actorCompanyCode: companyCode || null,
    });
    if (!reviewerId) {
      throw new BadRequestException('Unable to resolve reviewedBy central user');
    }
    const fullName = String(requestPayload?.fullName ?? '').trim();
    const contactEmail = String(requestPayload?.contactEmail ?? '').trim().toLowerCase();
    const phoneNumber = String(requestPayload?.phoneNumber ?? '').trim();
    const roleAssignment = this.normalizeTenantUserRole(requestPayload?.roleAssignment);
    const permissions = this.normalizeTenantUserPermissions(requestPayload?.permissions);
    const passwordOption = String(requestPayload?.passwordOption ?? 'auto').toLowerCase() === 'manual' ? 'manual' : 'auto';
    const manualPassword = requestPayload?.manualPassword ? String(requestPayload.manualPassword) : null;

    if (!tenantId) throw new BadRequestException('tenantId is missing on approval request');
    if (!companyCode) throw new BadRequestException('companyCode is missing on approval request');
    if (!fullName) throw new BadRequestException('fullName is missing on approval request');
    if (!contactEmail) throw new BadRequestException('contactEmail is missing on approval request');

    const provisioned = await this.tenantUserProvisionService.provisionTenantUserAccount({
      tenantId,
      companyCode,
      requestedBy: reviewerId,
      requestedByEmail: decision?.reviewedByEmail,
      fullName,
      contactEmail,
      phoneNumber,
      roleAssignment,
      permissions,
      notes: requestPayload?.notes ? String(requestPayload.notes) : null,
      passwordOption,
      manualPassword: passwordOption === 'manual' ? manualPassword ?? undefined : undefined,
    });

    await this.markApprovalRequestStatus(
      requestId,
      'approved',
      reviewerId,
      decision?.reviewComment ?? 'Approved by central admin',
    );

    return {
      success: true,
      requestId,
      status: 'approved',
      ...provisioned,
    };
  }

  private parseDbConnectionDetails(payload: any): {
    dbName: string;
    host: string | null;
    port: number | null;
    user: string | null;
    password: string | null;
    connectionString: string | null;
    tenantSeq: number | null;
  } {
    const connectionDetails = payload?.databaseConnectionDetails ?? {};
    const parsedFromConnectionString = this.parseConnectionString(connectionDetails?.connectionString);
    const tenantReservation = this.extractTenantSequenceReservation(payload);

    return {
      dbName:
        String(
          connectionDetails?.databaseName ??
            connectionDetails?.dbName ??
            parsedFromConnectionString.databaseName ??
            tenantReservation?.dbName ??
            '',
        ).trim() ||
        tenantReservation?.dbName ||
        '',
      host: this.normalizeHostValue(
        connectionDetails?.host ?? connectionDetails?.dbHost ?? connectionDetails?.ip ?? parsedFromConnectionString.host,
      ),
      port: this.normalizePort(
        connectionDetails?.port ?? connectionDetails?.dbPort ?? parsedFromConnectionString.port ?? 5432,
      ),
      user:
        String(connectionDetails?.username ?? connectionDetails?.user ?? parsedFromConnectionString.username ?? '').trim() ||
        null,
      password: String(connectionDetails?.password ?? parsedFromConnectionString.password ?? '').trim() || null,
      connectionString: String(connectionDetails?.connectionString ?? '').trim() || null,
      tenantSeq: tenantReservation?.tenantSeq ?? null,
    };
  }

  private getSelectedServiceKeys(payload: any): string[] {
    const services = {
      ...(payload?.coreServices ?? {}),
      ...(payload?.additionalServices ?? {}),
    } as Record<string, boolean>;

    return Object.entries(services)
      .filter(([, enabled]) => enabled === true)
      .map(([key]) => key);
  }

  private getSelectedServiceLabels(payload: any): string[] {
    const labels: Record<string, string> = {
      projectManagementSystem: 'Project Management',
      basicWorkflowManagementSystem: 'Basic Workflow',
      documentManagementSystem: 'Document Management',
      equipmentManagementSystem: 'Equipment Management',
      sampleManagementSystem: 'Sample Management',
      testSuiteManagementSystem: 'Test Suite',
      customizeWorkflowManagementSystem: 'Custom Workflow',
    };

    return this.getSelectedServiceKeys(payload).map((key) => labels[key] ?? key);
  }

  private isDatabaseNameAlreadyInUse(result: {
    success: boolean;
    message?: string;
    errorDetails?: string;
    checks?: {
      hostAccessible?: boolean;
      portAvailable?: boolean;
      databaseNameAvailable?: boolean;
    };
  }): boolean {
    if (result?.success) return false;
    if (result?.checks?.hostAccessible !== true || result?.checks?.portAvailable !== true) {
      return false;
    }

    const reason = `${String(result?.message ?? '')} ${String(result?.errorDetails ?? '')}`.toLowerCase();
    return reason.includes('database name is already in use') || reason.includes('already in use');
  }

  private async findActiveTenantClaimByDbName(
    dbName: string,
  ): Promise<{ id: string; companyCode: string } | null> {
    const normalizedDbName = String(dbName ?? '').trim();
    if (!normalizedDbName) {
      return null;
    }

    const endpoint = await this.prisma.tenantDbEndpoint.findFirst({
      where: {
        dbName: normalizedDbName,
        isDeleted: false,
        registry: {
          isDeleted: false,
        },
      },
      select: {
        registry: {
          select: {
            id: true,
            companyCode: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (!endpoint?.registry) {
      return null;
    }

    return {
      id: endpoint.registry.id,
      companyCode: endpoint.registry.companyCode,
    };
  }

  // Local Docker keeps a small pool of pre-seeded provider databases.
  // If the reserved database name matches that pool and no other tenant has
  // claimed it in central metadata, allow the registration flow to reuse it.
  private async canReuseReservedServiceProviderDatabase(input: {
    companyCode: string;
    databaseName: string | null;
    validationResult: {
      success: boolean;
      message?: string;
      errorDetails?: string;
      checks?: {
        hostAccessible?: boolean;
        portAvailable?: boolean;
        databaseNameAvailable?: boolean;
      };
    };
  }): Promise<boolean> {
    if (!this.isDatabaseNameAlreadyInUse(input.validationResult)) {
      return false;
    }

    const normalizedCompanyCode = String(input.companyCode ?? '').trim().toUpperCase();
    const normalizedDbName = String(input.databaseName ?? '').trim();
    if (!normalizedCompanyCode || !/^tenant_\d{5}$/.test(normalizedDbName)) {
      return false;
    }

    const existingClaim = await this.findActiveTenantClaimByDbName(normalizedDbName);
    if (!existingClaim) {
      return true;
    }

    return String(existingClaim.companyCode ?? '').trim().toUpperCase() === normalizedCompanyCode;
  }

  async validateDatabaseSetup(input: any) {
    const companyCode = String(input?.companyCode ?? 'TENANT').trim().toUpperCase() || 'TENANT';
    const databaseHostingType = this.normalizeDatabaseHostingType(input);
    const details = this.normalizeDatabaseConnectionDetails(input, companyCode, databaseHostingType);

    if (databaseHostingType === 'self-hosted') {
      const result = await this.dbConn.testConnectionByType(
        {
          host: String(details?.host ?? '').trim(),
          port: this.normalizePort(details?.port ?? 5432),
          databaseName: String(details?.databaseName ?? '').trim(),
          username: String(details?.username ?? '').trim(),
          password: String(details?.password ?? '').trim(),
        },
        'postgresql',
      );

      return {
        success: result.success,
        message: result.success ? result.message : result.errorDetails ?? result.message,
        checks: {
          hostAccessible: result.success,
          portAvailable: result.success,
          databaseNameAvailable: result.success,
        },
        errorDetails: result.success ? undefined : result.errorDetails,
        connectionTime: result.connectionTime,
      };
    }

    const reservation = await this.resolveTenantSequenceReservation(input, {
      consume: false,
      companyCode,
    });
    const result = await this.dbConn.validateServiceProviderTarget({
      host: String(details?.host ?? '').trim(),
      port: this.normalizePort(details?.port ?? 5432),
      databaseName: reservation.dbName,
    });
    const canReuseExistingDatabase = await this.canReuseReservedServiceProviderDatabase({
      companyCode,
      databaseName: reservation.dbName,
      validationResult: result,
    });

    if (canReuseExistingDatabase) {
      return {
        success: true,
        message: `Database target ${String(details?.host ?? '').trim()}:${this.normalizePort(details?.port ?? 5432)}/${reservation.dbName} already exists for tenant ${companyCode} and will be reused.`,
        checks: {
          hostAccessible: true,
          portAvailable: true,
          databaseNameAvailable: true,
        },
        tenantSeq: reservation.tenantSeq,
        databaseName: reservation.dbName,
        reusedExistingDatabase: true,
      };
    }

    return {
      ...result,
      tenantSeq: reservation.tenantSeq,
      databaseName: reservation.dbName,
    };
  }

  private async attachTenantIdToApprovalRequest(requestId: string, tenantId: string): Promise<void> {
    const tenantIdColumn = await this.resolveColumnName('tenant_user_approval_request', ['tenant_id', 'tenantId']);
    if (!tenantIdColumn) return;

    const tenantColumnSql = tenantIdColumn === 'tenant_id' ? 'tenant_id' : `"tenantId"`;
    await this.prisma.$executeRawUnsafe(
      `
        UPDATE tenant_user_approval_request
        SET ${tenantColumnSql} = $1
        WHERE id = $2
          AND (${tenantColumnSql} IS NULL OR ${tenantColumnSql} = '')
      `,
      tenantId,
      requestId,
    );
  }

  private async updateTenantProvisioningDetails(input: {
    tenantId: string;
    companyCode: string;
    databaseHostingType: 'self-hosted' | 'service-provider';
    tenantSeq?: number | null;
    dbName: string;
    dbHost: string | null;
    dbPort?: number | null;
    dbUser: string | null;
    dbPassword: string | null;
    databaseConnectionDetails: Record<string, any>;
    updatedBy: string | null;
    syncRoutingTables?: boolean;
  }): Promise<void> {
    const persistedRouting = this.normalizePersistedTenantRouting({
      databaseHostingType: input.databaseHostingType,
      tenantSeq: input.tenantSeq,
      dbName: input.dbName,
      dbHost: input.dbHost,
      dbPort: input.dbPort,
      dbUser: input.dbUser,
      dbPassword: input.dbPassword,
      databaseConnectionDetails: input.databaseConnectionDetails,
    });

    const setFragments: string[] = [];
    const values: any[] = [];
    const add = (fragment: string, value: any) => {
      values.push(value);
      setFragments.push(fragment.replace(/\?/g, `$${values.length}`));
    };

    if (persistedRouting.tenantSeq && (await this.hasColumn('tenant_registry', 'tenant_seq'))) {
      add('tenant_seq = ?', persistedRouting.tenantSeq);
    }
    if (await this.hasColumn('tenant_registry', 'db_name')) {
      add('db_name = ?', persistedRouting.dbName);
    }
    if (await this.hasColumn('tenant_registry', 'db_host')) {
      add('db_host = ?', persistedRouting.dbHost);
    }
    if (await this.hasColumn('tenant_registry', 'db_user')) {
      add('db_user = ?', persistedRouting.dbUser);
    }
    if (await this.hasColumn('tenant_registry', 'db_password')) {
      add('db_password = ?', persistedRouting.dbPassword);
    }
    if (await this.hasColumn('tenant_registry', 'database_connection_details')) {
      add(
        'database_connection_details = ?::jsonb',
        JSON.stringify(persistedRouting.databaseConnectionDetails),
      );
    }
    if (await this.hasColumn('tenant_registry', 'connection_verified_at')) {
      add('connection_verified_at = ?', new Date());
    }
    if (await this.hasColumn('tenant_registry', 'updated_by')) {
      add('updated_by = ?', input.updatedBy);
    }
    if (await this.hasColumn('tenant_registry', 'updated_at')) {
      add('updated_at = ?', new Date());
    }

    if (setFragments.length === 0) {
      return;
    }

    values.push(input.tenantId);
    await this.prisma.$executeRawUnsafe(
      `
        UPDATE tenant_registry
        SET ${setFragments.join(', ')}
        WHERE id = $${values.length}
      `,
      ...values,
    );

    if (input.syncRoutingTables !== false) {
      await this.syncTenantDbRoutingTables({
        tenantId: input.tenantId,
        companyCode: input.companyCode,
        dbHost: persistedRouting.dbHost,
        dbPort: persistedRouting.dbPort,
        dbName: persistedRouting.dbName,
        dbUser: persistedRouting.dbUser,
        dbPassword: persistedRouting.dbPassword,
        updatedBy: input.updatedBy,
      });
    }
  }

  private async syncTenantDbRoutingTables(input: {
    tenantId: string;
    companyCode: string;
    dbHost: string | null;
    dbPort: number;
    dbName: string;
    dbUser: string | null;
    dbPassword: string | null;
    updatedBy: string | null;
  }): Promise<void> {
    if (!input.dbHost || !input.dbName || !input.dbUser || input.dbPassword == null) {
      return;
    }

    const actor = input.updatedBy ?? 'system';
    const now = new Date();

    const existingEndpoint = await this.prisma.tenantDbEndpoint.findUnique({
      where: { tenantId: input.tenantId },
      select: {
        tenantId: true,
        dbHost: true,
        dbPort: true,
        dbName: true,
        dbUser: true,
        dbPassword: true,
        credentialRef: true,
        sslMode: true,
        tlsMinVersion: true,
        tlsVerifyServerCert: true,
        connectTimeoutMs: true,
        poolMin: true,
        poolMax: true,
        status: true,
        isDeleted: true,
      },
    });

    if (!existingEndpoint) {
      await this.prisma.tenantDbEndpoint.create({
        data: {
          tenantId: input.tenantId,
          dbHost: input.dbHost,
          dbPort: input.dbPort,
          dbName: input.dbName,
          dbUser: input.dbUser,
          dbPassword: input.dbPassword,
          credentialRef: 'inline_encrypted',
          sslMode: 'disable',
          tlsMinVersion: 'tlsv1_3',
          tlsVerifyServerCert: false,
          connectTimeoutMs: 3000,
          poolMin: 1,
          poolMax: 20,
          status: 'active',
          isDeleted: false,
          createdBy: actor,
          updatedBy: actor,
          updatedAt: now,
          deletedAt: null,
        },
      });
      return;
    }

    const endpointChanged =
      existingEndpoint.dbHost !== input.dbHost ||
      existingEndpoint.dbPort !== input.dbPort ||
      existingEndpoint.dbName !== input.dbName ||
      existingEndpoint.dbUser !== input.dbUser ||
      existingEndpoint.dbPassword !== input.dbPassword ||
      existingEndpoint.credentialRef !== 'inline_encrypted' ||
      existingEndpoint.sslMode !== 'disable' ||
      existingEndpoint.tlsMinVersion !== 'tlsv1_3' ||
      existingEndpoint.tlsVerifyServerCert !== false ||
      existingEndpoint.connectTimeoutMs !== 3000 ||
      existingEndpoint.poolMin !== 1 ||
      existingEndpoint.poolMax !== 20 ||
      existingEndpoint.status !== 'active' ||
      existingEndpoint.isDeleted !== false;

    await this.prisma.tenantDbEndpoint.update({
      where: { tenantId: input.tenantId },
      data: {
        dbHost: input.dbHost,
        dbPort: input.dbPort,
        dbName: input.dbName,
        dbUser: input.dbUser,
        dbPassword: input.dbPassword,
        credentialRef: 'inline_encrypted',
        sslMode: 'disable',
        tlsMinVersion: 'tlsv1_3',
        tlsVerifyServerCert: false,
        connectTimeoutMs: 3000,
        poolMin: 1,
        poolMax: 20,
        status: 'active',
        isDeleted: false,
        updatedBy: actor,
        updatedAt: now,
        deletedAt: null,
        ...(endpointChanged ? { version: { increment: 1 } } : {}),
      },
    });
  }

  private async runAddTenantScript(input: {
    companyCode: string;
    host: string;
    port: number;
    dbName: string;
    contactEmail?: string | null;
    contactPersonName?: string | null;
    tenantAdminCentralUserId?: string | null;
    resetPublicSchema?: boolean;
  }): Promise<{
    dbName: string;
    host: string;
    port: number;
    user: string;
    password: string;
    connectionString: string;
  }> {
    const adminUser = String(
      process.env.TENANT_DB_OWNER_USER ??
        process.env.TENANT_DB_USER ??
        process.env.PGUSER ??
        'postgres',
    ).trim();
    const adminPassword = String(
      process.env.TENANT_DB_OWNER_PASSWORD ??
        process.env.TENANT_DB_PASSWORD ??
        process.env.PGPASSWORD ??
        'postgres',
    ).trim();
    const adminDb = String(process.env.TENANT_DB_ADMIN_DB ?? 'postgres').trim() || 'postgres';

    if (!adminUser || !adminPassword) {
      throw new InternalServerErrorException('TENANT_DB_USER and TENANT_DB_PASSWORD must be configured for service-provider provisioning');
    }

    const scriptPath = join(process.cwd(), 'scripts', 'add-tenant.sh');
    const initSqlPath = this.resolveTenantTemplateDirectory();
    const adminConnectionString = `postgresql://${encodeURIComponent(adminUser)}:${encodeURIComponent(adminPassword)}@${input.host}:${input.port}/${adminDb}`;
    const tenantDbUser = this.formatTenantDatabaseRuntimeUserFromName(input.dbName);
    const seedContext = this.buildTenantAdminSeedContext({
      contactEmail: String(input.contactEmail ?? '').trim().toLowerCase(),
      contactPersonName: String(input.contactPersonName ?? '').trim() || `${input.companyCode} Admin`,
      centralUserId: input.tenantAdminCentralUserId ?? null,
    });

    try {
      const { stdout } = await execFileAsync(
        scriptPath,
        [
          '--company-code',
          input.companyCode,
          '--connection-string',
          adminConnectionString,
          '--tenant-db-name',
          input.dbName,
          ...(tenantDbUser ? ['--tenant-db-app-user', tenantDbUser] : []),
          '--admin-db',
          adminDb,
          '--init-sql',
          initSqlPath,
          ...(input.resetPublicSchema ? ['--reset-public-schema'] : []),
        ],
        {
          cwd: process.cwd(),
          env: {
            ...process.env,
            NODE_OPTIONS: '',
            TENANT_ADMIN_EMAIL: seedContext.email,
            TENANT_ADMIN_CENTRAL_USER_ID: seedContext.centralUserId ?? '',
            TENANT_ADMIN_DISPLAY_NAME: seedContext.displayName,
            TENANT_ADMIN_FIRST_NAME: seedContext.firstName,
            TENANT_ADMIN_LAST_NAME: seedContext.lastName,
          },
          maxBuffer: 1024 * 1024,
        },
      );

      const parsed = stdout
        .split(/\r?\n/)
        .map((line) => line.match(/^([a-z_]+):\s*(.+)$/))
        .filter(Boolean)
        .reduce<Record<string, string>>((acc, match) => {
          acc[(match as RegExpMatchArray)[1]] = (match as RegExpMatchArray)[2];
          return acc;
        }, {});

      const dbName = parsed.tenant_db_name ?? input.dbName;
      const host = parsed.tenant_db_host ?? input.host;
      const port = this.normalizePort(parsed.tenant_db_port ?? input.port);
      const user = parsed.tenant_db_app_user ?? parsed.tenant_db_user ?? tenantDbUser;
      const connectionString =
        parsed.tenant_app_connection_string ?? parsed.tenant_connection_string;

      if (!dbName || !host || !user || !connectionString) {
        throw new Error(`Unexpected add-tenant.sh output: ${stdout}`);
      }

      const parsedProvisionedConnection = this.parseConnectionString(connectionString);
      return {
        dbName,
        host,
        port,
        user,
        password: parsedProvisionedConnection.password ?? '',
        connectionString,
      };
    } catch (error: any) {
      const stderr = String(error?.stderr ?? '').trim();
      const stdout = String(error?.stdout ?? '').trim();
      throw new InternalServerErrorException(
        `Failed to provision tenant database via add-tenant.sh${stderr || stdout ? `: ${stderr || stdout}` : ''}`,
      );
    }
  }

  private async provisionTenantDatabaseForApproval(input: {
    tenantId: string;
    companyCode: string;
    payload: any;
    reviewerId: string | null;
    tenantAdminSeed?: {
      email: string;
      displayName: string;
      firstName: string;
      lastName: string;
      phoneNumber?: string | null;
      centralUserId?: string | null;
      username?: string | null;
    } | null;
  }): Promise<{
    tenantSeq?: number | null;
    dbName: string;
    dbHost: string | null;
    dbPort: number | null;
    dbUser: string | null;
    dbPassword: string | null;
    databaseConnectionDetails: Record<string, any>;
  }> {
    const databaseHostingType =
      String(input.payload?.databaseHostingType ?? '').trim().toLowerCase() === 'self-hosted'
        ? 'self-hosted'
        : 'service-provider';
    const parsedConnection = this.parseDbConnectionDetails({
      ...input.payload,
      companyCode: input.companyCode,
    });
    const selectedServices = this.getSelectedServiceKeys(input.payload);
    const tenantReservation =
      databaseHostingType === 'service-provider'
        ? await this.resolveTenantSequenceReservation(input.payload, {
            consume: true,
            tenantId: input.tenantId,
            companyCode: input.companyCode,
          })
        : null;

    if (databaseHostingType === 'self-hosted') {
      const config = {
        host: String(parsedConnection.host ?? '').trim(),
        port: this.normalizePort(parsedConnection.port ?? 5432),
        databaseName: parsedConnection.dbName,
        username: String(parsedConnection.user ?? '').trim(),
        password: String(parsedConnection.password ?? '').trim(),
      };

      const testResult = await this.dbConn.testConnectionByType(config, 'postgresql');
      if (!testResult.success) {
        throw new BadRequestException(testResult.errorDetails ?? testResult.message);
      }

      const createResult = await this.dbConn.createTenantDatabase({
        tenantId: input.tenantId,
        companyCode: input.companyCode,
        databaseName: config.databaseName,
        hostingType: 'self-hosted',
        connectionDetails: config,
        contactEmail: input.payload?.contactEmail ?? null,
        contactPersonName: input.tenantAdminSeed?.displayName ?? input.payload?.contactPersonName ?? null,
        telephoneNumber: input.tenantAdminSeed?.phoneNumber ?? input.payload?.telephoneNumber ?? null,
        tenantAdminCentralUserId: input.tenantAdminSeed?.centralUserId ?? null,
        tenantAdminDisplayName: input.tenantAdminSeed?.displayName ?? null,
        tenantAdminFirstName: input.tenantAdminSeed?.firstName ?? null,
        tenantAdminLastName: input.tenantAdminSeed?.lastName ?? null,
        selectedServices,
        preferredLanguage: String(input.payload?.preferredLanguage ?? 'en'),
      });
      if (!createResult.success) {
        throw new InternalServerErrorException(createResult.errorDetails ?? createResult.message);
      }

      const databaseConnectionDetails = {
        ...(input.payload?.databaseConnectionDetails ?? {}),
        connectionString: parsedConnection.connectionString,
        host: config.host,
        port: config.port,
        databaseName: config.databaseName,
        username: config.username,
        password: config.password,
        pgVersion: input.payload?.databaseConnectionDetails?.pgVersion ?? null,
        connectionVerified: true,
        validatedAt: new Date().toISOString(),
      };

      await this.updateTenantProvisioningDetails({
        tenantId: input.tenantId,
        companyCode: input.companyCode,
        databaseHostingType: 'self-hosted',
        tenantSeq: parsedConnection.tenantSeq,
        dbName: config.databaseName,
        dbHost: config.host,
        dbPort: config.port,
        dbUser: config.username,
        dbPassword: config.password,
        databaseConnectionDetails,
        updatedBy: input.reviewerId,
      });

      return {
        tenantSeq: parsedConnection.tenantSeq,
        dbName: config.databaseName,
        dbHost: config.host,
        dbPort: config.port,
        dbUser: config.username,
        dbPassword: config.password,
        databaseConnectionDetails,
      };
    }

    const existingTenant = await this.getTenantRegistryRowById(input.tenantId);
    const existingConnectionDetails =
      (existingTenant?.databaseConnectionDetails as Record<string, any> | null) ?? null;
    const seededProviderDbName =
      tenantReservation?.dbName ||
      parsedConnection.dbName ||
      String(
        existingConnectionDetails?.databaseName ??
          existingConnectionDetails?.dbName ??
          existingTenant?.dbName ??
          '',
      ).trim();
    const providerRouting = this.normalizePersistedTenantRouting({
      databaseHostingType: 'service-provider',
      tenantSeq:
        tenantReservation?.tenantSeq ??
        parsedConnection.tenantSeq ??
        this.normalizeTenantSequence(existingTenant?.tenantSeq ?? null),
      dbName: seededProviderDbName,
      dbHost:
        parsedConnection.host ??
        this.normalizeHostValue(
          existingConnectionDetails?.host ??
            existingConnectionDetails?.dbHost ??
            existingTenant?.dbHost ??
            null,
        ),
      dbPort:
        this.normalizePort(
          parsedConnection.port ??
            existingConnectionDetails?.port ??
            existingConnectionDetails?.dbPort ??
            existingTenant?.dbPort ??
            null,
        ) ?? null,
      dbUser:
        parsedConnection.user ??
        (String(
          existingConnectionDetails?.username ??
            existingConnectionDetails?.user ??
            existingTenant?.dbUser ??
            '',
        ).trim() || null),
      dbPassword:
        parsedConnection.password ??
        (String(existingConnectionDetails?.password ?? existingTenant?.dbPassword ?? '').trim() || null),
      databaseConnectionDetails: {
        ...(existingConnectionDetails ?? {}),
        ...(input.payload?.databaseConnectionDetails ?? {}),
      },
    });

    const providerValidation = await this.dbConn.validateServiceProviderTarget({
      host: String(providerRouting.dbHost ?? '').trim(),
      port: providerRouting.dbPort,
      databaseName: providerRouting.dbName,
    });
    const canReuseExistingDatabase = await this.canReuseReservedServiceProviderDatabase({
      companyCode: input.companyCode,
      databaseName: providerRouting.dbName,
      validationResult: providerValidation,
    });
    if (!providerValidation.success && !canReuseExistingDatabase) {
      throw new BadRequestException(providerValidation.errorDetails ?? providerValidation.message);
    }
    const effectiveProviderValidation = canReuseExistingDatabase
      ? {
          success: true,
          message: `Database ${tenantReservation?.dbName ?? parsedConnection.dbName} already exists for tenant ${input.companyCode} and will be reused.`,
          checks: {
            hostAccessible: true,
            portAvailable: true,
            databaseNameAvailable: true,
          },
          errorDetails: undefined,
        }
      : providerValidation;

    const provisionedDatabase = await this.runAddTenantScript({
      companyCode: input.companyCode,
      host: String(providerRouting.dbHost ?? '').trim(),
      port: providerRouting.dbPort,
      dbName: providerRouting.dbName,
      contactEmail: input.payload?.contactEmail ?? null,
      contactPersonName: input.tenantAdminSeed?.displayName ?? input.payload?.contactPersonName ?? null,
      tenantAdminCentralUserId: input.tenantAdminSeed?.centralUserId ?? null,
      resetPublicSchema: canReuseExistingDatabase,
    });

    const databaseConnectionDetails = {
      ...(input.payload?.databaseConnectionDetails ?? {}),
      tenantSeq: tenantReservation?.tenantSeq ?? parsedConnection.tenantSeq ?? null,
      host: provisionedDatabase.host,
      port: provisionedDatabase.port,
      databaseName: provisionedDatabase.dbName,
      username: provisionedDatabase.user,
      password: provisionedDatabase.password ?? providerRouting.dbPassword,
      connectionString: provisionedDatabase.connectionString,
      pgVersion: input.payload?.databaseConnectionDetails?.pgVersion ?? null,
      connectionVerified: true,
      validationStatus: effectiveProviderValidation.checks,
      reusedExistingDatabase: canReuseExistingDatabase,
      validatedAt: new Date().toISOString(),
    };

    await this.updateTenantProvisioningDetails({
      tenantId: input.tenantId,
      companyCode: input.companyCode,
      databaseHostingType: 'service-provider',
      tenantSeq: tenantReservation?.tenantSeq ?? parsedConnection.tenantSeq ?? null,
      dbName: provisionedDatabase.dbName,
      dbHost: provisionedDatabase.host,
      dbPort: provisionedDatabase.port,
      dbUser: provisionedDatabase.user,
      dbPassword: provisionedDatabase.password,
      databaseConnectionDetails,
      updatedBy: input.reviewerId,
    });

    return {
      tenantSeq: tenantReservation?.tenantSeq ?? parsedConnection.tenantSeq ?? null,
      dbName: provisionedDatabase.dbName,
      dbHost: provisionedDatabase.host,
      dbPort: provisionedDatabase.port,
      dbUser: provisionedDatabase.user,
      dbPassword: provisionedDatabase.password,
      databaseConnectionDetails,
    };
  }

  private async activateTenantIfNeeded(tenantId: string, updatedBy: string | null): Promise<void> {
    if (!tenantId) return;

    const tenant = await this.getTenantRegistryRowById(tenantId);

    if (!tenant || tenant.status === 'active') {
      return;
    }

    const setFragments: string[] = ['status = $1::tenant_status_enum'];
    const values: any[] = ['active'];

    if (await this.hasColumn('tenant_registry', 'updated_by')) {
      values.push(updatedBy ?? null);
      setFragments.push(`updated_by = $${values.length}`);
    }
    if (await this.hasColumn('tenant_registry', 'updated_at')) {
      values.push(new Date());
      setFragments.push(`updated_at = $${values.length}`);
    }

    values.push(tenantId);
    await this.prisma.$executeRawUnsafe(
      `
        UPDATE tenant_registry
        SET ${setFragments.join(', ')}
        WHERE id = $${values.length}
      `,
      ...values,
    );
  }

  private async ensureTenantForApprovalRequest(request: any, reviewerId: string | null): Promise<string> {
    const requestTenantId = request?.tenant_id ?? request?.tenantId ?? null;
    if (requestTenantId) {
      await this.activateTenantIfNeeded(requestTenantId, reviewerId);
      return requestTenantId;
    }

    const companyCode = String(request?.company_code ?? request?.companyCode ?? '').trim().toUpperCase();
    if (!companyCode) throw new BadRequestException('Approval request is missing company code');

    const existing = await this.resolveExistingTenantIdByCompanyCode(companyCode);
    if (existing) {
      await this.activateTenantIfNeeded(existing, reviewerId);
      return existing;
    }

    const payload = request?.payload ?? {};
    const databaseHostingType = this.normalizeDatabaseHostingType(payload);
    const tenantReservation =
      databaseHostingType === 'service-provider'
        ? await this.resolveTenantSequenceReservation(payload, {
            consume: true,
            companyCode,
          })
        : null;
    const normalizedPayload = this.applyTenantSequenceReservation(payload, tenantReservation);
    const dbFromConnection = this.parseDbConnectionDetails({ ...normalizedPayload, companyCode });
    const hasEnhancedTenantRegistrySchema = await this.hasColumn('tenant_registry', 'company_legal_name_en');

    if (hasEnhancedTenantRegistrySchema) {
      try {

        const enhancedTenantId = await this.createTenantRegistryEnhancedForApproval({
          companyCode,
          payload: normalizedPayload,
          reviewerId,
          tenantSeq: tenantReservation?.tenantSeq ?? normalizedPayload?.tenantSeq ?? null,
          dbInfo: dbFromConnection,
        });
        await this.activateTenantIfNeeded(enhancedTenantId, reviewerId);
        return enhancedTenantId;
      } catch (enhancedError: any) {
        this.logger.warn(
          `[COMPAT] Enhanced tenant_registry insert fallback engaged for ${companyCode}: ${enhancedError?.message}`,
        );
      }
    }

    const normalizedForLegacy = {
      companyCode,
      companyNameEn: normalizedPayload?.companyNameEn ?? 'Company',
      companyNameZh: normalizedPayload?.companyNameZh ?? normalizedPayload?.companyNameEn ?? 'Company',
      primaryDomainName: normalizedPayload?.primaryDomainName ?? companyCode.toLowerCase(),
      countryRegion: normalizedPayload?.countryRegion ?? 'US',
      businessAccountNumber: normalizedPayload?.businessAccountNumber ?? `BAN-${Date.now()}`,
      registeredAddress: normalizedPayload?.registeredAddress ?? 'Address',
      contactPersonName: normalizedPayload?.contactPersonName ?? 'Contact',
      contactPosition: normalizedPayload?.contactPosition ?? null,
      telephoneNumber: normalizedPayload?.telephoneNumber ?? '+10000000000',
      officePhone: normalizedPayload?.officePhone ?? null,
      officeExt: normalizedPayload?.officeExt ?? null,
      mobilePhone: normalizedPayload?.mobilePhone ?? null,
      contactEmail: normalizedPayload?.contactEmail ?? null,
      website: normalizedPayload?.website ?? null,
      registrationPlan: this.normalizePlan(normalizedPayload?.registrationPlan),
      numberOfAuthorizedAccounts: this.normalizeAuthorizedAccounts(normalizedPayload?.numberOfAuthorizedAccounts),
      subscriptionPeriod: String(normalizedPayload?.subscriptionPeriod ?? '1'),
      storageQuota: 100,
      coreServices: normalizedPayload?.coreServices ?? {},
      additionalServices: normalizedPayload?.additionalServices ?? {},
      dbArchitecture: 'standard',
      databaseHostingType: normalizedPayload?.databaseHostingType ?? 'service-provider',
      tenantSeq: tenantReservation?.tenantSeq ?? normalizedPayload?.tenantSeq ?? null,
      databaseConnectionDetails: normalizedPayload?.databaseConnectionDetails ?? null,
      createdBy: reviewerId,
    };

    const legacyTenant = await this.createTenantRegistryLegacy(normalizedForLegacy, {
      host: dbFromConnection.host ?? 'localhost',
      port: 5432,
      dbName: dbFromConnection.dbName,
      user: dbFromConnection.user ?? '',
      password: dbFromConnection.password ?? '',
    });
    await this.activateTenantIfNeeded(legacyTenant.id, reviewerId);
    return legacyTenant.id;
  }

  private async ensureSchemaMigrationForTenant(tenantId: string, companyCode: string, reviewerId: string | null): Promise<void> {
    const existing = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM tenant_schema_migration
      WHERE tenant_id = ${tenantId}
        AND status::text = 'applied'
      LIMIT 1
    `;
    if (existing.length > 0) return;

    await this.prisma.$executeRaw`
      INSERT INTO tenant_schema_migration (
        tenant_id,
        company_code,
        migration_name,
        migration_file,
        status,
        applied_at,
        applied_by,
        notes,
        created_by
      )
      VALUES (
        ${tenantId},
        ${companyCode},
        ${'tenant_onboarding_approval'},
        ${null},
        'applied'::tenant_schema_migration_status_enum,
        ${new Date()},
        ${reviewerId},
        ${'Auto-applied baseline for tenant onboarding approval'},
        ${reviewerId}
      )
    `;
  }

  private async markApprovalRequestStatus(
    requestId: string,
    status: 'approved' | 'rejected',
    reviewerId: string | null,
    comment: string | null,
  ): Promise<void> {
    const reviewedByColumn = await this.resolveColumnName('tenant_user_approval_request', ['reviewed_by', 'reviewedBy']);
    const reviewedAtColumn = await this.resolveColumnName('tenant_user_approval_request', ['reviewed_at', 'reviewedAt']);
    const reviewCommentColumn = await this.resolveColumnName('tenant_user_approval_request', ['review_comment', 'reviewComment']);

    if (reviewedByColumn === 'reviewedBy' && reviewedAtColumn === 'reviewedAt' && reviewCommentColumn === 'reviewComment') {
      if (status === 'approved') {
        await this.prisma.$executeRaw`
          UPDATE tenant_user_approval_request
          SET
            status = 'approved'::tenant_user_approval_status_enum,
            "reviewedBy" = ${reviewerId},
            "reviewedAt" = ${new Date()},
            "reviewComment" = ${comment}
          WHERE id = ${requestId}
        `;
      } else {
        await this.prisma.$executeRaw`
          UPDATE tenant_user_approval_request
          SET
            status = 'rejected'::tenant_user_approval_status_enum,
            "reviewedBy" = ${reviewerId},
            "reviewedAt" = ${new Date()},
            "reviewComment" = ${comment}
          WHERE id = ${requestId}
        `;
      }
      return;
    }

    if (status === 'approved') {
      await this.prisma.$executeRaw`
        UPDATE tenant_user_approval_request
        SET
          status = 'approved'::tenant_user_approval_status_enum,
          reviewed_by = ${reviewerId},
          reviewed_at = ${new Date()},
          review_comment = ${comment}
        WHERE id = ${requestId}
      `;
    } else {
      await this.prisma.$executeRaw`
        UPDATE tenant_user_approval_request
        SET
          status = 'rejected'::tenant_user_approval_status_enum,
          reviewed_by = ${reviewerId},
          reviewed_at = ${new Date()},
          review_comment = ${comment}
        WHERE id = ${requestId}
      `;
    }
  }

  private async markApprovalRequestApproved(requestId: string, reviewerId: string | null, comment: string | null): Promise<void> {
    await this.markApprovalRequestStatus(requestId, 'approved', reviewerId, comment);
  }

  async selfApproveRegistrationRequest(
    requestId: string,
    options?: { reviewedBy?: string | null; reviewedByEmail?: string | null; reviewComment?: string | null },
  ) {
    const rows = await this.prisma.$queryRaw<Array<{ row: any }>>`
      SELECT to_jsonb(t) AS row
      FROM tenant_user_approval_request t
      WHERE t.id = ${requestId}
      LIMIT 1
    `;

    if (!rows?.length) {
      throw new NotFoundException(`Approval request not found: ${requestId}`);
    }

    const request = rows[0].row ?? {};
    const requestStatus = String(request?.status ?? '').toLowerCase();
    if (requestStatus !== 'pending') {
      throw new BadRequestException(`Approval request ${requestId} is not pending (current: ${requestStatus})`);
    }

    const payload = request?.payload ?? {};
    const companyCode = String(request?.company_code ?? request?.companyCode ?? payload?.companyCode ?? '').trim().toUpperCase();
    const databaseHostingType = this.normalizeDatabaseHostingType(payload);
    const tenantReservation =
      databaseHostingType === 'service-provider'
        ? await this.resolveTenantSequenceReservation(payload, {
            consume: true,
            tenantId: request?.tenant_id ?? request?.tenantId ?? null,
            companyCode,
          })
        : null;
    const preparedPayload = this.applyTenantSequenceReservation(payload, tenantReservation);
    const contactEmail = String(payload?.contactEmail ?? '').trim().toLowerCase();
    const contactPersonName = String(payload?.contactPersonName ?? 'Tenant Admin').trim();
    const telephoneNumber = String(payload?.telephoneNumber ?? '+10000000000').trim();
    const reviewerId = await this.resolveCentralUserIdFromActor({
      actorId: options?.reviewedBy ?? (request?.requested_by ?? request?.requestedBy ?? null),
      actorEmail: options?.reviewedByEmail ?? null,
      actorCompanyCode: companyCode || null,
    });
    if (!reviewerId) {
      throw new BadRequestException('Unable to resolve reviewedBy central user');
    }

    if (!companyCode) throw new BadRequestException('Approval request payload missing company code');
    if (!contactEmail) throw new BadRequestException('Approval request payload missing contact email');

    const normalizedForLicense = {
      registrationPlan: this.normalizePlan(preparedPayload?.registrationPlan),
      numberOfAuthorizedAccounts: this.normalizeAuthorizedAccounts(preparedPayload?.numberOfAuthorizedAccounts),
      coreServices: preparedPayload?.coreServices ?? {},
      additionalServices: preparedPayload?.additionalServices ?? {},
      subscriptionPeriod: String(preparedPayload?.subscriptionPeriod ?? '1'),
      createdBy: reviewerId,
    };

    const existingLogin = await this.prisma.login.findFirst({
      where: {
        email: contactEmail,
        companyCode,
      },
    });
    if (existingLogin) {
      if (
        existingLogin.accountType === 'tenant_admin' &&
        String(existingLogin.companyCode ?? '').toUpperCase() === companyCode
      ) {
        const existingTenantId = await this.ensureTenantForApprovalRequest(
          {
            ...request,
            payload: preparedPayload,
          },
          reviewerId,
        );
        await this.attachTenantIdToApprovalRequest(requestId, existingTenantId);
        const existingUsername = await this.generateUniqueUsername(contactEmail, companyCode, 50);
        const existingCentralUser = await this.upsertCentralUserCompat({
          companyCode,
          email: contactEmail,
          username: existingUsername,
          loginId: existingLogin.id,
          displayName: contactPersonName,
          fullName: contactPersonName,
          phoneNumber: telephoneNumber,
          roleCandidates: ['admin', 'tenant_admin', 'superadmin', 'operator'],
          statusCandidates: ['active'],
          tenantId: existingTenantId,
          createdBy: reviewerId,
          updatedBy: reviewerId,
        });
        const existingTenantAdminSeed = this.buildTenantAdminSeedContext({
          contactEmail,
          contactPersonName,
          telephoneNumber,
          centralUserId: existingCentralUser.id,
          username: existingUsername,
        });
        const provisionedDb = await this.provisionTenantDatabaseForApproval({
          tenantId: existingTenantId,
          companyCode,
          payload: preparedPayload,
          reviewerId,
          tenantAdminSeed: existingTenantAdminSeed,
        });
        await this.ensureSchemaMigrationForTenant(existingTenantId, companyCode, reviewerId);
        const validationResult = await this.dbConn.validateDatabaseStructure(existingTenantId);
        if (!validationResult.success) {
          throw new InternalServerErrorException(validationResult.errorDetails ?? validationResult.message);
        }
        await this.syncTenantAdminToTenantDatabase({
          host: String(provisionedDb.dbHost ?? provisionedDb.databaseConnectionDetails?.host ?? 'localhost'),
          port: Number(
            provisionedDb.dbPort ??
              provisionedDb.databaseConnectionDetails?.port ??
              this.normalizePort(process.env.TENANT_DB_PORT ?? 5432),
          ),
          dbName: provisionedDb.dbName,
          username: String(
            provisionedDb.dbUser ??
              provisionedDb.databaseConnectionDetails?.username ??
              provisionedDb.databaseConnectionDetails?.user ??
              'postgres',
          ),
          password: String(
            provisionedDb.dbPassword ??
              provisionedDb.databaseConnectionDetails?.password ??
              process.env.TENANT_DB_PASSWORD ??
              'postgres',
          ),
          centralUserId: existingCentralUser.id,
          email: existingTenantAdminSeed.email,
          displayName: existingTenantAdminSeed.displayName,
          firstName: existingTenantAdminSeed.firstName,
          lastName: existingTenantAdminSeed.lastName,
          phoneNumber: existingTenantAdminSeed.phoneNumber,
          usernameAlias: existingTenantAdminSeed.username,
        });
        const existingLicense = await this.createTenantLicense(existingTenantId, normalizedForLicense);
        if (!existingLicense?.id) {
          throw new InternalServerErrorException('Failed to create tenant license during approval');
        }
        await this.upsertTenantDbProvisionCompat({
          tenantId: existingTenantId,
          companyCode,
          dbName: provisionedDb.dbName,
          dbHost: provisionedDb.dbHost,
          executedBy: reviewerId,
        });

        const reissuedPassword = this.passwordService.generateSecurePassword({ userRole: 'tenant_admin' }).password;
        const reissuedPasswordHash = await this.passwordService.hash(reissuedPassword);
        await this.prisma.login.update({
          where: { id: existingLogin.id },
          data: {
            passwordHash: reissuedPasswordHash,
            status: 'active',
            mfaSkip: false,
            mfaSkipReason: 'PASSWORD_SETUP_REQUIRED',
            mfaMethod: 'email',
          },
        });
        const credential = await this.sendInitialCredentialEmail({
          email: contactEmail,
          loginId: existingLogin.id,
          companyCode,
          accountType: 'tenant_admin',
        });

        await this.markApprovalRequestApproved(
          requestId,
          reviewerId,
          options?.reviewComment ?? 'Auto-approved: tenant admin login already exists (credentials reissued)',
        );
        return {
          success: true,
          requestId,
          tenantId: existingTenantId,
          companyCode,
          centralUserId: existingCentralUser.id,
          loginId: existingLogin.id,
          email: contactEmail,
          credentialDelivery: credential.delivery,
          credentialEmail: credential.maskedEmail,
          alreadyProvisioned: true,
          dbName: provisionedDb.dbName,
          dbHost: provisionedDb.dbHost,
          subscribedServices: this.getSelectedServiceLabels(preparedPayload),
          message: 'Tenant admin account already exists. A one-time password setup link was emailed.',
        };
      }
      throw new ConflictException(`Login email already exists in company ${companyCode}: ${contactEmail}`);
    }

    const tenantId = await this.ensureTenantForApprovalRequest(
      {
        ...request,
        payload: preparedPayload,
      },
      reviewerId,
    );
    await this.attachTenantIdToApprovalRequest(requestId, tenantId);

    const tempPassword = this.passwordService.generateSecurePassword({ userRole: 'tenant_admin' }).password;
    const passwordHash = await this.passwordService.hash(tempPassword);
    const username = await this.generateUniqueUsername(contactEmail, companyCode, 50);
    let login: { id: string };
    try {
      login = await this.prisma.login.create({
        data: {
          companyCode,
          accountType: 'tenant_admin',
          email: contactEmail,
          passwordHash,
          status: 'active',
          mfaSkip: false,
          mfaSkipReason: 'PASSWORD_SETUP_REQUIRED',
          mfaMethod: 'email',
          createdBy: reviewerId,
        },
        select: { id: true },
      });
    } catch (error: any) {
      if (error?.code !== 'P2002') {
        throw error;
      }

      const existingSameCompany = await this.prisma.login.findFirst({
        where: { companyCode, email: contactEmail },
        select: { id: true, accountType: true },
      });
      if (!existingSameCompany?.id) {
        throw new ConflictException(
          `Login email already exists under a different company: ${contactEmail}. Ensure login uniqueness migration is applied.`,
        );
      }
      if (existingSameCompany.accountType !== 'tenant_admin') {
        throw new ConflictException(
          `Login email already exists in company ${companyCode} with different account type: ${contactEmail}`,
        );
      }

      login = await this.prisma.login.update({
        where: { id: existingSameCompany.id },
        data: {
          passwordHash,
          status: 'active',
          mfaSkip: false,
          mfaSkipReason: 'PASSWORD_SETUP_REQUIRED',
          mfaMethod: 'email',
        },
        select: { id: true },
      });
    }
    const centralUser = await this.upsertCentralUserCompat({
      companyCode,
      email: contactEmail,
      username,
      loginId: login.id,
      displayName: contactPersonName,
      fullName: contactPersonName,
      phoneNumber: telephoneNumber,
      roleCandidates: ['admin', 'tenant_admin', 'superadmin', 'operator'],
      statusCandidates: ['active'],
      tenantId,
      createdBy: reviewerId,
      updatedBy: reviewerId,
    });
    const tenantAdminSeed = this.buildTenantAdminSeedContext({
      contactEmail,
      contactPersonName,
      telephoneNumber,
      centralUserId: centralUser.id,
      username,
    });
    const provisionedDb = await this.provisionTenantDatabaseForApproval({
      tenantId,
      companyCode,
      payload: preparedPayload,
      reviewerId,
      tenantAdminSeed,
    });
    await this.ensureSchemaMigrationForTenant(tenantId, companyCode, reviewerId);
    const validationResult = await this.dbConn.validateDatabaseStructure(tenantId);
    if (!validationResult.success) {
      throw new InternalServerErrorException(validationResult.errorDetails ?? validationResult.message);
    }
    await this.syncTenantAdminToTenantDatabase({
      host: String(provisionedDb.dbHost ?? provisionedDb.databaseConnectionDetails?.host ?? 'localhost'),
      port: Number(
        provisionedDb.dbPort ??
          provisionedDb.databaseConnectionDetails?.port ??
          this.normalizePort(process.env.TENANT_DB_PORT ?? 5432),
      ),
      dbName: provisionedDb.dbName,
      username: String(
        provisionedDb.dbUser ??
          provisionedDb.databaseConnectionDetails?.username ??
          provisionedDb.databaseConnectionDetails?.user ??
          'postgres',
      ),
      password: String(
        provisionedDb.dbPassword ??
          provisionedDb.databaseConnectionDetails?.password ??
          process.env.TENANT_DB_PASSWORD ??
          'postgres',
      ),
      centralUserId: centralUser.id,
      email: tenantAdminSeed.email,
      displayName: tenantAdminSeed.displayName,
      firstName: tenantAdminSeed.firstName,
      lastName: tenantAdminSeed.lastName,
      phoneNumber: tenantAdminSeed.phoneNumber,
      usernameAlias: tenantAdminSeed.username,
    });

    const createdLicense = await this.createTenantLicense(tenantId, normalizedForLicense);
    if (!createdLicense?.id) {
      throw new InternalServerErrorException('Failed to create tenant license during approval');
    }
    await this.upsertTenantDbProvisionCompat({
      tenantId,
      companyCode,
      dbName: provisionedDb.dbName,
      dbHost: provisionedDb.dbHost,
      executedBy: reviewerId,
    });

    await this.markApprovalRequestApproved(
      requestId,
      reviewerId,
      options?.reviewComment ?? 'Self-approved and tenant admin account provisioned',
    );

    let credentialDelivery: 'email' | 'failed' = 'email';
    let credentialEmail: string | null = null;
    try {
      const credential = await this.sendInitialCredentialEmail({
        email: contactEmail,
        loginId: login.id,
        companyCode,
        accountType: 'tenant_admin',
      });
      credentialEmail = credential.maskedEmail;
    } catch (emailError: any) {
      credentialDelivery = 'failed';
      this.logger.error(
        `[SELF-APPROVE] Tenant admin login created but credential email failed for ${contactEmail}: ${emailError?.message ?? emailError}`,
      );
    }

    return {
      success: true,
      requestId,
      tenantId,
      licenseId: createdLicense.id,
      centralUserId: centralUser.id,
      loginId: login.id,
      companyCode,
      email: contactEmail,
      dbName: provisionedDb.dbName,
      dbHost: provisionedDb.dbHost,
      credentialDelivery,
      credentialEmail,
      subscribedServices: this.getSelectedServiceLabels(preparedPayload),
      message:
        credentialDelivery === 'email'
          ? 'Approval completed. Tenant admin account created and a one-time password setup link was sent by email.'
          : 'Approval completed. Tenant admin account created, but credential email delivery failed. Please resend from auth tools.',
    };
  }

  async submit(payload: any) {
    const normalized = this.normalizeSubmitPayload(payload);
    normalized.createdBy = await this.resolveCentralUserIdFromActor({
      actorId: normalized.createdBy ?? null,
      actorEmail: payload?.createdByEmail ?? null,
      actorCompanyCode: normalized.companyCode,
    });
    this.logger.debug(`[SUBMIT] Starting for ${normalized.companyCode}`);

    await this.validation.validateCreate({
      companyName: normalized.companyNameEn,
      companyCode: normalized.companyCode,
      email: normalized.contactEmail,
    });
    await this.companyCodeValidation.check(normalized.companyCode);

    if (!normalized.createLoginAccount) {
      const existingTenantId = await this.resolveExistingTenantIdByCompanyCode(normalized.companyCode);
      const pendingRequest = await this.findPendingRegistrationRequestByCompanyCode(normalized.companyCode);
      let preparedNormalized = normalized;
      if (normalized.databaseHostingType === 'service-provider') {
        const existingReservation = this.extractTenantSequenceReservation(pendingRequest?.payload);
        const persistedReservation = await this.findExistingTenantSequenceReservation({
          tenantId: existingTenantId,
          companyCode: normalized.companyCode,
        });
        const reservation = persistedReservation
          ? { tenantSeq: persistedReservation.tenantSeq, dbName: persistedReservation.dbName }
          : pendingRequest?.id
          ? await this.resolveTenantSequenceReservation(pendingRequest?.payload ?? normalized, {
              consume: !existingReservation,
              tenantId: existingTenantId,
              companyCode: normalized.companyCode,
            })
          : await this.reserveNextTenantSequence();
        preparedNormalized = this.applyTenantSequenceReservation(normalized, reservation);
      }
      const requestPayload = this.buildRegistrationRequestPayload(preparedNormalized);
      let pendingArtifacts:
        | {
            tenant: { id: string };
            license: any;
            admin: { id: string; email: string } | null;
            dbInfo: any;
          }
        | null = null;

      try {
        pendingArtifacts = await this.ensurePendingRegistrationArtifacts({
          normalized,
          preparedNormalized,
          existingTenantId,
        });

        let registrationRequest: any;
        let registrationRequestUpdated = false;

        if (pendingRequest?.id) {
          const updated = await this.updateRegistrationRequestPayload(pendingRequest.id, requestPayload);
          await this.attachTenantIdToApprovalRequest(updated.id, pendingArtifacts.tenant.id);
          registrationRequest = {
            id: updated.id,
            tenantId: pendingArtifacts.tenant.id,
            companyCode: normalized.companyCode,
            status: 'pending',
            payload: requestPayload,
          };
          registrationRequestUpdated = true;
          this.logger.log(`✅ Registration request updated: ${registrationRequest.id}`);
        } else {
          await this.quota.checkAndConsume({ companyCode: normalized.companyCode });
          registrationRequest = await this.createRegistrationRequest(
            preparedNormalized,
            pendingArtifacts.tenant.id,
          );
          this.logger.log(`✅ Registration request created: ${registrationRequest.id}`);
        }

        this.logger.log(
          `ℹ️ Deferred tenant DB provisioning, schema migration, and routing activation until approval for request: ${registrationRequest.id}`,
        );

        return {
          success: true,
          message: registrationRequestUpdated
            ? 'Pending tenant registration request updated successfully. Central tenant records were refreshed and DB provisioning remains pending approval.'
            : 'Tenant registration request submitted successfully. Central tenant records were created and DB provisioning is pending approval.',
          registrationId: registrationRequest.id,
          tenant: pendingArtifacts.tenant,
          registrationRequest,
          license: pendingArtifacts.license,
          admin: pendingArtifacts.admin,
          dbInfo: pendingArtifacts.dbInfo,
        };
      } catch (error) {
        if (!existingTenantId && !pendingRequest?.id && pendingArtifacts?.tenant?.id) {
          await this.rollbackPendingRegistrationArtifacts({
            tenantId: pendingArtifacts.tenant.id,
            companyCode: normalized.companyCode,
            contactEmail: preparedNormalized.contactEmail,
          });
        }
        throw error;
      }
    }

    await this.quota.checkAndConsume({ companyCode: normalized.companyCode });

    const hashedPassword = normalized.password ? await this.passwordService.hash(normalized.password) : '';
    const tenantReservation =
      normalized.databaseHostingType === 'service-provider'
        ? await this.resolveTenantSequenceReservation(normalized, {
            consume: true,
            companyCode: normalized.companyCode,
          })
        : null;
    const preparedNormalized = this.applyTenantSequenceReservation(normalized, tenantReservation);

    const dbInfo = await this.dbConn.provisionDatabase({
      companyCode: preparedNormalized.companyCode,
      companyName: preparedNormalized.companyNameEn,
      dbName:
        preparedNormalized.databaseHostingType === 'service-provider'
          ? tenantReservation?.dbName ?? preparedNormalized.databaseConnectionDetails?.databaseName ?? null
          : preparedNormalized.databaseConnectionDetails?.databaseName ?? null,
    });
    this.logger.log(`✅ Database provisioned: ${dbInfo.dbName}`);

    const persistedDbInfo = this.normalizePersistedTenantRouting({
      databaseHostingType: preparedNormalized.databaseHostingType,
      tenantSeq: tenantReservation?.tenantSeq ?? null,
      dbName: dbInfo.dbName,
      dbHost: dbInfo.host,
      dbPort: dbInfo.port,
      dbUser: dbInfo.user,
      dbPassword: dbInfo.password,
      databaseConnectionDetails: preparedNormalized.databaseConnectionDetails,
    });

    // STEP 1: Create TenantRegistry in central DB
    let tenantReg: any;
    const hasEnhancedTenantRegistrySchema = await this.hasColumn('tenant_registry', 'company_legal_name_en');
    if (hasEnhancedTenantRegistrySchema) {
      tenantReg = await this.prisma.tenantRegistry.create({
        data: {
          companyCode: normalized.companyCode,
          companyLegalNameEn: preparedNormalized.companyNameEn,
          companyLocalName: preparedNormalized.companyNameZh,
          businessAccountNumber: preparedNormalized.businessAccountNumber,
          primaryDomainName: preparedNormalized.primaryDomainName,
          countryRegion: preparedNormalized.countryRegion,
          registeredAddress: preparedNormalized.registeredAddress,
          contactPersonName: preparedNormalized.contactPersonName,
          contactPosition: preparedNormalized.contactPosition,
          telephoneNumber: preparedNormalized.telephoneNumber,
          officePhone: preparedNormalized.officePhone,
          officeExt: preparedNormalized.officeExt,
          mobilePhone: preparedNormalized.mobilePhone,
          contactEmail: preparedNormalized.contactEmail,
          website: preparedNormalized.website,
          registrationPlan: preparedNormalized.registrationPlan,
          subscriptionPeriod: preparedNormalized.subscriptionPeriod,
          numberOfAuthorizedAccounts: preparedNormalized.numberOfAuthorizedAccounts,
          coreServices: preparedNormalized.coreServices,
          additionalServices: preparedNormalized.additionalServices,
          databaseHostingType: preparedNormalized.databaseHostingType,
          databaseConnectionDetails: persistedDbInfo.databaseConnectionDetails,
          preferredLanguage: preparedNormalized.preferredLanguage,
          tenantSeq: persistedDbInfo.tenantSeq != null ? BigInt(persistedDbInfo.tenantSeq) : undefined,
          status: 'provisioning',
          createdBy: preparedNormalized.createdBy,
        },
        select: {
          id: true,
          companyCode: true,
          registrationPlan: true,
          status: true,
          createdBy: true,
        },
      });
    } else {
      this.logger.warn(
        'Legacy tenant_registry schema detected (missing company_legal_name_en). ' +
          'Using compatibility insert path. Please run central DB migration script.',
      );
      tenantReg = await this.createTenantRegistryLegacy(preparedNormalized, {
        host: persistedDbInfo.dbHost ?? dbInfo.host,
        port: persistedDbInfo.dbPort,
        dbName: persistedDbInfo.dbName,
        user: persistedDbInfo.dbUser ?? dbInfo.user,
        password: persistedDbInfo.dbPassword ?? dbInfo.password,
      });
    }
    this.logger.log(`✅ Tenant registry created: ${tenantReg.id}`);

    await this.syncTenantDbRoutingTables({
      tenantId: tenantReg.id,
      companyCode: preparedNormalized.companyCode,
      dbHost: persistedDbInfo.dbHost,
      dbPort: persistedDbInfo.dbPort,
      dbName: persistedDbInfo.dbName,
      dbUser: persistedDbInfo.dbUser,
      dbPassword: persistedDbInfo.dbPassword,
      updatedBy: preparedNormalized.createdBy ?? null,
    });

    // STEP 2: Create TenantLicense so subscription data is persisted in license table.
    const license = await this.createTenantLicense(tenantReg.id, normalized);
    if (!license) {
      throw new InternalServerErrorException('Failed to create tenant license record');
    }
    this.logger.log(`✅ Tenant license created: ${license.id}`);

    // Ensure tenant is fully login-eligible for tenant_admin accounts.
    await this.activateTenantIfNeeded(tenantReg.id, normalized.createdBy ?? null);
    await this.ensureSchemaMigrationForTenant(tenantReg.id, normalized.companyCode, normalized.createdBy ?? null);

    let adminUser: any = null;
    if (normalized.createLoginAccount && hashedPassword && normalized.contactEmail) {
      // STEP 3: Optional account creation path (disabled for registration-only flows).
      const adminUsername = await this.generateUniqueUsername(normalized.contactEmail, normalized.companyCode, 50);
      const login = await this.prisma.login.create({
        data: {
          companyCode: normalized.companyCode,
          accountType: 'tenant_admin',
          email: normalized.contactEmail,
          passwordHash: hashedPassword,
          status: 'active',
          mfaSkip: false,
          mfaMethod: 'email',
          createdBy: normalized.createdBy,
        },
      });
      const upsertedAdmin = await this.upsertCentralUserCompat({
        companyCode: normalized.companyCode,
        email: normalized.contactEmail,
        username: adminUsername,
        loginId: login.id,
        displayName: normalized.contactPersonName,
        fullName: normalized.contactPersonName,
        phoneNumber: normalized.telephoneNumber,
        roleCandidates: ['admin', 'tenant_admin', 'superadmin', 'operator'],
        statusCandidates: ['active'],
        tenantId: tenantReg.id,
        createdBy: normalized.createdBy,
        updatedBy: normalized.createdBy,
      });
      adminUser = {
        id: upsertedAdmin.id,
        email: normalized.contactEmail,
      };
      this.logger.log(`✅ Central admin user created: ${adminUser.id}`);

      // STEP 4: Create Login record for authentication
      this.logger.log(`✅ Login record created for ${normalized.contactEmail}`);

      // STEP 5: Log to audit trail
      await this.logAuditTrail(
        adminUser.id,
        normalized.createdBy ?? adminUser.id,
        'tenant_admin_created',
        tenantReg.id
      );
    }

    return {
      tenant: tenantReg,
      registrationRequest: null,
      license,
      admin: adminUser,
      dbInfo,
    };
  }

  private async logAuditTrail(
    userId: string,
    createdBy: string,
    action: string,
    tenantId?: string,
  ): Promise<void> {
    try {
      await this.writeCentralAuditLogCompat({
        tenantId: tenantId ?? null,
        userId,
        action,
        entityType: 'central_user',
        entityId: userId,
        workflowType: 'self_approval',
        tableName: 'central_user',
        recordId: userId,
        summary: `${action} central_user ${userId}`,
        details: {
          targetUserId: userId,
          userRole: 'tenant_admin',
          complianceFlags: ['ISO_27001', 'USER_CREATION'],
        },
        createdBy,
      });
    } catch (error) {
      this.logger.error('Failed to create audit log:', error);
    }
  }




    async createTenantAdmin(payload: any): Promise<any> {
    if (!payload?.email) throw new Error('Missing email');

    const adminRecord = {
      id: `central-admin-${Date.now()}`,
      email: payload.email,
      name: payload.name ?? null,
      companyCode: payload.companyCode ?? null,
      roles: payload.roles ?? ['TENANT_ADMIN'],
      createdAt: new Date().toISOString(),
      dbInfo: payload.dbInfo ?? null,
    };

    // Persist if repository/ORM exists:
    // if (this.repository) return this.repository.save(adminRecord);
    console.log('Created central admin record:', adminRecord);
    this.logger.log(`Created central admin ${adminRecord.email}`);
    return adminRecord;
  }
  /**
   * Create a new central admin user
   * This implements the self-approval workflow for central_admin creation
   * 
   * @param createDto - Central admin creation data
   * @param createdBy - User ID of the creator (must be central_admin)
   * @returns Created user information including temporary password if auto-generated
   */
  async createCentralAdmin(
    createDto: CreateCentralAdminDto,
    createdBy: string,
  ): Promise<CreatedUser> {
    // Validate input data
    await this.validateCentralAdminData(createDto);

    // Check for duplicate email
    await this.checkDuplicateEmail(createDto.contactEmail);

    // Generate or validate password
    const password = await this.handlePassword(createDto);

    // Hash the password
    const passwordHash = await this.hashPassword(password);

    // Generate username from email
    const username = this.generateUsername(createDto.contactEmail);

    try {
      // Create login record for authentication
      const login = await this.createLoginRecord(
        { email: createDto.contactEmail },
        passwordHash,
        createdBy,
      );
      // Create central_user record
      const centralUser = await this.upsertCentralUserCompat({
        companyCode: 'CENTRAL',
        email: createDto.contactEmail,
        username,
        loginId: login.id,
        displayName: createDto.fullName,
        fullName: createDto.fullName,
        phoneNumber: createDto.phoneNumber,
        roleCandidates: ['superadmin', 'admin'],
        statusCandidates: ['active'],
        notes: createDto.notes,
        createdBy,
        updatedBy: createdBy,
      });

      // Log audit trail
      await this.logAuditTrail(centralUser.id, createdBy, 'central_admin_created');

      // Return created user information
      return {
        id: centralUser.id,
        email: createDto.contactEmail,
        fullName: createDto.fullName,
        role: 'central_admin',
        temporaryPassword: createDto.passwordOption === 'auto' ? password : undefined,
        createdAt: new Date(),
      };
    } catch (error) {
      // Handle database errors
      if (error.code === 'P2002') {
        // Unique constraint violation
        throw new ConflictException('A user with this email or username already exists');
      }
      throw new InternalServerErrorException('Failed to create central admin user');
    }
  }

  

  /**
   * Check for duplicate email in both central_user and login tables
   */
  private async checkDuplicateEmail(email: string, companyCode = 'CENTRAL'): Promise<void> {
    // Check central_user table
    const existingUserId = await this.findActiveCentralUserIdByEmail({
      email,
      companyCode,
    });

    if (existingUserId) {
      throw new ConflictException('A user with this email already exists');
    }

    // Check login table
    const existingLogin = await this.prisma.login.findFirst({
      where: {
        email,
        companyCode,
      },
    });

    if (existingLogin) {
      throw new ConflictException('A login account with this email already exists');
    }
  }

  /**
   * Handle password generation or validation
   */
  private async handlePassword(createDto: CreateCentralAdminDto): Promise<string> {
    if (createDto.passwordOption === 'manual') {
      if (!createDto.manualPassword) {
        throw new BadRequestException('Manual password is required when passwordOption is "manual"');
      }
      return createDto.manualPassword;
    } else {
      // Auto-generate secure password
      const generated = this.passwordService.generateSecurePassword({
        length: 12,
        includeUppercase: true,
        includeLowercase: true,
        includeNumbers: true,
        includeSpecialChars: true,
        excludeAmbiguous: true,
        userRole: 'central_admin',
      });

      if (!generated.isValid) {
        // This should not happen, but handle it gracefully
        throw new InternalServerErrorException('Failed to generate secure password');
      }

      return generated.password;
    }
  }

  /**
   * Hash password using bcrypt
   */
  private async hashPassword(password: string): Promise<string> {
    const saltRounds = 10;
    return bcrypt.hash(password, saltRounds);
  }

  /**
   * Generate username from email
   */
  private generateUsername(email: string): string {
    // Extract username part from email and sanitize
    const username = email.split('@')[0].toLowerCase();
    // Add timestamp to ensure uniqueness
    const timestamp = Date.now().toString(36);
    return `${username}_${timestamp}`;
  }

  /**
   * Create login record for authentication
   */
  private async createLoginRecord(
    centralUser: any,
    passwordHash: string,
    createdBy: string,
  ): Promise<{ id: string }> {
    return this.prisma.login.create({
      data: {
        email: centralUser.email,
        passwordHash,
        companyCode: 'CENTRAL', // Central admins use 'CENTRAL' as company code
        accountType: 'central_admin',
        status: 'active',
        mfaSkip: false, // Require MFA for central admins
        mfaMethod: 'email',
        createdBy,
        failedAttempts: 0,
      },
      select: { id: true },
    });
  }




  /**
   * Get central admin by ID
   */
  async getCentralAdminById(id: string): Promise<any> {
    const user = await this.prisma.centralUser.findFirst({
      where: {
        id,
        role: 'superadmin',
        isDeleted: false,
      },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        phoneNumber: true,
        role: true,
        status: true,
        administrativePrivileges: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
        createdBy: true,
      },
    });

    if (!user) {
      throw new BadRequestException('Central admin user not found');
    }

    return user;
  }

  /**
   * Get all central admin users
   */
  async getAllCentralAdmins(): Promise<any[]> {
    return this.prisma.centralUser.findMany({
      where: {
        role: 'superadmin',
        isDeleted: false,
      },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        phoneNumber: true,
        role: true,
        status: true,
        administrativePrivileges: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Update central admin user
   */
  async updateCentralAdmin(
    id: string,
    updateData: Partial<CreateCentralAdminDto>,
    updatedBy: string,
  ): Promise<CreatedUser> {
    // Verify user exists
    const existingUser = await this.getCentralAdminById(id);

    // Validate update data
    if (updateData.contactEmail && updateData.contactEmail !== existingUser.email) {
      await this.checkDuplicateEmail(updateData.contactEmail);
    }

    // Update user
    const updatedUser = await this.prisma.centralUser.update({
      where: { id },
      data: {
        fullName: updateData.fullName,
        email: updateData.contactEmail,
        phoneNumber: updateData.phoneNumber,
        administrativePrivileges: updateData.administrativePrivileges,
        notes: updateData.notes,
        updatedBy,
        updatedAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        createdAt: true,
      },
    });

    // Log audit trail
    await this.logAuditTrail(id, updatedBy, 'central_admin_updated');

    return {
      id: updatedUser.id,
      email: updatedUser.email,
      fullName: updatedUser.fullName,
      role: 'central_admin',
      createdAt: updatedUser.createdAt,
    };
  }

  /**
   * Deactivate central admin user (soft delete)
   */
  async deactivateCentralAdmin(id: string, deletedBy: string): Promise<void> {
    // Verify user exists
    await this.getCentralAdminById(id);

    // Soft delete user
    await this.prisma.centralUser.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedBy,
        deletedAt: new Date(),
        status: 'inactive',
      },
      select: { id: true },
    });

    // Deactivate login
    await this.prisma.login.updateMany({
      where: {
        email: (await this.prisma.centralUser.findUnique({ where: { id }, select: { email: true } })).email,
        companyCode: 'CENTRAL',
        accountType: 'central_admin',
      },
      data: {
        status: 'disabled',
      },
    });

    // Log audit trail
    await this.logAuditTrail(id, deletedBy, 'central_admin_deactivated');
  }

  /**
   * Reactivate central admin user
   */
  async reactivateCentralAdmin(id: string, reactivatedBy: string): Promise<void> {
    const user = await this.prisma.centralUser.findFirst({
      where: {
        id,
        role: 'superadmin',
      },
      select: {
        id: true,
        email: true,
      },
    });

    if (!user) {
      throw new BadRequestException('Central admin user not found');
    }

    // Reactivate user
    await this.prisma.centralUser.update({
      where: { id },
      data: {
        isDeleted: false,
        deletedBy: null,
        deletedAt: null,
        status: 'active',
        updatedBy: reactivatedBy,
        updatedAt: new Date(),
      },
      select: { id: true },
    });

    // Reactivate login
    await this.prisma.login.updateMany({
      where: {
        email: user.email,
        companyCode: 'CENTRAL',
        accountType: 'central_admin',
      },
      data: {
        status: 'active',
      },
    });

    // Log audit trail
    await this.logAuditTrail(id, reactivatedBy, 'central_admin_reactivated');
  }

  /**
   * Reset central admin password
   */
  async resetCentralAdminPassword(
    id: string,
    newPassword: string,
    resetBy: string,
  ): Promise<string> {
    // Verify user exists
    const user = await this.getCentralAdminById(id);

    // Validate new password
    const validation = this.passwordService.validatePasswordStrength(
      newPassword,
      'central_admin',
    );

    if (!validation.isValid) {
      throw new BadRequestException({
        message: 'Password does not meet security requirements',
        failedRequirements: validation.failedRequirements,
        suggestions: this.passwordService.generatePasswordSuggestions(
          validation.failedRequirements,
          'central_admin',
        ),
      });
    }

    // Hash new password
    const passwordHash = await this.hashPassword(newPassword);

    // central_user stores profile/identity; credentials are stored in login only
    await this.prisma.centralUser.update({
      where: { id },
      data: {
        updatedBy: resetBy,
        updatedAt: new Date(),
      },
      select: { id: true },
    });

    // Update password in login table
    await this.prisma.login.updateMany({
      where: {
        email: user.email,
        companyCode: 'CENTRAL',
        accountType: 'central_admin',
      },
      data: {
        passwordHash,
      },
    });

    // Log audit trail
    await this.logAuditTrail(id, resetBy, 'central_admin_password_reset');

    return 'Password reset successfully';
  }
}
