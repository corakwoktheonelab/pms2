import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type TenantRequestSource = 'manual' | 'excel_import' | 'api' | 'sync';

export class CreateUserDto {
  @ApiProperty({ example: '王小明', description: 'Full name of the tenant user.' })
  fullName: string;

  @ApiProperty({ example: 'ming.wang@example.com', description: 'Primary email address.' })
  contactEmail: string;

  @ApiPropertyOptional({ example: '+886912345678', description: 'Phone number.' })
  phoneNumber?: string;

  @ApiPropertyOptional({ example: 'department-001', description: 'Default department ID.' })
  departmentId?: string;

  @ApiPropertyOptional({ example: 'role-001', description: 'Default role ID.' })
  roleId?: string;

  @ApiPropertyOptional({ example: 'tenant_user', description: 'Default role name.' })
  roleName?: string;

  @ApiPropertyOptional({
    example: ['project.read', 'sample.read'],
    description: 'Additional permission codes.',
    type: [String],
  })
  permissions?: string[];

  @ApiPropertyOptional({ example: 'Night shift operator', description: 'Free-form remarks.' })
  notes?: string;

  @ApiPropertyOptional({ example: 'manual', enum: ['manual', 'excel_import', 'api', 'sync'], description: 'Submission source.' })
  requestSource?: TenantRequestSource;

  @ApiPropertyOptional({ example: 'central-user-001', description: 'Requester central user ID.' })
  requestedBy?: string;

  @ApiPropertyOptional({ example: 'admin@hq.local', description: 'Requester email.' })
  requestedByEmail?: string;
}

export class CreateUserBatchDto {
  @ApiPropertyOptional({ example: 'central-user-001', description: 'Requester central user ID.' })
  requestedBy?: string;

  @ApiPropertyOptional({ example: 'admin@hq.local', description: 'Requester email.' })
  requestedByEmail?: string;

  @ApiPropertyOptional({ example: '2026 Q1 onboarding', description: 'Batch title.' })
  batchName?: string;

  @ApiPropertyOptional({ example: 'First wave of tenant users', description: 'Batch notes.' })
  batchNotes?: string;

  @ApiPropertyOptional({ example: 'manual', enum: ['manual', 'excel_import', 'api', 'sync'], description: 'Submission source.' })
  requestSource?: TenantRequestSource;

  @ApiProperty({ type: [CreateUserDto], description: 'Users included in this batch.' })
  users: CreateUserDto[];
}

export class SelfApproveUserRequestDto {
  @ApiPropertyOptional({ example: 'central-user-001', description: 'Reviewer central user ID.' })
  reviewedBy?: string;

  @ApiPropertyOptional({ example: 'admin@hq.local', description: 'Reviewer email.' })
  reviewedByEmail?: string;

  @ApiPropertyOptional({ example: 'Approved by tenant admin', description: 'Approval note.' })
  reviewComment?: string;
}

export class ActivateUserDto {
  @ApiPropertyOptional({ example: 'central-user-001', description: 'Reviewer central user ID.' })
  reviewedBy?: string;

  @ApiPropertyOptional({ example: 'admin@hq.local', description: 'Reviewer email.' })
  reviewedByEmail?: string;

  @ApiPropertyOptional({ example: 'Account has been approved', description: 'Activation remark.' })
  reviewComment?: string;
}

export class ChangeUserStatusDto {
  @ApiPropertyOptional({ example: 'central-user-001', description: 'Reviewer central user ID.' })
  reviewedBy?: string;

  @ApiPropertyOptional({ example: 'admin@hq.local', description: 'Reviewer email.' })
  reviewedByEmail?: string;

  @ApiPropertyOptional({ example: 'Temporarily suspended pending review', description: 'Status change remark.' })
  reviewComment?: string;
}

export class UpdateUserDto {
  @ApiPropertyOptional({ example: '王小明（更新）', description: 'Updated full name.' })
  fullName?: string;

  @ApiPropertyOptional({ example: '+886923456789', description: 'Updated phone number.' })
  phoneNumber?: string;

  @ApiPropertyOptional({ example: 'inactive', enum: ['inactive', 'suspended'], description: 'Updated user status.' })
  status?: 'inactive' | 'suspended';

  @ApiPropertyOptional({ example: 'department-002', description: 'Default department ID.' })
  departmentId?: string;

  @ApiPropertyOptional({ example: ['department-002'], description: 'Assigned department IDs.', type: [String] })
  departmentIds?: string[];

  @ApiPropertyOptional({ example: 'role-002', description: 'Default role ID.' })
  roleId?: string;

  @ApiPropertyOptional({ example: ['role-002'], description: 'Assigned role IDs.', type: [String] })
  roleIds?: string[];

  @ApiPropertyOptional({ example: 'tenant_supervisor', description: 'Default role name.' })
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
