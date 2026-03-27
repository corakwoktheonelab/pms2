import { Module } from '@nestjs/common';
import { CraReportingModule } from './cra-reporting/cra-reporting.module';

@Module({
  imports: [CraReportingModule],
})
export class AppModule {}
