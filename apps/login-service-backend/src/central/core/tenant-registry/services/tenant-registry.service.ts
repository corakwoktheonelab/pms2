import { Injectable, Logger } from '@nestjs/common';
import { ValidationService } from './validation.service';
import { DatabaseConnectionService } from './database-connection.service';
import { CentralAdminCreationService } from './central-admin-creation.service';
import { QuotaManagementService } from './quota-management.service';
import { PasswordService } from './password.service';
import { CompanyCodeValidationService } from './company-code-validation.service';

@Injectable()
export class TenantRegistryService {
  private readonly logger = new Logger(TenantRegistryService.name);

  constructor(
    private readonly validation: ValidationService,
    private readonly dbConn: DatabaseConnectionService,
    private readonly centralAdmin: CentralAdminCreationService,
    private readonly quota: QuotaManagementService,
    private readonly passwordService: PasswordService,
    private readonly companyCodeValidation: CompanyCodeValidationService,
  ) {}

  /**
   * Handle tenant registration submission:
   * - validate input
   * - validate company code
   * - enforce quota
   * - provision DB
   * - create tenant admin in central system
   */
  async submit(payload: any) {
    await this.validation.validateCreate(payload);
    await this.companyCodeValidation.check(payload.companyCode);
    await this.quota.checkAndConsume(payload);

    if (payload.password) {
      payload.password = await this.passwordService.hash(payload.password);
    }

    const dbInfo = await this.dbConn.provisionDatabase(payload);
    const admin = await this.centralAdmin.createTenantAdmin({ ...payload, dbInfo });

    this.logger.log(`Tenant registered: ${payload.companyName ?? payload.companyCode}`);

    return { admin, dbInfo };
  }
}