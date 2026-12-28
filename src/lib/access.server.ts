import { useSession, setResponseHeader } from '@tanstack/react-start/server';
import { sessionMatches } from './access-policy.server';
export function sessionConfig() {
  const password = process.env['SESSION_SECRET'];
  if (!password || password.length < 32) throw new Error('Brak konfiguracji dostępu.');
  return { password, name: 'owner-access-v1', maxAge: 60 * 60 * 8, cookie: { httpOnly: true, secure: true, sameSite: 'none' as const, partitioned: true, path: '/' } };
}
export async function ownerState() {
  setResponseHeader('Cache-Control', 'private, no-store');
  const key = process.env['OWNER_ACCESS_KEY'];
  if (!key || key.length < 12 || !process.env['SESSION_SECRET']) return { configured: false, unlocked: false };
  const session = await useSession<{ version?: string }>(sessionConfig());
  return { configured: true, unlocked: sessionMatches(key, session.data.version) };
}
export async function requireOwner() { if (!(await ownerState()).unlocked) throw new Error('Wpisz klucz dostępu, aby zarządzać rzeczami.'); }
