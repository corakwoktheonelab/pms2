/*
* project.controller.ts
* - A-02: LIMS Endpoint JWT Guard + Tenant Isolation
* -------------------------------------------------
* Controller for managing LIMS projects.
* All endpoints now require JWT auth + tenant isolation.
*/
import { Controller, Get, Post, Patch, Delete, Param, Body, Req, UseGuards, UseInterceptors } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiParam,
  ApiBody,
  ApiNotFoundResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ProjectService } from '../service/project.service';
import { CreateProjectDto, UpdateProjectDto } from '../dto/project.dto';
import { JwtAuthGuard } from '@/central/auth/guards/jwt-auth.guard';
import { TenantIsolationGuard } from '@/shared/guards/tenant-isolation.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { RequirePermission } from '@/shared/decorators/require-permission.decorator';
import { AuditLog } from '@/shared/decorators/audit-log.decorator';
import { AuditInterceptor } from '@/shared/interceptors/audit.interceptor';

interface AuthRequest extends Request {
  user?: {
    id?: string;
    centralUserId: string;
    personalId?: string;
  };
  tenantConnection?: {
    dbName: string;
    host: string;
    username: string;
    password: string;
  };
}

@ApiTags('專案管理')
@Controller('api/tenant/projects')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, TenantIsolationGuard, PermissionGuard)
@UseInterceptors(AuditInterceptor)
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  @Get()
  @RequirePermission('lims:project:read')
  @ApiOperation({ summary: '查詢所有有效專案', description: '取得所有尚未刪除的專案列表。' })
  @ApiOkResponse({ description: '成功回傳專案列表' })
  findAllActive(@Req() req: AuthRequest) {
    return this.projectService.findAllActive(req.tenantConnection);
  }

  @Get(':id')
  @RequirePermission('lims:project:read')
  @ApiOperation({ summary: '依 ID 查詢專案', description: '依據專案 ID 取得單一專案詳細資料。' })
  @ApiParam({ name: 'id', description: '專案 ID' })
  @ApiOkResponse({ description: '成功回傳專案資料' })
  @ApiNotFoundResponse({ description: '找不到指定的專案' })
  findById(@Param('id') id: string, @Req() req: AuthRequest) {
    return this.projectService.findById(id, req.tenantConnection);
  }

  @Post()
  @RequirePermission('lims:project:write')
  @AuditLog({ action: 'project.create', entity: 'project' })
  @ApiOperation({ summary: '建立新專案', description: '建立一筆新的 LIMS 專案。' })
  @ApiBody({ type: CreateProjectDto, description: '新專案資料' })
  @ApiCreatedResponse({ description: '專案建立成功' })
  create(@Body() dto: CreateProjectDto, @Req() req: AuthRequest) {
    return this.projectService.create(dto, req.tenantConnection, req.user?.personalId);
  }

  @Patch(':id')
  @RequirePermission('lims:project:update')
  @AuditLog({ action: 'project.update', entity: 'project', entityIdParam: 'id' })
  @ApiOperation({ summary: '更新專案', description: '依據專案 ID 更新專案資料（部分更新）。' })
  @ApiParam({ name: 'id', description: '專案 ID' })
  @ApiBody({ type: UpdateProjectDto, description: '要更新的專案資料' })
  @ApiOkResponse({ description: '專案更新成功' })
  @ApiNotFoundResponse({ description: '找不到指定的專案' })
  update(@Param('id') id: string, @Body() dto: UpdateProjectDto, @Req() req: AuthRequest) {
    return this.projectService.update(id, dto, req.tenantConnection, req.user?.personalId);
  }

  @Delete(':id')
  @RequirePermission('lims:project:delete')
  @AuditLog({ action: 'project.delete', entity: 'project', entityIdParam: 'id' })
  @ApiOperation({ summary: '軟刪除專案', description: '依據專案 ID 將專案標記為已刪除（軟刪除）。' })
  @ApiParam({ name: 'id', description: '專案 ID' })
  @ApiOkResponse({ description: '專案已成功刪除' })
  @ApiNotFoundResponse({ description: '找不到指定的專案' })
  softDelete(@Param('id') id: string, @Req() req: AuthRequest) {
    return this.projectService.softDelete(id, req.tenantConnection, req.user?.personalId);
  }
}
