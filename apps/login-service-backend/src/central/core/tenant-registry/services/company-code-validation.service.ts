import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';
import { CompanyCodeValidator } from '../utils/validation.util';
import {
  CompanyCodeValidationDto,
  CompanyCodeValidationResponseDto
} from '../dto/validation.dto';

/**
 * Company Code Validation Service
 * 
 * Provides comprehensive company code validation including:
 * - Format validation and character restrictions
 * - Uniqueness validation against tenant_registry table
 * - Alternative suggestion generation for unavailable codes
 * 
 * Validates Requirements: 2.9, 9.4
 */
@Injectable()
export class CompanyCodeValidationService {
  private readonly logger = new Logger(CompanyCodeValidationService.name);

  constructor(private readonly prisma: CentralPrismaService) {}

  /**
   * Validate company code with comprehensive checks
   * 
   * Performs:
   * 1. Format validation (2-10 characters, alphanumeric, starts with letter)
   * 2. Character restriction validation (no special characters)
   * 3. Reserved code checking
   * 4. Uniqueness validation against tenant_registry
   * 5. Alternative suggestion generation if unavailable
   * 
   * @param dto - Company code validation request
   * @returns Validation response with availability status and suggestions
   */
 async check(companyCode: string): Promise<void> {
    if (!companyCode || typeof companyCode !== 'string') {
      throw new BadRequestException('Invalid company code');
    }
    const code = companyCode.trim();
    if (code.length < 3 || code.length > 50) {
      throw new BadRequestException('Company code length must be between 3 and 50 characters');
    }
    const validFormat = /^[A-Za-z0-9-_]+$/.test(code);
    if (!validFormat) {
      throw new BadRequestException('Company code contains invalid characters');
    }

    // Optional: check uniqueness against DB/repository if available
    // const exists = await this.repository.existsByCode(code);
    // if (exists) throw new BadRequestException('Company code already in use');
  }
  async validateCompanyCode(
    dto: CompanyCodeValidationDto
  ): Promise<CompanyCodeValidationResponseDto> {
    const { companyCode, excludeTenantId } = dto;

    this.logger.debug(`Validating company code: ${companyCode}`);

    // Step 1: Format validation
    const formatResult = CompanyCodeValidator.validate(companyCode);
    
    const response: CompanyCodeValidationResponseDto = {
      companyCode: formatResult.sanitizedValue || companyCode,
      isAvailable: false,
      message: formatResult.message,
      formatValid: formatResult.isValid,
      formatMessage: formatResult.message
    };

    // If format is invalid, return early with format errors
    if (!formatResult.isValid) {
      this.logger.debug(`Company code format validation failed: ${formatResult.message}`);
      response.suggestions = formatResult.suggestions;
      return response;
    }

    // Step 2: Uniqueness validation
    const isUnique = await this.checkUniqueness(
      formatResult.sanitizedValue!,
      excludeTenantId
    );

    if (!isUnique) {
      this.logger.debug(`Company code already exists: ${formatResult.sanitizedValue}`);
      response.isAvailable = false;
      response.message = 'Company code is already in use';
      
      // Step 3: Generate alternative suggestions
      response.suggestions = await this.generateAvailableAlternatives(
        formatResult.sanitizedValue!,
        excludeTenantId
      );
      
      this.logger.debug(`Generated ${response.suggestions.length} alternative suggestions`);
    } else {
      this.logger.debug(`Company code is available: ${formatResult.sanitizedValue}`);
      response.isAvailable = true;
      response.message = 'Company code is available';
    }

    return response;
  }

  /**
   * Check if company code is unique in tenant_registry
   * 
   * @param companyCode - Sanitized company code to check
   * @param excludeTenantId - Optional tenant ID to exclude from check (for updates)
   * @returns True if unique, false if already exists
   */
  async checkUniqueness(
    companyCode: string,
    excludeTenantId?: string
  ): Promise<boolean> {
    try {
      const existingTenant = await this.prisma.tenantRegistry.findFirst({
        where: {
          companyCode: companyCode,
          ...(excludeTenantId && { id: { not: excludeTenantId } }),
          isDeleted: false // Only check active tenants
        },
        select: {
          id: true,
          companyCode: true
        }
      });

      return existingTenant === null;
    } catch (error) {
      this.logger.error(`Error checking company code uniqueness: ${error.message}`, error.stack);
      throw new Error('Failed to validate company code uniqueness');
    }
  }

