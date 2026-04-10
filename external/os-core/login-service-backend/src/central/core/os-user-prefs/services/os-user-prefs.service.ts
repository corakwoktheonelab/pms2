import { Injectable } from '@nestjs/common';
import { TenantDbRoutingService } from '../../../../lib/prisma/tenant-db-routing.service';
import { TenantPrismaService } from '../../../../lib/prisma/tenant.prisma.service';

const MAX_RECENT = 8;

@Injectable()
export class OsUserPrefsService {
  constructor(
    private readonly tenantRouting: TenantDbRoutingService,
    private readonly tenantPrisma: TenantPrismaService,
  ) {}

  private async getClient(companyCode: string) {
    const connection = await this.tenantRouting.resolvePrimaryConnection(companyCode);
    return this.tenantPrisma.getClient({
      connectionString: connection.connectionString,
      cacheKey: connection.cacheKey,
      ssl: connection.ssl,
      tenantCode: connection.companyCode,
      version: connection.version,
      connectTimeoutMs: connection.connectTimeoutMs,
      poolMin: connection.poolMin,
      poolMax: connection.poolMax,
    });
  }

  async getRecentApps(centralUserId: string, companyCode: string): Promise<string[]> {
    if (!companyCode || companyCode.toUpperCase() === 'ADMIN') return [];
    try {
      const client = await this.getClient(companyCode);
      const pref = await (client as any).userOsPreference.findUnique({
        where: { centralUserId },
        select: { recentAppIds: true },
      });
      const ids = pref?.recentAppIds;
      return Array.isArray(ids) ? ids : [];
    } catch {
      return [];
    }
  }

  async pushRecentApp(
    centralUserId: string,
    companyCode: string,
    appId: string,
  ): Promise<string[]> {
    if (!companyCode || companyCode.toUpperCase() === 'ADMIN') return [];
    try {
      const client = await this.getClient(companyCode);
      const existing = await this.getRecentApps(centralUserId, companyCode);
      const next = [appId, ...existing.filter((x) => x !== appId)].slice(0, MAX_RECENT);

      await (client as any).userOsPreference.upsert({
        where: { centralUserId },
        create: { centralUserId, recentAppIds: next },
        update: { recentAppIds: next },
      });
      return next;
    } catch {
      return [];
    }
  }

  private static readonly SETTINGS_FIELDS = {
    locale: true,
    theme: true,
    uiScale: true,
    wallpaper: true,
    avatarKey: true,
    defaultWinW: true,
    defaultWinH: true,
  };

  private static readonly SETTINGS_DEFAULTS = {
    locale: 'zh-Hant',
    theme: 'light',
    uiScale: 100,
    wallpaper: 'default',
    avatarKey: null as string | null,
    defaultWinW: 780,
    defaultWinH: 470,
  };

  async getUserSettings(centralUserId: string, companyCode: string) {
    if (!companyCode || companyCode.toUpperCase() === 'ADMIN') {
      return { ...OsUserPrefsService.SETTINGS_DEFAULTS };
    }
    try {
      const client = await this.getClient(companyCode);
      const pref = await (client as any).userOsPreference.findUnique({
        where: { centralUserId },
        select: OsUserPrefsService.SETTINGS_FIELDS,
      });
      return pref ?? { ...OsUserPrefsService.SETTINGS_DEFAULTS };
    } catch {
      return { ...OsUserPrefsService.SETTINGS_DEFAULTS };
    }
  }

  async updateUserSettings(
    centralUserId: string,
    companyCode: string,
    settings: Record<string, any>,
  ) {
    if (!companyCode || companyCode.toUpperCase() === 'ADMIN') {
      return { ...OsUserPrefsService.SETTINGS_DEFAULTS };
    }
    const allowed = Object.keys(OsUserPrefsService.SETTINGS_FIELDS);
    const data: Record<string, any> = {};
    for (const key of allowed) {
      if (settings[key] !== undefined) data[key] = settings[key];
    }
    if (Object.keys(data).length === 0) {
      return this.getUserSettings(centralUserId, companyCode);
    }
    try {
      const client = await this.getClient(companyCode);
      const updated = await (client as any).userOsPreference.upsert({
        where: { centralUserId },
        create: { centralUserId, ...data },
        update: data,
        select: OsUserPrefsService.SETTINGS_FIELDS,
      });
      return updated;
    } catch {
      return { ...OsUserPrefsService.SETTINGS_DEFAULTS };
    }
  }
}
