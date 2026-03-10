import { Injectable, Logger } from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

/**
 * Encryption service for sensitive data
 * Provides AES-256-GCM encryption/decryption for passwords and connection strings
 */
@Injectable()
export class EncryptionService {
  private readonly logger = new Logger(EncryptionService.name);
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyLength = 32; // 256 bits / 8 = 32 bytes
  private readonly ivLength = 16; // 128 bits / 8 = 16 bytes
  private readonly authTagLength = 16; // 128 bits / 8 = 16 bytes

  /**
   * Get encryption key from environment variable
   * @throws Error if ENCRYPTION_KEY is not set or invalid
   */
  private getEncryptionKey(): Buffer {
    const keyHex = process.env.ENCRYPTION_KEY;
    
    if (!keyHex) {
      throw new Error('ENCRYPTION_KEY environment variable is not set');
    }

    // Validate key format (should be 64 hex characters for 256-bit key)
    if (!/^[0-9a-fA-F]{64}$/.test(keyHex)) {
      throw new Error('ENCRYPTION_KEY must be a 64-character hexadecimal string (256 bits)');
    }

    return Buffer.from(keyHex, 'hex');
  }

  /**
   * Encrypt a password using AES-256-GCM
   * @param password - Plain text password to encrypt
   * @returns Encrypted password in format: iv:authTag:encryptedData (all hex-encoded)
   * @throws Error if encryption fails
   */
  encryptPassword(password: string): string {
    if (!password) {
      throw new Error('Password cannot be empty');
    }

    try {
      const key = this.getEncryptionKey();
      const iv = randomBytes(this.ivLength);
      const cipher = createCipheriv(this.algorithm, key, iv);

      let encrypted = cipher.update(password, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const authTag = cipher.getAuthTag();

      // Return format: iv:authTag:encryptedData
      return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
    } catch (error) {
      this.logger.error('Failed to encrypt password', error.stack);
      throw error; // Re-throw the original error to preserve the message
    }
  }

  /**
   * Decrypt a password using AES-256-GCM
   * @param encryptedPassword - Encrypted password in format: iv:authTag:encryptedData
   * @returns Decrypted plain text password
   * @throws Error if decryption fails or format is invalid
   */
  decryptPassword(encryptedPassword: string): string {
    if (!encryptedPassword) {
      throw new Error('Encrypted password cannot be empty');
    }

    // Parse the encrypted password format: iv:authTag:encryptedData
    const parts = encryptedPassword.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted password format');
    }

    const [ivHex, authTagHex, encryptedHex] = parts;

    // Validate hex strings
    if (!/^[0-9a-fA-F]+$/.test(ivHex) || 
        !/^[0-9a-fA-F]+$/.test(authTagHex) || 
        !/^[0-9a-fA-F]+$/.test(encryptedHex)) {
      throw new Error('Invalid encrypted password format: non-hex characters detected');
    }

    try {
      const key = this.getEncryptionKey();
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      const encrypted = Buffer.from(encryptedHex, 'hex');

      // Validate buffer lengths
      if (iv.length !== this.ivLength) {
        throw new Error(`Invalid IV length: expected ${this.ivLength}, got ${iv.length}`);
      }
      if (authTag.length !== this.authTagLength) {
        throw new Error(`Invalid auth tag length: expected ${this.authTagLength}, got ${authTag.length}`);
      }

      const decipher = createDecipheriv(this.algorithm, key, iv);
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encrypted);
      decrypted = Buffer.concat([decrypted, decipher.final()]);

      return decrypted.toString('utf8');
    } catch (error) {
      this.logger.error('Failed to decrypt password', error.stack);
      // If it's already our custom error, re-throw it
      if (error.message.includes('Invalid')) {
        throw error;
      }
      // For crypto errors (wrong key, tampered data), throw generic message
      throw new Error('Decryption failed');
    }
  }
}
