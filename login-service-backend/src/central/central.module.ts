import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ServicesModule } from './core/login-history/services.module';
import { TenantRegistryModule } from './core/tenant-registry/tenant-registry.module';

// (Optional) import central services/controllers here later
// import { CompanyModule } from './core/company.module';
// import { LicenseModule } from './core/license.module';

@Module({
  imports: [
    AuthModule,
    ServicesModule,
    TenantRegistryModule,
    // add child modules later
  ],
  controllers: [],
  providers: [],
  exports: [AuthModule, ServicesModule, TenantRegistryModule],   // export what tenant/shared may need
})
export class CentralModule {}
