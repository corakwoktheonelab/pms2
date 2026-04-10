import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ServicesModule } from './core/login-history/services.module';
import { TenantRegistryModule } from './core/tenant-registry/tenant-registry.module';
import { TenantDbEndpointModule } from './core/tenant-db-endpoint/tenant-db-endpoint.module';

// (Optional) import central services/controllers here later
// import { CompanyModule } from './core/company.module';
// import { LicenseModule } from './core/license.module';

@Module({
  imports: [
    AuthModule,
    ServicesModule,
    TenantRegistryModule,
    TenantDbEndpointModule,
    // add child modules later
  ],
  controllers: [],
  providers: [],
  exports: [AuthModule, ServicesModule, TenantRegistryModule, TenantDbEndpointModule],   // export what tenant/shared may need
})
export class CentralModule {}
