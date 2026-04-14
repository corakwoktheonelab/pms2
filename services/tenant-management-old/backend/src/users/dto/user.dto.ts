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
    type: [String],
    description: '額外權限代碼清單',
  })
  permissions?: string[];

  @ApiPropertyOptional({ example: '夜班操作人員', description: '備註' })
  notes?: string;

  @ApiPropertyOptional({
    example: 'manual',
    enum: ['manual', 'excel_import', 'api', 'sync'],
    description: '申請來源',
  })
  requestSource?: TenantRequestSource;

  @ApiPropertyOptional({ example: 'central-user-001', description: '申請人中央帳號 ID' })
  requestedBy?: string;

  @ApiPropertyOptional({ example: 'tenant.admin@gdc.example', description: '申請人電子郵件' })
  requestedByEmail?: string;
}

export class CreateUserBatchDto {
  @ApiPropertyOptional({ example: 'central-user-001', description: '批次建立者中央帳號 ID' })
  requestedBy?: string;

  @ApiPropertyOptional({ example: 'tenant.admin@gdc.example', description: '批次建立者電子郵件' })
  requestedByEmail?: string;

  @ApiPropertyOptional({ example: '2026 年 3 月新進人員開通', description: '批次名稱' })
  batchName?: string;

  @ApiPropertyOptional({ example: '第一批租戶使用者建立作業', description: '批次說明' })
  batchNotes?: string;

  @ApiPropertyOptional({
    example: 'manual',
    enum: ['manual', 'excel_import', 'api', 'sync'],
    description: '申請來源',
  })
  requestSource?: TenantRequestSource;

  @ApiProperty({ type: () => [CreateUserDto], description: '待建立的使用者清單' })
  users: CreateUserDto[];
}

export class SelfApproveUserRequestDto {
  @ApiPropertyOptional({ example: 'central-user-001', description: '審核者中央帳號 ID' })
  reviewedBy?: string;

  @ApiPropertyOptional({ example: 'central.admin@example.com', description: '審核者電子郵件' })
  reviewedByEmail?: string;

  @ApiPropertyOptional({ example: '租戶管理員審核後核准', description: '審核備註' })
  reviewComment?: string;
}

export class ActivateUserDto {
  @ApiPropertyOptional({ example: 'central-user-001', description: '審核者中央帳號 ID' })
  reviewedBy?: string;

  @ApiPropertyOptional({ example: 'central.admin@example.com', description: '審核者電子郵件' })
  reviewedByEmail?: string;

  @ApiPropertyOptional({ example: '已核准並寄送啟用通知', description: '審核備註' })
  reviewComment?: string;
}

export class ChangeUserStatusDto {
  @ApiPropertyOptional({ example: 'central-user-001', description: '審核者中央帳號 ID' })
  reviewedBy?: string;

  @ApiPropertyOptional({ example: 'central.admin@example.com', description: '審核者電子郵件' })
  reviewedByEmail?: string;

  @ApiPropertyOptional({ example: '因稽核需要先行停用', description: '狀態異動備註' })
  reviewComment?: string;
}

export class UpdateUserDto {
  @ApiPropertyOptional({ example: '王小明（更新）', description: '更新後的姓名' })
  fullName?: string;

  @ApiPropertyOptional({ example: '+886923456789', description: '更新後的聯絡電話' })
  phoneNumber?: string;

  @ApiPropertyOptional({
    example: 'inactive',
    enum: ['inactive', 'suspended'],
    description: '使用者狀態',
  })
  status?: 'inactive' | 'suspended';

  @ApiPropertyOptional({ example: 'department-002', description: '預設部門 ID' })
  departmentId?: string;

  @ApiPropertyOptional({
    example: ['department-002'],
    type: [String],
    description: '部門 ID 清單',
  })
  departmentIds?: string[];

  @ApiPropertyOptional({ example: 'role-002', description: '預設角色 ID' })
  roleId?: string;

  @ApiPropertyOptional({
    example: ['role-002'],
    type: [String],
    description: '角色 ID 清單',
  })
  roleIds?: string[];

  @ApiPropertyOptional({ example: 'supervisor', description: '預設角色名稱' })
  roleName?: string;
}

export class UserResponseDto {
  @ApiProperty({ example: 'tenant-user-001', description: '租戶使用者 ID' })
  id: string;

  @ApiPropertyOptional({ example: 'central-user-001', description: '中央帳號 ID' })
  centralUserId?: string;

