import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDepartmentDto {
  @ApiProperty({ example: '營運部門', description: '部門名稱' })
  departmentName: string;

  @ApiPropertyOptional({ example: 'department-root', description: '上層部門 ID' })
  parentId?: string;
}

export class CreateRoleDto {
  @ApiProperty({ example: 'supervisor', description: '角色名稱' })
  roleName: string;

  @ApiPropertyOptional({
    example: 'custom',
    enum: ['system', 'custom'],
    description: '角色類型',
  })
  roleType?: 'system' | 'custom';
}
