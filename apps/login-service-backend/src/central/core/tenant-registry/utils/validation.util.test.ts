import {
  EmailValidator,
  PhoneValidator,
  CompanyCodeValidator,
  BusinessAccountValidator,
  DomainValidator,
  WebsiteValidator,
  InputSanitizer,
  RoleBasedValidator
} from './validation.util';

describe('EmailValidator', () => {
  describe('validate', () => {
    it('should validate correct email formats', () => {
      const validEmails = [
        'user@example.com',
        'test.email@domain.co.uk',
        'user+tag@example.org',
        'firstname.lastname@company.com'
      ];

      validEmails.forEach(email => {
        const result = EmailValidator.validate(email);
        expect(result.isValid).toBe(true);
        expect(result.sanitizedValue).toBe(email.toLowerCase());
      });
    });

    it('should reject invalid email formats', () => {
      const invalidEmails = [
        '',
        'invalid-email',
        '@domain.com',
        'user@',
        'user..double.dot@example.com',
        'user@domain',
        'a'.repeat(250) + '@example.com' // Too long
      ];

      invalidEmails.forEach(email => {
        const result = EmailValidator.validate(email);
        expect(result.isValid).toBe(false);
        expect(result.message).toBeDefined();
      });
    });

    it('should provide suggestions for invalid emails', () => {
      const result = EmailValidator.validate('invalid-email');
      expect(result.isValid).toBe(false);
      expect(result.suggestions).toBeDefined();
      expect(result.suggestions!.length).toBeGreaterThan(0);
    });
  });

  describe('sanitize', () => {
    it('should sanitize email input', () => {
      expect(EmailValidator.sanitize('  USER@EXAMPLE.COM  ')).toBe('user@example.com');
      expect(EmailValidator.sanitize('')).toBe('');
    });
  });
});

describe('PhoneValidator', () => {
  describe('validate', () => {
    it('should validate correct phone number formats', () => {
      const validPhones = [
        '+1-555-123-4567',
        '+44 20 7946 0958',
        '+86 138 0013 8000'
      ];

      validPhones.forEach(phone => {
        const result = PhoneValidator.validate(phone);
        expect(result.isValid).toBe(true);
      });
    });

    it('should reject invalid phone number formats', () => {
      const invalidPhones = [
        '',
        '123',
        'not-a-phone',
        '1'.repeat(25) // Too long
      ];

      invalidPhones.forEach(phone => {
        const result = PhoneValidator.validate(phone);
        expect(result.isValid).toBe(false);
      });
    });
  });

  describe('sanitize', () => {
    it('should sanitize phone input', () => {
      expect(PhoneValidator.sanitize('  +1 (555) 123-4567  ')).toBe('+1 (555) 123-4567');
      expect(PhoneValidator.sanitize('abc+1-555-123-4567xyz')).toBe('+1-555-123-4567');
    });
  });
});

describe('CompanyCodeValidator', () => {
  describe('validate', () => {
    it('should validate correct company codes', () => {
      const validCodes = [
        'ACME',
        'TECH123',
        'COMPANY1',
        'ABC'
      ];

      validCodes.forEach(code => {
        const result = CompanyCodeValidator.validate(code);
        expect(result.isValid).toBe(true);
        expect(result.sanitizedValue).toBe(code.toUpperCase());
      });
    });

    it('should reject invalid company codes', () => {
      const invalidCodes = [
        '',
        'A', // Too short
        'A'.repeat(11), // Too long
        '123ABC', // Starts with number
        'ABC-123', // Contains special characters
        'ADMIN' // Reserved code
      ];

      invalidCodes.forEach(code => {
        const result = CompanyCodeValidator.validate(code);
        expect(result.isValid).toBe(false);
      });
    });

    it('should generate alternatives for reserved codes', () => {
      const result = CompanyCodeValidator.validate('ADMIN');
      expect(result.isValid).toBe(false);
      expect(result.suggestions).toBeDefined();
      expect(result.suggestions!.length).toBeGreaterThan(0);
    });
  });

  describe('sanitize', () => {
    it('should sanitize company code input', () => {
      expect(CompanyCodeValidator.sanitize('  abc-123  ')).toBe('ABC123');
      expect(CompanyCodeValidator.sanitize('company@#$')).toBe('COMPANY');
    });
  });

  describe('generateAlternatives', () => {
    it('should generate valid alternatives', () => {
      const alternatives = CompanyCodeValidator.generateAlternatives('TEST');
      expect(alternatives.length).toBeGreaterThan(0);
      alternatives.forEach(alt => {
        expect(alt.length).toBeLessThanOrEqual(10);
        expect(alt).toMatch(/^[A-Z0-9]+$/);
      });
    });
  });
});

describe('BusinessAccountValidator', () => {
  describe('validate', () => {
    it('should validate correct business account numbers', () => {
      const validAccounts = [
        'BUS123456',
        'ACCOUNT-789',
        'BUSINESS-ACCOUNT-123'
      ];

      validAccounts.forEach(account => {
        const result = BusinessAccountValidator.validate(account);
        expect(result.isValid).toBe(true);
      });
    });

    it('should reject invalid business account numbers', () => {
      const invalidAccounts = [
        '',
        'ABC', // Too short
        'A'.repeat(51), // Too long
        'ACCOUNT@123' // Invalid characters
      ];

      invalidAccounts.forEach(account => {
        const result = BusinessAccountValidator.validate(account);
        expect(result.isValid).toBe(false);
      });
    });
  });

  describe('sanitize', () => {
    it('should sanitize business account input', () => {
      expect(BusinessAccountValidator.sanitize('  bus-123@#$  ')).toBe('BUS-123');
    });
  });
});