  /**
   * Generate available alternative company codes
   * 
   * Generates alternatives by:
   * 1. Adding numeric suffixes (1-9)
   * 2. Adding common business suffixes (CO, INC, LLC, LTD, CORP)
   * 3. Checking each alternative for availability
   * 4. Returning up to 5 available alternatives
   * 
   * @param baseCode - Base company code to generate alternatives from
   * @param excludeTenantId - Optional tenant ID to exclude from availability check
   * @returns Array of available alternative company codes (max 5)
   */
  async generateAvailableAlternatives(
    baseCode: string,
    excludeTenantId?: string
  ): Promise<string[]> {
    this.logger.debug(`Generating alternatives for: ${baseCode}`);

    // Generate potential alternatives using utility
    const potentialAlternatives = CompanyCodeValidator.generateAlternatives(baseCode);
    const availableAlternatives: string[] = [];

    // Check each alternative for availability
    for (const alternative of potentialAlternatives) {
      // Validate format of alternative
      const formatResult = CompanyCodeValidator.validate(alternative);
      if (!formatResult.isValid) {
        continue; // Skip invalid alternatives
      }

      // Check uniqueness
      const isUnique = await this.checkUniqueness(alternative, excludeTenantId);
      
      if (isUnique) {
        availableAlternatives.push(alternative);
        this.logger.debug(`Found available alternative: ${alternative}`);
      }

      // Return max 5 alternatives
      if (availableAlternatives.length >= 5) {
        break;
      }
    }

    // If we still don't have enough alternatives, generate more with random suffixes
    if (availableAlternatives.length < 5) {
      const additionalAlternatives = await this.generateRandomAlternatives(
        baseCode,
        5 - availableAlternatives.length,
        excludeTenantId
      );
      availableAlternatives.push(...additionalAlternatives);
    }

    this.logger.debug(`Generated ${availableAlternatives.length} available alternatives`);
    return availableAlternatives;
  }

  /**
   * Generate random alternative company codes with numeric suffixes
   * 
   * @param baseCode - Base company code
   * @param count - Number of alternatives to generate
   * @param excludeTenantId - Optional tenant ID to exclude
   * @returns Array of available alternatives
   */
  private async generateRandomAlternatives(
    baseCode: string,
    count: number,
    excludeTenantId?: string
  ): Promise<string[]> {
    const alternatives: string[] = [];
    let attempt = 10; // Start from 10 to avoid conflicts with standard alternatives

    while (alternatives.length < count && attempt < 1000) {
      const candidate = `${baseCode}${attempt}`;
      
      // Check if it fits within length constraint
      if (candidate.length <= 10) {
        const formatResult = CompanyCodeValidator.validate(candidate);
        
        if (formatResult.isValid) {
          const isUnique = await this.checkUniqueness(candidate, excludeTenantId);
          
          if (isUnique) {
            alternatives.push(candidate);
          }
        }
      }
      
      attempt++;
    }

    return alternatives;
  }

  /**
   * Batch validate multiple company codes
   * 
   * Useful for batch operations where multiple company codes need validation
   * 
   * @param companyCodes - Array of company codes to validate
   * @returns Array of validation responses
   */
  async validateMultipleCompanyCodes(
    companyCodes: string[]
  ): Promise<CompanyCodeValidationResponseDto[]> {
    this.logger.debug(`Batch validating ${companyCodes.length} company codes`);

    const results = await Promise.all(
      companyCodes.map(code => 
        this.validateCompanyCode({ companyCode: code })
      )
    );

    return results;
  }

  /**
   * Get all existing company codes (for reference/debugging)
   * 
   * @returns Array of all active company codes
   */
  async getAllCompanyCodes(): Promise<string[]> {
    try {
      const tenants = await this.prisma.tenantRegistry.findMany({
        where: {
          isDeleted: false
        },
        select: {
          companyCode: true
        }
      });

      return tenants.map(t => t.companyCode);
    } catch (error) {
      this.logger.error(`Error fetching company codes: ${error.message}`, error.stack);
      throw new Error('Failed to fetch company codes');
    }
  }

  /**
   * Check if a company code matches reserved patterns
   * 
   * @param companyCode - Company code to check
   * @returns True if reserved, false otherwise
   */
  isReservedCode(companyCode: string): boolean {
    const sanitized = CompanyCodeValidator.sanitize(companyCode);
    const result = CompanyCodeValidator.validate(sanitized);
    
    // If validation fails due to reserved code, it will be in the message
    return !result.isValid && result.message.includes('reserved');
  }
}
