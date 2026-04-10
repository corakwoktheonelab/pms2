/*
 # pms-backend/lib/prisma/tenant.prisma.service.ts
 #
 # Prisma 7–compatible tenant Prisma service
 # - Caches Prisma clients by normalized connection key
 # - Supports per-tenant TLS options via pg Pool config
 # - Handles hot-switching with graceful drain for old pools
 */

import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '../../generated/tenant';
import { Pool, type PoolConfig } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

type SslConfig = PoolConfig['ssl'];

type Cached = {
  client: PrismaClient;
  pool: Pool;
  lastUsedAt: number;
  draining: boolean;
  drainTimer: NodeJS.Timeout | null;
};

export type TenantPoolInput =
  | string
  | {
      connectionString: string;
      cacheKey?: string;
      ssl?: SslConfig;
      tenantCode?: string;
      version?: number;
      connectTimeoutMs?: number;
      poolMin?: number;
      poolMax?: number;
    };

@Injectable()
export class TenantPrismaService implements OnModuleDestroy {
  private readonly cache = new Map<string, Cached>();
  private readonly tenantActiveKey = new Map<string, string>();

  private readonly drainMs: number;
  private readonly idleTtlMs: number;
  private readonly cleanupIntervalMs: number;
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.drainMs = this.parsePositiveInt(process.env.TENANT_DB_CLIENT_DRAIN_MS, 30_000);
    this.idleTtlMs = this.parsePositiveInt(process.env.TENANT_DB_CLIENT_IDLE_TTL_MS, 10 * 60_000);
    this.cleanupIntervalMs = Math.max(30_000, Math.floor(this.idleTtlMs / 2));

    this.cleanupTimer = setInterval(() => {
      void this.cleanupIdleClients();
    }, this.cleanupIntervalMs);

    this.cleanupTimer.unref?.();
  }

  getClient(input: TenantPoolInput): PrismaClient {
    const normalized = this.normalizeInput(input);
    const now = Date.now();

    if (normalized.tenantCode) {
      const previousKey = this.tenantActiveKey.get(normalized.tenantCode);
      if (previousKey && previousKey !== normalized.cacheKey) {
        this.scheduleDrain(previousKey);
      }
      this.tenantActiveKey.set(normalized.tenantCode, normalized.cacheKey);
    }

    const cached = this.cache.get(normalized.cacheKey);
    if (cached) {
      cached.lastUsedAt = now;
      if (cached.draining) {
        this.cancelDrain(normalized.cacheKey, cached);
      }
      return cached.client;
    }

    const poolConfig: PoolConfig = {
      connectionString: normalized.connectionString,
      min: normalized.poolMin,
      max: normalized.poolMax,
      connectionTimeoutMillis: normalized.connectTimeoutMs,
    };

    if (normalized.ssl !== undefined) {
      poolConfig.ssl = normalized.ssl;
    }

    const pool = new Pool(poolConfig);
    const adapter = new PrismaPg(pool);
    const client = new PrismaClient({ adapter });

    this.cache.set(normalized.cacheKey, {
      client,
      pool,
      lastUsedAt: now,
      draining: false,
      drainTimer: null,
    });

    return client;
  }

  private normalizeInput(input: TenantPoolInput): {
    cacheKey: string;
    connectionString: string;
    ssl?: SslConfig;
    tenantCode?: string;
    version?: number;
    connectTimeoutMs: number;
    poolMin: number;
    poolMax: number;
  } {
    if (typeof input === 'string') {
      return {
        cacheKey: input,
        connectionString: input,
        connectTimeoutMs: 3000,
        poolMin: 1,
        poolMax: 20,
      };
    }

    const tenantCode = input.tenantCode?.trim().toUpperCase();
    const poolMin = this.parseNonNegativeInt(input.poolMin, 1);
    const poolMax = Math.max(poolMin || 1, this.parsePositiveInt(input.poolMax, 20));

    return {
      cacheKey: input.cacheKey || input.connectionString,
      connectionString: input.connectionString,
      ssl: input.ssl,
      tenantCode: tenantCode || undefined,
      version: input.version,
      connectTimeoutMs: this.parsePositiveInt(input.connectTimeoutMs, 3000),
      poolMin,
      poolMax,
    };
  }

  private scheduleDrain(cacheKey: string): void {
    const cached = this.cache.get(cacheKey);
    if (!cached || cached.draining) {
      return;
    }

    cached.draining = true;
    cached.drainTimer = setTimeout(() => {
      void this.closeClient(cacheKey);
    }, this.drainMs);

    cached.drainTimer.unref?.();
  }

  private cancelDrain(cacheKey: string, cached: Cached): void {
    if (cached.drainTimer) {
      clearTimeout(cached.drainTimer);
      cached.drainTimer = null;
    }
    cached.draining = false;
    this.cache.set(cacheKey, cached);
  }

  private async cleanupIdleClients(): Promise<void> {
    const now = Date.now();
    const activeKeys = new Set(this.tenantActiveKey.values());

    for (const [cacheKey, cached] of this.cache.entries()) {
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
    const cached = this.cache.get(cacheKey);
    if (!cached) {
      return;
    }

    if (cached.drainTimer) {
      clearTimeout(cached.drainTimer);
      cached.drainTimer = null;
    }

    await cached.client.$disconnect().catch(() => {});
    await cached.pool.end().catch(() => {});

    this.cache.delete(cacheKey);

    for (const [tenantCode, key] of this.tenantActiveKey.entries()) {
      if (key === cacheKey) {
        this.tenantActiveKey.delete(tenantCode);
      }
    }
  }

  private parsePositiveInt(raw: number | string | undefined, fallback: number): number {
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) {
      return fallback;
    }
    return Math.trunc(value);
  }

  private parseNonNegativeInt(raw: number | string | undefined, fallback: number): number {
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) {
      return fallback;
    }
    return Math.trunc(value);
  }

  async onModuleDestroy() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }

    for (const [cacheKey, cached] of this.cache.entries()) {
      if (cached.drainTimer) {
        clearTimeout(cached.drainTimer);
      }
      await cached.client.$disconnect().catch(() => {});
      await cached.pool.end().catch(() => {});
      this.cache.delete(cacheKey);
    }

    this.tenantActiveKey.clear();
  }
}
