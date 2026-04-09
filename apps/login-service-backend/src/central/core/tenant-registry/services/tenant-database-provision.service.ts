/* tenant-database-provision.service.ts
 * Service for validating tenant database setup during registration.
 * Delegates to CentralAdminCreationService for actual validation logic.
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 3.4, 3.5
 */
import { Injectable } from '@nestjs/common';
import { CentralAdminCreationService } from './central-admin-creation.service';



@Injectable()
export class TenantDatabaseProvisionService {
  constructor(private readonly centralAdminService: CentralAdminCreationService) {}

  async validateDatabaseSetup(input: any) {
    return this.centralAdminService.validateDatabaseSetup(input);
  }
}
