import { isEmail, isPhoneNumber, isURL, isAlphanumeric, matches } from 'class-validator';

/**
 * Helper function to check string length
 */
function isLength(str: string, options: { min?: number; max?: number }): boolean {
  const len = str.length;
  const min = options.min !== undefined ? options.min : 0;
  const max = options.max !== undefined ? options.max : Number.MAX_SAFE_INTEGER;
  return len >= min && len <= max;
}

/**
 * Email validation utility
 * Validates email format and provides detailed feedback
 */
export class EmailValidator {
  /**
   * Validate email format
   */
  static validate(email: string): ValidationResult {
    if (!email || email.trim().length === 0) {
      return {
        isValid: false,
        message: 'Email is required',
        field: 'email'
      };
    }

    const trimmedEmail = email.trim().toLowerCase();

    // Basic format validation
    if (!isEmail(trimmedEmail)) {
      return {
        isValid: false,
        message: 'Invalid email format',
        field: 'email',
        suggestions: ['Please enter a valid email address (e.g., user@example.com)']
      };
    }

    // Length validation
    if (!isLength(trimmedEmail, { min: 5, max: 255 })) {
      return {
        isValid: false,
        message: 'Email must be between 5 and 255 characters',
        field: 'email'
      };
    }

    // Domain validation
    const domain = trimmedEmail.split('@')[1];
    if (domain && domain.length > 253) {
      return {
        isValid: false,
        message: 'Email domain is too long',
        field: 'email'
      };
    }

    return {
      isValid: true,
      message: 'Valid email format',
      field: 'email',
      sanitizedValue: trimmedEmail
    };
  }

  /**
   * Sanitize email input
   */
  static sanitize(email: string): string {
    if (!email) return '';
    return email.trim().toLowerCase();
  }
}

/**
 * Phone number validation utility
 * Validates international phone number formats
 */
export class PhoneValidator {
  /**
   * Validate phone number format
   */
  static validate(phoneNumber: string, countryCode?: string): ValidationResult {
    if (!phoneNumber || phoneNumber.trim().length === 0) {
      return {
        isValid: false,
        message: 'Phone number is required',
        field: 'phoneNumber'
      };
    }

    const sanitized = this.sanitize(phoneNumber);

    // Basic format validation using class-validator
    if (!isPhoneNumber(sanitized)) {
      return {
        isValid: false,
        message: 'Invalid phone number format',
        field: 'phoneNumber',
        suggestions: [
          'Please enter a valid international phone number (e.g., +1-555-123-4567)',
          'Include country code with + prefix'
        ]
      };
    }

    // Length validation
    if (!isLength(sanitized, { min: 7, max: 20 })) {
      return {
        isValid: false,
        message: 'Phone number must be between 7 and 20 characters',
        field: 'phoneNumber'
      };
    }

    return {
      isValid: true,
      message: 'Valid phone number format',
      field: 'phoneNumber',
      sanitizedValue: sanitized
    };
  }

  /**
   * Sanitize phone number input
   */
  static sanitize(phoneNumber: string): string {
    if (!phoneNumber) return '';
    // Remove all non-digit characters except + and -
    return phoneNumber.trim().replace(/[^\d+\-\s()]/g, '');
  }
}

/**
 * Company code validation utility
 * Validates company code format and constraints
 */
export class CompanyCodeValidator {
  private static readonly RESERVED_CODES = [
    'ADMIN', 'ROOT', 'SYSTEM', 'TEST', 'DEMO', 'API', 'WWW', 'FTP', 'MAIL',
    'SUPPORT', 'HELP', 'INFO', 'SALES', 'BILLING', 'LEGAL', 'PRIVACY'
  ];

