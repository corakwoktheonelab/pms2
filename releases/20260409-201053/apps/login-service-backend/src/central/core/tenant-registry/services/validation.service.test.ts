import { Test, TestingModule } from '@nestjs/testing';
import { ValidationService } from './validation.service';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';

// Mock CentralPrismaService
const mockCentralPrismaService = {
  centralUser: {
    findFirst: jest.fn(),
  },
  tenantRegistry: {
    findFirst: jest.fn(),
  },
};

describe('ValidationService', () => {
  let service: ValidationService;
  let prisma: CentralPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ValidationService,
        {
          provide: CentralPrismaService,
          useValue: mockCentralPrismaService,
        },
      ],
    }).compile();

    service = module.get<ValidationService>(ValidationService);
    prisma = module.get<CentralPrismaService>(CentralPrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validateField', () => {
    it('should validate email field', async () => {
      const dto = {
        field: 'email',
        value: 'test@example.com',
      };

      const result = await service.validateField(dto);

      expect(result.isValid).toBe(true);
      expect(result.field).toBe('email');
      expect(result.value).toBe('test@example.com');
    });

    it('should validate phone field', async () => {
      const dto = {
        field: 'phoneNumber',
        value: '+1-555-123-4567',
      };

      const result = await service.validateField(dto);

      expect(result.isValid).toBe(true);
      expect(result.field).toBe('phoneNumber');
    });

    it('should validate company code field', async () => {
      const dto = {
        field: 'companyCode',
        value: 'ACME',
      };

      const result = await service.validateField(dto);

      expect(result.isValid).toBe(true);
      expect(result.field).toBe('companyCode');
    });

    it('should apply role-based validation when roles provided', async () => {
      const dto = {
        field: 'fullName',
        value: 'John Doe',
        userRole: 'central_admin',
        targetUserType: 'tenant_admin',
      };

      const result = await service.validateField(dto);

      expect(result.isValid).toBe(true);
      expect(result.field).toBe('fullName');
    });

    it('should reject invalid field values', async () => {
      const dto = {
        field: 'email',
        value: 'invalid-email',
      };

      const result = await service.validateField(dto);

      expect(result.isValid).toBe(false);
      expect(result.message).toContain('Invalid email format');
    });
  });

  describe('validateEmail', () => {
    it('should validate unique email', async () => {
      mockCentralPrismaService.centralUser.findFirst.mockResolvedValue(null);

      const dto = {
        email: 'test@example.com',
      };

      const result = await service.validateEmail(dto);

      expect(result.isValid).toBe(true);
      expect(result.message).toBe('Email is available and valid');
      expect(prisma.centralUser.findFirst).toHaveBeenCalledWith({
        where: {
          contactEmail: 'test@example.com',
        },
      });
    });

    it('should reject duplicate email', async () => {
      mockCentralPrismaService.centralUser.findFirst.mockResolvedValue({
        id: 'existing-user-id',
        contactEmail: 'test@example.com',
      });

      const dto = {
        email: 'test@example.com',
      };

      const result = await service.validateEmail(dto);

      expect(result.isValid).toBe(false);
      expect(result.message).toBe('Email address is already in use by another user');
    });

    it('should exclude specified user ID from uniqueness check', async () => {
      mockCentralPrismaService.centralUser.findFirst.mockResolvedValue(null);

      const dto = {
        email: 'test@example.com',
        excludeUserId: 'user-to-exclude',
      };

      const result = await service.validateEmail(dto);

      expect(result.isValid).toBe(true);
      expect(prisma.centralUser.findFirst).toHaveBeenCalledWith({
        where: {
          contactEmail: 'test@example.com',
          id: { not: 'user-to-exclude' },
        },
      });
    });

    it('should reject invalid email format', async () => {
      const dto = {
        email: 'invalid-email',
      };

      const result = await service.validateEmail(dto);

      expect(result.isValid).toBe(false);
      expect(result.message).toBe('Invalid email format');
      expect(prisma.centralUser.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('validatePhone', () => {
    it('should validate unique phone number', async () => {
      mockCentralPrismaService.centralUser.findFirst.mockResolvedValue(null);

      const dto = {
        phoneNumber: '+1-555-123-4567',
      };

      const result = await service.validatePhone(dto);

      expect(result.isValid).toBe(true);
      expect(result.message).toBe('Phone number is available and valid');
    });

    it('should reject duplicate phone number', async () => {
      mockCentralPrismaService.centralUser.findFirst.mockResolvedValue({
        id: 'existing-user-id',
        phoneNumber: '+1-555-123-4567',
      });

      const dto = {
        phoneNumber: '+1-555-123-4567',
      };

      const result = await service.validatePhone(dto);

      expect(result.isValid).toBe(false);
      expect(result.message).toBe('Phone number is already in use by another user');
    });
  });

  describe('validateCompanyCode', () => {
    it('should validate available company code', async () => {
      mockCentralPrismaService.tenantRegistry.findFirst.mockResolvedValue(null);

      const dto = {
        companyCode: 'ACME',
      };

      const result = await service.validateCompanyCode(dto);

      expect(result.isAvailable).toBe(true);
      expect(result.message).toBe('Company code is available');
      expect(result.formatValid).toBe(true);
    });

    it('should reject unavailable company code and provide suggestions', async () => {
      mockCentralPrismaService.tenantRegistry.findFirst
        .mockResolvedValueOnce({ id: 'existing-tenant', companyCode: 'ACME' }) // First call for uniqueness check
        .mockResolvedValue(null); // Subsequent calls for alternatives

      const dto = {
        companyCode: 'ACME',
      };

      const result = await service.validateCompanyCode(dto);

      expect(result.isAvailable).toBe(false);
      expect(result.message).toBe('Company code is already in use');
      expect(result.suggestions).toBeDefined();
      expect(result.suggestions!.length).toBeGreaterThan(0);
    });

    it('should reject invalid format', async () => {
      const dto = {
        companyCode: '123INVALID',
      };

      const result = await service.validateCompanyCode(dto);

      expect(result.formatValid).toBe(false);
      expect(result.isAvailable).toBe(false);
      expect(result.suggestions).toBeDefined();
    });

    it('should exclude specified tenant ID from uniqueness check', async () => {
      mockCentralPrismaService.tenantRegistry.findFirst.mockResolvedValue(null);

      const dto = {
        companyCode: 'ACME',
        excludeTenantId: 'tenant-to-exclude',
      };

      const result = await service.validateCompanyCode(dto);

      expect(result.isAvailable).toBe(true);
      expect(prisma.tenantRegistry.findFirst).toHaveBeenCalledWith({
        where: {
          companyCode: 'ACME',
          id: { not: 'tenant-to-exclude' },
        },
      });
    });
  });

  describe('validatePassword', () => {
    it('should validate strong password', async () => {
      const dto = {
        password: 'StrongP@ssw0rd123',
      };

      const result = await service.validatePassword(dto);

      expect(result.isValid).toBe(true);
      expect(result.score).toBeGreaterThan(70);
      expect(result.failedRequirements).toHaveLength(0);
    });

    it('should reject weak password', async () => {
      const dto = {
        password: 'weak',
      };

      const result = await service.validatePassword(dto);

      expect(result.isValid).toBe(false);
      expect(result.score).toBeLessThan(70);
      expect(result.failedRequirements.length).toBeGreaterThan(0);
    });

    it('should reject common password', async () => {
      const dto = {
        password: 'password123',
      };

      const result = await service.validatePassword(dto);

      expect(result.isValid).toBe(false);
      expect(result.failedRequirements).toContain('Does not contain common passwords');
    });

    it('should apply higher standards for central admin', async () => {
      const dto = {
        password: 'GoodP@ssw0rd',
        userRole: 'central_admin',
      };

      const result = await service.validatePassword(dto);

      // Central admin requires score >= 80
      if (result.score < 80) {
        expect(result.message).toContain('Central admin passwords require higher security');
      }
    });
  });

  describe('validateBusinessAccountNumber', () => {
    it('should validate unique business account number', async () => {
      mockCentralPrismaService.tenantRegistry.findFirst.mockResolvedValue(null);

      const result = await service.validateBusinessAccountNumber('BUS123456');

      expect(result.isValid).toBe(true);
      expect(result.message).toBe('Business account number is available and valid');
    });

    it('should reject duplicate business account number', async () => {
      mockCentralPrismaService.tenantRegistry.findFirst.mockResolvedValue({
        id: 'existing-tenant',
        businessAccountNumber: 'BUS123456',
      });

      const result = await service.validateBusinessAccountNumber('BUS123456');

      expect(result.isValid).toBe(false);
      expect(result.message).toBe('Business account number is already in use');
    });
  });

  describe('validateDomain', () => {
    it('should validate correct domain format', async () => {
      const result = await service.validateDomain('example.com');

      expect(result.isValid).toBe(true);
      expect(result.message).toBe('Valid domain name format');
    });

    it('should reject invalid domain format', async () => {
      const result = await service.validateDomain('invalid-domain');

      expect(result.isValid).toBe(false);
      expect(result.suggestions).toBeDefined();
    });
  });

  describe('validateWebsite', () => {
    it('should validate correct website URL', async () => {
      const result = await service.validateWebsite('https://www.example.com');

      expect(result.isValid).toBe(true);
      expect(result.message).toBe('Valid website URL format');
    });

    it('should accept empty website (optional)', async () => {
      const result = await service.validateWebsite('');

      expect(result.isValid).toBe(true);
      expect(result.message).toBe('Website is optional');
    });

    it('should reject invalid website URL', async () => {
      const result = await service.validateWebsite('not-a-url');

      expect(result.isValid).toBe(false);
      expect(result.suggestions).toBeDefined();
    });
  });

  describe('sanitizeInput', () => {
    it('should sanitize text input by default', () => {
      const result = service.sanitizeInput('<script>alert("xss")</script>');
      expect(result).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    });

    it('should strip HTML when type is html', () => {
      const result = service.sanitizeInput('<p>Hello <strong>world</strong>!</p>', 'html');
      expect(result).toBe('Hello world!');
    });

    it('should sanitize SQL when type is sql', () => {
      const result = service.sanitizeInput("'; DROP TABLE users; --", 'sql');
      expect(result).not.toContain('DROP');
      expect(result).not.toContain('--');
    });

    it('should sanitize file path when type is filepath', () => {
      const result = service.sanitizeInput('../../../etc/passwd', 'filepath');
      expect(result).not.toContain('..');
    });
  });

  describe('validateMultipleFields', () => {
    it('should validate multiple fields', async () => {
      const fields = [
        { field: 'email', value: 'test@example.com' },
        { field: 'phoneNumber', value: '+1-555-123-4567' },
        { field: 'companyCode', value: 'ACME' },
      ];

      const results = await service.validateMultipleFields(fields);

      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result.field).toBeDefined();
        expect(result.isValid).toBeDefined();
        expect(result.message).toBeDefined();
      });
    });

    it('should apply role-based validation to multiple fields', async () => {
      const fields = [
        { field: 'fullName', value: 'John Doe' },
        { field: 'email', value: 'john@example.com' },
      ];

      const results = await service.validateMultipleFields(
        fields,
        'central_admin',
        'tenant_admin'
      );

      expect(results).toHaveLength(2);
      results.forEach(result => {
        expect(result.isValid).toBe(true);
      });
    });
  });
});