describe('DomainValidator', () => {
  describe('validate', () => {
    it('should validate correct domain names', () => {
      const validDomains = [
        'example.com',
        'sub.domain.co.uk',
        'test-site.org',
        'my-company.business'
      ];

      validDomains.forEach(domain => {
        const result = DomainValidator.validate(domain);
        expect(result.isValid).toBe(true);
      });
    });

    it('should reject invalid domain names', () => {
      const invalidDomains = [
        '',
        'abc', // No TLD
        '-example.com', // Starts with hyphen
        'example-.com', // Ends with hyphen
        'ex ample.com', // Contains space
        'a'.repeat(254) // Too long
      ];

      invalidDomains.forEach(domain => {
        const result = DomainValidator.validate(domain);
        expect(result.isValid).toBe(false);
      });
    });
  });

  describe('sanitize', () => {
    it('should sanitize domain input', () => {
      expect(DomainValidator.sanitize('  EXAMPLE.COM  ')).toBe('example.com');
      expect(DomainValidator.sanitize('Example@#$.com')).toBe('example.com');
    });
  });
});

describe('WebsiteValidator', () => {
  describe('validate', () => {
    it('should validate correct website URLs', () => {
      const validUrls = [
        'https://www.example.com',
        'http://example.org',
        'https://sub.domain.co.uk/path'
      ];

      validUrls.forEach(url => {
        const result = WebsiteValidator.validate(url);
        expect(result.isValid).toBe(true);
      });
    });

    it('should accept empty website (optional field)', () => {
      const result = WebsiteValidator.validate('');
      expect(result.isValid).toBe(true);
    });

    it('should reject invalid website URLs', () => {
      const invalidUrls = [
        'not-a-url',
        'ftp://example.com', // Wrong protocol
        'example.com', // No protocol
        'a'.repeat(256) // Too long
      ];

      invalidUrls.forEach(url => {
        const result = WebsiteValidator.validate(url);
        expect(result.isValid).toBe(false);
      });
    });
  });

  describe('sanitize', () => {
    it('should sanitize website input and add protocol', () => {
      expect(WebsiteValidator.sanitize('  EXAMPLE.COM  ')).toBe('https://example.com');
      expect(WebsiteValidator.sanitize('http://example.com')).toBe('http://example.com');
    });
  });
});

describe('InputSanitizer', () => {
  describe('sanitizeText', () => {
    it('should sanitize HTML entities', () => {
      const input = '<script>alert("xss")</script>';
      const result = InputSanitizer.sanitizeText(input);
      expect(result).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    });

    it('should trim and limit length', () => {
      const input = '  ' + 'a'.repeat(1000) + '  ';
      const result = InputSanitizer.sanitizeText(input, 10);
      expect(result.length).toBe(10);
      expect(result).not.toMatch(/^\s|\s$/);
    });
  });

  describe('stripHtml', () => {
    it('should remove HTML tags', () => {
      const input = '<p>Hello <strong>world</strong>!</p>';
      const result = InputSanitizer.stripHtml(input);
      expect(result).toBe('Hello world!');
    });
  });

  describe('sanitizeSql', () => {
    it('should remove SQL injection patterns', () => {
      const input = "'; DROP TABLE users; --";
      const result = InputSanitizer.sanitizeSql(input);
      expect(result).not.toContain('DROP');
      expect(result).not.toContain('--');
    });
  });

  describe('sanitizeFilePath', () => {
    it('should remove path traversal attempts', () => {
      const input = '../../../etc/passwd';
      const result = InputSanitizer.sanitizeFilePath(input);
      expect(result).not.toContain('..');
      expect(result).toBe('etc/passwd');
    });
  });
});

describe('RoleBasedValidator', () => {
  describe('validateForRole', () => {
    it('should validate full name with role constraints', () => {
      const result = RoleBasedValidator.validateForRole(
        'fullName',
        'John Doe',
        'central_admin',
        'tenant_admin'
      );
      expect(result.isValid).toBe(true);
    });

    it('should reject invalid full names', () => {
      const result = RoleBasedValidator.validateForRole(
        'fullName',
        'John123',
        'central_admin',
        'tenant_admin'
      );
      expect(result.isValid).toBe(false);
    });

    it('should validate email fields', () => {
      const result = RoleBasedValidator.validateForRole(
        'contactEmail',
        'john@example.com',
        'central_admin',
        'tenant_admin'
      );
      expect(result.isValid).toBe(true);
    });

    it('should validate company code for tenant admin creation', () => {
      const result = RoleBasedValidator.validateForRole(
        'companyCode',
        'ACME',
        'central_admin',
        'tenant_admin'
      );
      expect(result.isValid).toBe(true);
    });

    it('should skip company code validation for non-tenant admin creation', () => {
      const result = RoleBasedValidator.validateForRole(
        'companyCode',
        'ACME',
        'tenant_admin',
        'tenant_user'
      );
      expect(result.isValid).toBe(true);
    });
  });
});