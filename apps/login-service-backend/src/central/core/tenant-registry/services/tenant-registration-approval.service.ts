import { Injectable } from '@nestjs/common';
import { CentralAdminCreationService } from './central-admin-creation.service';

@Injectable()
export class TenantRegistrationApprovalService {
  constructor(private readonly centralAdminService: CentralAdminCreationService) {}

  async selfApproveRegistrationRequest(
    requestId: string,
    options?: { reviewedBy?: string | null; reviewedByEmail?: string | null; reviewComment?: string | null },
  ) {
    return this.centralAdminService.selfApproveRegistrationRequest(requestId, options);
  }
}
