import {
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { execFile } from 'child_process';
import * as os from 'os';
import { promisify } from 'util';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';

const execFileAsync = promisify(execFile);

type MarketplacePreflightStatus = {
  ready: boolean;
  status: 'ok' | 'failed';
  checkedAt: string | null;
  checkedBy: string | null;
  strictMode: boolean;
  missingTables: string[];
  missingColumns: string[];
  missingEnvKeys: string[];
  warnings: string[];
  errorMessage: string | null;
  summary: string;
};

@Injectable()
export class ServiceMarketplacePreflightService implements OnModuleInit {
  private readonly logger = new Logger(ServiceMarketplacePreflightService.name);

  private readonly requiredTables = [
    'service_catalog_release',
    'service_installation',
    'service_runtime_allocation',
    'service_route_binding',
    'service_install_operation',
    'service_install_operation_log',
  ];

  private readonly requiredEnvKeys = [
    'LOGIN_FRONTEND_PORT',
    'OS_FRONTEND_PORT',
    'OS_REGISTRY_ENVIRONMENT',
  ];

  private readonly requiredColumns = [
    { tableName: 'os_service_registry', columnName: 'environment_code' },
  ];

  private status: MarketplacePreflightStatus = {
    ready: false,
    status: 'failed',
    checkedAt: null,
    checkedBy: null,
    strictMode: false,
    missingTables: [...this.requiredTables],
    missingColumns: this.requiredColumns.map((item) => `${item.tableName}.${item.columnName}`),
    missingEnvKeys: [...this.requiredEnvKeys],
    warnings: [],
    errorMessage: 'Marketplace preflight has not completed yet.',
    summary: 'Marketplace preflight has not completed yet.',
  };

  constructor(
    private readonly prisma: CentralPrismaService,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    await this.checkMarketplaceReady({ force: true, source: 'module-init' });
  }

  async assertStartupReady() {
    const result = await this.checkMarketplaceReady({ force: true, source: 'startup' });
    if (result.strictMode && !result.ready) {
      throw new Error(result.summary);
    }
    return result;
  }

  async ensureReady() {
    const result = await this.checkMarketplaceReady({ source: 'request' });
    if (!result.ready) {
      throw new ServiceUnavailableException(result.summary);
    }
    return result;
  }

  async getStatus(force = false) {
    return this.checkMarketplaceReady({ force, source: force ? 'manual-refresh' : 'status' });
  }

  private async checkMarketplaceReady(options: { force?: boolean; source?: string }) {
    const force = Boolean(options.force);
    const source = String(options.source || 'runtime');
    const strictMode =
      String(this.configService.get<string>('MARKETPLACE_PREFLIGHT_STRICT') || '')
        .trim()
        .toLowerCase() === 'true';

    if (!force && this.status.checkedAt) {
      const checkedAt = new Date(this.status.checkedAt).getTime();
      if (!Number.isNaN(checkedAt) && Date.now() - checkedAt < 30_000) {
        return this.status;
      }
    }

    try {
      const rows = await this.prisma.$queryRawUnsafe<Array<{ tablename: string }>>(
        "select tablename from pg_tables where schemaname = 'public' and tablename like 'service_%'",
      );
      const existing = new Set((rows || []).map((item) => String(item?.tablename || '').trim()));
      const missingTables = this.requiredTables.filter((tableName) => !existing.has(tableName));
      const columnRows = await this.prisma.$queryRawUnsafe<Array<{ table_name: string; column_name: string }>>(
        "select table_name, column_name from information_schema.columns where table_schema = 'public' and table_name = 'os_service_registry'",
      );
      const existingColumns = new Set(
        (columnRows || []).map((item) => `${String(item?.table_name || '').trim()}.${String(item?.column_name || '').trim()}`),
      );
      const missingColumns = this.requiredColumns
        .map((item) => `${item.tableName}.${item.columnName}`)
        .filter((key) => !existingColumns.has(key));
      const missingEnvKeys = this.requiredEnvKeys.filter((key) => {
        const value = String(this.configService.get<string>(key) || '').trim();
        return !value;
      });
      if (this.requiresGiteaAuth() && !this.hasGiteaAuth()) {
        missingEnvKeys.push('GITEA_TOKEN or GITEA_USERNAME/GITEA_PASSWORD');
      }
      const warnings = this.collectWarnings();
      const dockerNetworkStatus = await this.checkDockerNetworkReadiness();
      const problems: string[] = [];
      if (missingTables.length > 0) {
        problems.push(`missing central DB tables [${missingTables.join(', ')}]`);
      }
      if (missingColumns.length > 0) {
        problems.push(`missing central DB columns [${missingColumns.join(', ')}]`);
      }
      if (missingEnvKeys.length > 0) {
        problems.push(`missing required env values [${missingEnvKeys.join(', ')}]`);
      }
      if (!dockerNetworkStatus.ready) {
        problems.push(dockerNetworkStatus.summary);
      } else if (dockerNetworkStatus.warning) {
        warnings.push(dockerNetworkStatus.warning);
      }
      const ready = problems.length === 0;
      const summary = ready
        ? 'Marketplace preflight passed.'
        : `Marketplace preflight failed: ${problems.join('; ')}. Fix schema/env drift before deploying frontend/backend updates.`;

      const nextStatus: MarketplacePreflightStatus = {
        ready,
        status: ready ? 'ok' : 'failed',
        checkedAt: new Date().toISOString(),
        checkedBy: source,
        strictMode,
        missingTables,
        missingColumns,
        missingEnvKeys,
        warnings,
        errorMessage: ready ? null : summary,
        summary,
      };

      this.status = nextStatus;
      this.logStatus(nextStatus);
      return nextStatus;
    } catch (error: any) {
      const summary =
        error?.message || 'Marketplace preflight failed unexpectedly while checking central DB schema.';
      const nextStatus: MarketplacePreflightStatus = {
        ready: false,
        status: 'failed',
        checkedAt: new Date().toISOString(),
        checkedBy: source,
        strictMode,
        missingTables: [...this.requiredTables],
        missingColumns: this.requiredColumns.map((item) => `${item.tableName}.${item.columnName}`),
        missingEnvKeys: [...this.requiredEnvKeys],
        warnings: this.collectWarnings(),
        errorMessage: summary,
        summary,
      };

      this.status = nextStatus;
      this.logger.error(summary);
      return nextStatus;
    }
  }

  private collectWarnings() {
    const warnings: string[] = [];
    if (!String(this.configService.get<string>('GITEA_BASE_URL') || '').trim()) {
      warnings.push('GITEA_BASE_URL is not configured.');
    }
    if (
      !String(this.configService.get<string>('GITEA_DEFAULT_OWNER') || '').trim() &&
      !String(this.configService.get<string>('GITEA_DEFAULT_ORG') || '').trim()
    ) {
      warnings.push('GITEA_DEFAULT_OWNER or GITEA_DEFAULT_ORG should be configured.');
    }
    if (!this.requiresGiteaAuth() && !this.hasGiteaAuth()) {
      warnings.push(
        'No Gitea auth configured. Private marketplace repos will fail to download release tarballs.',
      );
    }
    return warnings;
  }

  private async checkDockerNetworkReadiness() {
    const configuredNetwork = String(
      this.configService.get<string>('MARKETPLACE_DOCKER_NETWORK') || '',
    ).trim();

    try {
      const availableNetworks = await this.listDockerNetworks();
      if (configuredNetwork && availableNetworks.has(configuredNetwork)) {
        return {
          ready: true,
          summary: 'Marketplace docker network is ready.',
          warning: null as string | null,
        };
      }

      const runtimeNetworks = await this.detectCurrentRuntimeNetworks();
      const fallbackNetwork =
        runtimeNetworks.find((networkName) => availableNetworks.has(networkName)) || null;

      if (fallbackNetwork) {
        return {
          ready: true,
          summary: 'Marketplace docker network is ready.',
          warning:
            configuredNetwork && configuredNetwork !== fallbackNetwork
              ? `Configured marketplace docker network ${configuredNetwork} not found; runtime fallback ${fallbackNetwork} will be used.`
              : null,
        };
      }

      if (configuredNetwork) {
        return {
          ready: false,
          summary: `missing usable marketplace docker network [${configuredNetwork}] and no runtime fallback network was detected`,
          warning: null as string | null,
        };
      }

      return {
        ready: false,
        summary: 'missing usable marketplace docker network and no runtime fallback network was detected',
        warning: null as string | null,
      };
    } catch (error: any) {
      if (this.isDockerCliUnavailable(error)) {
        return {
          ready: true,
          summary: 'Marketplace docker network check skipped because Docker CLI is unavailable in this runtime.',
          warning:
            'Docker CLI is unavailable inside login-service-backend container; marketplace runtime network validation was skipped.',
        };
      }

      return {
        ready: false,
        summary: error?.message || 'Failed to inspect Docker network readiness for marketplace runtime.',
        warning: null as string | null,
      };
    }
  }

  private requiresGiteaAuth() {
    return (
      String(this.configService.get<string>('MARKETPLACE_REQUIRE_GITEA_AUTH') || '')
        .trim()
        .toLowerCase() === 'true'
    );
  }

  private hasGiteaAuth() {
    const token = String(this.configService.get<string>('GITEA_TOKEN') || '').trim();
    const username = String(this.configService.get<string>('GITEA_USERNAME') || '').trim();
    const password = String(this.configService.get<string>('GITEA_PASSWORD') || '').trim();
    return Boolean(token || (username && password));
  }

  private async listDockerNetworks() {
    const { stdout } = await execFileAsync('docker', ['network', 'ls', '--format', '{{.Name}}'], {
      timeout: 30_000,
      maxBuffer: 4 * 1024 * 1024,
    });
    return new Set(
      String(stdout || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    );
  }

  private async detectCurrentRuntimeNetworks() {
    const containerId = os.hostname();
    if (!containerId) {
      return [] as string[];
    }

    try {
      const { stdout } = await execFileAsync(
        'docker',
        ['inspect', containerId, '--format', '{{json .NetworkSettings.Networks}}'],
        {
          timeout: 30_000,
          maxBuffer: 4 * 1024 * 1024,
        },
      );
      const parsed = JSON.parse(String(stdout || '{}').trim() || '{}');
      return Object.keys(parsed || {});
    } catch (_) {
      return [] as string[];
    }
  }

  private isDockerCliUnavailable(error: unknown) {
    const code = String((error as { code?: string } | null)?.code || '').trim();
    const message = String((error as { message?: string } | null)?.message || '').trim();
    return code === 'ENOENT' || message.includes('spawn docker ENOENT');
  }

  private logStatus(status: MarketplacePreflightStatus) {
    if (status.ready) {
      if (status.warnings.length > 0) {
        this.logger.warn(
          `${status.summary} warnings=${status.warnings.join(' | ')}`,
        );
      } else {
        this.logger.log(status.summary);
      }
      return;
    }

    this.logger.error(status.summary);
  }
}
