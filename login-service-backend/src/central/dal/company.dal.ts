// src/central/dal/company.dal.ts
/* pms-backend/src/central/dal/company.dal.ts
 * 
 * Data Access Layer for Company entity
 * in the central database of a multi-tenant application.
 */
import { Injectable } from '@nestjs/common';
import { CentralPrismaService } from '@/lib/prisma/central.prisma.service';

@Injectable()
export class CompanyDal {
  constructor(private readonly prisma: CentralPrismaService) {}

  async findById(id: string) {
    return this.prisma.company.findUnique({ where: { id } });
  }

  async findAllActive(p: { skip?: number; take?: number }) {
    return this.prisma.company.findMany({
      where: { isDeleted: false },
      orderBy: { updatedAt: 'desc' },
      skip: p.skip,
      take: p.take,
    });
  }

  async create(data: {
    companyName: string;
    companyCode: string;
    contactEmail?: string;
    createdBy?: string;
  }) {
    return this.prisma.company.create({ data });
  }

  async softDelete(id: string, userId?: string) {
    await this.prisma.company.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy: userId,
      },
    });

    return { success: true };
  }
}
