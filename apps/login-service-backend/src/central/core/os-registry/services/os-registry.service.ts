import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';

type UserClaims = Record<string, any>;

type ManifestService = {
  id: string;
  appId: string;
  serviceKey: string | null;
  title: string;
  badge: string | null;
  description: string | null;
  entry: string;
  iconUrl: string | null;
  kind: string;
  authMode: string;
  requiresCentralAdmin: boolean;
  searchKeywords: string[];
};

type AdminTranslationInput = {
  locale: string;
  title: string;
  badge: string | null;
  description: string | null;
  searchKeywords: string[];
};

type AdminServiceInput = {
  environmentCode: string;
  appId: string;
  serviceKey: string | null;
  kind: string;
  launchUrl: string;
  iconUrl: string | null;
  authMode: string;
  sortOrder: number;
  requiresCentralAdmin: boolean;
  allowedAccountTypes: string[];
  allowedDisplayRoleKeys: string[];
  allowedCompanyCodes: string[];
  allowedTenantRoleNames: string[];
  searchKeywords: string[];
  isEnabled: boolean;
  translations: AdminTranslationInput[];
};

@Injectable()
export class OsRegistryService {
  constructor(
    private readonly prisma: CentralPrismaService,
    private readonly configService: ConfigService,
  ) {}

  getAdminContext() {
    const currentEnvironment = this.resolveCurrentEnvironment();
    return {
      currentEnvironment,
      visibleEnvironments: this.resolveVisibleEnvironments(currentEnvironment),
    };
  }

  async requireActiveServiceKey(serviceKey: string) {
    const normalizedServiceKey = this.normalizeToken(serviceKey);
    if (!normalizedServiceKey) {
      throw new UnauthorizedException('serviceKey is required');
    }

    const currentEnvironment = this.resolveCurrentEnvironment();
    const service = await this.prisma.osServiceRegistry.findMany({
      where: {
        environmentCode: {
          in: this.resolveVisibleEnvironments(currentEnvironment),
        },
        serviceKey: normalizedServiceKey,
        isEnabled: true,
        isDeleted: false,
        deletedAt: null,
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const matched = this.pickPreferredServiceVariant(service, currentEnvironment);

    if (!matched) {
      throw new UnauthorizedException('Unknown or inactive serviceKey');
    }

    return matched;
  }

  async getManifestForUser(userClaims: UserClaims, locale?: string) {
    const resolvedLocale = this.resolveLocale(locale);
    const currentEnvironment = this.resolveCurrentEnvironment();
    const services = await this.prisma.osServiceRegistry.findMany({
      where: {
        environmentCode: {
          in: this.resolveVisibleEnvironments(currentEnvironment),
        },
        isEnabled: true,
        isDeleted: false,
        deletedAt: null,
      },
      include: {
        translations: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ locale: 'asc' }],
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const visibleServices = this
      .collapseServiceVariants(services, currentEnvironment)
      .filter((service) => this.canAccessService(service, userClaims))
      .sort((left, right) => this.compareRegistryEntries(left, right, currentEnvironment))
      .map((service) => this.toManifestService(service, resolvedLocale));

    return {
      manifestVersion: 1,
      locale: resolvedLocale,
      generatedAt: new Date().toISOString(),
      services: visibleServices,
    };
  }

  async listAdminServices() {
    const currentEnvironment = this.resolveCurrentEnvironment();
    const services = await this.prisma.osServiceRegistry.findMany({
      where: {
        environmentCode: {
          in: this.resolveVisibleEnvironments(currentEnvironment),
        },
        isDeleted: false,
        deletedAt: null,
      },
      include: {
        translations: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ locale: 'asc' }],
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { appId: 'asc' }],
    });

    return services
      .sort((left, right) => this.compareRegistryEntries(left, right, currentEnvironment))
      .map((service) => this.toAdminService(service));
  }

  async createAdminService(input: Record<string, any>, actorClaims: UserClaims) {
    const actorId = await this.resolveActorCentralUserId(actorClaims);
    const prepared = this.prepareAdminInput(input, null, null);

    const existing = await this.prisma.osServiceRegistry.findUnique({
      where: this.registryUniqueWhere(prepared.environmentCode, prepared.appId),
    });

    if (existing && !existing.isDeleted && existing.deletedAt === null) {
      throw new ConflictException(`appId already exists: ${prepared.appId}`);
    }

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();

      if (existing) {
        await tx.osServiceRegistry.update({
          where: { id: existing.id },
          data: {
            environmentCode: prepared.environmentCode,
            serviceKey: prepared.serviceKey,
            kind: prepared.kind,
            launchUrl: prepared.launchUrl,
            iconUrl: prepared.iconUrl,
            authMode: prepared.authMode,
            sortOrder: prepared.sortOrder,
            requiresCentralAdmin: prepared.requiresCentralAdmin,
            allowedAccountTypes: prepared.allowedAccountTypes,
            allowedDisplayRoleKeys: prepared.allowedDisplayRoleKeys,
            allowedCompanyCodes: prepared.allowedCompanyCodes,
            allowedTenantRoleNames: prepared.allowedTenantRoleNames,
            searchKeywords: prepared.searchKeywords,
            isEnabled: prepared.isEnabled,
            updatedBy: actorId,
            updatedAt: now,
            deletedBy: null,
            deletedAt: null,
            isDeleted: false,
          },
        });
      } else {
        await tx.osServiceRegistry.create({
          data: {
            environmentCode: prepared.environmentCode,
            appId: prepared.appId,
            serviceKey: prepared.serviceKey,
            kind: prepared.kind,
            launchUrl: prepared.launchUrl,
            iconUrl: prepared.iconUrl,
            authMode: prepared.authMode,
            sortOrder: prepared.sortOrder,
            requiresCentralAdmin: prepared.requiresCentralAdmin,
            allowedAccountTypes: prepared.allowedAccountTypes,
            allowedDisplayRoleKeys: prepared.allowedDisplayRoleKeys,
            allowedCompanyCodes: prepared.allowedCompanyCodes,
            allowedTenantRoleNames: prepared.allowedTenantRoleNames,
            searchKeywords: prepared.searchKeywords,
            isEnabled: prepared.isEnabled,
            createdBy: actorId,
            updatedBy: actorId,
          },
        });
      }

      const revived = await tx.osServiceRegistry.findUnique({
        where: this.registryUniqueWhere(prepared.environmentCode, prepared.appId),
      });

      if (!revived) {
        throw new NotFoundException(`Failed to create OS service: ${prepared.appId}`);
      }

      await this.syncTranslationsTx(tx, revived.id, prepared.translations, actorId);
      return this.fetchAdminServiceByAppIdTx(tx, prepared.appId, prepared.environmentCode);
    });
  }

