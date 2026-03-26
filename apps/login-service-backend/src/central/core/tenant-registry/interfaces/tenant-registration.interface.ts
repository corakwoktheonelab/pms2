/**
 * Tenant Registration Data Interface
 * Comprehensive interface for tenant admin registration with all required fields
 */
export interface TenantRegistrationData {
  // Company Information
  companyLegalNameEn: string;          // Required, 2-100 characters
  companyLocalName: string;            // Required, 2-100 characters
  companyCode: string;                 // Required, unique, alphanumeric, max 10 chars
  businessAccountNumber: string;       // Required, unique business identifier
  primaryDomainName: string;           // Required, valid domain format
  countryRegion: string;               // Required, ISO country code
  
  // Contact Information
  contactPersonName: string;           // Required, 2-50 characters
  telephoneNumber: string;             // Required, international format
  officePhone?: string;                // Optional, office direct line
  officeExt?: string;                  // Optional, office extension
  mobilePhone?: string;                // Optional, mobile contact number
  registeredAddress: string;           // Required, full address
  website?: string;                    // Optional, valid URL format
  
  // Service Configuration
  registrationPlan: 'Basic' | 'Professional' | 'Premium'; // Required
  subscriptionPeriod: string;          // Required, subscription duration
  numberOfAuthorizedAccounts: number; // Required, quota limit
  coreServices: {
    projectManagementSystem: boolean;
    basicWorkflowManagementSystem: boolean;
  };
  additionalServices: {
    documentManagementSystem: boolean;
    equipmentManagementSystem: boolean;
    sampleManagementSystem: boolean;
    testSuiteManagementSystem: boolean;
    customizeWorkflowManagementSystem: boolean;
  };
  
  // Technical Configuration
  databaseHostingType: 'self-hosted' | 'service-provider'; // Required
  databaseConnectionDetails?: DatabaseConnectionConfig;
  preferredLanguage: string;           // Required, i18n language code
  notes?: string;                      // Optional, max 500 characters
  
  // Metadata
  createdBy: string;                   // User ID of creator
  createdAt: Date;                     // Creation timestamp
  lastModified: Date;                  // Last modification timestamp
}

/**
 * Database Connection Configuration
 * For self-hosted tenant databases
 */
export interface DatabaseConnectionConfig {
  host: string;
  port: number;
  databaseName: string;
  username: string;
  password: string;
  connectionParameters?: Record<string, any>;
}

/**
 * Database Connection Test Result
 */
export interface ConnectionTestResult {
  success: boolean;
  message: string;
  errorDetails?: string;
  connectionTime?: number;
}

/**
 * Database Creation Result
 */
export interface DatabaseCreationResult {
  success: boolean;
  databaseName: string;
  message: string;
  errorDetails?: string;
  migrationResults?: MigrationResult[];
}

/**
 * Migration Result
 */
export interface MigrationResult {
  scriptName: string;
  success: boolean;
  message: string;
  errorDetails?: string;
}

/**
 * Database Validation Result
 */
export interface ValidationResult {
  success: boolean;
  message: string;
  missingTables?: string[];
  missingColumns?: string[];
  errorDetails?: string;
}

/**
 * Database Access Setup Result
 */
export interface AccessSetupResult {
  success: boolean;
  message: string;
  errorDetails?: string;
}
