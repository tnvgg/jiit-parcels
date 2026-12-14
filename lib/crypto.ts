import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';

function getKey(): Buffer {
  const KEY_HEX = process.env.ENCRYPTION_KEY;
  if (!KEY_HEX) {
    throw new Error('ENCRYPTION_KEY is not set. It must be 64 hex characters (32 bytes).');
  }
  if (!/^[0-9a-fA-F]{64}$/.test(KEY_HEX)) {
    throw new Error('ENCRYPTION_KEY is invalid. It must be exactly 64 hex characters (32 bytes).');
  }
  return Buffer.from(KEY_HEX, 'hex');
}

export function encryptPhone(phone: string): string {
  const KEY = getKey();
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);

    let encrypted = cipher.update(phone, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();
    return iv.toString('hex') + authTag.toString('hex') + encrypted;
  } catch (error) {
    console.error("Encryption failed:", error);
    throw new Error('Encryption failed');
  }
}

export function decryptPhone(encryptedData: string): string | null {
  const KEY = getKey();
  try {
    const iv = Buffer.from(encryptedData.slice(0, 32), 'hex');
    const authTag = Buffer.from(encryptedData.slice(32, 64), 'hex');
    const encrypted = encryptedData.slice(64);

    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch {
    return null;
  }
}
