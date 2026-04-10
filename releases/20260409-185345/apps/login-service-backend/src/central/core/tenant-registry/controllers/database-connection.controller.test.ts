/* database-connection.controller.test.ts
 * Unit tests for DatabaseConnectionController.
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 3.4, 3.5
 */

import { Test, TestingModule } from '@nestjs/testing';
import { DatabaseConnectionController } from './database-connection.controller';
import { DatabaseConnectionService } from '../services/database-connection.service';
import { DatabaseConnectionTestDto } from '../dto/create-tenant-admin.dto';
import { ConnectionTestResult } from '../interfaces/tenant-registration.interface';

describe('getConnectionConfig', () => {
  it('should return endpoint config', async () => {
    prisma.tenantDbEndpoint.findFirst.mockResolvedValue({
      dbHost: 'tenant_db',
      dbName: 'tenant_001',
      dbUser: 'user',
      dbPassword: 'pass',
    });

    const result = await service.getConnectionConfig('tenant1');

    expect(result.host).toBe('tenant_db');
  });
});

describe('DatabaseConnectionController', () => {
  let controller: DatabaseConnectionController;
  let mockDatabaseConnectionService: jest.Mocked<DatabaseConnectionService>;

  beforeEach(async () => {
    // Create mock service
    mockDatabaseConnectionService = {
      testConnection: jest.fn(),
      testConnectionByType: jest.fn(),
      createTenantDatabase: jest.fn(),
      executeMigrationScripts: jest.fn(),
      validateDatabaseStructure: jest.fn(),
      setupDatabaseAccess: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DatabaseConnectionController],
      providers: [
        {
          provide: DatabaseConnectionService,
          useValue: mockDatabaseConnectionService,
        },
      ],
    })
    .overrideGuard(require('../../../auth/guards/jwt-auth.guard').JwtAuthGuard)
    .useValue({ canActivate: () => true })
    .overrideGuard(require('../../../auth/guards/roles.guard').RolesGuard)
    .useValue({ canActivate: () => true })
    .compile();

    controller = module.get<DatabaseConnectionController>(DatabaseConnectionController);
  });

  describe('testConnection', () => {
    const validTestDto: DatabaseConnectionTestDto = {
      connectionDetails: {
        host: 'localhost',
        port: 5432,
        databaseName: 'test_db',
        username: 'test_user',
        password: 'test_password',
      },
    };

    it('should successfully test database connection', async () => {
      // Arrange
      const mockResult: ConnectionTestResult = {
        success: true,
        message: 'Successfully connected to PostgreSQL database',
        connectionTime: 150,
      };
      mockDatabaseConnectionService.testConnection.mockResolvedValue(mockResult);

      // Act
      const result = await controller.testConnection(validTestDto);

      // Assert
      expect(result).toEqual({
        success: true,
        message: 'Successfully connected to PostgreSQL database',
        errorDetails: undefined,
        connectionTime: 150,
      });
      expect(mockDatabaseConnectionService.testConnection).toHaveBeenCalledWith(
        validTestDto.connectionDetails
      );
    });

    it('should handle failed database connection', async () => {
      // Arrange
      const mockResult: ConnectionTestResult = {
        success: false,
        message: 'Failed to connect to database',
        errorDetails: 'Connection refused. Please verify the host and port are correct.',
        connectionTime: 5000,
      };
      mockDatabaseConnectionService.testConnection.mockResolvedValue(mockResult);

      // Act
      const result = await controller.testConnection(validTestDto);

      // Assert
      expect(result).toEqual({
        success: false,
        message: 'Failed to connect to database',
        errorDetails: 'Connection refused. Please verify the host and port are correct.',
        connectionTime: 5000,
      });
    });

    it('should handle service exceptions gracefully', async () => {
      // Arrange
      mockDatabaseConnectionService.testConnection.mockRejectedValue(
        new Error('Unexpected service error')
      );

      // Act
      const result = await controller.testConnection(validTestDto);

      // Assert
      expect(result).toEqual({
        success: false,
        message: 'An unexpected error occurred during connection testing',
        errorDetails: 'Please try again or contact support if the problem persists',
      });
    });

    it('should call service with correct parameters', async () => {
      // Arrange
      const mockResult: ConnectionTestResult = {
        success: true,
        message: 'Success',
      };
      mockDatabaseConnectionService.testConnection.mockResolvedValue(mockResult);

      // Act
      await controller.testConnection(validTestDto);

      // Assert
      expect(mockDatabaseConnectionService.testConnection).toHaveBeenCalledTimes(1);
      expect(mockDatabaseConnectionService.testConnection).toHaveBeenCalledWith({
        host: 'localhost',
        port: 5432,
        databaseName: 'test_db',
        username: 'test_user',
        password: 'test_password',
      });
    });
  });

  describe('testConnectionByType', () => {
    const validTestDto: DatabaseConnectionTestDto & { databaseType?: string } = {
      connectionDetails: {
        host: 'localhost',
        port: 5432,
        databaseName: 'test_db',
        username: 'test_user',
        password: 'test_password',
      },
      databaseType: 'postgresql',
    };

    it('should successfully test database connection with specified type', async () => {
      // Arrange
      const mockResult: ConnectionTestResult = {
        success: true,
        message: 'Successfully connected to PostgreSQL database',
        connectionTime: 200,
      };
      mockDatabaseConnectionService.testConnectionByType.mockResolvedValue(mockResult);

      // Act
      const result = await controller.testConnectionByType(validTestDto);

      // Assert
      expect(result).toEqual({
        success: true,
        message: 'Successfully connected to PostgreSQL database',
        errorDetails: undefined,
        connectionTime: 200,
      });
      expect(mockDatabaseConnectionService.testConnectionByType).toHaveBeenCalledWith(
        validTestDto.connectionDetails,
        'postgresql'
      );
    });

    it('should default to postgresql when no database type specified', async () => {
      // Arrange
      const testDtoWithoutType = {
        connectionDetails: validTestDto.connectionDetails,
      };
      const mockResult: ConnectionTestResult = {
        success: true,
        message: 'Success',
      };
      mockDatabaseConnectionService.testConnectionByType.mockResolvedValue(mockResult);

      // Act
      await controller.testConnectionByType(testDtoWithoutType);

      // Assert
      expect(mockDatabaseConnectionService.testConnectionByType).toHaveBeenCalledWith(
        testDtoWithoutType.connectionDetails,
        'postgresql'
      );
    });

    it('should handle unsupported database type', async () => {
      // Arrange
      const testDtoWithUnsupportedType = {
        ...validTestDto,
        databaseType: 'mysql',
      };
      const mockResult: ConnectionTestResult = {
        success: false,
        message: 'Unsupported database type',
        errorDetails: "Database type 'mysql' is not supported. Currently only PostgreSQL is supported.",
      };
      mockDatabaseConnectionService.testConnectionByType.mockResolvedValue(mockResult);

      // Act
      const result = await controller.testConnectionByType(testDtoWithUnsupportedType);

      // Assert
      expect(result).toEqual({
        success: false,
        message: 'Unsupported database type',
        errorDetails: "Database type 'mysql' is not supported. Currently only PostgreSQL is supported.",
        connectionTime: undefined,
      });
      expect(mockDatabaseConnectionService.testConnectionByType).toHaveBeenCalledWith(
        testDtoWithUnsupportedType.connectionDetails,
        'mysql'
      );
    });

    it('should handle service exceptions gracefully', async () => {
      // Arrange
      mockDatabaseConnectionService.testConnectionByType.mockRejectedValue(
        new Error('Unexpected service error')
      );

      // Act
      const result = await controller.testConnectionByType(validTestDto);

      // Assert
      expect(result).toEqual({
        success: false,
        message: 'An unexpected error occurred during connection testing',
        errorDetails: 'Please try again or contact support if the problem persists',
      });
    });

    it('should pass different database types correctly', async () => {
      // Arrange
      const databaseTypes = ['postgresql', 'postgres', 'mysql'];
      const mockResult: ConnectionTestResult = { success: true, message: 'Success' };
      mockDatabaseConnectionService.testConnectionByType.mockResolvedValue(mockResult);

      // Act & Assert
      for (const dbType of databaseTypes) {
        const testDto = { ...validTestDto, databaseType: dbType };
        await controller.testConnectionByType(testDto);
        
        expect(mockDatabaseConnectionService.testConnectionByType).toHaveBeenCalledWith(
          validTestDto.connectionDetails,
          dbType
        );
      }
    });
  });

  describe('error handling', () => {
    const validTestDto: DatabaseConnectionTestDto = {
      connectionDetails: {
        host: 'localhost',
        port: 5432,
        databaseName: 'test_db',
        username: 'test_user',
        password: 'test_password',
      },
    };

    it('should handle null/undefined service responses', async () => {
      // Arrange
      mockDatabaseConnectionService.testConnection.mockResolvedValue(null as any);

      // Act
      const result = await controller.testConnection(validTestDto);

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('An unexpected error occurred during connection testing');
    });

    it('should handle service throwing non-Error objects', async () => {
      // Arrange
      mockDatabaseConnectionService.testConnection.mockRejectedValue('String error');

      // Act
      const result = await controller.testConnection(validTestDto);

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('An unexpected error occurred during connection testing');
    });
  });
});