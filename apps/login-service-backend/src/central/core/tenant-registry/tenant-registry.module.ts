/*
    tenant-registry.module.ts
    login-service-backend/src/central/core/tenant-registry/

    This module provides the multi-tier tenant user creation system with support for:
    - Central Admin → Central Admin creation (self-approval workflow)
    - Central Admin → Tenant Admin creation (self-approval workflow with database provisioning)
    - Tenant Admin → Tenant User creation (external approval workflow with five-step process)

    Features:
    - Role-based access control
    - Multi-database operations (central + tenant)
    - Comprehensive audit trails
    - Quota management and enforcement
    - Batch user creation
    - Database connection testing and provisioning
    - ISO 27001 compliance features
*/
import { Module, forwardRef } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { DatabaseConnectionService } from './services/database-connection.service';
import { DatabaseConnectionController } from './controllers/database-connection.controller';
import { CentralAdminCreationService } from './services/central-admin-creation.service';
import { PasswordService } from './services/password.service';
import { ValidationService } from './services/validation.service';
import { QuotaManagementService } from './services/quota-management.service';
import { CompanyCodeValidationService } from './services/company-code-validation.service';
import { TenantRegistryController } from './controllers/tenant-registry.controller';
import { CentralPrismaService } from '@/lib/prisma';
import { AuthModule } from '../../auth/auth.module';
import { TenantUserProvisionConsumer } from './consumers/tenant-user-provision.consumer';
import { TenantUserProvisionService } from './services/tenant-user-provision.service';
import { TenantRegistrationService } from './services/tenant-registration.service';
import { TenantRegistrationApprovalService } from './services/tenant-registration-approval.service';
import { TenantDatabaseProvisionService } from './services/tenant-database-provision.service';
import { TenantProvisionSagaService } from './saga/tenant-provision-saga.service';
import { TenantProvisionSagaRepository } from './saga/tenant-provision-saga.repository';
/**
 * Tenant Registry Module
 * 
 * This module provides the multi-tier tenant user creation system with support for:
 * - Central Admin → Central Admin creation (self-approval workflow)
 * - Central Admin → Tenant Admin creation (self-approval workflow with database provisioning)
 * - Tenant Admin → Tenant User creation (external approval workflow with five-step process)
 * 
 * Features:
 * - Role-based access control
 * - Multi-database operations (central + tenant)
 * - Comprehensive audit trails
 * - Quota management and enforcement
 * - Batch user creation
 * - Database connection testing and provisioning
 * - ISO 27001 compliance features
 */
@Module({
  imports: [
    AuthModule,
    ThrottlerModule.forRoot([{
      ttl: 3600000, // 1 hour in milliseconds
      limit: 5, // 5 requests per hour
    }]),
  ],
  controllers: [
    DatabaseConnectionController,
    TenantRegistryController,
  ],
  providers: [
    DatabaseConnectionService,
    CentralAdminCreationService,
    PasswordService,
    ValidationService,
    QuotaManagementService,
    CompanyCodeValidationService,
    TenantUserProvisionService,
    TenantRegistrationService,
    TenantRegistrationApprovalService,
    TenantDatabaseProvisionService,
    TenantProvisionSagaService,
    TenantProvisionSagaRepository,
    CentralPrismaService,
    TenantUserProvisionConsumer,
  ],
  exports: [
    DatabaseConnectionService,
    CentralAdminCreationService,
    PasswordService,
    ValidationService,
    QuotaManagementService,
    CompanyCodeValidationService,
    TenantUserProvisionService,
    TenantRegistrationService,
    TenantRegistrationApprovalService,
    TenantDatabaseProvisionService,
    TenantProvisionSagaService,
    TenantProvisionSagaRepository,
  ],
})
export class TenantRegistryModule {}
