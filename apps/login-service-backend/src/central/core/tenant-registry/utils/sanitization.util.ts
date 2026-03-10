import sanitizeHtml from 'sanitize-html';

/**
 * Sanitization utility for input security
 * Uses sanitize-html library to remove all HTML tags and script content
 * 
 * Requirements: 9.3 - Input sanitization to prevent XSS attacks
 */

/**
 * Sanitize a string by removing all HTML tags and script content
 * 
 * @param input - The string to sanitize
 * @returns The sanitized string with all HTML and scripts removed
 * 
 * @example
 * sanitizeString('<script>alert("xss")</script>Hello') // Returns: 'Hello'
 * sanitizeString('<b>Bold</b> text') // Returns: 'Bold text'
 * sanitizeString('Normal text') // Returns: 'Normal text'
 */
export function sanitizeString(input: string | null | undefined): string {
  if (!input) {
    return '';
  }

  // Remove all HTML tags and script content
  // allowedTags: [] means no HTML tags are allowed
  // allowedAttributes: {} means no attributes are allowed
  const sanitized = sanitizeHtml(input, {
    allowedTags: [], // Remove all HTML tags
    allowedAttributes: {}, // Remove all attributes
    disallowedTagsMode: 'discard', // Discard the tags but keep the content
    // Remove script tags and their content entirely
    exclusiveFilter: (frame) => {
      return frame.tag === 'script' || frame.tag === 'style';
    }
  });

  return sanitized.trim();
}

/**
 * Sanitize all string fields in a DTO object
 * Recursively processes nested objects and arrays
 * 
 * @param dto - The DTO object to sanitize
 * @returns A new object with all string fields sanitized
 * 
 * @example
 * const dto = { name: '<script>alert("xss")</script>John', age: 30 };
 * sanitizeDto(dto) // Returns: { name: 'John', age: 30 }
 */
export function sanitizeDto<T extends Record<string, any>>(dto: T): T {
  if (!dto || typeof dto !== 'object') {
    return dto;
  }

  const sanitized: any = Array.isArray(dto) ? [] : {};

  for (const key in dto) {
    if (!dto.hasOwnProperty(key)) {
      continue;
    }

    const value = dto[key];

    if (typeof value === 'string') {
      // Sanitize string values
      sanitized[key] = sanitizeString(value);
    } else if (value && typeof value === 'object') {
      // Recursively sanitize nested objects and arrays
      sanitized[key] = sanitizeDto(value);
    } else {
      // Keep non-string, non-object values as-is
      sanitized[key] = value;
    }
  }

  return sanitized as T;
}

/**
 * Sanitize specific fields in a DTO object
 * Only sanitizes the specified fields, leaving others unchanged
 * 
 * @param dto - The DTO object to sanitize
 * @param fields - Array of field names to sanitize
 * @returns A new object with specified fields sanitized
 * 
 * @example
 * const dto = { name: '<b>John</b>', email: 'john@example.com', age: 30 };
 * sanitizeDtoFields(dto, ['name']) // Returns: { name: 'John', email: 'john@example.com', age: 30 }
 */
export function sanitizeDtoFields<T extends Record<string, any>>(
  dto: T,
  fields: (keyof T)[]
): T {
  if (!dto || typeof dto !== 'object') {
    return dto;
  }

  const sanitized = { ...dto };

  for (const field of fields) {
    const value = dto[field];
    if (typeof value === 'string') {
      sanitized[field] = sanitizeString(value) as any;
    }
  }

  return sanitized;
}
