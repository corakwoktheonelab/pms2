export type TenantRequestSource = 'manual' | 'excel_import' | 'api' | 'sync';

export class CreateUserDto {
  fullName: string;
  contactEmail: string;
  phoneNumber?: string;
  departmentId?: string;
  roleId?: string;
  roleName?: string;
  permissions?: string[];
  notes?: string;
  requestSource?: TenantRequestSource;
  requestedBy?: string;
  requestedByEmail?: string;
}

export class CreateUserBatchDto {
  requestedBy?: string;
  requestedByEmail?: string;
  batchName?: string;
  batchNotes?: string;
  requestSource?: TenantRequestSource;
  users: CreateUserDto[];
}

export class SelfApproveUserRequestDto {
  reviewedBy?: string;
  reviewedByEmail?: string;
  reviewComment?: string;
}

export class ActivateUserDto {
  reviewedBy?: string;
  reviewedByEmail?: string;
  reviewComment?: string;
}

export class ChangeUserStatusDto {
  reviewedBy?: string;
  reviewedByEmail?: string;
  reviewComment?: string;
}

export class UpdateUserDto {
  fullName?: string;
  phoneNumber?: string;
  status?: 'inactive' | 'suspended';
  departmentId?: string;
  departmentIds?: string[];
  roleId?: string;
  roleIds?: string[];
  roleName?: string;
}

export class UserResponseDto {
  id: string;
  centralUserId?: string;
  fullName: string;
  contactEmail: string;
  phoneNumber?: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  status: string;
  role: string;
  roleIds?: string[];
  roleNames?: string[];
  department?: string;
  departmentIds?: string[];
  departmentNames?: string[];
  isActive?: boolean;
  createdAt: Date;
  updatedAt?: Date;
}

export class TenantUserRequestResponseDto {
  id: string;
  tenantCode: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  personalId?: string;
  departmentId?: string;
  department?: string;
  roleIds?: string[];
  roleName?: string;
  permissionCodes?: string[];
  status: string;
  requestSource: TenantRequestSource;
  submittedBy?: string;
  reviewedBy?: string;
  reviewedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt?: Date;
}
