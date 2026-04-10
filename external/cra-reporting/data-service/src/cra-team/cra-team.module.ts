import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CraTeamController } from './cra-team.controller';
import { CraTeamService } from './cra-team.service';

@Module({
  imports: [PrismaModule],
  controllers: [CraTeamController],
  providers: [CraTeamService],
  exports: [CraTeamService],
})
export class CraTeamModule {}
