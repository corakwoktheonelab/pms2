import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDepartmentDto {
  @ApiProperty({ example: '品質保證部', description: 'Department display name.' })
  departmentName: string;

  @ApiPropertyOptional({ example: 'department-root', description: 'Optional parent department ID.' })
  parentId?: string;
}

export class CreateRoleDto {
  @ApiProperty({ example: 'tenant_supervisor', description: 'Role name.' })
  roleName: string;

  @ApiPropertyOptional({ example: 'custom', enum: ['system', 'custom'], description: 'Role category.' })
  roleType?: 'system' | 'custom';
}
