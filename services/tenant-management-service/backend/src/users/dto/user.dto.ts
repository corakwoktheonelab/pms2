export class CreateUserDto {
  centralUserId: string;
  firstName: string;
  lastName?: string;
  displayName?: string;
  role?: 'admin' | 'manager' | 'employee' | 'analyst';
  departmentId?: string;
}

export class UpdateUserDto {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  status?: 'active' | 'inactive';
  departmentId?: string;
}

export class UserResponseDto {
  id: string;
  centralUserId: string;
  firstName: string;
  lastName?: string;
  displayName?: string;
  status: string;
  role: string;
  department?: string;
  createdAt: Date;
  updatedAt?: Date;
}
