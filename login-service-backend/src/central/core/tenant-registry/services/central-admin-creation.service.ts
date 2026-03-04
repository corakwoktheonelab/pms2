import { Injectable, ConflictException, BadRequestException, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';
import { PasswordService } from './password.service';
import { DatabaseConnectionService } from './database-connection.service';
import { QuotaManagementService } from './quota-management.service';
import { CompanyCodeValidationService } from './company-code-validation.service';
import { ValidationService } from './validation.service';
import { CreateCentralAdminDto } from '../dto/create-central-admin.dto';
import { CreatedUser } from '../interfaces/user-creation.interface';
import { MfaService } from '../../../auth/services/mfa.service';
import * as bcrypt from 'bcrypt';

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
  ) {}

  
   /**
   * Validate central admin creation data
   */
  private async validateCentralAdminData(createDto: CreateCentralAdminDto): Promise<void> {
    // Use this.validation instead of this.validationService
    const emailValidation = await this.validation.validateEmail({
      email: createDto.contactEmail,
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

    const connectionDetails =
      payload?.databaseConnectionDetails ??
      (databaseHostingType === 'self-hosted'
        ? {
            connectionString: payload?.pgConnectionString ?? null,
            pgVersion: payload?.pgVersion ?? null,
            connectionVerified: Boolean(payload?.pgOwnershipConfirmed),
          }
        : null);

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
      telephoneNumber: payload?.contactTelephone ?? payload?.telephoneNumber ?? payload?.contactPhone ?? '+1234567890',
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
        select: { email: true },
      });
      if (login?.email) {
        const byLoginEmail = await this.prisma.centralUser.findUnique({
          where: { email: login.email.toLowerCase() },
          select: { id: true },
        });
        if (byLoginEmail?.id) return byLoginEmail.id;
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
  }): Promise<string | null> {
    const actorId = input.actorId?.trim() || null;
    const actorEmail = input.actorEmail?.trim().toLowerCase() || null;

    if (actorId) {
      const byId = await this.prisma.centralUser.findUnique({
        where: { id: actorId },
        select: { id: true },
      });
      if (byId?.id) return byId.id;

      const login = await this.prisma.login.findUnique({
        where: { id: actorId },
        select: { email: true },
      });
      if (login?.email) {
        const byLoginEmail = await this.prisma.centralUser.findUnique({
          where: { email: login.email.toLowerCase() },
          select: { id: true },
        });
        if (byLoginEmail?.id) return byLoginEmail.id;
      }
    }

    if (actorEmail) {
      const byEmail = await this.prisma.centralUser.findUnique({
        where: { email: actorEmail },
        select: { id: true },
      });
      if (byEmail?.id) return byEmail.id;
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
    email: string;
    username: string;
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
    const email = String(input.email ?? '').trim().toLowerCase();
    if (!email) {
      throw new BadRequestException('central_user email is required');
    }

    const [
      hasUsername,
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

    const existingRows = await this.prisma.$queryRaw<Array<{ id: string }>>`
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

  private async createTenantRegistryEnhancedForApproval(input: {
    companyCode: string;
    payload: any;
    reviewerId: string | null;
    dbInfo: { dbName: string; host: string | null; user: string | null; password: string | null };
  }): Promise<string> {
    const normalizedPlan = this.normalizePlan(input.payload?.registrationPlan);
    const normalizedHostingType =
      String(input.payload?.databaseHostingType ?? '').toLowerCase() === 'self-hosted'
        ? 'self-hosted'
        : 'service-provider';
    const normalizedAccounts = this.normalizeAuthorizedAccounts(input.payload?.numberOfAuthorizedAccounts);
    const statusValue = await this.resolveTenantStatusValue();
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
    const tenantStatusValue = await this.resolveTenantStatusValue(['active', 'provisioning', 'suspended', 'terminated']);

    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      INSERT INTO tenant_registry (
        company_code,
        company_legal_name,
        company_local_name,
        primary_domain,
        country_region,
        business_account_number,
        registered_address,
        contact_person_name,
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
        db_name,
        db_host,
        db_user,
        db_password,
        status,
        created_by
      )
      VALUES (
        ${normalized.companyCode},
        ${normalized.companyNameEn},
        ${normalized.companyNameZh},
        ${normalized.primaryDomainName},
        ${normalized.countryRegion},
        ${normalized.businessAccountNumber},
        ${normalized.registeredAddress},
        ${normalized.contactPersonName},
        ${normalized.telephoneNumber},
        ${normalized.contactEmail},
        ${normalized.website},
        CAST(${normalized.registrationPlan} AS tenant_plan_enum),
        ${normalized.numberOfAuthorizedAccounts},
        ${safeSubscriptionYears},
        ${normalized.storageQuota},
        ${JSON.stringify(enabledModules)}::jsonb,
        CAST(${normalized.dbArchitecture} AS db_architecture_enum),
        CAST(${dbOwnership} AS db_ownership_enum),
        ${normalized.databaseConnectionDetails?.pgVersion ?? null},
        ${dbInfo.dbName},
        ${dbInfo.host},
        ${dbInfo.user},
        ${dbInfo.password},
        CAST(${tenantStatusValue} AS tenant_status_enum),
        ${normalized.createdBy}
      )
      RETURNING id
    `;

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
      telephoneNumber: normalized.telephoneNumber,
      contactEmail: normalized.contactEmail,
      website: normalized.website,
      registrationPlan: normalized.registrationPlan,
      subscriptionPeriod: normalized.subscriptionPeriod,
      numberOfAuthorizedAccounts: normalized.numberOfAuthorizedAccounts,
      coreServices: normalized.coreServices,
      additionalServices: normalized.additionalServices,
      databaseHostingType: normalized.databaseHostingType,
      databaseConnectionDetails: normalized.databaseConnectionDetails,
      preferredLanguage: normalized.preferredLanguage,
      requestedAt: new Date().toISOString(),
    };
  }

  private async findPendingRegistrationRequestByCompanyCode(companyCode: string): Promise<{ id: string } | null> {
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT t.id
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
    return rows?.[0] ?? null;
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

    const normalizeJsonValue = (value: any): any => {
      if (value == null) return null;
      if (typeof value === 'string') {
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      }
      return value;
    };

    const tenants = rows.map((r) => {
      const raw = r.row ?? {};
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
        telephoneNumber:
          raw.telephone_number ?? raw.telephoneNumber ?? raw.contact_phone_number ?? raw.contactPhoneNumber ?? null,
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
        coreServices: normalizeJsonValue(raw.core_services ?? raw.coreServices ?? raw.enabled_modules ?? raw.features),
        additionalServices: normalizeJsonValue(raw.additional_services ?? raw.additionalServices),
        databaseHostingType:
          raw.database_hosting_type ?? raw.databaseHostingType ?? raw.db_ownership ?? raw.dbOwnership ?? null,
        databaseConnectionDetails: normalizeJsonValue(raw.database_connection_details ?? raw.databaseConnectionDetails),
        preferredLanguage: raw.preferred_language ?? raw.preferredLanguage ?? null,
        dbName: raw.db_name ?? raw.dbName ?? null,
        dbHost: raw.db_host ?? raw.dbHost ?? null,
        status: raw.status ?? null,
        provisionedAt: raw.provisioned_at ?? raw.provisionedAt ?? null,
        createdAt: raw.created_at ?? raw.createdAt ?? null,
        updatedAt: raw.updated_at ?? raw.updatedAt ?? null,
      };
    });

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

      const emailValidation = await this.validation.validateEmail({ email: contactEmail });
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

    const reviewerId = await this.resolveCentralUserIdFromActor({
      actorId: decision?.reviewedBy ?? null,
      actorEmail: decision?.reviewedByEmail ?? null,
    });
    if (!reviewerId) {
      throw new BadRequestException('Unable to resolve reviewedBy central user');
    }

    if (requestedStatus === 'rejected') {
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

    const tenantId = String(request?.tenant_id ?? request?.tenantId ?? requestPayload?.tenantId ?? '').trim();
    const companyCode = String(
      request?.company_code ?? request?.companyCode ?? requestPayload?.companyCode ?? '',
    )
      .trim()
      .toUpperCase();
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

    let temporaryPassword: string;
    if (passwordOption === 'manual' && manualPassword) {
      const validation = this.passwordService.validatePasswordStrength(manualPassword, 'tenant_user');
      if (!validation.isValid) {
        throw new BadRequestException(validation.message || 'Manual password does not meet security requirements');
      }
      temporaryPassword = manualPassword;
    } else {
      temporaryPassword = this.passwordService.generateSecurePassword({ userRole: 'tenant_user' }).password;
    }

    const existingLogin = await this.prisma.login.findFirst({
      where: {
        email: contactEmail,
        companyCode,
      },
    });
    if (existingLogin) {
      if (
        existingLogin.accountType === 'tenant_user' &&
        String(existingLogin.companyCode ?? '').toUpperCase() === companyCode
      ) {
        const passwordHash = await this.passwordService.hash(temporaryPassword);
        await this.prisma.login.update({
          where: { id: existingLogin.id },
          data: {
            passwordHash,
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
          accountType: 'tenant_user',
        });

        await this.markApprovalRequestStatus(
          requestId,
          'approved',
          reviewerId,
          decision?.reviewComment ?? 'Approved by central admin (reissued credentials)',
        );

        return {
          success: true,
          requestId,
          status: 'approved',
          tenantId,
          companyCode,
          centralUserId: null,
          loginId: existingLogin.id,
          email: contactEmail,
          credentialDelivery: credential.delivery,
          credentialEmail: credential.maskedEmail,
          alreadyProvisioned: true,
          message: 'Tenant user login already exists. A one-time password setup link was emailed.',
        };
      }

      throw new ConflictException(`Login email already exists in company ${companyCode}: ${contactEmail}`);
    }

    const passwordHash = await this.passwordService.hash(temporaryPassword);
    const username = await this.generateUniqueUsername(contactEmail, companyCode, 50);
    const centralUser = await this.upsertCentralUserCompat({
      email: contactEmail,
      username,
      displayName: fullName,
      fullName,
      phoneNumber,
      roleCandidates: ['operator', 'tenant_user', 'admin', 'user'],
      statusCandidates: ['active'],
      tenantId,
      notes: JSON.stringify({ roleAssignment, permissions }),
      createdBy: reviewerId,
      updatedBy: reviewerId,
    });

    const login = await this.prisma.login.create({
      data: {
        companyCode,
        accountType: 'tenant_user',
        email: contactEmail,
        passwordHash,
        status: 'active',
        mfaSkip: false,
        mfaSkipReason: 'PASSWORD_SETUP_REQUIRED',
        mfaMethod: 'email',
        createdBy: reviewerId,
      },
    });

    const credential = await this.sendInitialCredentialEmail({
      email: contactEmail,
      loginId: login.id,
      companyCode,
      accountType: 'tenant_user',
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
      tenantId,
      companyCode,
      centralUserId: centralUser.id,
      loginId: login.id,
      email: contactEmail,
      credentialDelivery: credential.delivery,
      credentialEmail: credential.maskedEmail,
      fullName,
      roleAssignment,
      permissions,
      message: 'Tenant user account created. A one-time password setup link was sent by email.',
    };
  }

  private parseDbConnectionDetails(payload: any): { dbName: string; host: string | null; user: string | null; password: string | null } {
    const connectionString = payload?.databaseConnectionDetails?.connectionString;
    if (!connectionString || typeof connectionString !== 'string') {
      return {
        dbName: `tenant_${String(payload?.companyCode ?? 'tenant').toLowerCase()}_${Date.now()}`,
        host: null,
        user: null,
        password: null,
      };
    }

    try {
      const parsed = new URL(connectionString);
      const dbName = parsed.pathname?.replace(/^\//, '') || `tenant_${Date.now()}`;
      return {
        dbName,
        host: parsed.hostname || null,
        user: parsed.username || null,
        password: parsed.password || null,
      };
    } catch {
      return {
        dbName: `tenant_${String(payload?.companyCode ?? 'tenant').toLowerCase()}_${Date.now()}`,
        host: null,
        user: null,
        password: null,
      };
    }
  }

  private async ensureTenantForApprovalRequest(request: any, reviewerId: string | null): Promise<string> {
    const requestTenantId = request?.tenant_id ?? request?.tenantId ?? null;
    if (requestTenantId) return requestTenantId;

    const companyCode = String(request?.company_code ?? request?.companyCode ?? '').toUpperCase();
    if (!companyCode) throw new BadRequestException('Approval request is missing company code');

    const existing = await this.resolveExistingTenantIdByCompanyCode(companyCode);
    if (existing) return existing;

    const payload = request?.payload ?? {};
    const dbFromConnection = this.parseDbConnectionDetails({ ...payload, companyCode });
    const hasEnhancedTenantRegistrySchema = await this.hasColumn('tenant_registry', 'company_legal_name_en');

    if (hasEnhancedTenantRegistrySchema) {
      try {
        const enhancedTenantId = await this.createTenantRegistryEnhancedForApproval({
          companyCode,
          payload,
          reviewerId,
          dbInfo: dbFromConnection,
        });
        return enhancedTenantId;
      } catch (enhancedError: any) {
        this.logger.warn(
          `[COMPAT] Enhanced tenant_registry insert fallback engaged for ${companyCode}: ${enhancedError?.message}`,
        );
      }
    }

    const normalizedForLegacy = {
      companyCode,
      companyNameEn: payload?.companyNameEn ?? 'Company',
      companyNameZh: payload?.companyNameZh ?? payload?.companyNameEn ?? 'Company',
      primaryDomainName: payload?.primaryDomainName ?? companyCode.toLowerCase(),
      countryRegion: payload?.countryRegion ?? 'US',
      businessAccountNumber: payload?.businessAccountNumber ?? `BAN-${Date.now()}`,
      registeredAddress: payload?.registeredAddress ?? 'Address',
      contactPersonName: payload?.contactPersonName ?? 'Contact',
      telephoneNumber: payload?.telephoneNumber ?? '+10000000000',
      contactEmail: payload?.contactEmail ?? null,
      website: payload?.website ?? null,
      registrationPlan: this.normalizePlan(payload?.registrationPlan),
      numberOfAuthorizedAccounts: this.normalizeAuthorizedAccounts(payload?.numberOfAuthorizedAccounts),
      subscriptionPeriod: String(payload?.subscriptionPeriod ?? '1'),
      storageQuota: 100,
      coreServices: payload?.coreServices ?? {},
      additionalServices: payload?.additionalServices ?? {},
      dbArchitecture: 'standard',
      databaseHostingType: payload?.databaseHostingType ?? 'service-provider',
      databaseConnectionDetails: payload?.databaseConnectionDetails ?? null,
      createdBy: reviewerId,
    };

    const legacyTenant = await this.createTenantRegistryLegacy(normalizedForLegacy, {
      host: dbFromConnection.host ?? 'localhost',
      port: 5432,
      dbName: dbFromConnection.dbName,
      user: dbFromConnection.user ?? '',
      password: dbFromConnection.password ?? '',
    });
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
    const companyCode = String(request?.company_code ?? request?.companyCode ?? payload?.companyCode ?? '').toUpperCase();
    const contactEmail = String(payload?.contactEmail ?? '').trim().toLowerCase();
    const contactPersonName = String(payload?.contactPersonName ?? 'Tenant Admin').trim();
    const telephoneNumber = String(payload?.telephoneNumber ?? '+10000000000').trim();
    const reviewerId = await this.resolveCentralUserIdFromActor({
      actorId: options?.reviewedBy ?? (request?.requested_by ?? request?.requestedBy ?? null),
      actorEmail: options?.reviewedByEmail ?? null,
    });
    if (!reviewerId) {
      throw new BadRequestException('Unable to resolve reviewedBy central user');
    }

    if (!companyCode) throw new BadRequestException('Approval request payload missing company code');
    if (!contactEmail) throw new BadRequestException('Approval request payload missing contact email');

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
          tenantId: request?.tenant_id ?? request?.tenantId ?? null,
          companyCode,
          loginId: existingLogin.id,
          email: contactEmail,
          credentialDelivery: credential.delivery,
          credentialEmail: credential.maskedEmail,
          alreadyProvisioned: true,
          message: 'Tenant admin account already exists. A one-time password setup link was emailed.',
        };
      }
      throw new ConflictException(`Login email already exists in company ${companyCode}: ${contactEmail}`);
    }

    const tenantId = await this.ensureTenantForApprovalRequest(request, reviewerId);

    const normalizedForLicense = {
      registrationPlan: this.normalizePlan(payload?.registrationPlan),
      numberOfAuthorizedAccounts: this.normalizeAuthorizedAccounts(payload?.numberOfAuthorizedAccounts),
      coreServices: payload?.coreServices ?? {},
      additionalServices: payload?.additionalServices ?? {},
      subscriptionPeriod: String(payload?.subscriptionPeriod ?? '1'),
      createdBy: reviewerId,
    };
    await this.ensureSchemaMigrationForTenant(tenantId, companyCode, reviewerId);

    const tempPassword = this.passwordService.generateSecurePassword({ userRole: 'tenant_admin' }).password;
    const passwordHash = await this.passwordService.hash(tempPassword);
    const username = await this.generateUniqueUsername(contactEmail, companyCode, 50);
    const centralUser = await this.upsertCentralUserCompat({
      email: contactEmail,
      username,
      displayName: contactPersonName,
      fullName: contactPersonName,
      phoneNumber: telephoneNumber,
      roleCandidates: ['admin', 'tenant_admin', 'superadmin', 'operator'],
      statusCandidates: ['active'],
      tenantId,
      createdBy: reviewerId,
      updatedBy: reviewerId,
    });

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

    const createdLicense = await this.createTenantLicense(tenantId, normalizedForLicense);
    if (!createdLicense?.id) {
      throw new InternalServerErrorException('Failed to create tenant license during approval');
    }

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
      credentialDelivery,
      credentialEmail,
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
      const requestPayload = this.buildRegistrationRequestPayload(normalized);

      let registrationRequest: any;
      let registrationRequestUpdated = false;

      if (pendingRequest?.id) {
        const updated = await this.updateRegistrationRequestPayload(pendingRequest.id, requestPayload);
        registrationRequest = {
          id: updated.id,
          tenantId: existingTenantId,
          companyCode: normalized.companyCode,
          status: 'pending',
          payload: requestPayload,
        };
        registrationRequestUpdated = true;
        this.logger.log(`✅ Registration request updated: ${registrationRequest.id}`);
      } else {
        await this.quota.checkAndConsume({ companyCode: normalized.companyCode });
        registrationRequest = await this.createRegistrationRequest(normalized, existingTenantId);
        this.logger.log(`✅ Registration request created: ${registrationRequest.id}`);
      }

      const license: any = null;
      this.logger.log(
        `ℹ️ Deferred tenant_license activation until approval for request: ${registrationRequest.id}`,
      );

      return {
        success: true,
        message: registrationRequestUpdated
          ? 'Pending tenant registration request updated successfully'
          : 'Tenant registration request submitted successfully',
        registrationId: registrationRequest.id,
        tenant: null,
        registrationRequest,
        license,
        admin: null,
        dbInfo: null,
      };
    }

    await this.quota.checkAndConsume({ companyCode: normalized.companyCode });

    const hashedPassword = normalized.password ? await this.passwordService.hash(normalized.password) : '';

    const dbInfo = await this.dbConn.provisionDatabase({
      companyCode: normalized.companyCode,
      companyName: normalized.companyNameEn,
    });
    this.logger.log(`✅ Database provisioned: ${dbInfo.dbName}`);

    // STEP 1: Create TenantRegistry in central DB
    let tenantReg: any;
    const hasEnhancedTenantRegistrySchema = await this.hasColumn('tenant_registry', 'company_legal_name_en');
    if (hasEnhancedTenantRegistrySchema) {
      tenantReg = await this.prisma.tenantRegistry.create({
        data: {
          companyCode: normalized.companyCode,
          companyLegalNameEn: normalized.companyNameEn,
          companyLocalName: normalized.companyNameZh,
          businessAccountNumber: normalized.businessAccountNumber,
          primaryDomainName: normalized.primaryDomainName,
          countryRegion: normalized.countryRegion,
          registeredAddress: normalized.registeredAddress,
          contactPersonName: normalized.contactPersonName,
          telephoneNumber: normalized.telephoneNumber,
          contactEmail: normalized.contactEmail,
          website: normalized.website,
          registrationPlan: normalized.registrationPlan,
          subscriptionPeriod: normalized.subscriptionPeriod,
          numberOfAuthorizedAccounts: normalized.numberOfAuthorizedAccounts,
          coreServices: normalized.coreServices,
          additionalServices: normalized.additionalServices,
          databaseHostingType: normalized.databaseHostingType,
          databaseConnectionDetails: normalized.databaseConnectionDetails,
          preferredLanguage: normalized.preferredLanguage,
          dbName: dbInfo.dbName,
          dbHost: dbInfo.host,
          dbUser: dbInfo.user,
          dbPassword: dbInfo.password,
          status: 'provisioning',
          createdBy: normalized.createdBy,
        },
      });
    } else {
      this.logger.warn(
        'Legacy tenant_registry schema detected (missing company_legal_name_en). ' +
          'Using compatibility insert path. Please run central DB migration script.',
      );
      tenantReg = await this.createTenantRegistryLegacy(normalized, dbInfo);
    }
    this.logger.log(`✅ Tenant registry created: ${tenantReg.id}`);

    // STEP 2: Create TenantLicense so subscription data is persisted in license table.
    const license = await this.createTenantLicense(tenantReg.id, normalized);
    if (!license) {
      throw new InternalServerErrorException('Failed to create tenant license record');
    }
    this.logger.log(`✅ Tenant license created: ${license.id}`);

    let adminUser: any = null;
    if (normalized.createLoginAccount && hashedPassword && normalized.contactEmail) {
      // STEP 3: Optional account creation path (disabled for registration-only flows).
      const adminUsername = await this.generateUniqueUsername(normalized.contactEmail, normalized.companyCode, 50);
      const upsertedAdmin = await this.upsertCentralUserCompat({
        email: normalized.contactEmail,
        username: adminUsername,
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
      await this.prisma.login.create({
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
      await this.prisma.centralAuditLog.create({
        data: {
          userId,
          action,
          entityType: 'central_user',
          entityId: userId,
          workflowType: 'self_approval',
          tableName: 'central_user',
          recordId: userId,
          ipAddress: '0.0.0.0',
          userAgent: 'system',
          details: {
            targetUserId: userId,
            userRole: 'tenant_admin',
          },
          complianceFlags: ['ISO_27001', 'USER_CREATION'],
          tenantId,
          createdBy,
        },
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
      // Create central_user record
      const centralUser = await this.upsertCentralUserCompat({
        email: createDto.contactEmail,
        username,
        displayName: createDto.fullName,
        fullName: createDto.fullName,
        phoneNumber: createDto.phoneNumber,
        roleCandidates: ['superadmin', 'admin'],
        statusCandidates: ['active'],
        notes: createDto.notes,
        createdBy,
        updatedBy: createdBy,
      });

      // Create login record for authentication
      await this.createLoginRecord(
        { email: createDto.contactEmail },
        passwordHash,
        createdBy,
      );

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
  private async checkDuplicateEmail(email: string): Promise<void> {
    // Check central_user table
    const existingUser = await this.prisma.centralUser.findFirst({
      where: {
        email,
        isDeleted: false,
      },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException('A user with this email already exists');
    }

    // Check login table
    const existingLogin = await this.prisma.login.findFirst({
      where: {
        email,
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
  ): Promise<void> {
    await this.prisma.login.create({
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
