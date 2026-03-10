import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';
import { CentralPrismaModule } from '../../../lib/prisma/central.prisma.module';
import { AuthModule } from '../../auth/auth.module';
import { LoginHistoryController } from './controllers/login-history.controller';
import { LoginHistoryService } from './services/login-history.service';

@Module({
  imports: [
    ConfigModule,
    CentralPrismaModule,
    AuthModule, // Import AuthModule to access guards
  ],
  controllers: [LoginHistoryController],
  providers: [LoginHistoryService],
  exports: [LoginHistoryService],
})
export class ServicesModule {}