import { Body, Controller, Get, Headers, Param, Post, Query } from '@nestjs/common';

import { CreateResourceDto } from './dto/create-resource.dto';
import { QueryResourceDto } from './dto/query-resource.dto';
import { ResourceOrchestratorService } from './resource-orchestrator.service';

@Controller('api/v1/SERVICE_KEY-orchestrator/RESOURCE')
export class ResourceOrchestratorController {
  constructor(private readonly service: ResourceOrchestratorService) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: QueryResourceDto,
  ) {
    return this.service.list(headers, query);
  }

  @Get(':id')
  getById(
    @Headers() headers: Record<string, string | undefined>,
    @Param('id') id: string,
  ) {
    return this.service.getById(headers, id);
  }

  @Post()
  create(
    @Headers() headers: Record<string, string | undefined>,
    @Body() body: CreateResourceDto,
  ) {
    return this.service.create(headers, body);
  }
}
