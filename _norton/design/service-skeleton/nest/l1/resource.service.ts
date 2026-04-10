import { Injectable, NotFoundException } from '@nestjs/common';

import { CreateResourceDto } from './dto/create-resource.dto';
import { QueryResourceDto } from './dto/query-resource.dto';
import { UpdateResourceDto } from './dto/update-resource.dto';

@Injectable()
export class ResourceService {
  async list(query: QueryResourceDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    return {
      items: [],
      page,
      limit,
      total: 0,
    };
  }

  async getById(id: string) {
    if (!id) {
      throw new NotFoundException('Resource not found');
    }
    return { id, name: 'placeholder' };
  }

  async create(body: CreateResourceDto) {
    return {
      id: 'new-id',
      ...body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  async update(id: string, body: UpdateResourceDto) {
    return {
      id,
      ...body,
      updatedAt: new Date().toISOString(),
    };
  }

  async remove(id: string) {
    return { id, deleted: true };
  }
}
