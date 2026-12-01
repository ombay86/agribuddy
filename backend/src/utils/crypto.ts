import crypto from 'crypto';

const ENC_PREFIX = 'enc:v1:';
const SCRYPT_PREFIX = 'scrypt$';
const SENSITIVE_USER_FIELDS = ['phone_number', 'whatsapp_number', 'address', 'gemini_api_key'] as const;

let cachedKey: Buffer | null = null;
let keyWarningShown = false;

function getEncryptionKey(): Buffer {
  if (cachedKey) return cachedKey;
  const rawSecret = (process.env.DATA_ENCRYPTION_KEY || '').trim();
  if (!rawSecret && !keyWarningShown) {
    keyWarningShown = true;
    console.warn(
      '[Security] DATA_ENCRYPTION_KEY belum diatur di environment. Menggunakan fallback key lokal untuk enkripsi AES-256-GCM.'
    );
  }
  const secretSource = rawSecret || process.env.ADMIN_PASSCODE || 'agribuddy-pdp-default-dev-key-2026';
  cachedKey = crypto.createHash('sha256').update(secretSource, 'utf8').digest();
  return cachedKey;
}

export function isHashedPin(value?: string | null): boolean {
  return typeof value === 'string' && value.startsWith(SCRYPT_PREFIX);
}

/**
 * Hash satu arah untuk PIN/password menggunakan scrypt + random 16-byte salt (standar OWASP).
 */
export function hashPin(plainPin: string): string {
  const clean = String(plainPin || '').trim();
  if (!clean) return '';
  if (isHashedPin(clean)) return clean;

  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(clean, salt, 32).toString('hex');
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

/**
 * Verifikasi PIN dengan constant-time comparison (timingSafeEqual).
 * Mendukung migrasi transparan dari PIN plaintext lama.
 */
export function verifyPin(plainPin: string, storedPin?: string | null): boolean {
  if (!storedPin) return true;
  const input = String(plainPin || '').trim();
  const stored = String(storedPin).trim();
  if (!input) return false;

  if (isHashedPin(stored)) {
    const parts = stored.split('$');
    if (parts.length !== 3) return false;
    const [, salt, hashHex] = parts;
    try {
      const derived = crypto.scryptSync(input, salt, 32);
      const expected = Buffer.from(hashHex, 'hex');
      if (derived.length !== expected.length) return false;
      return crypto.timingSafeEqual(derived, expected);
    } catch {
      return false;
    }
  }

  // Fallback kompatibilitas mundur untuk PIN plaintext lama sebelum dimigrasi
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(stored, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isEncryptedField(value?: unknown): boolean {
  return typeof value === 'string' && value.startsWith(ENC_PREFIX);
}

/**
 * Enkripsi simetris field sensitif menggunakan AES-256-GCM (authenticated encryption).
 */
export function encryptField(plainText?: string | null): string {
  if (plainText === undefined || plainText === null) return '';
  const str = String(plainText);
  if (!str.trim()) return '';
  if (isEncryptedField(str)) return str;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(str, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Dekripsi field yang terenkripsi AES-256-GCM. Jika nilai masih plaintext lama, kembalikan apa adanya.
 */
export function decryptField(cipherText?: string | null): string {
  if (cipherText === undefined || cipherText === null) return '';
  const str = String(cipherText);
  if (!isEncryptedField(str)) return str;

  try {
    const payload = str.slice(ENC_PREFIX.length);
    const parts = payload.split(':');
    if (parts.length !== 3) return '';
    const [ivHex, tagHex, dataHex] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final()
    ]);
    return decrypted.toString('utf8');
  } catch (err: any) {
    console.warn('[Security] Gagal mendekripsi field terenkripsi:', err?.message || err);
    return '';
  }
}

/**
 * Blind index (HMAC-SHA256) untuk pencarian nomor HP tanpa membuka ciphertext di database.
 */
export function createBlindIndex(value?: string | null): string {
  const clean = String(value || '').trim().toLowerCase();
  if (!clean) return '';
  return crypto.createHmac('sha256', getEncryptionKey()).update(clean, 'utf8').digest('hex');
}

/**
 * Menyiapkan objek user sebelum disimpan ke disk / PostgreSQL:
 * - Hash PIN (scrypt)
 * - Enkripsi AES-256-GCM untuk phone_number, whatsapp_number, address, gemini_api_key
 * - Tambah blind index phone_hash
 */
export function protectUserForStorage<T extends Record<string, any>>(user: T): T {
  if (!user || typeof user !== 'object') return user;
  const protectedUser: Record<string, any> = { ...user };

  if (typeof protectedUser.pin === 'string' && protectedUser.pin.trim()) {
    protectedUser.pin = hashPin(protectedUser.pin);
  }

  if (typeof protectedUser.phone_number === 'string' && protectedUser.phone_number.trim()) {
    const plainPhone = decryptField(protectedUser.phone_number);
    protectedUser.phone_hash = createBlindIndex(plainPhone);
  }

  for (const field of SENSITIVE_USER_FIELDS) {
    if (typeof protectedUser[field] === 'string' && protectedUser[field].trim()) {
      protectedUser[field] = encryptField(protectedUser[field]);
    }
  }

  protectedUser.encryption_version = 'v1-aes256gcm-scrypt';
  return protectedUser as T;
}

/**
 * Mendekripsi field sensitif user untuk kebutuhan pemrosesan internal backend yang terotorisasi.
 * PIN tetap dalam bentuk hash scrypt agar tidak pernah menjadi plaintext.
 */
export function hydrateUserFromStorage<T extends Record<string, any>>(user: T): T {
  if (!user || typeof user !== 'object') return user;
  const hydrated: Record<string, any> = { ...user };
  for (const field of SENSITIVE_USER_FIELDS) {
    if (typeof hydrated[field] === 'string' && isEncryptedField(hydrated[field])) {
      hydrated[field] = decryptField(hydrated[field]);
    }
  }
  return hydrated as T;
}

/**
 * Menghapus kredensial & hash internal (pin, phone_hash) sebelum objek user dikirim ke client.
 */
export function sanitizeUserForResponse<T extends Record<string, any>>(user: T): Omit<T, 'pin' | 'phone_hash'> {
  if (!user || typeof user !== 'object') return user;
  const hydrated = hydrateUserFromStorage(user);
  const { pin, phone_hash, ...safe } = hydrated as Record<string, any>;
  return {
    ...safe,
    has_pin: Boolean(pin),
  } as unknown as Omit<T, 'pin' | 'phone_hash'>;
}

export function maskPhoneNumber(phone?: string | null): string {
  const clean = String(phone || '').trim();
  if (clean.length <= 6) return clean || '-';
  return `${clean.slice(0, 4)}****${clean.slice(-4)}`;
}