  /**
   * Validate company code format
   */
  static validate(companyCode: string): ValidationResult {
    if (!companyCode || companyCode.trim().length === 0) {
      return {
        isValid: false,
        message: 'Company code is required',
        field: 'companyCode'
      };
    }

    const sanitized = this.sanitize(companyCode);

    // Length validation
    if (!isLength(sanitized, { min: 2, max: 10 })) {
      return {
        isValid: false,
        message: 'Company code must be between 2 and 10 characters',
        field: 'companyCode'
      };
    }

    // Alphanumeric validation
    if (!isAlphanumeric(sanitized)) {
      return {
        isValid: false,
        message: 'Company code must contain only letters and numbers',
        field: 'companyCode',
        suggestions: ['Use only letters (A-Z) and numbers (0-9)', 'No spaces or special characters allowed']
      };
    }

    // Must start with a letter
    if (!/^[A-Z]/.test(sanitized)) {
      return {
        isValid: false,
        message: 'Company code must start with a letter',
        field: 'companyCode'
      };
    }

    // Reserved code check
    if (this.RESERVED_CODES.includes(sanitized)) {
      return {
        isValid: false,
        message: 'This company code is reserved and cannot be used',
        field: 'companyCode',
        suggestions: this.generateAlternatives(sanitized)
      };
    }

    return {
      isValid: true,
      message: 'Valid company code format',
      field: 'companyCode',
      sanitizedValue: sanitized
    };
  }

  /**
   * Sanitize company code input
   */
  static sanitize(companyCode: string): string {
    if (!companyCode) return '';
    return companyCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  /**
   * Generate alternative company codes
   */
  static generateAlternatives(baseCode: string): string[] {
    const alternatives: string[] = [];
    const sanitized = this.sanitize(baseCode);
    
    // Add numeric suffixes
    for (let i = 1; i <= 5; i++) {
      const alt = `${sanitized}${i}`;
      if (alt.length <= 10) {
        alternatives.push(alt);
      }
    }

    // Add common suffixes
    const suffixes = ['CO', 'INC', 'LLC', 'LTD', 'CORP'];
    for (const suffix of suffixes) {
      const alt = `${sanitized}${suffix}`;
      if (alt.length <= 10) {
        alternatives.push(alt);
      }
    }

    return alternatives.slice(0, 5); // Return max 5 alternatives
  }
}

/**
 * Business account number validation utility
 */
export class BusinessAccountValidator {
  /**
   * Validate business account number format
   */
  static validate(accountNumber: string): ValidationResult {
    if (!accountNumber || accountNumber.trim().length === 0) {
      return {
        isValid: false,
        message: 'Business account number is required',
        field: 'businessAccountNumber'
      };
    }

    const sanitized = this.sanitize(accountNumber);

    // Length validation
    if (!isLength(sanitized, { min: 5, max: 50 })) {
      return {
        isValid: false,
        message: 'Business account number must be between 5 and 50 characters',
        field: 'businessAccountNumber'
      };
    }

    // Format validation - alphanumeric with hyphens allowed
    if (!matches(sanitized, /^[A-Z0-9\-]+$/)) {
      return {
        isValid: false,
        message: 'Business account number must contain only letters, numbers, and hyphens',
        field: 'businessAccountNumber',
        suggestions: ['Use only letters (A-Z), numbers (0-9), and hyphens (-)']
      };
    }

    return {
      isValid: true,
      message: 'Valid business account number format',
      field: 'businessAccountNumber',
      sanitizedValue: sanitized
    };
  }

  /**
   * Sanitize business account number input
   */
  static sanitize(accountNumber: string): string {
    if (!accountNumber) return '';
    return accountNumber.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
  }
}

/**
 * Domain name validation utility
 */
export class DomainValidator {
  /**
   * Validate domain name format
   */
  static validate(domain: string): ValidationResult {
    if (!domain || domain.trim().length === 0) {
      return {
        isValid: false,
        message: 'Domain name is required',
        field: 'primaryDomainName'
      };
    }

    const sanitized = this.sanitize(domain);

    // Length validation
    if (!isLength(sanitized, { min: 4, max: 253 })) {
      return {
        isValid: false,
        message: 'Domain name must be between 4 and 253 characters',
        field: 'primaryDomainName'
      };
    }

    // Basic domain format validation
    const domainRegex = /^[a-z0-9]([a-z0-9\-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9\-]{0,61}[a-z0-9])?)*$/;
    if (!domainRegex.test(sanitized)) {
      return {
        isValid: false,
        message: 'Invalid domain name format',
        field: 'primaryDomainName',
        suggestions: [
          'Domain must contain only letters, numbers, and hyphens',
          'Domain must not start or end with a hyphen',
          'Example: example.com'
        ]
      };
    }

    // Must contain at least one dot
    if (!sanitized.includes('.')) {
      return {
        isValid: false,
        message: 'Domain name must include a top-level domain (e.g., .com, .org)',
        field: 'primaryDomainName'
      };
    }

