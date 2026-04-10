/* os-event-log.controller.ts */

import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  UseGuards,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { OsEventLogService, CreateOsEventLogDto, QueryOsEventLogsDto } from '../service/os-event-log.service';
import { JwtAuthGuard } from '@/central/auth/guards/jwt-auth.guard';
import { TenantIsolationGuard } from '@/shared/guards/tenant-isolation.guard';

interface AuthRequest extends Request {
  user: {
    centralUserId: string;
    tenantCode: string;
    companyCode: string;
    personalId?: string;
  };
  tenantConnection: {
    dbName: string;
    host: string;
    username: string;
    password: string;
  };
}

@Controller('api/os/event-logs')
export class OsEventLogController {
  constructor(
    private readonly osEventLogService: OsEventLogService,
  ) {}

  /**
   * POST /api/os/event-logs
   * Batch upload OS event logs from frontend
   * 
   * Expected body:
   * {
   *   events: [
   *     { level: 'info', category: 'registry', message: 'AppRegistry rebuilt' },
   *     { level: 'warn', category: 'app-open', message: 'App took 2s to open', detail: { ... } }
   *   ]
   * }
   */
  @Post()
  @UseGuards(JwtAuthGuard, TenantIsolationGuard)
  async createBatch(
    @Body() body: { events: CreateOsEventLogDto[] },
    @Req() req: AuthRequest,
  ) {
    if (!body.events || !Array.isArray(body.events)) {
      throw new BadRequestException('events must be an array');
    }

    if (body.events.length === 0) {
      throw new BadRequestException('events array cannot be empty');
    }

    if (body.events.length > 100) {
      throw new BadRequestException('events array exceeds max batch size (100)');
    }

    // Enrich events with personalId from JWT
    const enrichedEvents = body.events.map(e => ({
      ...e,
      personalId: req.user.personalId || e.personalId,
    }));

    const result = await this.osEventLogService.createBatch(
      req.tenantConnection,
      enrichedEvents,
    );

    return {
      status: 'success',
      created: result.created,
      timestamp: new Date(),
    };
  }

  /**
   * GET /api/os/event-logs
   * Fetch OS event logs for current user (multi-tenant isolated)
   * 
   * Query params:
   * - level: info | warn | error
   * - category: string
   * - limit: number (default 500)
   * - offset: number (default 0)
   * - since: ISO date string
   */
  @Get()
  @UseGuards(JwtAuthGuard, TenantIsolationGuard)
  async query(
    @Query() query: any,
    @Req() req: AuthRequest,
  ) {
    if (!req.user.personalId) {
      return {
        status: 'error',
        message: 'personalId not found in token',
        logs: [],
      };
    }

    const filter: QueryOsEventLogsDto = {
      level: query.level as any,
      category: query.category,
      limit: parseInt(query.limit) || 500,
      offset: parseInt(query.offset) || 0,
      since: query.since ? new Date(query.since) : undefined,
    };

    const logs = await this.osEventLogService.query(
      req.tenantConnection,
      req.user.personalId,
      filter,
    );

    const count = await this.osEventLogService.getCount(
      req.tenantConnection,
      req.user.personalId,
      { level: filter.level, category: filter.category },
    );

    return {
      status: 'success',
      count,
      logs,
      timestamp: new Date(),
    };
  }
}
