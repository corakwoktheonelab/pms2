import { Test, TestingModule } from '@nestjs/testing';
import { DatabaseConnectionService } from './database-connection.service';
import { DatabaseConnectionConfig } from '../interfaces/tenant-registration.interface';
import { TenantProvisionStatus, ProvisionMethod, TenantDatabaseConfig } from '../interfaces/database-provisioning.interface';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';
import { Client } from 'pg';
import { readFile } from 'fs/promises';

// Mock the pg Client
jest.mock('pg', () => {
  const mockClient = {
    connect: jest.fn(),
    query: jest.fn(),
    end: jest.fn(),
  };
  return {
    Client: jest.fn(() => mockClient),
  };
});

// Mock fs/promises
jest.mock('fs/promises', () => ({
  readFile: jest.fn(),
}));

// Mock CentralPrismaService
const mockPrismaService = {
  tenantDbProvision: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  tenantRegistry: {
    findUnique: jest.fn(),
  },
};

describe('DatabaseConnectionService', () => {
  let service: DatabaseConnectionService;
  let mockClient: {
    connect: jest.Mock<Promise<void>, []>;
    query: jest.Mock<Promise<any>, [string]>;
    end: jest.Mock<Promise<void>, []>;
  };
  let mockReadFile: jest.MockedFunction<typeof readFile>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DatabaseConnectionService,
        {
          provide: CentralPrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<DatabaseConnectionService>(DatabaseConnectionService);
    mockReadFile = readFile as jest.MockedFunction<typeof readFile>;
    
    // Reset mocks
    jest.clearAllMocks();
    
    // Create mock client instance with properly typed mocks
    mockClient = {
      connect: jest.fn<Promise<void>, []>(),
      query: jest.fn<Promise<any>, [string]>(),
      end: jest.fn<Promise<void>, []>(),
    };
    
    (Client as jest.MockedClass<typeof Client>).mockImplementation(() => mockClient as any);
  });

  describe('testConnection', () => {
    const validConfig: DatabaseConnectionConfig = {
      host: 'localhost',
      port: 5432,
      databaseName: 'test_db',
      username: 'test_user',
      password: 'test_password',
    };

    it('should successfully test a valid database connection', async () => {
      // Arrange
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({
        rows: [{ version: 'PostgreSQL 13.0', database: 'test_db' }],
      } as any);
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.testConnection(validConfig);

      // Assert
      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully connected to PostgreSQL database');
      expect(result.message).toContain('test_db');
      expect(result.message).toContain('localhost:5432');
      expect(result.connectionTime).toBeGreaterThan(0);
      expect(result.errorDetails).toBeUndefined();

      // Verify client methods were called
      expect(mockClient.connect).toHaveBeenCalledTimes(1);
      expect(mockClient.query).toHaveBeenCalledWith('SELECT version() as version, current_database() as database');
      expect(mockClient.end).toHaveBeenCalledTimes(1);
    });

    it('should handle connection refused error', async () => {
      // Arrange
      const connectionError = new Error('Connection refused');
      (connectionError as any).code = 'ECONNREFUSED';
      mockClient.connect.mockRejectedValue(connectionError);

      // Act
      const result = await service.testConnection(validConfig);

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Failed to connect to database');
      expect(result.errorDetails).toContain('Connection refused');
      expect(result.errorDetails).toContain('verify the host and port');
      expect(result.connectionTime).toBeGreaterThanOrEqual(0);
    });

    it('should handle host not found error', async () => {
      // Arrange
      const connectionError = new Error('Host not found');
      (connectionError as any).code = 'ENOTFOUND';
      mockClient.connect.mockRejectedValue(connectionError);

      // Act
      const result = await service.testConnection(validConfig);

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Failed to connect to database');
      expect(result.errorDetails).toContain('Host not found');
      expect(result.errorDetails).toContain('verify the hostname');
    });

    it('should handle authentication failed error', async () => {
      // Arrange
      const authError = new Error('Authentication failed');
      (authError as any).code = '28P01';
      mockClient.connect.mockRejectedValue(authError);

      // Act
      const result = await service.testConnection(validConfig);

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Failed to connect to database');
      expect(result.errorDetails).toContain('Authentication failed');
      expect(result.errorDetails).toContain('verify the username and password');
    });

    it('should handle database does not exist error', async () => {
      // Arrange
      const dbError = new Error('Database does not exist');
      (dbError as any).code = '3D000';
      mockClient.connect.mockRejectedValue(dbError);

      // Act
      const result = await service.testConnection(validConfig);

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Failed to connect to database');
      expect(result.errorDetails).toContain('Database does not exist');
      expect(result.errorDetails).toContain('verify the database name');
    });

    it('should handle connection timeout error', async () => {
      // Arrange
      const timeoutError = new Error('Connection timeout');
      (timeoutError as any).code = 'ETIMEDOUT';
      mockClient.connect.mockRejectedValue(timeoutError);

      // Act
      const result = await service.testConnection(validConfig);

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Failed to connect to database');
      expect(result.errorDetails).toContain('Connection timeout');
      expect(result.errorDetails).toContain('verify the host and port');
    });

    it('should sanitize password-related error messages', async () => {
      // Arrange
      const passwordError = new Error('password authentication failed for user "test"');
      (passwordError as any).code = 'UNKNOWN';
      mockClient.connect.mockRejectedValue(passwordError);

      // Act
      const result = await service.testConnection(validConfig);

      // Assert
      expect(result.success).toBe(false);
      expect(result.errorDetails).toBe('Authentication error. Please verify your credentials.');
      expect(result.errorDetails).not.toContain('password');
    });

    it('should handle unknown errors gracefully', async () => {
      // Arrange
      const unknownError = new Error('Some unknown error');
      mockClient.connect.mockRejectedValue(unknownError);

      // Act
      const result = await service.testConnection(validConfig);

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Failed to connect to database');
      expect(result.errorDetails).toContain('Unknown error');
      expect(result.errorDetails).toContain('verify your connection parameters');
    });

    it('should properly close client connection even if query fails', async () => {
      // Arrange
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockRejectedValue(new Error('Query failed'));
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.testConnection(validConfig);

      // Assert
      expect(result.success).toBe(false);
      expect(mockClient.end).toHaveBeenCalledTimes(1);
    });

    it('should handle client close errors gracefully', async () => {
      // Arrange
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);
      mockClient.end.mockRejectedValue(new Error('Close error'));

      // Act
      const result = await service.testConnection(validConfig);

      // Assert
      expect(result.success).toBe(true); // Main operation should still succeed
      expect(mockClient.end).toHaveBeenCalledTimes(1);
    });

    describe('configuration validation', () => {
      it('should reject empty host', async () => {
        // Arrange
        const invalidConfig = { ...validConfig, host: '' };

        // Act
        const result = await service.testConnection(invalidConfig);

        // Assert
        expect(result.success).toBe(false);
        expect(result.message).toBe('Invalid connection configuration');
        expect(result.errorDetails).toContain('Database host is required');
        expect(mockClient.connect).not.toHaveBeenCalled();
      });

      it('should reject invalid port numbers', async () => {
        // Arrange
        const invalidConfig = { ...validConfig, port: 0 };

        // Act
        const result = await service.testConnection(invalidConfig);

        // Assert
        expect(result.success).toBe(false);
        expect(result.message).toBe('Invalid connection configuration');
        expect(result.errorDetails).toContain('Database port must be between 1 and 65535');
      });

      it('should reject port numbers above 65535', async () => {
        // Arrange
        const invalidConfig = { ...validConfig, port: 70000 };

        // Act
        const result = await service.testConnection(invalidConfig);

        // Assert
        expect(result.success).toBe(false);
        expect(result.errorDetails).toContain('Database port must be between 1 and 65535');
      });

      it('should reject empty database name', async () => {
        // Arrange
        const invalidConfig = { ...validConfig, databaseName: '' };

        // Act
        const result = await service.testConnection(invalidConfig);

        // Assert
        expect(result.success).toBe(false);
        expect(result.errorDetails).toContain('Database name is required');
      });

      it('should reject empty username', async () => {
        // Arrange
        const invalidConfig = { ...validConfig, username: '' };

        // Act
        const result = await service.testConnection(invalidConfig);

        // Assert
        expect(result.success).toBe(false);
        expect(result.errorDetails).toContain('Database username is required');
      });

      it('should reject empty password', async () => {
        // Arrange
        const invalidConfig = { ...validConfig, password: '' };

        // Act
        const result = await service.testConnection(invalidConfig);

        // Assert
        expect(result.success).toBe(false);
        expect(result.errorDetails).toContain('Database password is required');
      });

      it('should reject invalid host format', async () => {
        // Arrange
        const invalidConfig = { ...validConfig, host: 'invalid@host!' };

        // Act
        const result = await service.testConnection(invalidConfig);

        // Assert
        expect(result.success).toBe(false);
        expect(result.errorDetails).toContain('Invalid host format');
      });

      it('should accept valid host formats', async () => {
        // Arrange
        const validHosts = ['localhost', '192.168.1.1', 'db.example.com', 'my-db-server'];
        mockClient.connect.mockRejectedValue(new Error('Connection refused')); // We just want to test validation

        for (const host of validHosts) {
          const config = { ...validConfig, host };
          
          // Act
          const result = await service.testConnection(config);

          // Assert
          expect(result.errorDetails).not.toContain('Invalid host format');
        }
      });

      it('should reject invalid database name format', async () => {
        // Arrange
        const invalidConfig = { ...validConfig, databaseName: '123invalid' };

        // Act
        const result = await service.testConnection(invalidConfig);

        // Assert
        expect(result.success).toBe(false);
        expect(result.errorDetails).toContain('Invalid database name format');
      });

      it('should accept valid database name formats', async () => {
        // Arrange
        const validNames = ['test_db', 'mydb', '_private_db', 'db123', 'my_test_database_1'];
        mockClient.connect.mockRejectedValue(new Error('Connection refused')); // We just want to test validation

        for (const databaseName of validNames) {
          const config = { ...validConfig, databaseName };
          
          // Act
          const result = await service.testConnection(config);

          // Assert
          expect(result.errorDetails).not.toContain('Invalid database name format');
        }
      });
    });

    it('should include connection parameters in client configuration', async () => {
      // Arrange
      const configWithParams = {
        ...validConfig,
        connectionParameters: {
          ssl: true,
          application_name: 'tenant-test'
        }
      };
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);

      // Act
      await service.testConnection(configWithParams);

      // Assert
      expect(Client).toHaveBeenCalledWith({
        host: validConfig.host,
        port: validConfig.port,
        database: validConfig.databaseName,
        user: validConfig.username,
        password: validConfig.password,
        connectionTimeoutMillis: 10000,
        ssl: true,
        application_name: 'tenant-test'
      });
    });
  });

  describe('testConnectionByType', () => {
    const validConfig: DatabaseConnectionConfig = {
      host: 'localhost',
      port: 5432,
      databaseName: 'test_db',
      username: 'test_user',
      password: 'test_password',
    };

    it('should handle postgresql type', async () => {
      // Arrange
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);

      // Act
      const result = await service.testConnectionByType(validConfig, 'postgresql');

      // Assert
      expect(result.success).toBe(true);
      expect(mockClient.connect).toHaveBeenCalled();
    });

    it('should handle postgres type alias', async () => {
      // Arrange
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);

      // Act
      const result = await service.testConnectionByType(validConfig, 'postgres');

      // Assert
      expect(result.success).toBe(true);
      expect(mockClient.connect).toHaveBeenCalled();
    });

    it('should reject unsupported database types', async () => {
      // Act
      const result = await service.testConnectionByType(validConfig, 'mysql');

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Unsupported database type');
      expect(result.errorDetails).toContain('mysql');
      expect(result.errorDetails).toContain('not supported');
      expect(mockClient.connect).not.toHaveBeenCalled();
    });

    it('should default to postgresql when no type specified', async () => {
      // Arrange
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);

      // Act
      const result = await service.testConnectionByType(validConfig);

      // Assert
      expect(result.success).toBe(true);
      expect(mockClient.connect).toHaveBeenCalled();
    });
  });

  describe('placeholder methods', () => {
    it('should throw not implemented error for createTenantDatabase', async () => {
      const tenantConfig = {
        tenantId: 'test-tenant',
        companyCode: 'TEST',
        databaseName: 'test_db',
        hostingType: 'self-hosted' as const,
        selectedServices: [],
        preferredLanguage: 'en'
      };

      await expect(service.createTenantDatabase(tenantConfig))
        .rejects.toThrow('Method not implemented - will be implemented in task 3.3');
    });

    it('should throw not implemented error for executeMigrationScripts', async () => {
      await expect(service.executeMigrationScripts('tenant-id', ['service1']))
        .rejects.toThrow('Method not implemented - will be implemented in task 3.3');
    });

    it('should throw not implemented error for validateDatabaseStructure', async () => {
      await expect(service.validateDatabaseStructure('tenant-id'))
        .rejects.toThrow('Method not implemented - will be implemented in task 3.3');
    });

    it('should throw not implemented error for setupDatabaseAccess', async () => {
      await expect(service.setupDatabaseAccess('tenant-id', 'admin-id'))
        .rejects.toThrow('Method not implemented - will be implemented in task 3.3');
    });
  });

  describe('createTenantDatabase', () => {
    const validTenantConfig: TenantDatabaseConfig = {
      tenantId: 'test-tenant-id',
      companyCode: 'TEST',
      databaseName: 'test_tenant_db',
      hostingType: 'service-provider',
      selectedServices: ['projectManagementSystem'],
      preferredLanguage: 'en'
    };

    beforeEach(() => {
      // Mock environment variables for service-provider hosting
      process.env.TENANT_DB_HOST = 'localhost';
      process.env.TENANT_DB_PORT = '5432';
      process.env.TENANT_DB_USER = 'postgres';
      process.env.TENANT_DB_PASSWORD = 'password';
    });

    it('should successfully create tenant database for service-provider hosting', async () => {
      // Arrange
      const mockProvisionRecord = {
        id: 'provision-id',
        tenantId: validTenantConfig.tenantId,
        companyCode: validTenantConfig.companyCode,
        dbName: validTenantConfig.databaseName,
        dbHost: 'service-provider',
        provisionMethod: ProvisionMethod.AUTOMATED,
        status: TenantProvisionStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockPrismaService.tenantDbProvision.findUnique.mockResolvedValue(null);
      mockPrismaService.tenantDbProvision.create.mockResolvedValue(mockProvisionRecord);
      mockPrismaService.tenantDbProvision.update.mockResolvedValue({
        ...mockProvisionRecord,
        status: TenantProvisionStatus.READY
      });

      mockReadFile.mockResolvedValue('-- Mock migration script\nCREATE TABLE test();');
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.createTenantDatabase(validTenantConfig);

      // Assert
      expect(result.success).toBe(true);
      expect(result.databaseName).toBe(validTenantConfig.databaseName);
      expect(result.message).toContain('Successfully created and validated');
      expect(result.migrationResults).toBeDefined();
      expect(result.migrationResults!.length).toBeGreaterThan(0);

      // Verify provision record was created and updated
      expect(mockPrismaService.tenantDbProvision.create).toHaveBeenCalledWith({
        data: {
          tenantId: validTenantConfig.tenantId,
          companyCode: validTenantConfig.companyCode,
          dbName: validTenantConfig.databaseName,
          dbHost: 'service-provider',
          provisionMethod: ProvisionMethod.AUTOMATED,
          status: TenantProvisionStatus.PENDING
        }
      });

      expect(mockPrismaService.tenantDbProvision.update).toHaveBeenCalledWith({
        where: { id: mockProvisionRecord.id },
        data: expect.objectContaining({
          status: TenantProvisionStatus.PROVISIONING,
          startedAt: expect.any(Date),
          executedBy: 'system',
          updatedAt: expect.any(Date)
        })
      });
    });

    it('should successfully create tenant database for self-hosted database', async () => {
      // Arrange
      const selfHostedConfig: TenantDatabaseConfig = {
        ...validTenantConfig,
        hostingType: 'self-hosted',
        connectionDetails: {
          host: 'custom-host',
          port: 5433,
          databaseName: 'custom_db',
          username: 'custom_user',
          password: 'custom_pass'
        }
      };

      const mockProvisionRecord = {
        id: 'provision-id',
        tenantId: selfHostedConfig.tenantId,
        companyCode: selfHostedConfig.companyCode,
        dbName: selfHostedConfig.databaseName,
        dbHost: 'custom-host',
        provisionMethod: ProvisionMethod.AUTOMATED,
        status: TenantProvisionStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockPrismaService.tenantDbProvision.findUnique.mockResolvedValue(null);
      mockPrismaService.tenantDbProvision.create.mockResolvedValue(mockProvisionRecord);
      mockPrismaService.tenantDbProvision.update.mockResolvedValue({
        ...mockProvisionRecord,
        status: TenantProvisionStatus.READY
      });

      mockReadFile.mockResolvedValue('-- Mock migration script\nCREATE TABLE test();');
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.createTenantDatabase(selfHostedConfig);

      // Assert
      expect(result.success).toBe(true);
      expect(result.databaseName).toBe(selfHostedConfig.databaseName);
      expect(mockClient.connect).toHaveBeenCalled();
      
      // Verify client was created with custom connection details
      expect(Client).toHaveBeenCalledWith({
        host: 'custom-host',
        port: 5433,
        database: 'custom_db',
        user: 'custom_user',
        password: 'custom_pass',
        connectionTimeoutMillis: 30000
      });
    });

    it('should handle migration script failures', async () => {
      // Arrange
      const mockProvisionRecord = {
        id: 'provision-id',
        tenantId: validTenantConfig.tenantId,
        companyCode: validTenantConfig.companyCode,
        dbName: validTenantConfig.databaseName,
        dbHost: 'service-provider',
        provisionMethod: ProvisionMethod.AUTOMATED,
        status: TenantProvisionStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockPrismaService.tenantDbProvision.findUnique.mockResolvedValue(null);
      mockPrismaService.tenantDbProvision.create.mockResolvedValue(mockProvisionRecord);
      mockPrismaService.tenantDbProvision.update.mockResolvedValue(mockProvisionRecord);

      mockReadFile.mockResolvedValue('-- Mock migration script');
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockRejectedValue(new Error('SQL execution failed'));
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.createTenantDatabase(validTenantConfig);

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toContain('Database creation failed');
      expect(result.errorDetails).toContain('migration(s) failed');
      
      // Verify provision status was updated to failed
      expect(mockPrismaService.tenantDbProvision.update).toHaveBeenCalledWith({
        where: { id: mockProvisionRecord.id },
        data: expect.objectContaining({
          status: TenantProvisionStatus.FAILED,
          failedAt: expect.any(Date),
          failureReason: expect.stringContaining('Database creation failed')
        })
      });
    });

    it('should handle database structure validation failures', async () => {
      // Arrange
      const mockProvisionRecord = {
        id: 'provision-id',
        tenantId: validTenantConfig.tenantId,
        companyCode: validTenantConfig.companyCode,
        dbName: validTenantConfig.databaseName,
        dbHost: 'service-provider',
        provisionMethod: ProvisionMethod.AUTOMATED,
        status: TenantProvisionStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockPrismaService.tenantDbProvision.findUnique.mockResolvedValue(null);
      mockPrismaService.tenantDbProvision.create.mockResolvedValue(mockProvisionRecord);
      mockPrismaService.tenantDbProvision.update.mockResolvedValue(mockProvisionRecord);
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue({
        id: validTenantConfig.tenantId,
        companyCode: validTenantConfig.companyCode,
        dbName: validTenantConfig.databaseName,
        databaseHostingType: 'service-provider',
        preferredLanguage: 'en'
      });

      // Mock successful migration but failed validation
      mockReadFile
        .mockResolvedValueOnce('-- Mock migration script\nCREATE TABLE test();') // Migration script
        .mockResolvedValueOnce('-- Mock validation script that will fail'); // Validation script

      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query
        .mockResolvedValueOnce({ rows: [] } as any) // Migration success
        .mockRejectedValueOnce(new Error('Database structure validation failed with 3 errors')); // Validation failure
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.createTenantDatabase(validTenantConfig);

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Database structure validation failed');
      expect(result.errorDetails).toContain('Database structure validation failed');
      
      // Verify provision status was updated to failed
      expect(mockPrismaService.tenantDbProvision.update).toHaveBeenCalledWith({
        where: { id: mockProvisionRecord.id },
        data: expect.objectContaining({
          status: TenantProvisionStatus.FAILED,
          failedAt: expect.any(Date),
          failureReason: 'Database structure validation failed'
        })
      });
    });

    it('should update existing provision record instead of creating new one', async () => {
      // Arrange
      const existingRecord = {
        id: 'existing-provision-id',
        tenantId: validTenantConfig.tenantId,
        companyCode: validTenantConfig.companyCode,
        dbName: validTenantConfig.databaseName,
        dbHost: 'service-provider',
        provisionMethod: ProvisionMethod.MANUAL,
        status: TenantProvisionStatus.FAILED,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockPrismaService.tenantDbProvision.findUnique.mockResolvedValue(existingRecord);
      mockPrismaService.tenantDbProvision.update.mockResolvedValue({
        ...existingRecord,
        status: TenantProvisionStatus.READY,
        provisionMethod: ProvisionMethod.AUTOMATED
      });

      mockReadFile.mockResolvedValue('-- Mock migration script');
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.createTenantDatabase(validTenantConfig);

      // Assert
      expect(result.success).toBe(true);
      expect(mockPrismaService.tenantDbProvision.create).not.toHaveBeenCalled();
      expect(mockPrismaService.tenantDbProvision.update).toHaveBeenCalledWith({
        where: { id: existingRecord.id },
        data: {
          status: TenantProvisionStatus.PENDING,
          provisionMethod: ProvisionMethod.AUTOMATED,
          updatedAt: expect.any(Date)
        }
      });
    });
  });

  describe('validateDatabaseStructure', () => {
    const mockTenant = {
      id: 'test-tenant-id',
      companyCode: 'TEST',
      dbName: 'test_db',
      databaseHostingType: 'service-provider',
      databaseConnectionDetails: null,
      preferredLanguage: 'en'
    };

    beforeEach(() => {
      process.env.TENANT_DB_HOST = 'localhost';
      process.env.TENANT_DB_PORT = '5432';
      process.env.TENANT_DB_USER = 'postgres';
      process.env.TENANT_DB_PASSWORD = 'password';
    });

    it('should successfully validate database structure', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockReadFile.mockResolvedValue('-- Mock validation script\nSELECT 1;');
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.validateDatabaseStructure('test-tenant-id');

      // Assert
      expect(result.success).toBe(true);
      expect(result.message).toContain('Database structure validation passed');
      expect(result.message).toContain('TEST');
      expect(mockClient.connect).toHaveBeenCalled();
      expect(mockClient.query).toHaveBeenCalled();
      expect(mockClient.end).toHaveBeenCalled();
    });

    it('should handle tenant not found', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(null);

      // Act
      const result = await service.validateDatabaseStructure('non-existent-tenant');

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Tenant not found');
      expect(result.errorDetails).toContain('non-existent-tenant');
      expect(mockClient.connect).not.toHaveBeenCalled();
    });

    it('should handle self-hosted database validation', async () => {
      // Arrange
      const selfHostedTenant = {
        ...mockTenant,
        databaseHostingType: 'self-hosted',
        databaseConnectionDetails: {
          host: 'custom-host',
          port: 5433,
          databaseName: 'custom_db',
          username: 'custom_user',
          password: 'custom_pass'
        }
      };

      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(selfHostedTenant);
      mockReadFile.mockResolvedValue('-- Mock validation script');
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.validateDatabaseStructure('test-tenant-id');

      // Assert
      expect(result.success).toBe(true);
      expect(Client).toHaveBeenCalledWith({
        host: 'custom-host',
        port: 5433,
        database: 'custom_db',
        user: 'custom_user',
        password: 'custom_pass',
        connectionTimeoutMillis: 10000
      });
    });

    it('should handle missing connection details for self-hosted', async () => {
      // Arrange
      const selfHostedTenant = {
        ...mockTenant,
        databaseHostingType: 'self-hosted',
        databaseConnectionDetails: null
      };

      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(selfHostedTenant);

      // Act
      const result = await service.validateDatabaseStructure('test-tenant-id');

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Database connection details not found');
      expect(result.errorDetails).toContain('Self-hosted tenant missing database connection configuration');
    });

    it('should parse validation errors from script output', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockReadFile.mockResolvedValue('-- Mock validation script');
      mockClient.connect.mockResolvedValue(undefined);
      
      const validationError = new Error('Database structure validation failed with 2 errors\nMissing tables: personal, tenant_user\nMissing columns: personal.full_name, tenant_user.is_active');
      mockClient.query.mockRejectedValue(validationError);
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.validateDatabaseStructure('test-tenant-id');

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Database structure validation failed');
      expect(result.missingTables).toEqual(['personal', 'tenant_user']);
      expect(result.missingColumns).toEqual(['personal.full_name', 'tenant_user.is_active']);
      expect(result.errorDetails).toContain('Database structure validation failed');
    });

    it('should handle database connection errors during validation', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockReadFile.mockResolvedValue('-- Mock validation script');
      
      const connectionError = new Error('Connection refused');
      (connectionError as any).code = 'ECONNREFUSED';
      mockClient.connect.mockRejectedValue(connectionError);

      // Act
      const result = await service.validateDatabaseStructure('test-tenant-id');

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Database structure validation failed');
      expect(result.errorDetails).toContain('Connection refused');
    });
  });

  describe('executeMigrationScripts', () => {
    const mockTenant = {
      id: 'test-tenant-id',
      companyCode: 'TEST',
      dbName: 'test_db',
      databaseHostingType: 'self-hosted',
      databaseConnectionDetails: {
        host: 'localhost',
        port: 5432,
        databaseName: 'test_db',
        username: 'test_user',
        password: 'test_pass'
      },
      preferredLanguage: 'en'
    };

    it('should successfully execute migration scripts', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockReadFile.mockResolvedValue('-- Mock migration script\nCREATE TABLE test();');
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockResolvedValue({ rows: [] } as any);
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.executeMigrationScripts('test-tenant-id', ['service1', 'service2']);

      // Assert
      expect(result.success).toBe(true);
      expect(result.scriptName).toBe('tenant-schema-migration-template.sql');
      expect(result.message).toContain('Successfully executed tenant schema migration');
      expect(result.message).toContain('TEST');
    });

    it('should handle tenant not found', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(null);

      // Act
      const result = await service.executeMigrationScripts('non-existent-tenant', ['service1']);

      // Assert
      expect(result.success).toBe(false);
      expect(result.scriptName).toBe('migration-error');
      expect(result.message).toBe('Migration execution failed');
      expect(result.errorDetails).toContain('Tenant not found: non-existent-tenant');
    });

    it('should handle migration script execution failures', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockReadFile.mockResolvedValue('-- Mock migration script');
      mockClient.connect.mockResolvedValue(undefined);
      mockClient.query.mockRejectedValue(new Error('SQL syntax error'));
      mockClient.end.mockResolvedValue(undefined);

      // Act
      const result = await service.executeMigrationScripts('test-tenant-id', ['service1']);

      // Assert
      expect(result.success).toBe(false);
      expect(result.scriptName).toBe('tenant-schema-migration-template.sql');
      expect(result.message).toBe('Migration script execution failed');
      expect(result.errorDetails).toContain('SQL syntax error');
    });

    it('should handle no migration scripts scenario', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(mockTenant);
      mockReadFile.mockRejectedValue(new Error('File not found'));

      // Act
      const result = await service.executeMigrationScripts('test-tenant-id', []);

      // Assert
      expect(result.success).toBe(false);
      expect(result.scriptName).toBe('no-scripts');
      expect(result.message).toBe('No migration scripts executed');
      expect(result.errorDetails).toBe('No migration scripts found or executed');
    });
  });

  describe('setupDatabaseAccess', () => {
    const mockTenant = {
      id: 'test-tenant-id',
      companyCode: 'TEST',
      dbName: 'test_db',
      databaseHostingType: 'service-provider',
      preferredLanguage: 'en'
    };

    it('should successfully setup database access', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(mockTenant);

      // Act
      const result = await service.setupDatabaseAccess('test-tenant-id', 'admin-user-id');

      // Assert
      expect(result.success).toBe(true);
      expect(result.message).toContain('Database access configured for tenant TEST');
    });

    it('should handle tenant not found', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockResolvedValue(null);

      // Act
      const result = await service.setupDatabaseAccess('non-existent-tenant', 'admin-user-id');

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Tenant not found');
      expect(result.errorDetails).toContain('non-existent-tenant');
    });

    it('should handle setup errors gracefully', async () => {
      // Arrange
      mockPrismaService.tenantRegistry.findUnique.mockRejectedValue(new Error('Database error'));

      // Act
      const result = await service.setupDatabaseAccess('test-tenant-id', 'admin-user-id');

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Database access setup failed');
      expect(result.errorDetails).toContain('Database error');
    });
  });

  describe('legacy placeholder methods', () => {
    // These tests are kept for backward compatibility but should be removed once all methods are implemented
  });
});