    // TLD validation
    const parts = sanitized.split('.');
    const tld = parts[parts.length - 1];
    if (tld.length < 2) {
      return {
        isValid: false,
        message: 'Top-level domain must be at least 2 characters',
        field: 'primaryDomainName'
      };
    }

    return {
      isValid: true,
      message: 'Valid domain name format',
      field: 'primaryDomainName',
      sanitizedValue: sanitized
    };
  }

  /**
   * Sanitize domain name input
   */
  static sanitize(domain: string): string {
    if (!domain) return '';
    return domain.trim().toLowerCase().replace(/[^a-z0-9\-\.]/g, '');
  }
}

/**
 * Website URL validation utility
 */
export class WebsiteValidator {
  /**
   * Validate website URL format
   */
  static validate(website: string): ValidationResult {
    if (!website || website.trim().length === 0) {
      // Website is optional, so empty is valid
      return {
        isValid: true,
        message: 'Website is optional',
        field: 'website'
      };
    }

    const sanitized = this.sanitize(website);

    // URL format validation
    if (!isURL(sanitized, { 
      protocols: ['http', 'https'],
      require_protocol: true,
      require_valid_protocol: true
    })) {
      return {
        isValid: false,
        message: 'Invalid website URL format',
        field: 'website',
        suggestions: [
          'URL must start with http:// or https://',
          'Example: https://www.example.com'
        ]
      };
    }

    // Length validation
    if (!isLength(sanitized, { min: 10, max: 255 })) {
      return {
        isValid: false,
        message: 'Website URL must be between 10 and 255 characters',
        field: 'website'
      };
    }

    return {
      isValid: true,
      message: 'Valid website URL format',
      field: 'website',
      sanitizedValue: sanitized
    };
  }

  /**
   * Sanitize website URL input
   */
  static sanitize(website: string): string {
    if (!website) return '';
    let sanitized = website.trim().toLowerCase();
    
    // Add protocol if missing
    if (sanitized && !sanitized.startsWith('http://') && !sanitized.startsWith('https://')) {
      sanitized = `https://${sanitized}`;
    }
    
    return sanitized;
  }
}

/**
 * Generic validation result interface
 */
export interface ValidationResult {
  isValid: boolean;
  message: string;
  field: string;
  suggestions?: string[];
  sanitizedValue?: string;
  metadata?: Record<string, any>;
}

/**
 * Input sanitization utility
 * Provides security-focused input sanitization
 */
export class InputSanitizer {
  /**
   * Sanitize text input to prevent XSS and injection attacks
   */
  static sanitizeText(input: string, maxLength: number = 1000): string {
    if (!input) return '';
    
    return input
      .trim()
      .slice(0, maxLength)
      .replace(/[<>\"'&]/g, (match) => {
        const htmlEntities: Record<string, string> = {
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#x27;',
          '&': '&amp;'
        };
        return htmlEntities[match] || match;
      });
  }

  /**
   * Sanitize HTML input by stripping all HTML tags
   */
  static stripHtml(input: string): string {
    if (!input) return '';
    return input.replace(/<[^>]*>/g, '').trim();
  }

