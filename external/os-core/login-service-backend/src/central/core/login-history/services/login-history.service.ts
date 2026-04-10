import { Injectable } from '@nestjs/common';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';

@Injectable()
export class LoginHistoryService {
  constructor(private readonly prisma: CentralPrismaService) {}

  async findLoginHistory() {
    // Implementation will be added in subsequent tasks
    return [];
  }
}