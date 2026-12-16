import crypto from 'node:crypto';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a readable, cryptographically random invitation code (e.g., TF-7K9P-3M2X).
 */
export function generateInvitationCode(): string {
  const bytes = crypto.randomBytes(8);
  let chars = '';
  for (let i = 0; i < 8; i++) {
    chars += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `TF-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

/**
 * Normalizes user-entered invitation codes and produces a SHA-256 hash.
 * Raw invitation codes are never stored in PostgreSQL.
 */
export function normalizeInvitationCode(rawCode: string): string {
  return rawCode.trim().toUpperCase().replace(/\s+/g, '');
}

export function hashInvitationCode(rawCode: string): string {
  const normalized = normalizeInvitationCode(rawCode);
  return crypto.createHash('sha256').update(normalized).digest('hex');
}
