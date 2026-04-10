/* 
 * mq-admin.service.ts
 * This file defines the MqAdminService class, which provides methods for managing and querying MQ messages in the login service backend.
 * It includes methods for getting a summary of message statuses and listing messages based on various filters and pagination parameters.
 * The service interacts with the database using Prisma to perform the necessary queries and transactions.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { CentralPrismaService } from '../lib/prisma/central.prisma.service';
import { Prisma } from '@os/prisma-tools/central'; // ✅ 加呢行
import { MqMessageQueryDto } from './dto/mq-message-query.dto';

@Injectable()
export class MqAdminService {
    
  constructor(private readonly prisma: CentralPrismaService) {}

  async getSummary() {
    const [publishRows, processRows, ackRows, totals] = await Promise.all([
       
        this.prisma.mqMessageLog.groupBy({
        by: ['publishStatus'],
        where: { isDeleted: false },
        _count: { _all: true },
      }),
      this.prisma.mqMessageLog.groupBy({
        by: ['processStatus'],
        where: { isDeleted: false },
        _count: { _all: true },
      }),
      this.prisma.mqMessageLog.groupBy({
        by: ['ackStatus'],
        where: { isDeleted: false },
        _count: { _all: true },
      }),
      this.prisma.mqMessageLog.count({
        where: { isDeleted: false },
      }),
    ]);

    return {
      total: totals,
      publish: Object.fromEntries(publishRows.map((x) => [x.publishStatus, x._count._all])),
      process: Object.fromEntries(processRows.map((x) => [x.processStatus, x._count._all])),
      ack: Object.fromEntries(ackRows.map((x) => [x.ackStatus, x._count._all])),
    };
  }

  async listMessages(query: MqMessageQueryDto) {
    const {
      page,
      pageSize,
      tenantCode,
      eventName,
      sourceService,
      keyword,
      publishStatus,
      processStatus,
      ackStatus,
    } = query;

    const where: Prisma.MqMessageLogWhereInput = {
      isDeleted: false,
      ...(tenantCode && { tenantCode }),
      ...(eventName && { eventName }),
      ...(sourceService && { sourceService }),
      ...(publishStatus && { publishStatus }),
      ...(processStatus && { processStatus }),
      ...(ackStatus && { ackStatus }),
      ...(keyword && {
        OR: [
          { id: { contains: keyword, mode: 'insensitive' } },
          { requestId: { contains: keyword, mode: 'insensitive' } },
          { correlationId: { contains: keyword, mode: 'insensitive' } },
          { causationId: { contains: keyword, mode: 'insensitive' } },
          { businessObjectId: { contains: keyword, mode: 'insensitive' } },
          { errorMessage: { contains: keyword, mode: 'insensitive' } },
        ],
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.mqMessageLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.mqMessageLog.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
    };
  }
}