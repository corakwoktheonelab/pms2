import { Module } from '@nestjs/common';
import { BffDataModule } from './bff-data/bff-data.module';
import { CraReportingModule } from './cra-reporting/cra-reporting.module';
import { IntegrationsModule } from './integrations/integrations.module';

@Module({
  imports: [CraReportingModule, BffDataModule, IntegrationsModule],
})
export class AppModule {}
