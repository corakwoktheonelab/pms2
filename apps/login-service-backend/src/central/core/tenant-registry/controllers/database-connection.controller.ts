import { Controller, Post, Body, UseGuards, Logger } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { DatabaseConnectionService } from '../services/database-connection.service';
import { DatabaseConnectionTestDto, ConnectionTestResponseDto } from '../dto/create-tenant-admin.dto';

/**
 * Database Connection Controller
 * 
 * Provides endpoints for testing database connections during tenant registration.
 * Only accessible by central_admin users.
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5
 */
const databaseConnectionTestRequestExample = {
  connectionDetails: {
    host: 'gdc-db.example.internal',
    port: 5432,
    databaseName: 'gdc_uat',
    username: 'gdc_app',
    password: 'ExamplePassword#2026',
    connectionParameters: {
      sslmode: 'require',
    },
  },
};

const databaseConnectionTestByTypeRequestExample = {
  ...databaseConnectionTestRequestExample,
  databaseType: 'postgresql',
};

const databaseConnectionResponseExample = {
  success: true,
  message: 'Database connection test completed successfully',
  errorDetails: null,
  connectionTime: 42,
};

@ApiTags('Central Database Connection')
@ApiBearerAuth('JWT')
@Controller('api/database-connection')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DatabaseConnectionController {
  private readonly logger = new Logger(DatabaseConnectionController.name);

  constructor(
    private readonly databaseConnectionService: DatabaseConnectionService
  ) {}

  /**
   * Test database connection
   * 
   * POST /api/database-connection/test
   * 
   * Tests connectivity to a self-hosted database with provided connection details.
   * Returns success/failure status with specific error messages for troubleshooting.
   * 
   * @param testDto Database connection test request
   * @returns Promise<ConnectionTestResponseDto> Connection test result
   */
  @Post('test')
  @Roles('central_admin')
  @ApiOperation({ summary: 'Test connectivity to a tenant database' })
  @ApiBody({
    type: DatabaseConnectionTestDto,
    examples: {
      postgresqlConnection: {
        summary: 'Standard PostgreSQL connection test',
        value: databaseConnectionTestRequestExample,
      },
    },
  })
  @ApiOkResponse({
    description: 'Database connection test result returned',
    schema: {
      example: databaseConnectionResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role' })
  async testConnection(@Body() testDto: DatabaseConnectionTestDto): Promise<ConnectionTestResponseDto> {
    this.logger.log(`Testing database connection to ${testDto.connectionDetails.host}:${testDto.connectionDetails.port}`);

    try {
      const result = await this.databaseConnectionService.testConnection(testDto.connectionDetails);
      
      this.logger.log(`Database connection test completed: ${result.success ? 'SUCCESS' : 'FAILED'}`);
      
      return {
        success: result.success,
        message: result.message,
        errorDetails: result.errorDetails,
        connectionTime: result.connectionTime
      };
    } catch (error) {
      this.logger.error('Unexpected error during database connection test', error.stack);
      
      return {
        success: false,
        message: 'An unexpected error occurred during connection testing',
        errorDetails: 'Please try again or contact support if the problem persists'
      };
    }
  }

  /**
   * Test database connection by type
   * 
   * POST /api/database-connection/test-by-type
   * 
   * Tests connectivity to a database with specified database type.
   * Currently supports PostgreSQL only.
   * 
   * @param testDto Database connection test request with type
   * @returns Promise<ConnectionTestResponseDto> Connection test result
   */
  @Post('test-by-type')
  @Roles('central_admin')
  @ApiOperation({ summary: 'Test connectivity to a tenant database with explicit database type' })
  @ApiBody({
    schema: {
      example: databaseConnectionTestByTypeRequestExample,
    },
  })
  @ApiOkResponse({
    description: 'Typed database connection test result returned',
    schema: {
      example: databaseConnectionResponseExample,
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Requires central_admin role' })
  async testConnectionByType(
    @Body() testDto: DatabaseConnectionTestDto & { databaseType?: string }
  ): Promise<ConnectionTestResponseDto> {
    const dbType = testDto.databaseType || 'postgresql';
    
    this.logger.log(`Testing ${dbType} database connection to ${testDto.connectionDetails.host}:${testDto.connectionDetails.port}`);

    try {
      const result = await this.databaseConnectionService.testConnectionByType(
        testDto.connectionDetails, 
        dbType
      );
      
      this.logger.log(`${dbType} database connection test completed: ${result.success ? 'SUCCESS' : 'FAILED'}`);
      
      return {
        success: result.success,
        message: result.message,
        errorDetails: result.errorDetails,
        connectionTime: result.connectionTime
      };
    } catch (error) {
      this.logger.error(`Unexpected error during ${dbType} database connection test`, error.stack);
      
      return {
        success: false,
        message: 'An unexpected error occurred during connection testing',
        errorDetails: 'Please try again or contact support if the problem persists'
      };
    }
  }
}
