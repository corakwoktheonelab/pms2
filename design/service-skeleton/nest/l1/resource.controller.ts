import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '@/central/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/central/auth/guards/roles.guard';
import { Roles } from '@/central/auth/decorators/roles.decorator';
import { CreateResourceDto } from './dto/create-resource.dto';
import { QueryResourceDto } from './dto/query-resource.dto';
import { UpdateResourceDto } from './dto/update-resource.dto';
import { ResourceService } from './resource.service';

@Controller('api/v1/SERVICE_KEY/RESOURCE')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ROLE_REQUIRED')
export class ResourceController {
  constructor(private readonly resourceService: ResourceService) {}

  @Get()
  list(@Query() query: QueryResourceDto) {
    return this.resourceService.list(query);
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.resourceService.getById(id);
  }

  @Post()
  create(@Body() body: CreateResourceDto) {
    return this.resourceService.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateResourceDto) {
    return this.resourceService.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.resourceService.remove(id);
  }
}
