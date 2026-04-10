import { Module } from '@nestjs/common';
import { InternalServiceGuard } from '../common/internal-service.guard';
import { CraTeamModule } from '../cra-team/cra-team.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [PrismaModule, CraTeamModule],
  controllers: [ProductsController],
  providers: [ProductsService, InternalServiceGuard],
  exports: [ProductsService],
})
export class ProductsModule {}
