import { Module } from '@nestjs/common';

import { ResourceOrchestratorController } from './resource-orchestrator.controller';
import { ResourceOrchestratorService } from './resource-orchestrator.service';

@Module({
  controllers: [ResourceOrchestratorController],
  providers: [ResourceOrchestratorService],
})
export class ResourceOrchestratorModule {}
