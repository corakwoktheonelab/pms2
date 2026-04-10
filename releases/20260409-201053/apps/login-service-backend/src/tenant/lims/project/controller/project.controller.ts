/*
* project.controller.ts
* -------------------------------------------------------------
* Controller for managing LIMS projects.
* Provides endpoints for CRUD operations on project entities.
* -------------------------------------------------------------
*/
import { Controller, Get, Post, Patch, Delete, Param, Body, Req } from '@nestjs/common';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ProjectService } from '../service/project.service';
import { CreateProjectDto, UpdateProjectDto } from '../dto/project.dto';

const projectExample = {
  id: 'project-001',
  prf_id: 'PRF-2026-001',
  project_status_id: 'active',
  start_date: '2026-03-01',
  end_date: '2026-06-30',
  business_object_id: 'biz-001',
  description: 'Stability study for incoming batch release',
  isDeleted: false,
  created_by: 'tenant-user-001',
};

const createProjectExample = {
  prf_id: 'PRF-2026-001',
  project_status_id: 'active',
  start_date: '2026-03-01',
  end_date: '2026-06-30',
  business_object_id: 'biz-001',
  description: 'Stability study for incoming batch release',
};

const updateProjectExample = {
  project_status_id: 'completed',
  end_date: '2026-07-15',
  description: 'Stability study completed and closed',
};

@ApiTags('Tenant Projects')
@Controller('projects')
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  @Get()
  @ApiOperation({ summary: 'List active projects' })
  @ApiOkResponse({
    description: 'Active projects returned',
    schema: {
      example: [projectExample],
    },
  })
  findAllActive() {
    return this.projectService.findAllActive();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one project by id' })
  @ApiParam({ name: 'id', example: 'project-001' })
  @ApiOkResponse({
    description: 'Project returned',
    schema: {
      example: projectExample,
    },
  })
  findById(@Param('id') id: string) {
    return this.projectService.findById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a project' })
  @ApiBody({
    type: CreateProjectDto,
    examples: {
      createProject: {
        summary: 'Create active project',
        value: createProjectExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'Project created',
    schema: {
      example: projectExample,
    },
  })
  create(@Body() dto: CreateProjectDto, @Req() req) {
    return this.projectService.create(dto, req.user?.id);
  }

  /*
  * Update project by ID
  */
  @Patch(':id')
  @ApiOperation({ summary: 'Update a project by id' })
  @ApiParam({ name: 'id', example: 'project-001' })
  @ApiBody({
    type: UpdateProjectDto,
    examples: {
      updateProject: {
        summary: 'Close project',
        value: updateProjectExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'Updated project returned',
    schema: {
      example: {
        ...projectExample,
        ...updateProjectExample,
      },
    },
  })
  update(@Param('id') id: string, @Body() dto: UpdateProjectDto, @Req() req) {
    return this.projectService.update(id, dto, req.user?.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a project by id' })
  @ApiParam({ name: 'id', example: 'project-001' })
  @ApiOkResponse({
    description: 'Soft-deleted project returned',
    schema: {
      example: {
        ...projectExample,
        isDeleted: true,
        deletedAt: '2026-03-25T10:30:00.000Z',
        deletedBy: 'tenant-user-001',
      },
    },
  })
  softDelete(@Param('id') id: string, @Req() req) {
    return this.projectService.softDelete(id, req.user?.id);
  }
}
