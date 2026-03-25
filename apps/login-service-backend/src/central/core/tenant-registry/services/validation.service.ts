import { Injectable, BadRequestException } from '@nestjs/common';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';
import {
  EmailValidator,
  PhoneValidator,
  CompanyCodeValidator,
  BusinessAccountValidator,
  DomainValidator,
  WebsiteValidator,
  RoleBasedValidator,
  InputSanitizer,
  ValidationResult
} from '../utils/validation.util';
import {
  ValidationDto,
  ValidationResponseDto,
  EmailValidationDto,
  PhoneValidationDto,
  CompanyCodeValidationDto,
  CompanyCodeValidationResponseDto,
  PasswordValidationDto,
  PasswordValidationResponseDto
} from '../dto/validation.dto';

/**
 * Comprehensive validation service for tenant user creation system
 * Provides validation for all form fields across different user types and roles
 */
@Injectable()
export class ValidationService {
  constructor(private readonly prisma: CentralPrismaService) {}

   async validateCreate(payload: any): Promise<void> {
    if (!payload || typeof payload !== 'object') {
      throw new BadRequestException('Invalid payload');
    }
    if (!payload.companyName && !payload.companyCode) {
      throw new BadRequestException('Missing companyName or companyCode');
    }
    if (!payload.email) {
      throw new BadRequestException('Missing email');
    }
    // add more domain-specific checks here
  }
  /**
   * Validate any form field with role-based constraints
   */
  async validateField(dto: ValidationDto): Promise<ValidationResponseDto> {
    const { field, value, context, userRole, targetUserType } = dto;

    let result: ValidationResult;

    // Apply role-based validation if roles are provided
    if (userRole && targetUserType) {
      result = RoleBasedValidator.validateForRole(
        field,
        value,
        userRole as 'central_admin' | 'tenant_admin',
        targetUserType as 'central_admin' | 'tenant_admin' | 'tenant_user',
        context
      );
    } else {
      // Apply generic validation
      result = await this.validateGenericField(field, value, context);
    }

    return {
      field: result.field,
      value: result.sanitizedValue || value,
      isValid: result.isValid,
      message: result.message,
      suggestions: result.suggestions,
      metadata: result.metadata
    };
  }

  /**
   * Validate email with uniqueness check
   */
  async validateEmail(dto: EmailValidationDto): Promise<ValidationResponseDto> {
    const { email, companyCode, tenantId, excludeUserId } = dto;
    const normalizedCompanyCode = String(companyCode ?? '').trim().toUpperCase();

    // First validate format
    const formatResult = EmailValidator.validate(email);
    if (!formatResult.isValid) {
      return {
        field: 'email',
        value: email,
        isValid: false,
        message: formatResult.message,
        suggestions: formatResult.suggestions
      };
    }

    // Check uniqueness in central database
    const existingCentralUser = await this.prisma.centralUser.findFirst({
      where: {
        email: formatResult.sanitizedValue,
        ...(normalizedCompanyCode && { companyCode: normalizedCompanyCode }),
        ...(excludeUserId && { id: { not: excludeUserId } })
      },
      select: { id: true },
    });

    if (existingCentralUser) {
      return {
        field: 'email',
        value: email,
        isValid: false,
        message: 'Email address is already in use by another user',
        suggestions: ['Please use a different email address']
      };
    }

    // If tenantId is provided, check tenant database as well
    if (tenantId) {
      // Note: This would require tenant database connection
      // For now, we'll assume tenant-specific validation is handled elsewhere
    }

    return {
      field: 'email',
      value: formatResult.sanitizedValue!,
      isValid: true,
      message: 'Email is available and valid'
    };
  }

  /**
   * Validate phone number with uniqueness check
   */
  async validatePhone(dto: PhoneValidationDto): Promise<ValidationResponseDto> {
    const { phoneNumber, tenantId, excludeUserId } = dto;

    // First validate format
    const formatResult = PhoneValidator.validate(phoneNumber);
    if (!formatResult.isValid) {
      return {
        field: 'phoneNumber',
        value: phoneNumber,
        isValid: false,
        message: formatResult.message,
        suggestions: formatResult.suggestions
      };
    }

    // Check uniqueness in central database
    const existingCentralUser = await this.prisma.centralUser.findFirst({
      where: {
        phoneNumber: formatResult.sanitizedValue,
        ...(excludeUserId && { id: { not: excludeUserId } })
      },
      select: { id: true },
    });

    if (existingCentralUser) {
      return {
        field: 'phoneNumber',
        value: phoneNumber,
        isValid: false,
        message: 'Phone number is already in use by another user',
        suggestions: ['Please use a different phone number']
      };
    }

    return {
      field: 'phoneNumber',
      value: formatResult.sanitizedValue!,
      isValid: true,
      message: 'Phone number is available and valid'
    };
  }

