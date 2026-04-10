import { Module } from '@nestjs/common';
import { SsoFileGatewayService } from './sso-file-gateway.service';

@Module({
  providers: [SsoFileGatewayService],
  exports: [SsoFileGatewayService],
})
export class SsoFileGatewayModule {}
