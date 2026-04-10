/* test.controller.ts - Test Case Controller */

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Req,
  UseGuards,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { TestCaseService } from '../service/test-case.service';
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

@Controller('api/tenant/test-cases')
@UseGuards(JwtAuthGuard, TenantIsolationGuard, PermissionGuard)
@UseInterceptors(AuditInterceptor)
export class TestCaseController {
  constructor(private readonly testCaseService: TestCaseService) {}

  /**
   * GET /api/tenant/test-cases?projectId=xxx
   * List all test cases for a project
   */
  @Get()
  @RequirePermission('lims:test:read')
  findByProject(
    @Query('projectId') projectId: string,
    @Req() req: AuthRequest,
  ) {
    if (!projectId) throw new BadRequestException('projectId is required');
    return this.testCaseService.findAllByProject(req.tenantConnection, projectId);
  }

  /**
   * GET /api/tenant/test-cases/:id
   * Get single test case by ID
   */
  @Get(':id')
  @RequirePermission('lims:test:read')
  findById(@Param('id') id: string, @Req() req: AuthRequest) {
    if (!id) throw new BadRequestException('id is required');
    return this.testCaseService.findById(req.tenantConnection, id);
  }

  /**
   * POST /api/tenant/test-cases
   * Create new test case
   */
  @Post()
  @RequirePermission('lims:test:write')
  @AuditLog({ action: 'test_case.create', entity: 'sub_project' })
  create(
    @Body() dto: { projectId: string; [key: string]: any },
    @Req() req: AuthRequest,
  ) {
    if (!dto.projectId) throw new BadRequestException('projectId is required');
    return this.testCaseService.create(
      req.tenantConnection,
      dto,
      dto.projectId,
      req.user?.personalId,
    );
  }

  /**
   * PATCH /api/tenant/test-cases/:id/status
   * Update test case status with state machine validation
   */
  @Patch(':id/status')
  @RequirePermission('lims:test:update')
  @AuditLog({ action: 'test_case.update_status', entity: 'sub_project', entityIdParam: 'id' })
  updateStatus(
    @Param('id') id: string,
    @Body() body: { status: string },
    @Req() req: AuthRequest,
  ) {
    if (!id) throw new BadRequestException('id is required');
    if (!body.status) throw new BadRequestException('status is required');
    return this.testCaseService.updateStatus(
      req.tenantConnection,
      id,
      body.status,
      req.user?.personalId,
    );
  }

  /**
   * DELETE /api/tenant/test-cases/:id
   * Soft-delete test case
   */
  @Delete(':id')
  @RequirePermission('lims:test:delete')
  @AuditLog({ action: 'test_case.delete', entity: 'sub_project', entityIdParam: 'id' })
  delete(@Param('id') id: string, @Req() req: AuthRequest) {
    if (!id) throw new BadRequestException('id is required');
    return this.testCaseService.softDelete(req.tenantConnection, id, req.user?.personalId);
  }
}
