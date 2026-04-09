/* tenant-registration-approval.service.ts
 * Service for handling tenant registration approval logic.
 * Delegates to CentralAdminCreationService for actual approval logic.
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 3.4, 3.5
 */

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
