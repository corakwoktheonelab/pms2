import { Module } from '@nestjs/common';
import { CraTeamModule } from '../cra-team/cra-team.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ReportingModule } from '../reporting/reporting.module';
import { CaseWorkspaceController } from './case-workspace.controller';
import { SecurityCasesController } from './security-cases.controller';
import { SecurityCasesService } from './security-cases.service';

@Module({
  imports: [PrismaModule, CraTeamModule, ReportingModule],
  controllers: [SecurityCasesController, CaseWorkspaceController],
  providers: [SecurityCasesService],
  exports: [SecurityCasesService],
})
export class SecurityCasesModule {}