  @ApiProperty({ example: '王小明', description: '使用者姓名' })
  fullName: string;

  @ApiProperty({ example: 'ming.wang@gdc.example', description: '聯絡電子郵件' })
  contactEmail: string;

  @ApiPropertyOptional({ example: '+886912345678', description: '聯絡電話' })
  phoneNumber?: string;

  @ApiPropertyOptional({ example: '小明', description: '名字' })
  firstName?: string;

  @ApiPropertyOptional({ example: '王', description: '姓氏' })
  lastName?: string;

  @ApiPropertyOptional({ example: '王小明', description: '顯示名稱' })
  displayName?: string;

  @ApiProperty({ example: 'active', description: '使用者狀態' })
  status: string;

  @ApiProperty({ example: 'tenant_user', description: '主要角色名稱' })
  role: string;

  @ApiPropertyOptional({ example: ['role-001'], type: [String], description: '角色 ID 清單' })
  roleIds?: string[];

  @ApiPropertyOptional({ example: ['tenant_user'], type: [String], description: '角色名稱清單' })
  roleNames?: string[];

  @ApiPropertyOptional({ example: '營運部門', description: '預設部門名稱' })
  department?: string;

  @ApiPropertyOptional({ example: ['department-001'], type: [String], description: '部門 ID 清單' })
  departmentIds?: string[];

  @ApiPropertyOptional({ example: ['營運部門'], type: [String], description: '部門名稱清單' })
  departmentNames?: string[];

  @ApiPropertyOptional({ example: true, description: '是否為啟用狀態' })
  isActive?: boolean;

  @ApiProperty({ example: '2026-03-26T08:00:00.000Z', description: '建立時間' })
  createdAt: Date;

  @ApiPropertyOptional({ example: '2026-03-26T09:00:00.000Z', description: '最後更新時間' })
  updatedAt?: Date;
}

export class TenantUserRequestResponseDto {
  @ApiProperty({ example: 'tenant-user-request-001', description: '使用者申請單 ID' })
  id: string;

  @ApiProperty({
    example: 'GDC',
    description: '租戶公司代碼。對外 API 仍以公司代碼呈現，內部租戶路由結構以 tenant_id 為主。',
  })
  tenantCode: string;

  @ApiProperty({ example: 'ming.wang@gdc.example', description: '申請人電子郵件' })
  email: string;

  @ApiProperty({ example: '王小明', description: '申請人姓名' })
  fullName: string;

  @ApiPropertyOptional({ example: '+886912345678', description: '申請人電話' })
  phoneNumber?: string;

  @ApiPropertyOptional({ example: 'personal-001', description: '個人資料 ID' })
  personalId?: string;

  @ApiPropertyOptional({ example: 'department-001', description: '部門 ID' })
  departmentId?: string;

  @ApiPropertyOptional({ example: '營運部門', description: '部門名稱' })
  department?: string;

  @ApiPropertyOptional({ example: ['role-001'], type: [String], description: '角色 ID 清單' })
  roleIds?: string[];

  @ApiPropertyOptional({ example: 'tenant_user', description: '角色名稱' })
  roleName?: string;

  @ApiPropertyOptional({
    example: ['project.read', 'sample.read'],
    type: [String],
    description: '權限代碼清單',
  })
  permissionCodes?: string[];

  @ApiProperty({ example: 'pending', description: '申請狀態' })
  status: string;

  @ApiProperty({
    example: 'manual',
    enum: ['manual', 'excel_import', 'api', 'sync'],
    description: '申請來源',
  })
  requestSource: TenantRequestSource;

  @ApiPropertyOptional({ example: 'tenant-admin-001', description: '送單人帳號 ID' })
  submittedBy?: string;

  @ApiPropertyOptional({ example: 'central-user-001', description: '審核者中央帳號 ID' })
  reviewedBy?: string;

  @ApiPropertyOptional({ example: '2026-03-26T10:30:00.000Z', description: '審核時間' })
  reviewedAt?: Date;

  @ApiPropertyOptional({ example: '電子郵件重複而退件', description: '退件原因' })
  rejectionReason?: string;

  @ApiProperty({ example: '2026-03-26T10:00:00.000Z', description: '建立時間' })
  createdAt: Date;

  @ApiPropertyOptional({ example: '2026-03-26T10:30:00.000Z', description: '最後更新時間' })
  updatedAt?: Date;
}