  async updateAdminService(appId: string, input: Record<string, any>, actorClaims: UserClaims) {
    const actorId = await this.resolveActorCentralUserId(actorClaims);
    const normalizedAppId = this.normalizeAppId(appId);
    const prepared = this.prepareAdminInput(
      input,
      normalizedAppId,
      this.optionalString(input?.environmentCode),
    );

    const existing = await this.prisma.osServiceRegistry.findUnique({
      where: this.registryUniqueWhere(prepared.environmentCode, normalizedAppId),
    });

    if (!existing || existing.isDeleted || existing.deletedAt !== null) {
      throw new NotFoundException(`OS service not found: ${normalizedAppId}`);
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.osServiceRegistry.update({
        where: { id: existing.id },
        data: {
          environmentCode: prepared.environmentCode,
          serviceKey: prepared.serviceKey,
          kind: prepared.kind,
          launchUrl: prepared.launchUrl,
          iconUrl: prepared.iconUrl,
          authMode: prepared.authMode,
          sortOrder: prepared.sortOrder,
          requiresCentralAdmin: prepared.requiresCentralAdmin,
          allowedAccountTypes: prepared.allowedAccountTypes,
          allowedDisplayRoleKeys: prepared.allowedDisplayRoleKeys,
          allowedCompanyCodes: prepared.allowedCompanyCodes,
          allowedTenantRoleNames: prepared.allowedTenantRoleNames,
          searchKeywords: prepared.searchKeywords,
          isEnabled: prepared.isEnabled,
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      await this.syncTranslationsTx(tx, existing.id, prepared.translations, actorId);
      return this.fetchAdminServiceByAppIdTx(tx, normalizedAppId, prepared.environmentCode);
    });
  }

  async deleteAdminService(appId: string, environmentCode: string | undefined, actorClaims: UserClaims) {
    const actorId = await this.resolveActorCentralUserId(actorClaims);
    const normalizedAppId = this.normalizeAppId(appId);
    const normalizedEnvironmentCode = this.normalizeEnvironmentCode(environmentCode);

    const existing = await this.prisma.osServiceRegistry.findUnique({
      where: this.registryUniqueWhere(normalizedEnvironmentCode, normalizedAppId),
    });

    if (!existing || existing.isDeleted || existing.deletedAt !== null) {
      throw new NotFoundException(`OS service not found: ${normalizedAppId}`);
    }

    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.osServiceI18n.updateMany({
        where: {
          serviceId: existing.id,
          isDeleted: false,
          deletedAt: null,
        },
        data: {
          updatedBy: actorId,
          updatedAt: now,
          deletedBy: actorId,
          deletedAt: now,
          isDeleted: true,
        },
      });

      await tx.osServiceRegistry.update({
        where: { id: existing.id },
        data: {
          isEnabled: false,
          updatedBy: actorId,
          updatedAt: now,
          deletedBy: actorId,
          deletedAt: now,
          isDeleted: true,
        },
      });
    });

    return {
      success: true,
      appId: normalizedAppId,
      environmentCode: normalizedEnvironmentCode,
    };
  }

