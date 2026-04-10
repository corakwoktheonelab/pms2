import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ServicesModule } from './core/login-history/services.module';
import { OsManifestModule } from './core/os-manifest/os-manifest.module';
import { OsRegistryAdminModule } from './core/os-registry/os-registry-admin.module';
import { OsUserPrefsModule } from './core/os-user-prefs/os-user-prefs.module';
import { ServiceMarketplaceModule } from './core/service-marketplace/service-marketplace.module';
import { TenantDbEndpointModule } from './core/tenant-db-endpoint/tenant-db-endpoint.module';
import { OsFileUploadModule } from './core/os-file-upload/os-file-upload.module';

// (Optional) import central services/controllers here later
// import { CompanyModule } from './core/company.module';
// import { LicenseModule } from './core/license.module';

@Module({
  imports: [
    AuthModule,
    ServicesModule,
    OsManifestModule,
    OsRegistryAdminModule,
    OsUserPrefsModule,
    ServiceMarketplaceModule,
    TenantDbEndpointModule,
    OsFileUploadModule,
    // add child modules later
  ],
  controllers: [],
  providers: [],
  exports: [AuthModule, ServicesModule, OsManifestModule, OsRegistryAdminModule, OsUserPrefsModule, ServiceMarketplaceModule, TenantDbEndpointModule, OsFileUploadModule],   // export what tenant/shared may need
})
export class CentralModule {}
