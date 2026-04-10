import { Module } from '@nestjs/common';
import { CraReportingModule } from '../cra-reporting/cra-reporting.module';
import { DataServiceClientModule } from '../data-service-client/data-service-client.module';
import { SsoFileGatewayModule } from '../sso-file-gateway/sso-file-gateway.module';
import { IntegrationsController } from './integrations.controller';
import { IntegrationsService } from './integrations.service';

@Module({
  imports: [CraReportingModule, DataServiceClientModule, SsoFileGatewayModule],
  controllers: [IntegrationsController],
  providers: [IntegrationsService],
})
export class IntegrationsModule {}
