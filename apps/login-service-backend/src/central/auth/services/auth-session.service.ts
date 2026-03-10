import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../../shared/redis/redis.service';

export interface AuthSessionRecord {
  sid: string;
  userId: string;
  email: string;
  companyCode: string;
  accountType: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

interface CreateAuthSessionParams {
  sid: string;
  userId: string;
  email: string;
  companyCode: string;
  accountType: string;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuthSessionService {
  private readonly sessionKeyPrefix = 'pms:auth:session:';
  private readonly userSessionsKeyPrefix = 'pms:auth:user-sessions:';

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
  ) {}

  async createSession(params: CreateAuthSessionParams): Promise<AuthSessionRecord> {
    const session: AuthSessionRecord = {
      sid: params.sid,
      userId: params.userId,
      email: params.email,
      companyCode: params.companyCode,
      accountType: params.accountType,
      ipAddress: params.ipAddress || 'unknown',
      userAgent: params.userAgent || 'unknown',
      createdAt: new Date().toISOString(),
    };

    const ttlSeconds = this.resolveSessionTtlSeconds();
    const sessionKey = this.getSessionKey(session.sid);
    const userSessionsKey = this.getUserSessionsKey(session.userId);

    await this.redisService
      .multi()
      .set(sessionKey, JSON.stringify(session), 'EX', ttlSeconds)
      .sadd(userSessionsKey, session.sid)
      .expire(userSessionsKey, ttlSeconds)
      .exec();

    return session;
  }

  async getSession(sid: string): Promise<AuthSessionRecord | null> {
    if (!sid) {
      return null;
    }

    const raw = await this.redisService.get(this.getSessionKey(sid));
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as AuthSessionRecord;
    } catch {
      await this.redisService.del(this.getSessionKey(sid));
      return null;
    }
  }

  async assertSession(sid: string, userId: string, companyCode: string): Promise<AuthSessionRecord> {
    const session = await this.getSession(sid);

    if (!session) {
      throw new UnauthorizedException('Session expired or revoked');
    }

    if (session.userId !== userId || session.companyCode !== companyCode) {
      throw new UnauthorizedException('Session context mismatch');
    }

    return session;
  }

  async revokeSession(sid?: string): Promise<boolean> {
    if (!sid) {
      return false;
    }

    const session = await this.getSession(sid);
    const sessionKey = this.getSessionKey(sid);

    if (!session) {
      await this.redisService.del(sessionKey);
      return false;
    }

    await this.redisService
      .multi()
      .del(sessionKey)
      .srem(this.getUserSessionsKey(session.userId), sid)
      .exec();

    return true;
  }

  async revokeAllUserSessions(userId?: string): Promise<number> {
    if (!userId) {
      return 0;
    }

    const userSessionsKey = this.getUserSessionsKey(userId);
    const sessionIds = await this.redisService.smembers(userSessionsKey);

    if (sessionIds.length === 0) {
      await this.redisService.del(userSessionsKey);
      return 0;
    }

    const multi = this.redisService.multi();
    for (const sid of sessionIds) {
      multi.del(this.getSessionKey(sid));
    }
    multi.del(userSessionsKey);
    await multi.exec();

    return sessionIds.length;
  }

  private getSessionKey(sid: string): string {
    return `${this.sessionKeyPrefix}${sid}`;
  }

  private getUserSessionsKey(userId: string): string {
    return `${this.userSessionsKeyPrefix}${userId}`;
  }

  private resolveSessionTtlSeconds(): number {
    const configured = Number(this.configService.get<string>('SESSION_TTL_SECONDS') || '0');
    if (configured > 0) {
      return configured;
    }

    const jwtExpiresIn = this.configService.get<string>('JWT_EXPIRES_IN');
    const derived = this.parseDurationToSeconds(jwtExpiresIn);

    return derived || 8 * 60 * 60;
  }

  private parseDurationToSeconds(value?: string): number | null {
    if (!value) {
      return null;
    }

    const normalized = value.trim().toLowerCase();
    if (/^\d+$/.test(normalized)) {
      return Number(normalized);
    }

    const match = normalized.match(/^(\d+)([smhd])$/);
    if (!match) {
      return null;
    }

    const amount = Number(match[1]);
    const unit = match[2];

    switch (unit) {
      case 's':
        return amount;
      case 'm':
        return amount * 60;
      case 'h':
        return amount * 60 * 60;
      case 'd':
        return amount * 24 * 60 * 60;
      default:
        return null;
    }
  }
}
