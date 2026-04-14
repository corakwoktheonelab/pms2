import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Tenant Management Backend API - Running on port 31001';
  }
}
