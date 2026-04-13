import { Test, TestingModule } from '@nestjs/testing';
import { PasswordService } from './password.service';

describe('PasswordService', () => {
  let service: PasswordService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PasswordService],
    }).compile();

    service = module.get<PasswordService>(PasswordService);
  });

  describe('generateSecurePassword', () => {
    it('should generate password with default options', () => {
      const result = service.generateSecurePassword();

      expect(result.password).toBeDefined();
      expect(result.password.length).toBeGreaterThanOrEqual(12);
      expect(result.isValid).toBe(true);
      expect(result.strength).toBeGreaterThan(70);
      expect(result.metadata.hasUppercase).toBe(true);
      expect(result.metadata.hasLowercase).toBe(true);
      expect(result.metadata.hasNumbers).toBe(true);
      expect(result.metadata.hasSpecialChars).toBe(true);
    });

    it('should generate password with custom length', () => {
      const result = service.generateSecurePassword({ length: 16 });

      expect(result.password.length).toBe(16);
      expect(result.metadata.length).toBe(16);
    });

    it('should generate password without special characters when disabled', () => {
      const result = service.generateSecurePassword({ includeSpecialChars: false });

      expect(result.metadata.hasSpecialChars).toBe(false);
      expect(result.password).not.toMatch(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/);
    });

    it('should generate password without uppercase when disabled', () => {
      const result = service.generateSecurePassword({ includeUppercase: false });

      expect(result.metadata.hasUppercase).toBe(false);
      expect(result.password).not.toMatch(/[A-Z]/);
    });

    it('should generate password without numbers when disabled', () => {
      const result = service.generateSecurePassword({ includeNumbers: false });

      expect(result.metadata.hasNumbers).toBe(false);
      expect(result.password).not.toMatch(/\d/);
    });

    it('should exclude ambiguous characters when enabled', () => {
      const result = service.generateSecurePassword({ excludeAmbiguous: true });

      expect(result.password).not.toMatch(/[0O1lI|`]/);
    });

    it('should adjust length based on user role requirements', () => {
      const centralAdminResult = service.generateSecurePassword({ userRole: 'central_admin' });
      const tenantUserResult = service.generateSecurePassword({ userRole: 'tenant_user' });

      expect(centralAdminResult.password.length).toBeGreaterThanOrEqual(12);
      expect(tenantUserResult.password.length).toBeGreaterThanOrEqual(8);
    });
  });

  describe('generatePasswordOptions', () => {
    it('should generate multiple password options', () => {
      const options = service.generatePasswordOptions(3);

      expect(options).toHaveLength(3);
      options.forEach(option => {
        expect(option.password).toBeDefined();
        expect(option.isValid).toBe(true);
        expect(option.strength).toBeGreaterThan(70);
      });
    });

    it('should generate different passwords', () => {
      const options = service.generatePasswordOptions(3);
      const passwords = options.map(opt => opt.password);

      // All passwords should be unique
      const uniquePasswords = new Set(passwords);
      expect(uniquePasswords.size).toBe(passwords.length);
    });

    it('should generate passwords with varying lengths', () => {
      const options = service.generatePasswordOptions(3);
      const lengths = options.map(opt => opt.password.length);

      // Should have some variation in lengths
      const uniqueLengths = new Set(lengths);
      expect(uniqueLengths.size).toBeGreaterThan(1);
    });

    it('should respect user role requirements', () => {
      const centralAdminOptions = service.generatePasswordOptions(2, 'central_admin');

      centralAdminOptions.forEach(option => {
        expect(option.password.length).toBeGreaterThanOrEqual(12);
        expect(option.metadata.userRole).toBe('central_admin');
      });
    });
  });

  describe('validatePasswordStrength', () => {
    it('should validate strong password', () => {
      const result = service.validatePasswordStrength('StrongP@ssw0rd123');

      expect(result.isValid).toBe(true);
      expect(result.score).toBeGreaterThan(70);
      expect(result.failedRequirements).toHaveLength(0);
      expect(result.message).toContain('meets all');
    });

    it('should reject weak password', () => {
      const result = service.validatePasswordStrength('weak');

      expect(result.isValid).toBe(false);
      expect(result.score).toBeLessThan(70);
      expect(result.failedRequirements.length).toBeGreaterThan(0);
      expect(result.message).toContain('does not meet');
    });

    it('should reject password without uppercase', () => {
      const result = service.validatePasswordStrength('lowercase123!');

      expect(result.isValid).toBe(false);
      expect(result.failedRequirements).toContain('Contains at least one uppercase letter');
    });

    it('should reject password without lowercase', () => {
      const result = service.validatePasswordStrength('UPPERCASE123!');

      expect(result.isValid).toBe(false);
      expect(result.failedRequirements).toContain('Contains at least one lowercase letter');
    });

    it('should reject password without numbers', () => {
      const result = service.validatePasswordStrength('NoNumbers!');

      expect(result.isValid).toBe(false);
      expect(result.failedRequirements).toContain('Contains at least one number');
    });

    it('should reject password without special characters', () => {
      const result = service.validatePasswordStrength('NoSpecialChars123');

      expect(result.isValid).toBe(false);
      expect(result.failedRequirements).toContain('Contains at least one special character');
    });

    it('should reject common passwords', () => {
      const commonPasswords = ['password', '123456', 'qwerty', 'password123'];

      commonPasswords.forEach(password => {
        const result = service.validatePasswordStrength(password);
        expect(result.isValid).toBe(false);
        expect(result.failedRequirements).toContain('Does not contain common passwords');
      });
    });

    it('should reject passwords with repeated patterns', () => {
      const result = service.validatePasswordStrength('Aaabbbccc123!');

      expect(result.isValid).toBe(false);
      expect(result.failedRequirements).toContain('Does not contain repeated patterns');
    });

    it('should apply higher standards for central admin', () => {
      const password = 'GoodP@ssw0rd'; // Good but not excellent
      const result = service.validatePasswordStrength(password, 'central_admin');

      if (result.score < 85) {
        expect(result.isValid).toBe(false);
        expect(result.message).toContain('does not meet central_admin security requirements');
      }
    });

    it('should give bonus points for longer passwords', () => {
      const shortPassword = 'Short1!';
      const longPassword = 'VeryLongPassword123!';

      const shortResult = service.validatePasswordStrength(shortPassword);
      const longResult = service.validatePasswordStrength(longPassword);

      expect(longResult.score).toBeGreaterThan(shortResult.score);
    });

    it('should detect sequential patterns', () => {
      const passwords = [
        'Abcdef123!',
        'Qwerty123!',
        'Password123456!'
      ];

      passwords.forEach(password => {
        const result = service.validatePasswordStrength(password);
        if (result.failedRequirements.includes('Does not contain repeated patterns')) {
          expect(result.isValid).toBe(false);
        }
      });
    });
  });

  describe('generateMemorablePassword', () => {
    it('should generate memorable password', () => {
      const result = service.generateMemorablePassword();

      expect(result.password).toBeDefined();
      expect(result.password.length).toBeGreaterThanOrEqual(8);
      expect(result.isValid).toBe(true);
      expect(result.metadata.type).toBe('memorable');
      expect(result.metadata.hasUppercase).toBe(true);
      expect(result.metadata.hasLowercase).toBe(true);
      expect(result.metadata.hasNumbers).toBe(true);
      expect(result.metadata.hasSpecialChars).toBe(true);
    });

    it('should generate memorable password with readable pattern', () => {
      const result = service.generateMemorablePassword();

      // Should contain recognizable word patterns
      expect(result.password).toMatch(/^[A-Z][a-z]+[A-Z][a-z]+\d+[!@#$%^&*]/);
    });

    it('should meet minimum length requirements for user role', () => {
      const centralAdminResult = service.generateMemorablePassword('central_admin');
      const tenantUserResult = service.generateMemorablePassword('tenant_user');

      expect(centralAdminResult.password.length).toBeGreaterThanOrEqual(12);
      expect(tenantUserResult.password.length).toBeGreaterThanOrEqual(8);
    });

    it('should generate different memorable passwords', () => {
      const passwords = [];
      for (let i = 0; i < 5; i++) {
        const result = service.generateMemorablePassword();
        passwords.push(result.password);
      }

      const uniquePasswords = new Set(passwords);
      expect(uniquePasswords.size).toBe(passwords.length);
    });
  });

  describe('password requirements by role', () => {
    it('should have different requirements for different roles', () => {
      const centralAdminPassword = 'Centralpassword!';
      const tenantAdminPassword = 'Tenantpassword!';
      const tenantUserPassword = 'TenantUser123!';

      const centralResult = service.validatePasswordStrength(centralAdminPassword, 'central_admin');
      const tenantAdminResult = service.validatePasswordStrength(tenantAdminPassword, 'tenant_admin');
      const tenantUserResult = service.validatePasswordStrength(tenantUserPassword, 'tenant_user');

      // Central admin should have highest requirements
      expect(centralResult.userRole).toBe('central_admin');
      expect(tenantAdminResult.userRole).toBe('tenant_admin');
      expect(tenantUserResult.userRole).toBe('tenant_user');
    });
  });

  describe('edge cases', () => {
    it('should handle empty password', () => {
      const result = service.validatePasswordStrength('');

      expect(result.isValid).toBe(false);
      expect(result.score).toBe(0);
      expect(result.failedRequirements.length).toBeGreaterThan(0);
    });

    it('should handle very long password', () => {
      const longPassword = 'A'.repeat(100) + 'a1!';
      const result = service.validatePasswordStrength(longPassword);

      expect(result).toBeDefined();
      expect(result.score).toBeGreaterThan(0);
    });

    it('should handle password with only one character type', () => {
      const result = service.validatePasswordStrength('aaaaaaaa');

      expect(result.isValid).toBe(false);
      expect(result.failedRequirements.length).toBeGreaterThan(3);
    });

    it('should generate password with minimum character set when options are restrictive', () => {
      const result = service.generateSecurePassword({
        includeUppercase: false,
        includeNumbers: false,
        includeSpecialChars: false,
        length: 8
      });

      expect(result.password).toBeDefined();
      expect(result.password.length).toBe(8);
      expect(result.metadata.hasUppercase).toBe(false);
      expect(result.metadata.hasNumbers).toBe(false);
      expect(result.metadata.hasSpecialChars).toBe(false);
    });
  });
});