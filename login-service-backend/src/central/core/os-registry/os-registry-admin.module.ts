import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../../auth/auth.module';
import { OsRegistryAdminController } from './controllers/os-registry-admin.controller';
import { OsRegistryModule } from './os-registry.module';

@Module({
  imports: [ConfigModule, AuthModule, OsRegistryModule],
  controllers: [OsRegistryAdminController],
})
export class OsRegistryAdminModule {}
