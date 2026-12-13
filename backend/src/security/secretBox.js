// Encrypts provider API keys at rest with AES-256-GCM (ADR-0011). The 32-byte key comes from
// SETTINGS_ENCRYPTION_KEY; the database alone (or a backup of it) is not enough to read a key.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const VERSION = 'v1';

/** Parses a 32-byte key given as base64, base64url or 64 hex characters. Returns null if invalid. */
export function parseKey(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const t = text.trim();
  const buf = /^[0-9a-f]{64}$/i.test(t) ? Buffer.from(t, 'hex') : Buffer.from(t, 'base64');
  return buf.length === 32 ? buf : null;
}

export function createSecretBox(key) {
  if (!Buffer.isBuffer(key) || key.length !== 32) throw new Error('Encryption key must be 32 bytes.');
  return {
    /** `context` (the provider name) is bound as additional data, so a ciphertext can't be moved to another provider. */
    encrypt(plaintext, context) {
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
      cipher.setAAD(Buffer.from(context));
      const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
      return [VERSION, iv.toString('base64'), cipher.getAuthTag().toString('base64'), ct.toString('base64')].join(':');
    },
    decrypt(payload, context) {
      const [version, iv, tag, ct] = String(payload).split(':');
      if (version !== VERSION || !iv || !tag || !ct) throw new Error('Unknown secret format.');
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
      decipher.setAAD(Buffer.from(context));
      decipher.setAuthTag(Buffer.from(tag, 'base64'));
      return Buffer.concat([decipher.update(Buffer.from(ct, 'base64')), decipher.final()]).toString('utf8');
    },
  };
}

/**
 * Decides where the encryption key comes from:
 * - SETTINGS_ENCRYPTION_KEY (required in production and with DATABASE_URL);
 * - otherwise, for the embedded database in development, a key file created next to the data
 *   (mode 600) so a single-machine install works out of the box;
 * - otherwise (in-memory database) a random key for this process only.
 * Returns { key: Buffer|null, source, warning? }.
 */
export function resolveEncryptionKey(config) {
  if (config.settingsEncryptionKeyText) {
    const key = parseKey(config.settingsEncryptionKeyText);
    if (!key) throw new Error('SETTINGS_ENCRYPTION_KEY must be 32 bytes, as base64 or 64 hex characters.');
    return { key, source: 'environment' };
  }
  if (config.production || config.databaseUrl) {
    return {
      key: null,
      source: 'none',
      warning: 'SETTINGS_ENCRYPTION_KEY is not set: API keys can only come from environment variables, not the admin dashboard.',
    };
  }
  if (!config.dataDir) return { key: crypto.randomBytes(32), source: 'ephemeral' };
  const file = path.join(config.dataDir, 'settings-encryption.key');
  if (fs.existsSync(file)) {
    const key = parseKey(fs.readFileSync(file, 'utf8'));
    if (!key) throw new Error(`${file} is not a valid 32-byte key.`);
    return { key, source: 'file' };
  }
  fs.mkdirSync(config.dataDir, { recursive: true });
  fs.writeFileSync(file, crypto.randomBytes(32).toString('base64'), { mode: 0o600, flag: 'wx' });
  return {
    key: parseKey(fs.readFileSync(file, 'utf8')),
    source: 'file',
    warning: `Created ${file} to encrypt API keys saved in the dashboard. Back it up separately from the database, or set SETTINGS_ENCRYPTION_KEY.`,
  };
}
