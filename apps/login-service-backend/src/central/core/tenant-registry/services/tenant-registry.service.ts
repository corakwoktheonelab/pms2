/* tenant-registry.service.ts 
 * tenant registry service acts as the facade for tenant-related operations, 
 * orchestrating between tenant registration and database provisioning 
 * services. It provides a unified interface for handling tenant onboarding
 * processes, ensuring separation of concerns and modularity in the codebase.
 */
import { Injectable, Logger } from '@nestjs/common';
import { TenantDatabaseProvisionService } from './tenant-database-provision.service';
import { TenantRegistrationService } from './tenant-registration.service';

@Injectable()
export class TenantRegistryService {
  private readonly logger = new Logger(TenantRegistryService.name);

  constructor(
    private readonly tenantRegistrationService: TenantRegistrationService,
    private readonly tenantDatabaseProvisionService: TenantDatabaseProvisionService,
  ) {}

  async submit(payload: any) {
    const result = await this.tenantRegistrationService.submit(payload);
    this.logger.log(`Tenant registration delegated to tenantRegistrationService`);
    return result;
  }

  async validateDatabaseSetup(payload: any) {
    return this.tenantDatabaseProvisionService.validateDatabaseSetup(payload);
  }
}
