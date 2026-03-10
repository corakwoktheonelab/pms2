/* project.service.ts
 * -------------------------------------------------------------
 * Service layer for LIMS Project entity (Prisma version).
 * Handles business logic for the `project` table.
 * -------------------------------------------------------------
 */

// src/tenant/lims/project/service/project.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@os/prisma-tools/generated/tenant';

@Injectable()
export class ProjectService {
  constructor(private readonly prisma: PrismaClient) {}

  findAllActive() {
    return this.prisma.project.findMany({
      where: { isDeleted: false },
    });
  }

  findById(id: string) {
    return this.prisma.project.findUnique({
      where: { id },
    });
  }

  async create(dto: any, userId?: string) {
    return await this.prisma.project.create({
      data: { ...dto, created_by: userId },
    });
  }

  async update(id: string, dto: any, userId?: string) {
    await this.prisma.project.update({
      where: { id },
      data: { ...dto, updated_by: userId },
    });

    return this.findById(id);
  }

  async softDelete(id: string, userId?: string) {
    const exists = await this.prisma.project.findUnique({ where: { id } });
    if (!exists) throw new Error(`Record ${id} not found`);

    return await this.prisma.project.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy: userId,
      },
    });
  }
}
