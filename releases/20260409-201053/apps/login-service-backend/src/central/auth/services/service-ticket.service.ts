import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { RedisService } from '../../../shared/redis/redis.service';
import { AuthSessionService } from './auth-session.service';

export interface ServiceTicketRecord {
  ticket: string;
  sid: string;
  userId: string;
  email: string;
  companyCode: string;
  accountType: string;
  tenantId: string | null;
  serviceKey: string | null;
  createdAt: string;
}

interface IssueServiceTicketParams {
  sid: string;
  userId: string;
  email: string;
  companyCode: string;
  accountType: string;
  tenantId?: string | null;
  serviceKey?: string | null;
}

@Injectable()
export class ServiceTicketService {
  private readonly ticketKeyPrefix = 'pms:auth:service-ticket:';
  private readonly ttlSeconds: number;

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
    private readonly authSessionService: AuthSessionService,
  ) {
    const configured = Number(
      this.configService.get<string>('SERVICE_TICKET_TTL_SECONDS') || '300',
    );
    this.ttlSeconds = Number.isFinite(configured) && configured > 0 ? configured : 300;
  }

  async issueTicket(
    params: IssueServiceTicketParams,
  ): Promise<ServiceTicketRecord> {
    const ticket = randomUUID();
    const record: ServiceTicketRecord = {
      ticket,
      sid: String(params.sid || '').trim(),
      userId: String(params.userId || '').trim(),
      email: String(params.email || '').trim().toLowerCase(),
      companyCode: String(params.companyCode || '').trim().toUpperCase(),
      accountType: String(params.accountType || '').trim().toLowerCase(),
      tenantId: params.tenantId ? String(params.tenantId).trim() : null,
      serviceKey: this.normalizeServiceKey(params.serviceKey),
      createdAt: new Date().toISOString(),
    };

    await this.redisService
      .multi()
      .set(this.getTicketKey(ticket), JSON.stringify(record), 'EX', this.ttlSeconds)
      .exec();

    return record;
  }

  async consumeTicket(
    ticket: string,
    serviceKey?: string | null,
  ): Promise<ServiceTicketRecord> {
    const normalizedTicket = String(ticket || '').trim();
    if (!normalizedTicket) {
      throw new UnauthorizedException('Missing service ticket');
    }

    const raw = await this.redisService.get(this.getTicketKey(normalizedTicket));
    if (!raw) {
      throw new UnauthorizedException('Service ticket expired or already used');
    }

    await this.redisService.del(this.getTicketKey(normalizedTicket));

    let record: ServiceTicketRecord;
    try {
      record = JSON.parse(raw) as ServiceTicketRecord;
    } catch {
      throw new UnauthorizedException('Invalid service ticket payload');
    }

    if (!record?.sid || !record?.userId || !record?.companyCode) {
      throw new UnauthorizedException('Invalid service ticket');
    }

    const normalizedServiceKey = this.normalizeServiceKey(serviceKey);
    if (record.serviceKey && normalizedServiceKey && record.serviceKey !== normalizedServiceKey) {
      throw new UnauthorizedException('Service ticket not valid for this service');
    }

    await this.authSessionService.assertSession(
      record.sid,
      record.userId,
      record.companyCode,
    );

    return {
      ...record,
      serviceKey: normalizedServiceKey || record.serviceKey,
    };
  }

  getTicketTtlSeconds(): number {
    return this.ttlSeconds;
  }

  private getTicketKey(ticket: string): string {
    return `${this.ticketKeyPrefix}${ticket}`;
  }

  private normalizeServiceKey(value?: string | null): string | null {
    const normalized = String(value || '').trim().toLowerCase();
    return normalized || null;
  }
}
