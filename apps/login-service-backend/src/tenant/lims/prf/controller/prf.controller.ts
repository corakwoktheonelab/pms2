/* prf.controller.ts - Project Request Form Controller */

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Req,
  UseGuards,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { PrfService } from '../service/prf.service';
import { JwtAuthGuard } from '@/central/auth/guards/jwt-auth.guard';
import { TenantIsolationGuard } from '../../../../shared/guards/tenant-isolation.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { RequirePermission } from '@/shared/decorators/require-permission.decorator';
import { AuditLog } from '@/shared/decorators/audit-log.decorator';
import { AuditInterceptor } from '@/shared/interceptors/audit.interceptor';

interface AuthRequest extends Request {
  user: {
    centralUserId: string;
    personalId?: string;
  };
  tenantConnection: {
    dbName: string;
    host: string;
    username: string;
    password: string;
  };
}

@Controller('api/tenant/prf')
@UseGuards(JwtAuthGuard, TenantIsolationGuard, PermissionGuard)
@UseInterceptors(AuditInterceptor)
export class PrfController {
  constructor(private readonly prfService: PrfService) {}

  /**
   * GET /api/tenant/prf
   * List all active PRFs for current tenant
   */
  @Get()
  @RequirePermission('lims:prf:read')
  findAll(@Req() req: AuthRequest) {
    return this.prfService.findAllActive(req.tenantConnection);
  }

  /**
   * GET /api/tenant/prf/:id
   * Get single PRF by ID
   */
  @Get(':id')
  @RequirePermission('lims:prf:read')
  findById(@Param('id') id: string, @Req() req: AuthRequest) {
    if (!id) throw new BadRequestException('id is required');
    return this.prfService.findById(req.tenantConnection, id);
  }

  /**
   * POST /api/tenant/prf
   * Create new PRF
   */
  @Post()
  @RequirePermission('lims:prf:write')
  @AuditLog({ action: 'prf.create', entity: 'project_request_form' })
  create(
    @Body() dto: any,
    @Req() req: AuthRequest,
  ) {
    if (!dto.title) throw new BadRequestException('title is required');
    return this.prfService.create(req.tenantConnection, dto, req.user?.personalId);
  }

  /**
   * PATCH /api/tenant/prf/:id
   * Update PRF
   */
  @Patch(':id')
  @RequirePermission('lims:prf:update')
  @AuditLog({ action: 'prf.update', entity: 'project_request_form', entityIdParam: 'id' })
  update(
    @Param('id') id: string,
    @Body() dto: any,
    @Req() req: AuthRequest,
  ) {
    if (!id) throw new BadRequestException('id is required');
    return this.prfService.update(req.tenantConnection, id, dto, req.user?.personalId);
  }

  /**
   * PATCH /api/tenant/prf/:id/status
   * Update PRF status with state machine validation
   */
  @Patch(':id/status')
  @RequirePermission('lims:prf:submit')
  @AuditLog({ action: 'prf.update_status', entity: 'project_request_form', entityIdParam: 'id' })
  updateStatus(
    @Param('id') id: string,
    @Body() body: { status: string },
    @Req() req: AuthRequest,
  ) {
    if (!id) throw new BadRequestException('id is required');
    if (!body.status) throw new BadRequestException('status is required');
    return this.prfService.updateStatus(
      req.tenantConnection,
      id,
      body.status,
      req.user?.personalId,
    );
  }

  /**
   * DELETE /api/tenant/prf/:id
   * Soft-delete PRF
   */
  @Delete(':id')
  @RequirePermission('lims:prf:delete')
  @AuditLog({ action: 'prf.delete', entity: 'project_request_form', entityIdParam: 'id' })
  delete(@Param('id') id: string, @Req() req: AuthRequest) {
    if (!id) throw new BadRequestException('id is required');
    return this.prfService.softDelete(req.tenantConnection, id, req.user?.personalId);
  }
}