  /**
   * Validate company code with uniqueness check and generate alternatives
   */
  async validateCompanyCode(dto: CompanyCodeValidationDto): Promise<CompanyCodeValidationResponseDto> {
    const { companyCode, excludeTenantId } = dto;

    // First validate format
    const formatResult = CompanyCodeValidator.validate(companyCode);
    
    const response: CompanyCodeValidationResponseDto = {
      companyCode: formatResult.sanitizedValue || companyCode,
      isAvailable: false,
      message: formatResult.message,
      formatValid: formatResult.isValid,
      formatMessage: formatResult.message
    };

    if (!formatResult.isValid) {
      response.suggestions = formatResult.suggestions;
      return response;
    }

    // Check uniqueness in tenant registry
    const existingTenant = await this.prisma.tenantRegistry.findFirst({
      where: {
        companyCode: formatResult.sanitizedValue,
        ...(excludeTenantId && { id: { not: excludeTenantId } })
      }
    });

    if (existingTenant) {
      response.isAvailable = false;
      response.message = 'Company code is already in use';
      response.suggestions = await this.generateAvailableCompanyCodes(formatResult.sanitizedValue!);
    } else {
      response.isAvailable = true;
      response.message = 'Company code is available';
    }

    return response;
  }

  /**
   * Validate password strength
   */
  async validatePassword(dto: PasswordValidationDto): Promise<PasswordValidationResponseDto> {
    const { password, userRole } = dto;

    const requirements = [
      'At least 8 characters long',
      'Contains at least one uppercase letter',
      'Contains at least one lowercase letter',
      'Contains at least one number',
      'Contains at least one special character (!@#$%^&*)',
      'Does not contain common passwords'
    ];

    const failedRequirements: string[] = [];
    let score = 0;

    // Length check
    if (password.length >= 8) {
      score += 20;
    } else {
      failedRequirements.push(requirements[0]);
    }

    // Uppercase check
    if (/[A-Z]/.test(password)) {
      score += 15;
    } else {
      failedRequirements.push(requirements[1]);
    }

    // Lowercase check
    if (/[a-z]/.test(password)) {
      score += 15;
    } else {
      failedRequirements.push(requirements[2]);
    }

    // Number check
    if (/\d/.test(password)) {
      score += 15;
    } else {
      failedRequirements.push(requirements[3]);
    }

    // Special character check
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      score += 15;
    } else {
      failedRequirements.push(requirements[4]);
    }

    // Common password check
    const commonPasswords = [
      'password', '123456', '123456789', 'qwerty', 'abc123', 'password123',
      'admin', 'letmein', 'welcome', 'monkey', '1234567890'
    ];

    if (!commonPasswords.includes(password.toLowerCase())) {
      score += 20;
    } else {
      failedRequirements.push(requirements[5]);
    }

