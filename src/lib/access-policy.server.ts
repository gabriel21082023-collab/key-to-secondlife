import { createHash, timingSafeEqual } from 'node:crypto';
export function credentialVersion(key: string) { return createHash('sha256').update(key, 'utf8').digest('hex'); }
export function acceptsKey(expected: string | undefined, supplied: string) {
  if (!expected || expected.length < 12) return false;
  return timingSafeEqual(createHash('sha256').update(expected).digest(), createHash('sha256').update(supplied).digest());
}
export function sessionMatches(key: string | undefined, version: string | undefined) { return !!key && key.length >= 12 && version === credentialVersion(key); }
