import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ServicesModule } from './core/login-history/services.module';

// (Optional) import central services/controllers here later
// import { CompanyModule } from './core/company.module';
// import { LicenseModule } from './core/license.module';

@Module({
  imports: [
    AuthModule,
    ServicesModule,
    // add child modules later
  ],
  controllers: [],
  providers: [],
  exports: [AuthModule, ServicesModule],   // export what tenant/shared may need
})
export class CentralModule {}
