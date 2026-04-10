/* document.controller.ts - Document Management Controller */

import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  Req,
  UseGuards,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { DocumentService } from '../service/document.service';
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

@Controller('api/tenant/documents')
@UseGuards(JwtAuthGuard, TenantIsolationGuard, PermissionGuard)
@UseInterceptors(AuditInterceptor)
export class DocumentController {
  constructor(private readonly documentService: DocumentService) {}

  /**
   * GET /api/tenant/documents?entityType=project&entityId=xxx
   * List all documents for an entity
   */
  @Get()
  @RequirePermission('lims:document:read')
  findByEntity(
    @Query('entityType') entityType: string,
    @Query('entityId') entityId: string,
    @Req() req: AuthRequest,
  ) {
    if (!entityType || !entityId) {
      throw new BadRequestException('entityType and entityId are required');
    }
    return this.documentService.findAllByEntity(req.tenantConnection, entityType, entityId);
  }

  /**
   * GET /api/tenant/documents/:id
   * Get single document by ID
   */
  @Get(':id')
  @RequirePermission('lims:document:read')
  findById(@Param('id') id: string, @Req() req: AuthRequest) {
    if (!id) throw new BadRequestException('id is required');
    return this.documentService.findById(req.tenantConnection, id);
  }

  /**
   * POST /api/tenant/documents
   * Create new document
   */
  @Post()
  @RequirePermission('lims:document:write')
  @AuditLog({ action: 'document.create', entity: 'document' })
  create(
    @Body()
    dto: {
      name: string;
      entityType: string;
      entityId: string;
      [key: string]: any;
    },
    @Req() req: AuthRequest,
  ) {
    if (!dto.name || !dto.entityType || !dto.entityId) {
      throw new BadRequestException('name, entityType, and entityId are required');
    }
    return this.documentService.create(req.tenantConnection, dto, req.user?.personalId);
  }

  /**
   * DELETE /api/tenant/documents/:id
   * Soft-delete document
   */
  @Delete(':id')
  @RequirePermission('lims:document:delete')
  @AuditLog({ action: 'document.delete', entity: 'document', entityIdParam: 'id' })
  delete(@Param('id') id: string, @Req() req: AuthRequest) {
    if (!id) throw new BadRequestException('id is required');
    return this.documentService.softDelete(req.tenantConnection, id, req.user?.personalId);
  }
}
