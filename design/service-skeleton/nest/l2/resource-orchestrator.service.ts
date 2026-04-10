import {
  BadGatewayException,
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { CreateResourceDto } from './dto/create-resource.dto';
import { QueryResourceDto } from './dto/query-resource.dto';

type HeaderMap = Record<string, string | undefined>;

@Injectable()
export class ResourceOrchestratorService {
  private readonly l1BaseUrl =
    process.env.SERVICE_L1_BASE_URL || 'http://SERVICE_L1_BACKEND:PORT';

  list(headers: HeaderMap, query: QueryResourceDto) {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.limit) params.set('limit', String(query.limit));
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return this.forward('GET', `/api/v1/SERVICE_KEY/RESOURCE${suffix}`, headers);
  }

  getById(headers: HeaderMap, id: string) {
    return this.forward('GET', `/api/v1/SERVICE_KEY/RESOURCE/${encodeURIComponent(id)}`, headers);
  }

  create(headers: HeaderMap, body: CreateResourceDto) {
    return this.forward('POST', '/api/v1/SERVICE_KEY/RESOURCE', headers, body);
  }

  private async forward(method: 'GET' | 'POST', path: string, incomingHeaders: HeaderMap, body?: unknown) {
    const auth = this.extractAuth(incomingHeaders);

    const response = await fetch(`${this.l1BaseUrl}${path}`, {
      method,
      headers: {
        Authorization: auth,
        'Content-Type': 'application/json',
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }).catch((error) => {
      throw new BadGatewayException(`Failed to reach L1 API: ${error}`);
    });

    const text = await response.text();
    const payload = this.parse(text);

    if (!response.ok) {
      const normalized =
        payload && typeof payload === 'object'
          ? payload
          : { message: `L1 API returned ${response.status}`, upstreamBody: payload ?? text };
      throw new HttpException(normalized as Record<string, unknown>, response.status);
    }

    return payload ?? text;
  }

  private extractAuth(headers: HeaderMap): string {
    const auth = headers.authorization || headers.Authorization;
    if (!auth) throw new UnauthorizedException('Authorization header is required');
    return auth;
  }

  private parse(raw: string): unknown {
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
}