    // Additional scoring for complexity
    if (password.length >= 12) score += 5;
    if (password.length >= 16) score += 5;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]{2,}/.test(password)) score += 5;

    const isValid = failedRequirements.length === 0 && score >= 70;
    let message = isValid ? 'Password meets all security requirements' : 'Password does not meet security requirements';

    // Role-specific requirements
    if (userRole === 'central_admin' && score < 80) {
      message = 'Central admin passwords require higher security (score: 80+)';
    }

    const suggestions: string[] = [];
    if (!isValid) {
      suggestions.push('Use a mix of uppercase and lowercase letters');
      suggestions.push('Include numbers and special characters');
      suggestions.push('Avoid common passwords and dictionary words');
      if (password.length < 12) {
        suggestions.push('Consider using a longer password (12+ characters)');
      }
    }

    return {
      password: '', // Never return the actual password
      isValid,
      message,
      score: Math.min(score, 100),
      requirements,
      failedRequirements,
      suggestions: suggestions.length > 0 ? suggestions : undefined
    };
  }

  /**
   * Validate business account number with format and uniqueness check
   */
  async validateBusinessAccountNumber(accountNumber: string, excludeTenantId?: string): Promise<ValidationResponseDto> {
    // First validate format
    const formatResult = BusinessAccountValidator.validate(accountNumber);
    if (!formatResult.isValid) {
      return {
        field: 'businessAccountNumber',
        value: accountNumber,
        isValid: false,
        message: formatResult.message,
        suggestions: formatResult.suggestions
      };
    }

    // Check uniqueness in tenant registry
    const existingTenant = await this.prisma.tenantRegistry.findFirst({
      where: {
        businessAccountNumber: formatResult.sanitizedValue,
        ...(excludeTenantId && { id: { not: excludeTenantId } })
      }
    });

    if (existingTenant) {
      return {
        field: 'businessAccountNumber',
        value: accountNumber,
        isValid: false,
        message: 'Business account number is already in use',
        suggestions: ['Please use a different business account number']
      };
    }

    return {
      field: 'businessAccountNumber',
      value: formatResult.sanitizedValue!,
      isValid: true,
      message: 'Business account number is available and valid'
    };
  }

  /**
   * Validate domain name with format check
   */
  async validateDomain(domain: string): Promise<ValidationResponseDto> {
    const result = DomainValidator.validate(domain);
    
    return {
      field: 'primaryDomainName',
      value: result.sanitizedValue || domain,
      isValid: result.isValid,
      message: result.message,
      suggestions: result.suggestions
    };
  }

  /**
   * Validate website URL with format check
   */
  async validateWebsite(website: string): Promise<ValidationResponseDto> {
    const result = WebsiteValidator.validate(website);
    
    return {
      field: 'website',
      value: result.sanitizedValue || website,
      isValid: result.isValid,
      message: result.message,
      suggestions: result.suggestions
    };
  }

  /**
   * Sanitize input for security
   */
  sanitizeInput(input: string, type: 'text' | 'html' | 'sql' | 'filepath' = 'text', maxLength?: number): string {
    switch (type) {
      case 'html':
        return InputSanitizer.stripHtml(input);
      case 'sql':
        return InputSanitizer.sanitizeSql(input);
      case 'filepath':
        return InputSanitizer.sanitizeFilePath(input);
      default:
        return InputSanitizer.sanitizeText(input, maxLength);
    }
  }

  /**
   * Validate multiple fields at once
   */
  async validateMultipleFields(
    fields: Array<{ field: string; value: string; context?: Record<string, any> }>,
    userRole?: string,
    targetUserType?: string
  ): Promise<ValidationResponseDto[]> {
    const results: ValidationResponseDto[] = [];

    for (const fieldData of fields) {
      const dto: ValidationDto = {
        field: fieldData.field,
        value: fieldData.value,
        context: fieldData.context,
        userRole,
        targetUserType
      };

      const result = await this.validateField(dto);
      results.push(result);
    }

    return results;
  }

  /**
   * Generic field validation
   */
  private async validateGenericField(field: string, value: string, context?: Record<string, any>): Promise<ValidationResult> {
    switch (field) {
      case 'email':
      case 'contactEmail':
        return EmailValidator.validate(value);
      case 'phone':
      case 'phoneNumber':
      case 'telephoneNumber':
      case 'officePhone':
      case 'mobilePhone':
        return PhoneValidator.validate(value);
      case 'companyCode':
        return CompanyCodeValidator.validate(value);
      case 'businessAccountNumber':
        return BusinessAccountValidator.validate(value);
      case 'primaryDomainName':
      case 'domain':
        return DomainValidator.validate(value);
      case 'website':
        return WebsiteValidator.validate(value);
      default:
        return this.validateTextField(field, value, context);
    }
  }

  /**
   * Validate generic text field
   */
  private validateTextField(field: string, value: string, context?: Record<string, any>): ValidationResult {
    if (!value || value.trim().length === 0) {
      return {
        isValid: false,
        message: `${field} is required`,
        field
      };
    }

    const sanitized = InputSanitizer.sanitizeText(value);
    const maxLength = context?.maxLength || 255;

    if (sanitized.length > maxLength) {
      return {
        isValid: false,
        message: `${field} must not exceed ${maxLength} characters`,
        field
      };
    }

    return {
      isValid: true,
      message: 'Field validation passed',
      field,
      sanitizedValue: sanitized
    };
  }

  /**
   * Generate available company code alternatives
   */
  private async generateAvailableCompanyCodes(baseCode: string): Promise<string[]> {
    const alternatives = CompanyCodeValidator.generateAlternatives(baseCode);
    const availableAlternatives: string[] = [];

    for (const alt of alternatives) {
      const existing = await this.prisma.tenantRegistry.findFirst({
        where: { companyCode: alt }
      });

      if (!existing) {
        availableAlternatives.push(alt);
      }

      // Return max 3 available alternatives
      if (availableAlternatives.length >= 3) {
        break;
      }
    }

    return availableAlternatives;
  }
}