  private toManifestService(service: any, locale: string): ManifestService {
    const translation = this.pickTranslation(service.translations || [], locale);
    const localizedKeywords = this.readStringArray(translation?.searchKeywords);
    const baseKeywords = this.readStringArray(service.searchKeywords);
    const searchKeywords = Array.from(
      new Set(
        [...baseKeywords, ...localizedKeywords]
          .map((value) => String(value || '').trim())
          .filter(Boolean),
      ),
    );

    return {
      id: String(service.appId || ''),
      appId: String(service.appId || ''),
      serviceKey: service.serviceKey ? String(service.serviceKey) : null,
      title: String(translation?.title || service.appId || ''),
      badge: translation?.badge ? String(translation.badge) : null,
      description: translation?.description ? String(translation.description) : null,
      entry: String(service.launchUrl || ''),
      iconUrl: service.iconUrl ? String(service.iconUrl) : null,
      kind: String(service.kind || 'micro'),
      authMode: String(service.authMode || 'none'),
      requiresCentralAdmin: Boolean(service.requiresCentralAdmin),
      searchKeywords,
    };
  }

  private toAdminService(service: any) {
    return {
      id: String(service.id || ''),
      environmentCode: String(service.environmentCode || this.sharedEnvironment()),
      appId: String(service.appId || ''),
      serviceKey: service.serviceKey ? String(service.serviceKey) : null,
      kind: String(service.kind || 'micro'),
      launchUrl: String(service.launchUrl || ''),
      iconUrl: service.iconUrl ? String(service.iconUrl) : null,
      authMode: String(service.authMode || 'none'),
      sortOrder: Number(service.sortOrder || 0),
      requiresCentralAdmin: Boolean(service.requiresCentralAdmin),
      allowedAccountTypes: this.readStringArray(service.allowedAccountTypes),
      allowedDisplayRoleKeys: this.readStringArray(service.allowedDisplayRoleKeys),
      allowedCompanyCodes: this.readStringArray(service.allowedCompanyCodes),
      allowedTenantRoleNames: this.readStringArray(service.allowedTenantRoleNames),
      searchKeywords: this.readStringArray(service.searchKeywords),
      isEnabled: Boolean(service.isEnabled),
      createdAt: service.createdAt,
      updatedAt: service.updatedAt,
      translations: Array.isArray(service.translations)
        ? service.translations.map((translation: any) => ({
            id: String(translation.id || ''),
            locale: String(translation.locale || ''),
            title: String(translation.title || ''),
            badge: translation.badge ? String(translation.badge) : null,
            description: translation.description ? String(translation.description) : null,
            searchKeywords: this.readStringArray(translation.searchKeywords),
          }))
        : [],
    };
  }

