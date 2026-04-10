import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ServicesModule } from './core/login-history/services.module';
import { OsManifestModule } from './core/os-manifest/os-manifest.module';
import { OsRegistryAdminModule } from './core/os-registry/os-registry-admin.module';
import { OsUserPrefsModule } from './core/os-user-prefs/os-user-prefs.module';
import { ServiceMarketplaceModule } from './core/service-marketplace/service-marketplace.module';
import { OsFileUploadModule } from './core/os-file-upload/os-file-upload.module';
import { TenantRegistryModule } from './core/tenant-registry/tenant-registry.module';
import { TenantDbEndpointModule } from './core/tenant-db-endpoint/tenant-db-endpoint.module';

@Module({
  imports: [
    AuthModule,
    ServicesModule,
    OsManifestModule,
    OsRegistryAdminModule,
    OsUserPrefsModule,
    ServiceMarketplaceModule,
    OsFileUploadModule,
    TenantRegistryModule,
    TenantDbEndpointModule,
  ],
  controllers: [],
  providers: [],
  exports: [AuthModule, ServicesModule, OsManifestModule, OsRegistryAdminModule, OsUserPrefsModule, ServiceMarketplaceModule, OsFileUploadModule, TenantRegistryModule, TenantDbEndpointModule],
})
export class CentralModule {}
