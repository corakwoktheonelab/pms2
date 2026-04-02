// Export all services
export * from './validation.service';
export * from './password.service';
export * from './database-connection.service';
export * from './company-code-validation.service';
export * from './central-admin-creation.service';
export * from './tenant-user-provision.service';
export * from './tenant-registration.service';
export * from './tenant-registration-approval.service';
export * from './tenant-database-provision.service';
export * from './encryption.service';

// Service interfaces
export interface IValidationService {
  validateField(dto: any): Promise<any>;
  validateEmail(dto: any): Promise<any>;
  validatePhone(dto: any): Promise<any>;
  validateCompanyCode(dto: any): Promise<any>;
  validatePassword(dto: any): Promise<any>;
  validateBusinessAccountNumber(accountNumber: string, excludeTenantId?: string): Promise<any>;
  validateDomain(domain: string): Promise<any>;
  validateWebsite(website: string): Promise<any>;
  sanitizeInput(input: string, type?: string, maxLength?: number): string;
  validateMultipleFields(fields: any[], userRole?: string, targetUserType?: string): Promise<any[]>;
}

export interface IPasswordService {
  generateSecurePassword(options?: any): any;
  generatePasswordOptions(count?: number, userRole?: string): any[];
  validatePasswordStrength(password: string, userRole?: string): any;
  generateMemorablePassword(userRole?: string): any;
}

export interface ICompanyCodeValidationService {
  validateCompanyCode(dto: any): Promise<any>;
  checkUniqueness(companyCode: string, excludeTenantId?: string): Promise<boolean>;
  generateAvailableAlternatives(baseCode: string, excludeTenantId?: string): Promise<string[]>;
  validateMultipleCompanyCodes(companyCodes: string[]): Promise<any[]>;
  getAllCompanyCodes(): Promise<string[]>;
  isReservedCode(companyCode: string): boolean;
}
