export class CreateDepartmentDto {
  departmentName: string;
  parentId?: string;
}

export class CreateRoleDto {
  roleName: string;
  roleType?: 'system' | 'custom';
}
