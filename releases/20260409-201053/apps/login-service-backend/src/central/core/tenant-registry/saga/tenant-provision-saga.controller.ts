// tenant-provision-saga.controller.ts

import { Controller, Get, Param, Query } from '@nestjs/common';
import { TenantProvisionSagaService } from '../saga/tenant-provision-saga.service';

@Controller('admin/saga')
export class TenantProvisionSagaAdminController {
  constructor(
    private readonly sagaService: TenantProvisionSagaService,
  ) {}

  // 🔍 查單個 saga
  @Get(':sagaId')
  async getSaga(
    @Param('sagaId') sagaId: string,
    @Query('includeSteps') includeSteps?: string,
  ) {
    return this.sagaService.getSagaState(sagaId, {
      includeSteps: includeSteps === 'true',
    });
  }

  // 🔍 查 stuck saga（之後可以加條件）
  @Get()
  async listSaga(
    @Query('status') status?: string,
  ) {
    return this.sagaService.listSagas({
      status,
    });
  }
}