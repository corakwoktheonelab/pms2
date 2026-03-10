import { IsString, IsEmail, IsPhoneNumber, IsEnum, IsOptional, IsArray, MinLength, MaxLength } from 'class-validator';

/**
 * Create Central Admin DTO
 * For creating additional central administrators
 */
export class CreateCentralAdminDto {
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  fullName: string;

  @IsEmail()
  @MaxLength(255)
  contactEmail: string;

  @IsPhoneNumber()
  phoneNumber: string;

  @IsEnum(['auto', 'manual'])
  passwordOption: 'auto' | 'manual';

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  manualPassword?: string;

  @IsArray()
  @IsString({ each: true })
  administrativePrivileges: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

/**
 * Create User Response DTO
 */
export class CreateUserResponseDto {
  @IsString()
  id: string;

  @IsEmail()
  email: string;

  @IsString()
  fullName: string;

  @IsString()
  role: string;

  @IsOptional()
  @IsString()
  tenantId?: string;

  @IsOptional()
  @IsString()
  companyCode?: string;

  @IsOptional()
  @IsString()
  temporaryPassword?: string;

  createdAt: Date;
}