  private async syncTranslationsTx(
    tx: any,
    serviceId: string,
    translations: AdminTranslationInput[],
    actorId: string | null,
  ) {
    const now = new Date();

    for (const translation of translations) {
      const active = await tx.osServiceI18n.findFirst({
        where: {
          serviceId,
          locale: translation.locale,
          isDeleted: false,
          deletedAt: null,
        },
      });

      if (active) {
        await tx.osServiceI18n.update({
          where: { id: active.id },
          data: {
            title: translation.title,
            badge: translation.badge,
            description: translation.description,
            searchKeywords: translation.searchKeywords,
            updatedBy: actorId,
            updatedAt: now,
            deletedBy: null,
            deletedAt: null,
            isDeleted: false,
          },
        });
        continue;
      }

      const deleted = await tx.osServiceI18n.findFirst({
        where: {
          serviceId,
          locale: translation.locale,
          isDeleted: true,
        },
        orderBy: [{ updatedAt: 'desc' }],
      });

      if (deleted) {
        await tx.osServiceI18n.update({
          where: { id: deleted.id },
          data: {
            title: translation.title,
            badge: translation.badge,
            description: translation.description,
            searchKeywords: translation.searchKeywords,
            updatedBy: actorId,
            updatedAt: now,
            deletedBy: null,
            deletedAt: null,
            isDeleted: false,
          },
        });
        continue;
      }

      await tx.osServiceI18n.create({
        data: {
          serviceId,
          locale: translation.locale,
          title: translation.title,
          badge: translation.badge,
          description: translation.description,
          searchKeywords: translation.searchKeywords,
          createdBy: actorId,
          updatedBy: actorId,
        },
      });
    }
  }

