# Company Code Validation Service

## Overview

The `CompanyCodeValidationService` provides comprehensive validation for company codes used in tenant registration. This service ensures that company codes meet format requirements, are unique across the system, and provides helpful alternatives when a requested code is unavailable.

## Features

### 1. Format Validation
- **Length**: 2-10 characters
- **Character Set**: Alphanumeric only (A-Z, 0-9)
- **Start Character**: Must start with a letter
- **Reserved Codes**: Blocks system-reserved codes (ADMIN, ROOT, SYSTEM, etc.)
- **Sanitization**: Automatically converts to uppercase and removes special characters

### 2. Uniqueness Validation
- Checks against `tenant_registry` table in central database
- Excludes soft-deleted tenants (`isDeleted = false`)
- Supports exclusion of specific tenant ID (useful for updates)
- Provides clear error messages when code is unavailable

### 3. Alternative Suggestion
- Generates up to 5 available alternatives when requested code is taken
- Uses intelligent strategies:
  - Numeric suffixes (1-9)
  - Business suffixes (CO, INC, LLC, LTD, CORP)
  - Random numeric suffixes for popular codes
- Validates each alternative for format and availability
- Respects 10-character length limit

## API Methods

### `validateCompanyCode(dto: CompanyCodeValidationDto): Promise<CompanyCodeValidationResponseDto>`

Main validation method that performs comprehensive checks.

**Input:**
```typescript
{
  companyCode: string;      // Code to validate
  excludeTenantId?: string; // Optional tenant ID to exclude
}
```

**Output:**
```typescript
{
  companyCode: string;      // Sanitized code
  isAvailable: boolean;     // True if code can be used
  message: string;          // Human-readable message
  formatValid: boolean;     // True if format is valid
  formatMessage: string;    // Format validation message
  suggestions?: string[];   // Alternative codes (if unavailable)
}
```

**Example:**
```typescript
const result = await service.validateCompanyCode({
  companyCode: 'ACME'
});

if (result.isAvailable) {
  // Code is available for use
  console.log(`${result.companyCode} is available`);
} else {
  // Code is taken, show alternatives
  console.log(`${result.message}`);
  console.log('Try these alternatives:', result.suggestions);
}
```

### `checkUniqueness(companyCode: string, excludeTenantId?: string): Promise<boolean>`

Checks if a company code is unique in the database.

**Returns:** `true` if unique, `false` if already exists

### `generateAvailableAlternatives(baseCode: string, excludeTenantId?: string): Promise<string[]>`

Generates available alternative company codes.

**Returns:** Array of up to 5 available alternatives

### `validateMultipleCompanyCodes(companyCodes: string[]): Promise<CompanyCodeValidationResponseDto[]>`

Batch validates multiple company codes.

**Returns:** Array of validation responses

### `getAllCompanyCodes(): Promise<string[]>`

Retrieves all active company codes from the database.

**Returns:** Array of company codes

### `isReservedCode(companyCode: string): boolean`

Checks if a code matches reserved patterns.

**Returns:** `true` if reserved, `false` otherwise

## Validation Rules

### Format Rules
1. **Length**: Between 2 and 10 characters
2. **Characters**: Only letters (A-Z) and numbers (0-9)
3. **Start**: Must begin with a letter
4. **Reserved**: Cannot use system-reserved codes

### Reserved Codes
The following codes are reserved and cannot be used:
- ADMIN
- ROOT
- SYSTEM
- TEST
- DEMO
- API
- WWW
- FTP
- MAIL
- SUPPORT
- HELP
- INFO
- SALES
- BILLING
- LEGAL
- PRIVACY

### Sanitization
- Converts to uppercase
- Removes special characters
- Trims whitespace

## Integration

### Module Registration

Add to your module's providers:

```typescript
import { CompanyCodeValidationService } from './services/company-code-validation.service';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';

@Module({
  providers: [
    CompanyCodeValidationService,
    CentralPrismaService
  ],
  exports: [CompanyCodeValidationService]
})
export class TenantRegistryModule {}
```

### Controller Usage

```typescript
import { CompanyCodeValidationService } from './services/company-code-validation.service';

@Controller('tenant-registration')
export class TenantRegistrationController {
  constructor(
    private readonly companyCodeValidation: CompanyCodeValidationService
  ) {}

  @Post('validate-company-code')
  async validateCode(@Body() dto: CompanyCodeValidationDto) {
    return await this.companyCodeValidation.validateCompanyCode(dto);
  }
}
```

### Frontend Integration

```typescript
// Real-time validation as user types
const validateCompanyCode = async (code: string) => {
  const response = await fetch('/api/tenant-registration/validate-company-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ companyCode: code })
  });
  
  const result = await response.json();
  
  if (!result.isAvailable) {
    // Show error and suggestions
    setError(result.message);
    setSuggestions(result.suggestions);
  } else {
    // Code is available
    setSuccess(result.message);
  }
};
```

## Error Handling

The service handles errors gracefully:

1. **Database Errors**: Throws descriptive error messages
2. **Format Errors**: Returns validation response with details
3. **Network Issues**: Propagates errors to caller

Example error handling:

```typescript
try {
  const result = await service.validateCompanyCode({ companyCode: 'TEST' });
  // Handle result
} catch (error) {
  if (error.message.includes('Failed to validate company code uniqueness')) {
    // Database connection issue
    console.error('Database error:', error);
  }
}
```

## Testing

The service includes comprehensive unit tests covering:

- ✅ Valid and available codes
- ✅ Format validation (length, characters, start character)
- ✅ Reserved code detection
- ✅ Uniqueness checking
- ✅ Alternative generation
- ✅ Sanitization and normalization
- ✅ Edge cases (empty, whitespace, special characters)
- ✅ Batch validation
- ✅ Error handling

Run tests:
```bash
pnpm test -- company-code-validation.service.test.ts
```

## Performance Considerations

1. **Database Queries**: Uses indexed `companyCode` field for fast lookups
2. **Alternative Generation**: Limits to 5 alternatives to avoid excessive queries
3. **Batch Operations**: Processes multiple codes in parallel
4. **Caching**: Consider implementing caching for frequently checked codes

## Requirements Validation

This service validates the following requirements from the tenant-user-creation spec:

- **Requirement 2.9**: Company code uniqueness validation and alternative suggestions
- **Requirement 9.4**: Format validation and character restrictions

## Future Enhancements

Potential improvements:

1. **Caching**: Add Redis caching for frequently validated codes
2. **Smart Suggestions**: Use ML to suggest contextually relevant alternatives
3. **Bulk Import**: Optimize for large batch imports
4. **Analytics**: Track popular code patterns and conflicts
5. **Custom Rules**: Allow tenant-specific validation rules

## Related Services

- `ValidationService`: General-purpose validation for all form fields
- `QuotaManagementService`: Manages tenant quotas and limits
- `DatabaseConnectionService`: Tests database connectivity for self-hosted tenants

## Support

For issues or questions:
- Check the unit tests for usage examples
- Review the validation utility classes in `utils/validation.util.ts`
- Consult the tenant-user-creation design document