  /**
   * Sanitize SQL input to prevent SQL injection
   */
  static sanitizeSql(input: string): string {
    if (!input) return '';
    
    // Remove common SQL injection patterns
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|UNION|SCRIPT)\b)/gi,
      /(--|\/\*|\*\/|;|'|")/g,
      /(\bOR\b|\bAND\b)(\s+\d+\s*=\s*\d+)/gi
    ];
    
    let sanitized = input.trim();
    sqlPatterns.forEach(pattern => {
      sanitized = sanitized.replace(pattern, '');
    });
    
    return sanitized;
  }

  /**
   * Sanitize file path input
   */
  static sanitizeFilePath(input: string): string {
    if (!input) return '';
    
    // Remove path traversal attempts and dangerous characters
    return input
      .trim()
      .replace(/\.\./g, '')
      .replace(/[<>:"|?*]/g, '')
      .replace(/^\/+|\/+$/g, '');
  }
}

/**
 * Role-based validation constraints
 */
export class RoleBasedValidator {
  /**
   * Validate based on user role and target user type
   */
  static validateForRole(
    field: string,
    value: string,
    userRole: 'central_admin' | 'tenant_admin',
    targetUserType: 'central_admin' | 'tenant_admin' | 'tenant_user',
    context?: Record<string, any>
  ): ValidationResult {
    // Role-specific validation rules
    const roleConstraints = this.getRoleConstraints(userRole, targetUserType);
    
    switch (field) {
      case 'fullName':
        return this.validateFullName(value, roleConstraints);
      case 'contactEmail':
        return EmailValidator.validate(value);
      case 'phoneNumber':
      case 'officePhone':
      case 'mobilePhone':
        return PhoneValidator.validate(value);
      case 'companyCode':
        if (userRole === 'central_admin' && targetUserType === 'tenant_admin') {
          return CompanyCodeValidator.validate(value);
        }
        break;
      case 'businessAccountNumber':
        if (userRole === 'central_admin' && targetUserType === 'tenant_admin') {
          return BusinessAccountValidator.validate(value);
        }
        break;
      case 'primaryDomainName':
        if (userRole === 'central_admin' && targetUserType === 'tenant_admin') {
          return DomainValidator.validate(value);
        }
        break;
      case 'website':
        if (userRole === 'central_admin' && targetUserType === 'tenant_admin') {
          return WebsiteValidator.validate(value);
        }
        break;
      default:
        return this.validateGenericField(field, value, roleConstraints);
    }

    return {
      isValid: true,
      message: 'Field validation passed',
      field
    };
  }

  /**
   * Get role-based constraints
   */
  private static getRoleConstraints(
    userRole: 'central_admin' | 'tenant_admin',
    targetUserType: 'central_admin' | 'tenant_admin' | 'tenant_user'
  ): RoleConstraints {
    return {
      userRole,
      targetUserType,
      maxNameLength: 50,
      maxNotesLength: 500,
      requiresApproval: userRole === 'tenant_admin' && targetUserType === 'tenant_user',
      canSetPrivileges: userRole === 'central_admin',
      canCreateTenantAdmin: userRole === 'central_admin' && targetUserType === 'tenant_admin',
      canCreateTenantUser: userRole === 'tenant_admin' && targetUserType === 'tenant_user'
    };
  }

  /**
   * Validate full name with role constraints
   */
  private static validateFullName(value: string, constraints: RoleConstraints): ValidationResult {
    if (!value || value.trim().length === 0) {
      return {
        isValid: false,
        message: 'Full name is required',
        field: 'fullName'
      };
    }

    const sanitized = InputSanitizer.sanitizeText(value, constraints.maxNameLength);

    if (!isLength(sanitized, { min: 2, max: constraints.maxNameLength })) {
      return {
        isValid: false,
        message: `Full name must be between 2 and ${constraints.maxNameLength} characters`,
        field: 'fullName'
      };
    }

    // Name format validation
    if (!matches(sanitized, /^[a-zA-Z\s\-'\.]+$/)) {
      return {
        isValid: false,
        message: 'Full name must contain only letters, spaces, hyphens, apostrophes, and periods',
        field: 'fullName',
        suggestions: ['Use only letters, spaces, hyphens (-), apostrophes (\'), and periods (.)']
      };
    }

    return {
      isValid: true,
      message: 'Valid full name format',
      field: 'fullName',
      sanitizedValue: sanitized
    };
  }

  /**
   * Validate generic field with role constraints
   */
  private static validateGenericField(field: string, value: string, constraints: RoleConstraints): ValidationResult {
    const sanitized = InputSanitizer.sanitizeText(value);

    // Apply generic validation based on field type
    if (field.includes('notes') || field.includes('comment')) {
      if (sanitized.length > constraints.maxNotesLength) {
        return {
          isValid: false,
          message: `${field} must not exceed ${constraints.maxNotesLength} characters`,
          field
        };
      }
    }

    return {
      isValid: true,
      message: 'Field validation passed',
      field,
      sanitizedValue: sanitized
    };
  }
}

/**
 * Role constraints interface
 */
interface RoleConstraints {
  userRole: 'central_admin' | 'tenant_admin';
  targetUserType: 'central_admin' | 'tenant_admin' | 'tenant_user';
  maxNameLength: number;
  maxNotesLength: number;
  requiresApproval: boolean;
  canSetPrivileges: boolean;
  canCreateTenantAdmin: boolean;
  canCreateTenantUser: boolean;
}