  private async fetchAdminServiceByAppIdTx(tx: any, appId: string, environmentCode: string) {
    const service = await tx.osServiceRegistry.findUnique({
      where: this.registryUniqueWhere(environmentCode, appId),
      include: {
        translations: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ locale: 'asc' }],
        },
      },
    });

    if (!service || service.isDeleted || service.deletedAt !== null) {
      throw new NotFoundException(`OS service not found: ${appId}`);
    }

    return this.toAdminService(service);
  }

  private async resolveActorCentralUserId(claims: UserClaims): Promise<string | null> {
    const email = String(claims?.email || '').trim();
    const username = String(claims?.username || '').trim();

    if (email || username) {
      const actor = await this.prisma.centralUser.findFirst({
        where: {
          isDeleted: false,
          deletedAt: null,
          OR: [
            ...(email ? [{ email: { equals: email, mode: 'insensitive' as const } }] : []),
            ...(username ? [{ username: { equals: username, mode: 'insensitive' as const } }] : []),
          ],
        },
        select: { id: true },
      });

      if (actor?.id) {
        return actor.id;
      }
    }

    const systemUser = await this.prisma.centralUser.findFirst({
      where: {
        username: 'system',
        isDeleted: false,
        deletedAt: null,
      },
      select: { id: true },
    });

    return systemUser?.id || null;
  }

  private prepareAdminInput(
    input: Record<string, any>,
    fallbackAppId: string | null,
    fallbackEnvironmentCode: string | null,
  ): AdminServiceInput {
    const environmentCode = this.normalizeEnvironmentCode(
      input?.environmentCode ?? fallbackEnvironmentCode,
    );
    const appId = this.normalizeAppId(input?.appId ?? fallbackAppId);
    const serviceKey = this.normalizeToken(input?.serviceKey) || null;
    const kind = this.normalizeChoice(input?.kind, 'micro');
    const launchUrl = this.requireString(input?.launchUrl, 'launchUrl');
    const iconUrl = this.optionalString(input?.iconUrl);
    const authMode = this.normalizeChoice(input?.authMode, 'none');
    const sortOrder = this.normalizeInteger(input?.sortOrder, 1000);
    const requiresCentralAdmin = this.toBoolean(input?.requiresCentralAdmin, false);
    const isEnabled = this.toBoolean(input?.isEnabled, true);
    const allowedAccountTypes = this.normalizeList(input?.allowedAccountTypes, { lowerCase: true });
    const allowedDisplayRoleKeys = this.normalizeList(input?.allowedDisplayRoleKeys, { lowerCase: true });
    const allowedCompanyCodes = this.normalizeList(input?.allowedCompanyCodes, { upperCase: true });
    const allowedTenantRoleNames = this.normalizeList(input?.allowedTenantRoleNames, { lowerCase: true });
    const searchKeywords = this.normalizeList(input?.searchKeywords);
    const translations = this.normalizeTranslations(input?.translations);

    if (authMode === 'sso-session-ticket' && !serviceKey) {
      throw new BadRequestException('serviceKey is required when authMode is sso-session-ticket');
    }

    if (translations.length === 0) {
      throw new BadRequestException('At least one translation is required');
    }

    return {
      environmentCode,
      appId,
      serviceKey,
      kind,
      launchUrl,
      iconUrl,
      authMode,
      sortOrder,
      requiresCentralAdmin,
      allowedAccountTypes,
      allowedDisplayRoleKeys,
      allowedCompanyCodes,
      allowedTenantRoleNames,
      searchKeywords,
      isEnabled,
      translations,
    };
  }

  private normalizeTranslations(input: unknown): AdminTranslationInput[] {
    if (!Array.isArray(input)) {
      return [];
    }

    const seen = new Set<string>();
    const normalized: AdminTranslationInput[] = [];

    input.forEach((raw) => {
      const locale = this.normalizeLocale((raw as Record<string, any>)?.locale);
      if (!locale || seen.has(locale)) {
        return;
      }

      const title = this.requireString((raw as Record<string, any>)?.title, `translation[${locale}].title`);
      normalized.push({
        locale,
        title,
        badge: this.optionalString((raw as Record<string, any>)?.badge),
        description: this.optionalString((raw as Record<string, any>)?.description),
        searchKeywords: this.normalizeList((raw as Record<string, any>)?.searchKeywords),
      });
      seen.add(locale);
    });

    return normalized;
  }

  private canAccessService(service: any, userClaims: UserClaims): boolean {
    const companyCode = this.normalizeToken(userClaims?.companyCode).toUpperCase();
    const accountType = this.normalizeToken(userClaims?.accountType);
    const displayRoleKey = this.normalizeToken(userClaims?.displayRoleKey);
    const tenantRoleName = this.normalizeToken(userClaims?.tenantRoleName);
    const systemRole = this.normalizeToken(userClaims?.systemRole);
    const isCentralAdmin =
      companyCode === 'ADMIN' &&
      (
        !accountType ||
        accountType === 'central_admin' ||
        displayRoleKey === 'system_admin' ||
        systemRole === 'system_admin'
      );

    if (
      service.requiresCentralAdmin &&
      !isCentralAdmin
    ) {
      return false;
    }

    return (
      this.matchesPolicy(this.readStringArray(service.allowedCompanyCodes), companyCode, {
        normalize: (value) => value.toUpperCase(),
      }) &&
      this.matchesPolicy(this.readStringArray(service.allowedAccountTypes), accountType) &&
      this.matchesPolicy(
        this.readStringArray(service.allowedDisplayRoleKeys),
        displayRoleKey,
      ) &&
      this.matchesPolicy(
        this.readStringArray(service.allowedTenantRoleNames),
        tenantRoleName,
      )
    );
  }

  private pickTranslation(translations: any[], locale: string) {
    if (!Array.isArray(translations) || translations.length === 0) {
      return null;
    }

    const requested = this.resolveLocale(locale);
    const requestedBase = requested.split('-')[0];
    const fallbackLocales = [requested, requestedBase, 'zh-Hant', 'zh', 'en'];

    for (const candidate of fallbackLocales) {
      const match = translations.find(
        (translation) =>
          this.normalizeToken(translation?.locale) === this.normalizeToken(candidate),
      );
      if (match) {
        return match;
      }
    }

    return translations[0] || null;
  }

  private collapseServiceVariants(services: any[], currentEnvironment: string) {
    const byAppId = new Map<string, any>();

    services.forEach((service) => {
      const appId = String(service?.appId || '').trim();
      if (!appId) {
        return;
      }

      const existing = byAppId.get(appId);
      if (!existing) {
        byAppId.set(appId, service);
        return;
      }

      const preferred = this.pickPreferredServiceVariant(
        [existing, service],
        currentEnvironment,
      );
      byAppId.set(appId, preferred || existing);
    });

    return Array.from(byAppId.values());
  }

  private pickPreferredServiceVariant(services: any[], currentEnvironment: string) {
    if (!Array.isArray(services) || services.length === 0) {
      return null;
    }

    return [...services].sort((left, right) => this.compareRegistryEntries(left, right, currentEnvironment))[0] || null;
  }

  private compareRegistryEntries(left: any, right: any, currentEnvironment: string) {
    const environmentRankDelta =
      this.environmentRank(left?.environmentCode, currentEnvironment) -
      this.environmentRank(right?.environmentCode, currentEnvironment);
    if (environmentRankDelta !== 0) {
      return environmentRankDelta;
    }

    const sortOrderDelta = Number(left?.sortOrder || 0) - Number(right?.sortOrder || 0);
    if (sortOrderDelta !== 0) {
      return sortOrderDelta;
    }

    return String(left?.appId || '').localeCompare(String(right?.appId || ''));
  }

  private environmentRank(value: unknown, currentEnvironment: string) {
    const normalized = this.normalizeToken(value);
    if (normalized === this.normalizeToken(currentEnvironment)) {
      return 0;
    }
    if (normalized === this.sharedEnvironment()) {
      return 1;
    }
    return 2;
  }

  private readStringArray(input: unknown): string[] {
    if (!Array.isArray(input)) {
      return [];
    }

    return input
      .map((item) => String(item || '').trim())
      .filter((item) => item.length > 0);
  }

  private matchesPolicy(
    policy: string[],
    candidate: string,
    options: { normalize?: (value: string) => string } = {},
  ): boolean {
    if (!Array.isArray(policy) || policy.length === 0) {
      return true;
    }

    const normalize = options.normalize || ((value: string) => value);
    const normalizedCandidate = normalize(String(candidate || '').trim());
    if (!normalizedCandidate) {
      return false;
    }

    return policy.some((entry) => {
      const normalizedEntry = normalize(String(entry || '').trim());
      return normalizedEntry === '*' || normalizedEntry === normalizedCandidate;
    });
  }

  private resolveLocale(locale?: string): string {
    const normalized = String(locale || '').trim();
    return normalized || 'zh-Hant';
  }

  private resolveCurrentEnvironment() {
    return this.normalizeChoice(
      this.optionalString(this.configService.get<string>('OS_REGISTRY_ENVIRONMENT')) ||
        this.optionalString(this.configService.get<string>('MARKETPLACE_DEFAULT_ENVIRONMENT')),
      'dev',
    );
  }

  private resolveVisibleEnvironments(currentEnvironment = this.resolveCurrentEnvironment()) {
    return Array.from(new Set([this.sharedEnvironment(), this.normalizeChoice(currentEnvironment, 'dev')]));
  }

  private sharedEnvironment() {
    return 'shared';
  }

  private normalizeEnvironmentCode(value: unknown) {
    const normalized = this.normalizeChoice(value, this.resolveCurrentEnvironment());
    const visibleEnvironments = this.resolveVisibleEnvironments();
    if (!visibleEnvironments.includes(normalized)) {
      throw new BadRequestException(
        `environmentCode must be one of: ${visibleEnvironments.join(', ')}`,
      );
    }
    return normalized;
  }

  private registryUniqueWhere(environmentCode: string, appId: string) {
    return {
      environmentCode_appId: {
        environmentCode,
        appId,
      },
    } as const;
  }

  private normalizeLocale(locale: unknown): string {
    const normalized = String(locale || '').trim();
    if (!normalized) {
      return '';
    }

    const lower = normalized.toLowerCase();
    if (lower === 'zh' || lower === 'zh-hant' || lower === 'zh-tw') {
      return 'zh-Hant';
    }
    if (lower === 'en' || lower === 'en-us' || lower === 'en-gb') {
      return 'en';
    }
    return normalized;
  }

  private normalizeAppId(value: unknown): string {
    const normalized = String(value || '').trim();
    if (!normalized) {
      throw new BadRequestException('appId is required');
    }
    return normalized;
  }

  private requireString(value: unknown, fieldName: string): string {
    const normalized = String(value || '').trim();
    if (!normalized) {
      throw new BadRequestException(`${fieldName} is required`);
    }
    return normalized;
  }

  private optionalString(value: unknown): string | null {
    const normalized = String(value || '').trim();
    return normalized || null;
  }

  private normalizeInteger(value: unknown, fallback: number): number {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return fallback;
    }
    return Math.trunc(parsed);
  }

  private toBoolean(value: unknown, fallback: boolean): boolean {
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === 'true') return true;
      if (normalized === 'false') return false;
    }
    if (typeof value === 'number') {
      return value !== 0;
    }
    return fallback;
  }

  private normalizeChoice(value: unknown, fallback: string): string {
    const normalized = this.normalizeToken(value);
    return normalized || fallback;
  }

  private normalizeList(
    input: unknown,
    options: { lowerCase?: boolean; upperCase?: boolean } = {},
  ): string[] {
    const rawValues = Array.isArray(input)
      ? input
      : typeof input === 'string'
        ? input.split(/[\n,]/g)
        : [];

    const items = rawValues
      .map((item) => String(item || '').trim())
      .filter(Boolean)
      .map((item) => {
        if (options.upperCase) {
          return item.toUpperCase();
        }
        if (options.lowerCase) {
          return item.toLowerCase();
        }
        return item;
      });

    return Array.from(new Set(items));
  }

  private normalizeToken(value: unknown): string {
    return String(value || '').trim().toLowerCase();
  }
}
