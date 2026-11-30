import { createHash } from 'crypto';

/**
 * SHA-256 hex of the publishable key and password.
 * A NUL between the parts stops different splits from producing the same string.
 */
export function adminSeal(key: string, password: string): string {
  const publishable = key.trim();
  const pass = password.trim();
  if (!publishable || !pass) {
    return '';
  }
  return createHash('sha256').update(`${publishable}\0${pass}`, 'utf8').digest('hex');
}
