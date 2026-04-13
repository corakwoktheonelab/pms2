import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';

/**
 * Password generation and validation service
 * Provides secure password generation with configurable complexity rules
 */
@Injectable()
export class PasswordService {
  private readonly uppercaseChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  private readonly lowercaseChars = 'abcdefghijklmnopqrstuvwxyz';
  private readonly numberChars = '0123456789';
  private readonly specialChars = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  private readonly ambiguousChars = '0O1lI|`'; // Characters to avoid for readability

  async hash(password: string): Promise<string> {
    const saltRounds = 10;
    return bcrypt.hash(password, saltRounds);
  }

  async compare(plain: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plain, hashed);
  }      
  /**
   * Generate a secure password with specified complexity requirements
   */
  generateSecurePassword(options: PasswordGenerationOptions = {}): GeneratedPassword {
    const {
      length = 12,
      includeUppercase = true,
      includeLowercase = true,
      includeNumbers = true,
      includeSpecialChars = true,
      excludeAmbiguous = true,
      userRole = 'tenant_user'
    } = options;

         

    // Adjust requirements based on user role
    const requirements = this.getPasswordRequirements(userRole);
    const finalLength = Math.max(length, requirements.minLength);

    let charset = '';
    let requiredChars = '';

    // Build character set and ensure required characters
    if (includeUppercase) {
      const upperChars = excludeAmbiguous 
        ? this.uppercaseChars.replace(/[O]/g, '') 
        : this.uppercaseChars;
      charset += upperChars;
      requiredChars += this.getRandomChar(upperChars);
    }

    if (includeLowercase) {
      const lowerChars = excludeAmbiguous 
        ? this.lowercaseChars.replace(/[l]/g, '') 
        : this.lowercaseChars;
      charset += lowerChars;
      requiredChars += this.getRandomChar(lowerChars);
    }

    if (includeNumbers) {
      const numChars = excludeAmbiguous 
        ? this.numberChars.replace(/[01]/g, '') 
        : this.numberChars;
      charset += numChars;
      requiredChars += this.getRandomChar(numChars);
    }

    if (includeSpecialChars) {
      const specChars = excludeAmbiguous 
        ? this.specialChars.replace(/[|`]/g, '') 
        : this.specialChars;
      charset += specChars;
      requiredChars += this.getRandomChar(specChars);
    }

    // Generate remaining characters
    const remainingLength = finalLength - requiredChars.length;
    let password = requiredChars;

    for (let i = 0; i < remainingLength; i++) {
      password += this.getRandomChar(charset);
    }

    // Shuffle the password to avoid predictable patterns
    password = this.shuffleString(password);

    // Validate the generated password
    const validation = this.validatePasswordStrength(password, userRole);

    return {
      password,
      strength: validation.score,
      isValid: validation.isValid,
      requirements: validation.requirements,
      failedRequirements: validation.failedRequirements,
      metadata: {
        length: password.length,
        hasUppercase: /[A-Z]/.test(password),
        hasLowercase: /[a-z]/.test(password),
        hasNumbers: /\d/.test(password),
        hasSpecialChars: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
        userRole,
        generatedAt: new Date()
      }
    };
  }

  /**
   * Generate multiple password options for user selection
   */
  generatePasswordOptions(count: number = 3, userRole: 'central_admin' | 'tenant_admin' | 'tenant_user' = 'tenant_user'): GeneratedPassword[] {
    const options: GeneratedPassword[] = [];
    const requirements = this.getPasswordRequirements(userRole);

    // Generate different password styles
    const configurations = [
      // Standard secure password
      {
        length: requirements.minLength,
        includeUppercase: true,
        includeLowercase: true,
        includeNumbers: true,
        includeSpecialChars: true,
        excludeAmbiguous: true,
        userRole
      },
      // Longer password with more entropy
      {
        length: requirements.minLength + 4,
        includeUppercase: true,
        includeLowercase: true,
        includeNumbers: true,
        includeSpecialChars: true,
        excludeAmbiguous: true,
        userRole
      },
      // High security password for admin roles
      {
        length: Math.max(requirements.minLength + 2, 14),
        includeUppercase: true,
        includeLowercase: true,
        includeNumbers: true,
        includeSpecialChars: true,
        excludeAmbiguous: false, // Include all characters for maximum entropy
        userRole
      }
    ];

    for (let i = 0; i < Math.min(count, configurations.length); i++) {
      const password = this.generateSecurePassword(configurations[i]);
      options.push(password);
    }

    // If more options requested, generate additional variations
    while (options.length < count) {
      const baseConfig = configurations[0];
      const variation = {
        ...baseConfig,
        length: baseConfig.length + (options.length % 3), // Vary length slightly
      };
      const password = this.generateSecurePassword(variation);
      options.push(password);
    }

    return options;
  }

  /**
   * Validate password strength with role-specific requirements
   */
  validatePasswordStrength(password: string, userRole: 'central_admin' | 'tenant_admin' | 'tenant_user' = 'tenant_user'): PasswordValidation {
    const requirements = this.getPasswordRequirements(userRole);
    const config = this.getPasswordComplexityConfig(userRole);
    
    const checks = [
      `At least ${requirements.minLength} characters long`,
      'Contains at least one uppercase letter',
      'Contains at least one lowercase letter', 
      'Contains at least one number',
      'Contains at least one special character',
      'Does not contain common passwords',
      'Does not contain repeated patterns',
      `Has sufficient entropy (${config.complexityRules.minEntropy}+ bits)`
    ];

    const failedRequirements: string[] = [];
    let score = 0;

    // Length check
    if (password.length >= requirements.minLength) {
      score += 20;
    } else {
      failedRequirements.push(`At least ${requirements.minLength} characters long`);
    }

    // Handle empty password case
    if (password.length === 0) {
      return {
        isValid: false,
        score: 0,
        entropy: 0,
        requirements: checks,
        failedRequirements: checks, // All requirements fail for empty password
        message: `Empty password does not meet ${userRole} security requirements`,
        userRole,
        complexityConfig: config
      };
    }

    // Character type checks
    if (/[A-Z]/.test(password)) {
      score += 15;
    } else {
      failedRequirements.push(checks[1]);
    }

    if (/[a-z]/.test(password)) {
      score += 15;
    } else {
      failedRequirements.push(checks[2]);
    }

    if (/\d/.test(password)) {
      score += 15;
    } else {
      failedRequirements.push(checks[3]);
    }

    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      score += 15;
    } else {
      failedRequirements.push(checks[4]);
    }

    // Common password check
    if (!this.isCommonPassword(password)) {
      score += 10;
    } else {
      failedRequirements.push(checks[5]);
    }

    // Pattern repetition check
    if (!this.hasRepeatedPatterns(password)) {
      score += 10;
    } else {
      failedRequirements.push(checks[6]);
    }

    // Entropy check
    const entropy = this.calculatePasswordEntropy(password);
    if (entropy >= config.complexityRules.minEntropy) {
      score += 10;
    } else {
      failedRequirements.push(checks[7]);
    }

    // Bonus points for additional complexity
    if (password.length >= 12) score += 5;
    if (password.length >= 16) score += 5;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]{2,}/.test(password)) score += 5;
    
    // Character diversity bonus
    const charTypes = [
      /[A-Z]/.test(password),
      /[a-z]/.test(password),
      /\d/.test(password),
      /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
    ].filter(Boolean).length;
    
    if (charTypes >= config.complexityRules.minCharacterTypes) {
      score += 5;
    }

    // Role-specific scoring adjustments
    const minScore = requirements.minScore;
    const isValid = failedRequirements.length === 0 && score >= minScore;

    return {
      isValid,
      score: Math.min(score, 100),
      entropy,
      requirements: checks,
      failedRequirements,
      message: isValid 
        ? `Password meets all ${userRole} security requirements (score: ${score}/100, entropy: ${entropy.toFixed(1)} bits)` 
        : `Password does not meet ${userRole} security requirements (score: ${score}/${minScore}, entropy: ${entropy.toFixed(1)} bits)`,
      userRole,
      complexityConfig: config
    };
  }

  /**
   * Generate a memorable password using word combinations
   */
  generateMemorablePassword(userRole: 'central_admin' | 'tenant_admin' | 'tenant_user' = 'tenant_user'): GeneratedPassword {
    const adjectives = [
      'Swift', 'Bright', 'Clever', 'Strong', 'Quick', 'Smart', 'Bold', 'Calm',
      'Clear', 'Deep', 'Fast', 'Fresh', 'Great', 'High', 'Kind', 'Light',
      'Pure', 'Rich', 'Safe', 'True', 'Warm', 'Wide', 'Wild', 'Wise'
    ];

    const nouns = [
      'Tiger', 'Eagle', 'River', 'Mountain', 'Ocean', 'Forest', 'Storm', 'Thunder',
      'Lightning', 'Phoenix', 'Dragon', 'Wolf', 'Bear', 'Lion', 'Falcon', 'Shark',
      'Comet', 'Star', 'Moon', 'Sun', 'Fire', 'Ice', 'Wind', 'Earth'
    ];

    const requirements = this.getPasswordRequirements(userRole);
    
    // Generate base memorable password
    const adjective = adjectives[crypto.randomInt(adjectives.length)];
    const noun = nouns[crypto.randomInt(nouns.length)];
    const number = crypto.randomInt(10, 99);
    const specialChar = this.getRandomChar('!@#$%^&*');
    
    let password = `${adjective}${noun}${number}${specialChar}`;

    // Ensure minimum length requirements
    while (password.length < requirements.minLength) {
      const extraNumber = crypto.randomInt(0, 9);
      password += extraNumber;
    }

    const validation = this.validatePasswordStrength(password, userRole);

    return {
      password,
      strength: validation.score,
      isValid: validation.isValid,
      requirements: validation.requirements,
      failedRequirements: validation.failedRequirements,
      metadata: {
        length: password.length,
        hasUppercase: /[A-Z]/.test(password),
        hasLowercase: /[a-z]/.test(password),
        hasNumbers: /\d/.test(password),
        hasSpecialChars: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
        userRole,
        type: 'memorable',
        generatedAt: new Date()
      }
    };
  }

  /**
   * Get password complexity configuration for user role
   */
  getPasswordComplexityConfig(userRole: 'central_admin' | 'tenant_admin' | 'tenant_user' = 'tenant_user'): PasswordComplexityConfig {
    const requirements = this.getPasswordRequirements(userRole);
    
    return {
      minLength: requirements.minLength,
      maxLength: 128, // Reasonable maximum
      minScore: requirements.minScore,
      requireUppercase: requirements.requireUppercase,
      requireLowercase: requirements.requireLowercase,
      requireNumbers: requirements.requireNumbers,
      requireSpecialChars: requirements.requireSpecialChars,
      maxAge: requirements.maxAge,
      allowedSpecialChars: this.specialChars,
      forbiddenPatterns: [
        'repeated_chars', // aaa, 111, etc.
        'sequential_chars', // abc, 123, qwe, etc.
        'keyboard_patterns', // qwerty, asdf, etc.
        'common_passwords', // dictionary check
        'personal_info' // names, dates, etc.
      ],
      complexityRules: {
        // Entropy requirements
        minEntropy: userRole === 'central_admin' ? 60 : userRole === 'tenant_admin' ? 50 : 40,
        
        // Character diversity requirements
        minCharacterTypes: userRole === 'central_admin' ? 4 : 3,
        maxRepeatedChars: 2,
        maxSequentialChars: 2,
        
        // Dictionary checks
        checkCommonPasswords: true,
        checkDictionaryWords: true,
        checkPersonalInfo: true,
        
        // Pattern restrictions
        allowKeyboardPatterns: false,
        allowReversedPasswords: false,
        allowSimpleSubstitutions: false
      }
    };
  }

  /**
   * Calculate password entropy
   */
  calculatePasswordEntropy(password: string): number {
    if (!password || password.length === 0) return 0;
    
    let charsetSize = 0;
    
    // Count character set size
    if (/[a-z]/.test(password)) charsetSize += 26;
    if (/[A-Z]/.test(password)) charsetSize += 26;
    if (/[0-9]/.test(password)) charsetSize += 10;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) charsetSize += 32;
    
    // Calculate entropy: log2(charsetSize^length)
    return Math.log2(Math.pow(charsetSize, password.length));
  }

  /**
   * Get password requirements based on user role
   */
  private getPasswordRequirements(userRole: string): PasswordRequirements {
    switch (userRole) {
      case 'central_admin':
        return {
          minLength: 12,
          minScore: 85,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSpecialChars: true,
          maxAge: 90 // days
        };
      case 'tenant_admin':
        return {
          minLength: 10,
          minScore: 75,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSpecialChars: true,
          maxAge: 120 // days
        };
      default: // tenant_user
        return {
          minLength: 8,
          minScore: 70,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSpecialChars: true,
          maxAge: 180 // days
        };
    }
  }

  /**
   * Get a cryptographically secure random character from charset
   */
  private getRandomChar(charset: string): string {
    const randomIndex = crypto.randomInt(charset.length);
    return charset[randomIndex];
  }

  /**
   * Shuffle string characters using Fisher-Yates algorithm
   */
  private shuffleString(str: string): string {
    const arr = str.split('');
    for (let i = arr.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.join('');
  }

  /**
   * Check if password is in common password list
   * Enhanced with comprehensive dictionary of commonly used passwords
   */
  private isCommonPassword(password: string): boolean {
    const commonPasswords = [
      // Most common passwords
      'password', '123456', '123456789', 'qwerty', 'abc123', 'password123',
      'admin', 'letmein', 'welcome', 'monkey', '1234567890', 'iloveyou',
      'princess', 'rockyou', '1234567', '12345678', 'nicole', 'daniel',
      'babygirl', 'lovely', 'jessica', 'michael', 'ashley', 'football',
      'superman', 'hello', 'charlie', 'aa123456', 'donald', 'password1',
      
      // Variations with numbers and symbols
      'password1', 'password12', 'password123', 'password1234',
      'qwerty123', 'qwerty12', 'qwerty1', 'password', 'admin12',
      'welcome123', 'welcome12', 'welcome1', 'letmein123', 'letmein12',
      'abc12345', 'abc1234', 'abc123456', '123abc', '123abcd',
      
      // Common patterns
      '111111', '000000', '123123', '456456', '789789',
      'aaaaaa', 'qqqqqq', 'zzzzzz', 'asdfgh', 'zxcvbn',
      'qazwsx', 'qwertyui', 'asdfghjk', 'zxcvbnm',
      
      // Dictionary words commonly used as passwords
      'computer', 'internet', 'service', 'server', 'network',
      'system', 'user', 'guest', 'test', 'demo', 'sample',
      'default', 'public', 'private', 'secure', 'login',
      'access', 'account', 'master', 'root', 'administrator',
      
      // Names and common words
      'john', 'mary', 'david', 'sarah', 'james', 'jennifer',
      'robert', 'linda', 'william', 'elizabeth', 'richard',
      'patricia', 'charles', 'barbara', 'thomas', 'susan',
      'christopher', 'karen', 'anthony', 'nancy', 'mark',
      
      // Keyboard patterns
      'qwerty', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm',
      'qwertz', 'azerty', '1qaz2wsx', '1q2w3e4r',
      '1qaz2wsx3edc', 'qwe123', 'asd123', 'zxc123',
      
      // Years and dates
      '2023', '2022', '2021', '2020', '2019', '2018',
      '1990', '1991', '1992', '1993', '1994', '1995',
      '1996', '1997', '1998', '1999', '2000', '2001',
      
      // Sports and teams
      'football', 'baseball', 'basketball', 'soccer',
      'tennis', 'golf', 'hockey', 'swimming',
      
      // Technology terms
      'windows', 'linux', 'apple', 'google', 'microsoft',
      'facebook', 'twitter', 'instagram', 'youtube',
      'amazon', 'netflix', 'spotify',
      
      // Case variations of common passwords
      'Password', 'PASSWORD', 'Admin', 'ADMIN',
      'Welcome', 'WELCOME', 'Qwerty', 'QWERTY',
      'Password1', 'PASSWORD1', 'password', 'password',
      'Welcome1', 'WELCOME1', 'Welcome123', 'WELCOME123',
      
      // Common substitutions (l33t speak)
      'p@ssword', 'p@ssw0rd', 'passw0rd', 'adm1n',
      'w3lcome', 'qu3rty', '4dmin', 'l3tm31n',
      
      // Company/organization defaults
      'company', 'organization', 'business', 'enterprise',
      'corporate', 'office', 'department', 'team',
      'project', 'client', 'customer', 'vendor',
      
      // Seasonal and holiday
      'spring', 'summer', 'autumn', 'winter',
      'christmas', 'holiday', 'vacation', 'birthday',
      
      // Simple patterns
      'abcdef', 'fedcba', '123321', '654321',
      'abcabc', '123123', 'ababab', '121212'
    ];

    const lowerPassword = password.toLowerCase();
    
    // Check exact matches (case-insensitive and case-sensitive)
    if (commonPasswords.includes(lowerPassword) || commonPasswords.includes(password)) {
      return true;
    }
    
    // Check if password contains common password as substring
    for (const commonPwd of commonPasswords) {
      if (lowerPassword.includes(commonPwd.toLowerCase()) && commonPwd.length >= 6) {
        // Only flag if the common password makes up a significant portion (>50%) of the password
        if (commonPwd.length / password.length > 0.5) {
          return true;
        }
      }
    }
    
    // Check for simple transformations of common passwords
    return this.isSimpleTransformation(password, commonPasswords);
  }

  /**
   * Check if password is a simple transformation of a common password
   */
  private isSimpleTransformation(password: string, commonPasswords: string[]): boolean {
    const lowerPassword = password.toLowerCase();
    
    for (const commonPwd of commonPasswords) {
      const lowerCommon = commonPwd.toLowerCase();
      
      // Skip very short passwords to avoid false positives
      if (lowerCommon.length < 4) continue;
      
      // Check if it's just the common password with numbers/symbols appended/prepended
      if (lowerPassword.startsWith(lowerCommon) || lowerPassword.endsWith(lowerCommon)) {
        const remaining = lowerPassword.replace(lowerCommon, '');
        // If remaining part is just numbers or simple symbols, it's a simple transformation
        if (remaining.length <= 4 && /^[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]*$/.test(remaining)) {
          return true;
        }
      }
      
      // Check for character substitutions (basic l33t speak)
      const substituted = lowerCommon
        .replace(/a/g, '@')
        .replace(/e/g, '3')
        .replace(/i/g, '1')
        .replace(/o/g, '0')
        .replace(/s/g, '$')
        .replace(/t/g, '7');
        
      if (lowerPassword === substituted) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Check for repeated patterns in password
   */
  private hasRepeatedPatterns(password: string): boolean {
    // Check for repeated characters (3 or more in a row)
    if (/(.)\1{2,}/.test(password)) {
      return true;
    }

    // Check for sequential patterns
    const sequences = [
      'abcdefghijklmnopqrstuvwxyz',
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      '0123456789',
      'qwertyuiop',
      'asdfghjkl',
      'zxcvbnm',
      'qwertyuiopasdfghjklzxcvbnm', // Full keyboard layout
      '!@#$%^&*()_+-=[]{}|;:,.<>?' // Special character sequences
    ];

    for (const sequence of sequences) {
      for (let i = 0; i <= sequence.length - 4; i++) { // Changed from 3 to 4 to be less strict
        const pattern = sequence.substring(i, i + 4);
        const reversePattern = pattern.split('').reverse().join('');
        
        if (password.toLowerCase().includes(pattern) || 
            password.toLowerCase().includes(reversePattern)) {
          return true;
        }
      }
    }

    // Check for repeated substrings (like "abcabc")
    for (let len = 2; len <= Math.floor(password.length / 2); len++) {
      for (let i = 0; i <= password.length - len * 2; i++) {
        const substring = password.substring(i, i + len);
        const nextSubstring = password.substring(i + len, i + len * 2);
        if (substring === nextSubstring) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Generate password suggestions based on failed requirements
   */
  generatePasswordSuggestions(failedRequirements: string[], userRole: 'central_admin' | 'tenant_admin' | 'tenant_user' = 'tenant_user'): string[] {
    const suggestions: string[] = [];
    const config = this.getPasswordComplexityConfig(userRole);
    
    if (failedRequirements.some(req => req.includes('characters long'))) {
      suggestions.push(`Use at least ${config.minLength} characters for ${userRole} accounts`);
    }
    
    if (failedRequirements.some(req => req.includes('uppercase'))) {
      suggestions.push('Include at least one uppercase letter (A-Z)');
    }
    
    if (failedRequirements.some(req => req.includes('lowercase'))) {
      suggestions.push('Include at least one lowercase letter (a-z)');
    }
    
    if (failedRequirements.some(req => req.includes('number'))) {
      suggestions.push('Include at least one number (0-9)');
    }
    
    if (failedRequirements.some(req => req.includes('special character'))) {
      suggestions.push(`Include at least one special character: ${config.allowedSpecialChars}`);
    }
    
    if (failedRequirements.some(req => req.includes('common passwords'))) {
      suggestions.push('Avoid common passwords, dictionary words, and predictable patterns');
      suggestions.push('Consider using a passphrase with multiple unrelated words');
    }
    
    if (failedRequirements.some(req => req.includes('repeated patterns'))) {
      suggestions.push('Avoid repeated characters (aaa), sequential patterns (abc, 123), and keyboard patterns (qwerty)');
    }
    
    if (failedRequirements.some(req => req.includes('entropy'))) {
      suggestions.push('Increase password complexity by using a mix of character types and avoiding predictable patterns');
      suggestions.push('Consider using a longer password or more diverse character combinations');
    }
    
    // General suggestions
    suggestions.push('Consider using a password manager to generate and store secure passwords');
    suggestions.push(`For ${userRole} accounts, consider using passphrases with 4-6 random words separated by special characters`);
    
    return suggestions;
  }

  /**
   * Check if password contains dictionary words
   */
  private containsDictionaryWords(password: string): boolean {
    const commonWords = [
      // Common English words
      'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had',
      'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his',
      'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy',
      'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use',
      
      // Technology terms
      'computer', 'internet', 'email', 'website', 'server', 'network',
      'database', 'software', 'hardware', 'system', 'program', 'application',
      'security', 'password', 'username', 'login', 'access', 'account',
      
      // Common names
      'john', 'mary', 'david', 'sarah', 'james', 'jennifer', 'robert',
      'linda', 'william', 'elizabeth', 'richard', 'patricia', 'charles',
      'barbara', 'thomas', 'susan', 'christopher', 'karen', 'anthony',
      
      // Months and days
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december',
      'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
      
      // Colors
      'red', 'blue', 'green', 'yellow', 'black', 'white', 'orange',
      'purple', 'pink', 'brown', 'gray', 'grey',
      
      // Animals
      'cat', 'dog', 'bird', 'fish', 'horse', 'cow', 'pig', 'sheep',
      'lion', 'tiger', 'bear', 'wolf', 'fox', 'rabbit', 'mouse'
    ];

    const lowerPassword = password.toLowerCase();
    
    // Check for dictionary words as substrings (minimum 4 characters)
    for (const word of commonWords) {
      if (word.length >= 4 && lowerPassword.includes(word)) {
        return true;
      }
    }
    
    return false;
  }
}

/**
 * Password generation options interface
 */
export interface PasswordGenerationOptions {
  length?: number;
  includeUppercase?: boolean;
  includeLowercase?: boolean;
  includeNumbers?: boolean;
  includeSpecialChars?: boolean;
  excludeAmbiguous?: boolean;
  userRole?: 'central_admin' | 'tenant_admin' | 'tenant_user';
}

/**
 * Generated password interface
 */
export interface GeneratedPassword {
  password: string;
  strength: number;
  isValid: boolean;
  requirements: string[];
  failedRequirements: string[];
  metadata: {
    length: number;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumbers: boolean;
    hasSpecialChars: boolean;
    userRole: string;
    type?: string;
    generatedAt: Date;
  };
}

/**
 * Password validation interface
 */
export interface PasswordValidation {
  isValid: boolean;
  score: number;
  entropy?: number;
  requirements: string[];
  failedRequirements: string[];
  message: string;
  userRole: string;
  complexityConfig?: PasswordComplexityConfig;
}

/**
 * Password requirements interface
 */
interface PasswordRequirements {
  minLength: number;
  minScore: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  maxAge: number; // days
}

/**
 * Password complexity configuration interface
 */
export interface PasswordComplexityConfig {
  minLength: number;
  maxLength: number;
  minScore: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  maxAge: number;
  allowedSpecialChars: string;
  forbiddenPatterns: string[];
  complexityRules: {
    minEntropy: number;
    minCharacterTypes: number;
    maxRepeatedChars: number;
    maxSequentialChars: number;
    checkCommonPasswords: boolean;
    checkDictionaryWords: boolean;
    checkPersonalInfo: boolean;
    allowKeyboardPatterns: boolean;
    allowReversedPasswords: boolean;
    allowSimpleSubstitutions: boolean;
  };
}