import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { CentralPrismaModule } from '../../../lib/prisma/central.prisma.module';
import { OsRegistryModule } from '../os-registry/os-registry.module';
import { OsUserPrefsModule } from '../os-user-prefs/os-user-prefs.module';
import { OsFileUploadController } from './controllers/os-file-upload.controller';
import { S3Service } from './services/s3.service';
import { SharedFileService } from './services/shared-file.service';

@Module({
  imports: [AuthModule, OsUserPrefsModule, CentralPrismaModule, OsRegistryModule],
  controllers: [OsFileUploadController],
  providers: [S3Service, SharedFileService],
  exports: [S3Service, SharedFileService],
})
export class OsFileUploadModule {}
