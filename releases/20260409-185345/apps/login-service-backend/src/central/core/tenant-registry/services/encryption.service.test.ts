import { Test, TestingModule } from '@nestjs/testing';
import { EncryptionService } from './encryption.service';
import * as fc from 'fast-check';

describe('EncryptionService', () => {
  let service: EncryptionService;
  const originalEnv = process.env.ENCRYPTION_KEY;

  beforeEach(async () => {
    // Set a valid 256-bit encryption key (64 hex characters)
    process.env.ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

    const module: TestingModule = await Test.createTestingModule({
      providers: [EncryptionService],
    }).compile();

    service = module.get<EncryptionService>(EncryptionService);
  });

  afterEach(() => {
    // Restore original environment
    if (originalEnv) {
      process.env.ENCRYPTION_KEY = originalEnv;
    } else {
      delete process.env.ENCRYPTION_KEY;
    }
  });

  describe('**Feature: tenant-registration-submission, Property 13: Sensitive data encryption**', () => {
    /**
     * **Validates: Requirements 4.7, 4.8, 9.5**
     * 
     * Property 13: Sensitive data encryption
     * For any registration with database_hosting_type as "self-hosted" and 
     * database_connection_details provided, the password field should be 
     * encrypted in storage and not retrievable as plain text
     */
    it('should encrypt passwords and produce hex-encoded output in correct format', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate random passwords of varying lengths and character sets
          fc.string({ minLength: 1, maxLength: 100 }),
          async (plainPassword: string) => {
            // Encrypt the password
            const encrypted = service.encryptPassword(plainPassword);

            // Property 1: Encrypted output should be in the expected format (iv:authTag:encryptedData)
            const parts = encrypted.split(':');
            expect(parts).toHaveLength(3);

            // Property 2: Each part should be valid hex
            parts.forEach(part => {
              expect(part).toMatch(/^[0-9a-fA-F]+$/);
            });

            // Property 3: Encrypted output should be different from input (unless input is already hex-like)
            if (plainPassword.length > 10) {
              expect(encrypted).not.toBe(plainPassword);
            }

            // Property 4: Encrypted output should be deterministically decryptable
            const decrypted = service.decryptPassword(encrypted);
            expect(decrypted).toBe(plainPassword);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should produce different encrypted outputs for the same password (due to random IV)', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }),
          async (plainPassword: string) => {
            // Encrypt the same password twice
            const encrypted1 = service.encryptPassword(plainPassword);
            const encrypted2 = service.encryptPassword(plainPassword);

            // Property: Same password should produce different encrypted outputs
            // (because of random initialization vector)
            expect(encrypted1).not.toBe(encrypted2);

            // But both should decrypt to the same plain text
            expect(service.decryptPassword(encrypted1)).toBe(plainPassword);
            expect(service.decryptPassword(encrypted2)).toBe(plainPassword);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle special characters and unicode in passwords', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }),
          async (plainPassword: string) => {
            // Encrypt password with special characters
            const encrypted = service.encryptPassword(plainPassword);

            // Property: Should successfully encrypt and decrypt any unicode string
            const decrypted = service.decryptPassword(encrypted);
            expect(decrypted).toBe(plainPassword);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain encryption integrity - tampering should cause decryption failure', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }),
          fc.integer({ min: 0, max: 2 }), // Which part to tamper with
          async (plainPassword: string, partIndex: number) => {
            const encrypted = service.encryptPassword(plainPassword);
            const parts = encrypted.split(':');

            // Tamper with one part by changing a character
            if (parts[partIndex].length > 0) {
              const tampered = parts[partIndex].split('');
              const charIndex = Math.floor(Math.random() * tampered.length);
              // Change a hex character to a different hex character
              tampered[charIndex] = tampered[charIndex] === '0' ? '1' : '0';
              parts[partIndex] = tampered.join('');

              const tamperedEncrypted = parts.join(':');

              // Property: Tampering should cause decryption to fail
              expect(() => service.decryptPassword(tamperedEncrypted)).toThrow();
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Unit tests for edge cases', () => {
    it('should throw error when encrypting empty password', () => {
      expect(() => service.encryptPassword('')).toThrow('Password cannot be empty');
    });

    it('should throw error when decrypting empty string', () => {
      expect(() => service.decryptPassword('')).toThrow('Encrypted password cannot be empty');
    });

    it('should throw error when ENCRYPTION_KEY is not set', () => {
      delete process.env.ENCRYPTION_KEY;

      expect(() => service.encryptPassword('test')).toThrow('ENCRYPTION_KEY environment variable is not set');
    });

    it('should throw error when ENCRYPTION_KEY is invalid format', () => {
      process.env.ENCRYPTION_KEY = 'invalid-key';

      expect(() => service.encryptPassword('test')).toThrow('ENCRYPTION_KEY must be a 64-character hexadecimal string');
    });

    it('should throw error when decrypting invalid format (not 3 parts)', () => {
      expect(() => service.decryptPassword('invalid:format')).toThrow('Invalid encrypted password format');
    });

    it('should throw error when decrypting non-hex characters', () => {
      expect(() => service.decryptPassword('zzz:yyy:xxx')).toThrow('Invalid encrypted password format: non-hex characters detected');
    });

    it('should successfully encrypt and decrypt a typical database password', () => {
      const password = 'MySecureDbP@ssw0rd!';
      const encrypted = service.encryptPassword(password);
      const decrypted = service.decryptPassword(encrypted);

      expect(decrypted).toBe(password);
      expect(encrypted).not.toContain(password);
    });

    it('should handle passwords with newlines and special characters', () => {
      const password = 'Pass\nword\twith\rspecial\x00chars';
      const encrypted = service.encryptPassword(password);
      const decrypted = service.decryptPassword(encrypted);

      expect(decrypted).toBe(password);
    });
  });
});
