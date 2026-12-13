import crypto from 'crypto';
import { config } from '@/lib/config';

// Secrets in database.json live in a public R2 bucket, so sensitive values are
// encrypted at rest with AES-256-GCM. The key is derived from a server-only
// environment variable and never shipped to the browser.
const PREFIX = 'enc:v1:';

function encryptionKey(): Buffer | null {
  // In production the database key must be dedicated and stable. Falling back
  // to the session secret would make a later DB_ENCRYPTION_KEY rotation (or an
  // admin-secret rotation) silently orphan every encrypted value.
  const material = config.isProduction ? config.admin.dbSecret : (config.admin.dbSecret || config.admin.secret);
  if (!material) {
    if (config.isProduction) {
      throw new Error('DB_ENCRYPTION_KEY must be configured before the database is migrated');
    }
    return null;
  }
  return crypto.createHash('sha256').update(`kp-database:${material}`).digest();
}

export function isEncrypted(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

export function encryptSecret(value: unknown): unknown {
  if (typeof value !== 'string' || value.length === 0 || isEncrypted(value)) {
    return value;
  }

  const key = encryptionKey();
  if (!key) return value;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString('base64url')}.${tag.toString('base64url')}.${ciphertext.toString('base64url')}`;
}

export function decryptSecret(value: unknown): unknown {
  if (!isEncrypted(value)) return value;

  const key = encryptionKey();
  if (!key) throw new Error('Database encryption key is not configured');

  const parts = value.slice(PREFIX.length).split('.');
  if (parts.length !== 3) throw new Error('Malformed encrypted database value');

  const [ivPart, tagPart, dataPart] = parts;
  const iv = Buffer.from(ivPart, 'base64url');
  const tag = Buffer.from(tagPart, 'base64url');
  const data = Buffer.from(dataPart, 'base64url');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export function hasUsableEncryptionKey(): boolean {
  return Boolean(config.admin.dbSecret || config.admin.secret);
}
