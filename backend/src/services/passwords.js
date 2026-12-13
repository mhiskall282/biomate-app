// Password hashing and policy.
// Hashing: scrypt N=2^17, r=8, p=1 (OWASP Password Storage Cheat Sheet minimum), 16-byte salt.
// Policy: NIST SP 800-63B-4 for single-factor passwords: ≥15 characters (code points), ≤128,
// no composition rules, blocklist check, not the username; optional Have I Been Pwned k-anonymity check.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { WORDS } from './wordlist.js';

const scrypt = promisify(crypto.scrypt);
export const SCRYPT = { N: 2 ** 17, r: 8, p: 1, keyLen: 32, maxmem: 256 * 1024 * 1024 };
export const MIN_PASSWORD_LENGTH = 15;
export const MAX_PASSWORD_LENGTH = 128;

// The most common passwords and obvious school-context choices (lower-cased comparison).
const BLOCKLIST = new Set([
  'password', 'password1', 'password123', '123456789012345', '1234567890123456', 'qwertyuiopasdfg',
  'iloveyou', 'biomate', 'biomatebiomate', 'biologybiology', 'passwordpassword', 'aaaaaaaaaaaaaaa',
  'letmeinletmein1', 'welcomewelcome1', 'qwertyqwertyqwerty', 'abcdefghijklmno', '111111111111111',
  'changemechangeme', 'adminadminadmin', 'studentstudent1', 'teacherteacher1', 'schoolschool123',
]);

export async function hashPassword(password, params = SCRYPT) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, params.keyLen, { N: params.N, r: params.r, p: params.p, maxmem: params.maxmem });
  return `scrypt$${params.N}$${params.r}$${params.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const parts = String(stored).split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, N, r, p, saltB64, keyB64] = parts;
  const expected = Buffer.from(keyB64, 'base64');
  const key = await scrypt(String(password).normalize('NFKC'), Buffer.from(saltB64, 'base64'), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
    maxmem: SCRYPT.maxmem,
  });
  return crypto.timingSafeEqual(key, expected);
}

/** A precomputed hash used to keep sign-in timing the same when the username does not exist. */
let dummyHash;
/** Precompute the dummy hash at startup so the first unknown-user sign-in isn't slower than the rest. */
export async function warmDummyHash() {
  dummyHash ??= await hashPassword('not-a-real-password-for-timing-only');
}
export async function verifyAgainstDummy(password) {
  dummyHash ??= await hashPassword('not-a-real-password-for-timing-only');
  await verifyPassword(password, dummyHash);
  return false;
}

/** Returns a user-facing problem with the password, or null if acceptable (sync checks). */
export function passwordProblem(password, { username = '' } = {}) {
  if (typeof password !== 'string') return 'Password is required.';
  const length = [...password].length; // Unicode code points, per NIST
  if (length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters. Tip: three or four random words, like "mango river cloud".`;
  if (length > MAX_PASSWORD_LENGTH) return `Use at most ${MAX_PASSWORD_LENGTH} characters.`;
  const lower = password.toLowerCase();
  if (BLOCKLIST.has(lower) || /^(.)\1+$/.test(password)) return 'That password is too common. Choose something less predictable.';
  if (username && lower.includes(username.toLowerCase())) return "Your password can't contain your username.";
  return null;
}

/**
 * Have I Been Pwned "range" API (k-anonymity): only the first 5 hex characters of the SHA-1 are sent.
 * Fails open (returns false) on network problems so sign-up is never blocked by a third party.
 */
export async function isPwned(password, { fetchImpl = fetch, timeoutMs = 3000 } = {}) {
  const sha1 = crypto.createHash('sha1').update(password).digest('hex').toUpperCase();
  const prefix = sha1.slice(0, 5);
  const suffix = sha1.slice(5);
  try {
    const res = await fetchImpl(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { 'Add-Padding': 'true', 'User-Agent': 'biomate-server' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return false;
    const body = await res.text();
    return body.split('\n').some((line) => {
      const [hashSuffix, count] = line.trim().split(':');
      return hashSuffix === suffix && Number(count) > 0;
    });
  } catch {
    return false;
  }
}

/** A memorable temporary passphrase, e.g. "mango-river-cloud-lamp-42" (≈ 50+ bits). */
export function generatePassphrase(words = 4) {
  const picked = Array.from({ length: words }, () => WORDS[crypto.randomInt(WORDS.length)]);
  return `${picked.join('-')}-${crypto.randomInt(10, 100)}`;
}
