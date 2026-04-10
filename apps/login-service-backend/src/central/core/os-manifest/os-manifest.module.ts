import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../../auth/auth.module';
import { OsRegistryModule } from '../os-registry/os-registry.module';
import { OsManifestController } from './controllers/os-manifest.controller';
import { OsManifestService } from './services/os-manifest.service';

@Module({
  imports: [ConfigModule, AuthModule, OsRegistryModule],
  controllers: [OsManifestController],
  providers: [OsManifestService],
  exports: [OsManifestService],
})
export class OsManifestModule {}
