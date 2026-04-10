/* tenant-schema-migration.consumer.ts
  * This consumer listens for tenant schema migration requests as part of the tenant onboarding saga. 
  * It interacts with the TenantProvisionSagaService to update the saga state based on the success or failure of the migration step, and handles the actual migration logic (currently mocked).
*/
import { Injectable } from '@nestjs/common';
import { CentralPrismaService as PrismaService } from '../../../../lib/prisma/central.prisma.service';
import { TenantProvisionSagaService } from '../saga/tenant-provision-saga.service';

@Injectable()
export class TenantSchemaMigrationConsumer {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sagaService: TenantProvisionSagaService,
  ) {}

  async handle(event: any) {
    const { correlationId: sagaId } = event;

    try {
      // 🔧 run migrations
      await this.runMigration();

      await this.sagaService.handleStepSuccess(
        sagaId,
        'schema_migration',
        {},
      );
    } catch (err) {
      await this.sagaService.handleStepFailure(
        sagaId,
        'schema_migration',
        err,
      );
    }
  }

  private async runMigration() {
    // TODO: Prisma migrate / SQL script
  }
}