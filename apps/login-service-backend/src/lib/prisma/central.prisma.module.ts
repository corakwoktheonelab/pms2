import { Module } from '@nestjs/common';
import { CentralPrismaService } from './central.prisma.service';

@Module({
  providers: [CentralPrismaService],
  exports: [CentralPrismaService],
})
export class CentralPrismaModule {}
