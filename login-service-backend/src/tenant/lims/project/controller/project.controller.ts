/*
* project.controller.ts
* -------------------------------------------------------------
* Controller for managing LIMS projects.
* Provides endpoints for CRUD operations on project entities.
* -------------------------------------------------------------
*/
import { Controller, Get, Post, Patch, Delete, Param, Body, Req } from '@nestjs/common';
import { ProjectService } from '../service/project.service';
import { CreateProjectDto, UpdateProjectDto } from '../dto/project.dto';



@Controller('projects')
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  @Get()
  findAllActive() {
    return this.projectService.findAllActive();
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.projectService.findById(id);
  }

  @Post()
  create(@Body() dto: CreateProjectDto, @Req() req) {
    return this.projectService.create(dto, req.user?.id);
  }

  /*
  * Update project by ID
  */
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProjectDto, @Req() req) {
    return this.projectService.update(id, dto, req.user?.id);
  }

  @Delete(':id')
  softDelete(@Param('id') id: string, @Req() req) {
    return this.projectService.softDelete(id, req.user?.id);
  }
}
