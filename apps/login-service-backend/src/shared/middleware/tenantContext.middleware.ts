/* tenantContext.middleware.ts
 * -------------------------------------------
 * Middleware to resolve tenant-specific Prisma Client
 * using PrismaService (NestJS DI)
 * -------------------------------------------
 */

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';

import { TenantDbRoutingService } from '@/lib/prisma/tenant-db-routing.service';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  constructor(
    private readonly tenantDbRoutingService: TenantDbRoutingService,
    private readonly tenantDb: TenantPrismaService,
  ) {}

  async use(req: Request, _res: Response, next: NextFunction) {
    const headerCompanyCode = this.readHeaderCompanyCode(req);
    const tokenCompanyCode = this.readTokenCompanyCode(req);

    if (headerCompanyCode && tokenCompanyCode && headerCompanyCode !== tokenCompanyCode) {
      throw new ForbiddenException('X-Tenant-Code does not match token companyCode');
    }

    const companyCode = tokenCompanyCode || headerCompanyCode;
    if (!companyCode) {
      throw new BadRequestException('Missing tenant code (x-tenant-code header or JWT companyCode)');
    }

    const connection = await this.tenantDbRoutingService.resolvePrimaryConnection(companyCode);

    req.headers['x-tenant-code'] = connection.companyCode;
    req['tenantPrisma'] = this.tenantDb.getClient({
      tenantCode: connection.companyCode,
      version: connection.version,
      cacheKey: connection.cacheKey,
      connectionString: connection.connectionString,
      ssl: connection.ssl,
      connectTimeoutMs: connection.connectTimeoutMs,
      poolMin: connection.poolMin,
      poolMax: connection.poolMax,
    });

    next();
  }

  private readHeaderCompanyCode(req: Request): string | undefined {
    const raw = req.headers['x-tenant-code'];
    if (!raw || Array.isArray(raw)) return undefined;
    const normalized = raw.trim().toUpperCase();
    return normalized.length > 0 ? normalized : undefined;
  }

  private readTokenCompanyCode(req: Request): string | undefined {
    const authHeader = req.headers.authorization;
    if (!authHeader) return undefined;

    const [type, token] = authHeader.split(' ');
    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Invalid Authorization header');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new InternalServerErrorException('JWT secret is not configured');
    }

    let payload: string | jwt.JwtPayload;
    try {
      payload = jwt.verify(token, secret);
    } catch {
      throw new UnauthorizedException('Invalid token');
    }

    if (typeof payload !== 'object' || payload === null) {
      return undefined;
    }

    const companyCode = payload['companyCode'];
    if (typeof companyCode !== 'string') {
      return undefined;
    }

    const normalized = companyCode.trim().toUpperCase();
    return normalized.length > 0 ? normalized : undefined;
  }
}
