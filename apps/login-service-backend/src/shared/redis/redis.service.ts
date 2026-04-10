import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

type CacheValue =
  | { kind: 'string'; value: string; expiresAt: number | null }
  | { kind: 'set'; value: Set<string>; expiresAt: number | null };

class InMemoryRedisMulti {
  private readonly operations: Array<() => void> = [];

  constructor(private readonly store: InMemoryRedisStore) {}

  set(key: string, value: string, mode?: string, ttlSeconds?: number) {
    this.operations.push(() => this.store.setString(key, value, mode, ttlSeconds));
    return this;
  }

  del(...keys: string[]) {
    this.operations.push(() => this.store.del(...keys));
    return this;
  }

  sadd(key: string, member: string) {
    this.operations.push(() => this.store.sadd(key, member));
    return this;
  }

  srem(key: string, member: string) {
    this.operations.push(() => this.store.srem(key, member));
    return this;
  }

  expire(key: string, ttlSeconds: number) {
    this.operations.push(() => this.store.expire(key, ttlSeconds));
    return this;
  }

  async exec(): Promise<Array<[null, 'OK']>> {
    for (const operation of this.operations) {
      operation();
    }

    return this.operations.map(() => [null, 'OK']);
  }
}

class InMemoryRedisStore {
  private readonly entries = new Map<string, CacheValue>();

  multi(): InMemoryRedisMulti {
    return new InMemoryRedisMulti(this);
  }

  get(key: string): string | null {
    const entry = this.getEntry(key);
    if (!entry || entry.kind !== 'string') {
      return null;
    }

    return entry.value;
  }

  getdel(key: string): string | null {
    const value = this.get(key);
    if (value === null) {
      return null;
    }

    this.entries.delete(key);
    return value;
  }

  del(...keys: string[]): number {
    let deleted = 0;
    for (const key of keys) {
      if (this.entries.delete(key)) {
        deleted += 1;
      }
    }

    return deleted;
  }

  smembers(key: string): string[] {
    const entry = this.getEntry(key);
    if (!entry || entry.kind !== 'set') {
      return [];
    }

    return Array.from(entry.value);
  }

  setString(key: string, value: string, mode?: string, ttlSeconds?: number): void {
    const expiresAt =
      mode === 'EX' && typeof ttlSeconds === 'number' && ttlSeconds > 0
        ? Date.now() + ttlSeconds * 1000
        : null;

    this.entries.set(key, { kind: 'string', value, expiresAt });
  }

  sadd(key: string, member: string): void {
    const entry = this.getEntry(key);
    if (!entry || entry.kind !== 'set') {
      this.entries.set(key, { kind: 'set', value: new Set([member]), expiresAt: null });
      return;
    }

    entry.value.add(member);
  }

  srem(key: string, member: string): void {
    const entry = this.getEntry(key);
    if (!entry || entry.kind !== 'set') {
      return;
    }

    entry.value.delete(member);
    if (entry.value.size === 0) {
      this.entries.delete(key);
    }
  }

  expire(key: string, ttlSeconds: number): void {
    const entry = this.getEntry(key);
    if (!entry || ttlSeconds <= 0) {
      return;
    }

    entry.expiresAt = Date.now() + ttlSeconds * 1000;
  }

  private getEntry(key: string): CacheValue | null {
    const entry = this.entries.get(key);
    if (!entry) {
      return null;
    }

    if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
      this.entries.delete(key);
      return null;
    }

    return entry;
  }
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly fallbackStore = new InMemoryRedisStore();
  private readonly requireRedis: boolean;
  private readonly hasRedisConfig: boolean;
  private readonly host: string;
  private readonly port: number;
  private readonly db: number;
  private readonly password?: string;
  private client: Redis;
  private useFallback = false;

  constructor(private readonly configService: ConfigService) {
    const configuredHost = this.configService.get<string>('REDIS_HOST');
    const configuredPort = this.configService.get<string>('REDIS_PORT');
    this.host = configuredHost || '127.0.0.1';
    this.port = Number(configuredPort || '6379');
    this.db = Number(this.configService.get<string>('REDIS_DB') || '0');
    this.password = this.configService.get<string>('REDIS_PASSWORD') || undefined;
    const requireRedis = this.configService.get<string>('REDIS_REQUIRED');

    this.requireRedis = requireRedis === 'true' || process.env.NODE_ENV === 'production';
    this.hasRedisConfig = Boolean(configuredHost || configuredPort || this.password);
    this.client = this.createClient();
  }

  async onModuleInit(): Promise<void> {
    if (!this.requireRedis && !this.hasRedisConfig) {
      this.useFallback = true;
      this.logger.warn('REDIS_HOST/REDIS_PORT not configured. Using in-memory session store.');
      return;
    }

    try {
      await this.connectWithRetry();
      this.useFallback = false;
    } catch (error) {
      if (this.requireRedis) {
        throw error;
      }

      this.useFallback = true;
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Redis unavailable. Falling back to in-memory session store: ${message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.useFallback) {
      return;
    }

    if (this.client.status === 'end') {
      return;
    }

    await this.client.quit();
  }

  getClient(): Redis {
    return this.client;
  }

  private createClient(): Redis {
    const client = new Redis({
      host: this.host,
      port: this.port,
      db: this.db,
      password: this.password,
      lazyConnect: true,
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      retryStrategy: this.requireRedis ? undefined : () => null,
    });

    client.on('connect', () => {
      this.logger.log(`Redis connected to ${this.host}:${this.port}/${this.db}`);
    });

    client.on('error', (error) => {
      if (this.requireRedis) {
        this.logger.error(`Redis error: ${error.message}`);
        return;
      }

      this.logger.warn(`Redis error: ${error.message}`);
    });

    return client;
  }

  private async connectWithRetry(): Promise<void> {
    const maxAttempts = this.requireRedis ? 10 : 1;
    const retryDelayMs = 1000;
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await this.client.connect();
        await this.client.ping();
        return;
      } catch (error) {
        lastError = error;
        const message = error instanceof Error ? error.message : String(error);

        if (attempt === maxAttempts) {
          break;
        }

        this.logger.warn(
          `Redis connect attempt ${attempt}/${maxAttempts} failed: ${message}. Retrying in ${retryDelayMs}ms.`,
        );
        this.client.disconnect();
        this.client = this.createClient();
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
    }

    throw lastError instanceof Error ? lastError : new Error(String(lastError));
  }

  multi() {
    if (this.useFallback) {
      return this.fallbackStore.multi();
    }

    return this.client.multi();
  }

  async get(key: string): Promise<string | null> {
    if (this.useFallback) {
      return this.fallbackStore.get(key);
    }

    return this.client.get(key);
  }

  async getdel(key: string): Promise<string | null> {
    if (this.useFallback) {
      return this.fallbackStore.getdel(key);
    }

    const result = await this.client.call('GETDEL', key);
    if (result === null) {
      return null;
    }

    if (typeof result === 'string') {
      return result as string;
    }

    if (Buffer.isBuffer(result)) {
      return result.toString('utf8');
    }

    return null;
  }

  async del(...keys: string[]): Promise<number> {
    if (keys.length === 0) {
      return 0;
    }

    if (this.useFallback) {
      return this.fallbackStore.del(...keys);
    }

    return this.client.del(...keys);
  }

  async smembers(key: string): Promise<string[]> {
    if (this.useFallback) {
      return this.fallbackStore.smembers(key);
    }

    return this.client.smembers(key);
  }
}
