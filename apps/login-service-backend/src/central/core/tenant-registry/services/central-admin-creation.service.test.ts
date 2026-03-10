import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, BadRequestException } from '@nestjs/common';
import { CentralAdminCreationService } from './central-admin-creation.service';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';
import { PasswordService } from './password.service';
import { ValidationService } from './validation.service';
import { CreateCentralAdminDto } from '../dto/create-central-admin.dto';

describe('CentralAdminCreationService', () => {
  let service: CentralAdminCreationService;
  let prismaService: CentralPrismaService;
  let passwordService: PasswordService;
  let validationService: ValidationService;

  const mockCreatedBy = 'test-creator-id';
  const mockCentralUser = {
    id: 'test-user-id',
    username: 'testuser_abc123',
    email: 'test@example.com',
    fullName: 'Test User',
    phoneNumber: '+1234567890',
    passwordHash: 'hashed-password',
    role: 'superadmin' as const,
    status: 'active' as const,
    administrativePrivileges: ['user_management', 'system_config'],
    notes: 'Test notes',
    createdBy: mockCreatedBy,
    createdAt: new Date(),
    updatedAt: new Date(),
    mfaEnabled: false,
    failedAttempts: 0,
    lockedAt: null,
    tenantId: null,
    displayName: null,
    updatedBy: null,
    deletedBy: null,
    deletedAt: null,
    isDeleted: false,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CentralAdminCreationService,
        {
          provide: CentralPrismaService,
          useValue: {
            centralUser: {
              create: jest.fn(),
              findFirst: jest.fn(),
              findUnique: jest.fn(),
              findMany: jest.fn(),
              update: jest.fn(),
            },
            login: {
              create: jest.fn(),
              findFirst: jest.fn(),
              updateMany: jest.fn(),
            },
            centralAuditLog: {
              create: jest.fn(),
            },
          },
        },
        {
          provide: PasswordService,
          useValue: {
            validatePasswordStrength: jest.fn(),
            generateSecurePassword: jest.fn(),
            generatePasswordSuggestions: jest.fn(),
          },
        },
        {
          provide: ValidationService,
          useValue: {
            validateEmail: jest.fn(),
            validatePhone: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CentralAdminCreationService>(CentralAdminCreationService);
    prismaService = module.get<CentralPrismaService>(CentralPrismaService);
    passwordService = module.get<PasswordService>(PasswordService);
    validationService = module.get<ValidationService>(ValidationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createCentralAdmin', () => {
    const validDto: CreateCentralAdminDto = {
      fullName: 'Test Admin',
      contactEmail: 'admin@example.com',
      phoneNumber: '+1234567890',
      passwordOption: 'auto',
      administrativePrivileges: ['user_management', 'system_config'],
      notes: 'Test admin user',
    };

    it('should create a central admin user with auto-generated password', async () => {
      // Arrange
      jest.spyOn(validationService, 'validateEmail').mockResolvedValue({
        field: 'email',
        value: validDto.contactEmail,
        isValid: true,
        message: 'Email is valid',
      });
      
      jest.spyOn(validationService, 'validatePhone').mockResolvedValue({
        field: 'phoneNumber',
        value: validDto.phoneNumber,
        isValid: true,
        message: 'Phone is valid',
      });
      
      jest.spyOn(prismaService.centralUser, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prismaService.login, 'findFirst').mockResolvedValue(null);
      
      const generatedPassword = {
        password: 'SecureP@ss123',
        strength: 90,
        isValid: true,
        requirements: [],
        failedRequirements: [],
        metadata: {
          length: 13,
          hasUppercase: true,
          hasLowercase: true,
          hasNumbers: true,
          hasSpecialChars: true,
          userRole: 'central_admin',
          generatedAt: new Date(),
        },
      };
      jest.spyOn(passwordService, 'generateSecurePassword').mockReturnValue(generatedPassword);
      
      jest.spyOn(prismaService.centralUser, 'create').mockResolvedValue(mockCentralUser as any);
      jest.spyOn(prismaService.login, 'create').mockResolvedValue({} as any);
      jest.spyOn(prismaService.centralAuditLog, 'create').mockResolvedValue({} as any);

      // Act
      const result = await service.createCentralAdmin(validDto, mockCreatedBy);

      // Assert
      expect(result).toEqual({
        id: mockCentralUser.id,
        email: mockCentralUser.email,
        fullName: mockCentralUser.fullName,
        role: 'central_admin',
        temporaryPassword: generatedPassword.password,
        createdAt: mockCentralUser.createdAt,
      });

      expect(prismaService.centralUser.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          email: validDto.contactEmail,
          fullName: validDto.fullName,
          phoneNumber: validDto.phoneNumber,
          role: 'superadmin',
          status: 'active',
          administrativePrivileges: validDto.administrativePrivileges,
          notes: validDto.notes,
          createdBy: mockCreatedBy,
        }),
      });

      expect(prismaService.login.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          email: mockCentralUser.email, // Uses the created user's email
          companyCode: 'CENTRAL',
          accountType: 'central_admin',
          status: 'active',
          mfaSkip: false,
          mfaMethod: 'email',
        }),
      });

      expect(prismaService.centralAuditLog.create).toHaveBeenCalled();
    });

    it('should create a central admin user with manual password', async () => {
      // Arrange
      const dtoWithManualPassword: CreateCentralAdminDto = {
        ...validDto,
        passwordOption: 'manual',
        manualPassword: 'ManualP@ss123',
      };

      jest.spyOn(validationService, 'validateEmail').mockResolvedValue({
        field: 'email',
        value: validDto.contactEmail,
        isValid: true,
        message: 'Email is valid',
      });
      
      jest.spyOn(validationService, 'validatePhone').mockResolvedValue({
        field: 'phoneNumber',
        value: validDto.phoneNumber,
        isValid: true,
        message: 'Phone is valid',
      });
      
      jest.spyOn(prismaService.centralUser, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prismaService.login, 'findFirst').mockResolvedValue(null);
      
      jest.spyOn(passwordService, 'validatePasswordStrength').mockReturnValue({
        isValid: true,
        score: 85,
        entropy: 60,
        requirements: [],
        failedRequirements: [],
        message: 'Password meets requirements',
        userRole: 'central_admin',
      });

      jest.spyOn(prismaService.centralUser, 'create').mockResolvedValue(mockCentralUser as any);
      jest.spyOn(prismaService.login, 'create').mockResolvedValue({} as any);
      jest.spyOn(prismaService.centralAuditLog, 'create').mockResolvedValue({} as any);

      // Act
      const result = await service.createCentralAdmin(dtoWithManualPassword, mockCreatedBy);

      // Assert
      expect(result.temporaryPassword).toBeUndefined();
      expect(passwordService.validatePasswordStrength).toHaveBeenCalledWith(
        'ManualP@ss123',
        'central_admin',
      );
    });

    it('should throw ConflictException if email already exists in central_user', async () => {
      // Arrange
      jest.spyOn(validationService, 'validateEmail').mockResolvedValue({
        field: 'email',
        value: validDto.contactEmail,
        isValid: true,
        message: 'Email is valid',
      });
      
      jest.spyOn(validationService, 'validatePhone').mockResolvedValue({
        field: 'phoneNumber',
        value: validDto.phoneNumber,
        isValid: true,
        message: 'Phone is valid',
      });
      
      jest.spyOn(prismaService.centralUser, 'findFirst').mockResolvedValue(mockCentralUser as any);

      // Act & Assert
      await expect(
        service.createCentralAdmin(validDto, mockCreatedBy),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException for invalid email format', async () => {
      // Arrange
      jest.spyOn(validationService, 'validateEmail').mockResolvedValue({
        field: 'email',
        value: validDto.contactEmail,
        isValid: false,
        message: 'Invalid email format',
      });

      // Act & Assert
      await expect(
        service.createCentralAdmin(validDto, mockCreatedBy),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid phone number format', async () => {
      // Arrange
      jest.spyOn(validationService, 'validateEmail').mockResolvedValue({
        field: 'email',
        value: validDto.contactEmail,
        isValid: true,
        message: 'Email is valid',
      });
      
      jest.spyOn(validationService, 'validatePhone').mockResolvedValue({
        field: 'phoneNumber',
        value: validDto.phoneNumber,
        isValid: false,
        message: 'Invalid phone number format',
      });

      // Act & Assert
      await expect(
        service.createCentralAdmin(validDto, mockCreatedBy),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for full name too short', async () => {
      // Arrange
      const invalidDto = { ...validDto, fullName: 'A' };
      
      jest.spyOn(validationService, 'validateEmail').mockResolvedValue({
        field: 'email',
        value: validDto.contactEmail,
        isValid: true,
        message: 'Email is valid',
      });
      
      jest.spyOn(validationService, 'validatePhone').mockResolvedValue({
        field: 'phoneNumber',
        value: validDto.phoneNumber,
        isValid: true,
        message: 'Phone is valid',
      });

      // Act & Assert
      await expect(
        service.createCentralAdmin(invalidDto, mockCreatedBy),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for weak manual password', async () => {
      // Arrange
      const dtoWithWeakPassword: CreateCentralAdminDto = {
        ...validDto,
        passwordOption: 'manual',
        manualPassword: 'weak',
      };

      jest.spyOn(validationService, 'validateEmail').mockResolvedValue({
        field: 'email',
        value: validDto.contactEmail,
        isValid: true,
        message: 'Email is valid',
      });
      
      jest.spyOn(validationService, 'validatePhone').mockResolvedValue({
        field: 'phoneNumber',
        value: validDto.phoneNumber,
        isValid: true,
        message: 'Phone is valid',
      });
      
      jest.spyOn(passwordService, 'validatePasswordStrength').mockReturnValue({
        isValid: false,
        score: 30,
        entropy: 20,
        requirements: ['At least 12 characters', 'Contains uppercase', 'Contains numbers'],
        failedRequirements: ['At least 12 characters', 'Contains uppercase', 'Contains numbers'],
        message: 'Password too weak',
        userRole: 'central_admin',
      });

      jest.spyOn(passwordService, 'generatePasswordSuggestions').mockReturnValue([
        'Use at least 12 characters',
        'Include uppercase letters',
      ]);

      // Act & Assert
      await expect(
        service.createCentralAdmin(dtoWithWeakPassword, mockCreatedBy),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if no administrative privileges provided', async () => {
      // Arrange
      const invalidDto = { ...validDto, administrativePrivileges: [] };
      
      jest.spyOn(validationService, 'validateEmail').mockResolvedValue({
        field: 'email',
        value: validDto.contactEmail,
        isValid: true,
        message: 'Email is valid',
      });
      
      jest.spyOn(validationService, 'validatePhone').mockResolvedValue({
        field: 'phoneNumber',
        value: validDto.phoneNumber,
        isValid: true,
        message: 'Phone is valid',
      });

      // Act & Assert
      await expect(
        service.createCentralAdmin(invalidDto, mockCreatedBy),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getCentralAdminById', () => {
    it('should return central admin user by ID', async () => {
      // Arrange
      jest.spyOn(prismaService.centralUser, 'findFirst').mockResolvedValue(mockCentralUser as any);

      // Act
      const result = await service.getCentralAdminById('test-user-id');

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe(mockCentralUser.id);
    });

    it('should throw BadRequestException if user not found', async () => {
      // Arrange
      jest.spyOn(prismaService.centralUser, 'findFirst').mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.getCentralAdminById('non-existent-id'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getAllCentralAdmins', () => {
    it('should return all central admin users', async () => {
      // Arrange
      const mockUsers = [mockCentralUser, { ...mockCentralUser, id: 'user-2' }];
      jest.spyOn(prismaService.centralUser, 'findMany').mockResolvedValue(mockUsers as any);

      // Act
      const result = await service.getAllCentralAdmins();

      // Assert
      expect(result).toHaveLength(2);
    });
  });
});
