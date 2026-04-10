const { createDecipheriv } = require('crypto');

const ENCRYPTED_PREFIX = 'enc:v1:';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function parseEncryptionKey(raw) {
  const input = String(raw || '').trim();

  let key;
  if (/^[0-9a-fA-F]{64}$/.test(input)) {
    key = Buffer.from(input, 'hex');
  } else {
    key = Buffer.from(input, 'base64');
  }

  if (key.length !== 32) {
    throw new Error('TENANT_DB_PASSWORD_ENCRYPTION_KEY must decode to exactly 32 bytes');
  }

  return key;
}

function getEncryptionKeyOrThrow() {
  const rawKey = process.env.TENANT_DB_PASSWORD_ENCRYPTION_KEY;
  if (!rawKey) {
    throw new Error('TENANT_DB_PASSWORD_ENCRYPTION_KEY is required to decrypt encrypted DB passwords');
  }
  return parseEncryptionKey(rawKey);
}

function isEncryptedTenantDbPassword(value) {
  return String(value || '').startsWith(ENCRYPTED_PREFIX);
}

function decryptTenantDbPassword(stored) {
  if (!isEncryptedTenantDbPassword(stored)) {
    return stored;
  }

  const key = getEncryptionKeyOrThrow();
  const encoded = String(stored).slice(ENCRYPTED_PREFIX.length);
  const payload = Buffer.from(encoded, 'base64url');

  if (payload.length <= IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error('Encrypted DB password payload is invalid');
  }

  const iv = payload.subarray(0, IV_LENGTH);
  const authTag = payload.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const ciphertext = payload.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

module.exports = {
  decryptTenantDbPassword,
};
