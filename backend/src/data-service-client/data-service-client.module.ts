import { Module } from '@nestjs/common';
import { DataServiceClientService } from './data-service-client.service';

@Module({
  providers: [DataServiceClientService],
  exports: [DataServiceClientService],
})
export class DataServiceClientModule {}
