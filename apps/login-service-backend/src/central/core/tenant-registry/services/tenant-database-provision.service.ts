import { Injectable } from '@nestjs/common';
import { CentralAdminCreationService } from './central-admin.service';

@Injectable()
export class TenantDatabaseProvisionService {
  constructor(private readonly centralAdminService: CentralAdminCreationService) {}

  async validateDatabaseSetup(input: any) {
    return this.centralAdminService.validateDatabaseSetup(input);
  }
}
