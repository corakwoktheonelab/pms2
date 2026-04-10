import { Module } from '@nestjs/common';
import { CraReportingModule } from '../cra-reporting/cra-reporting.module';
import { DataServiceClientModule } from '../data-service-client/data-service-client.module';
import { SsoFileGatewayModule } from '../sso-file-gateway/sso-file-gateway.module';
import { BffDataController } from './bff-data.controller';
import { BffDataService } from './bff-data.service';

@Module({
  imports: [CraReportingModule, DataServiceClientModule, SsoFileGatewayModule],
  controllers: [BffDataController],
  providers: [BffDataService],
})
export class BffDataModule {}
