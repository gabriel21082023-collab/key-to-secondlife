import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
export const getAccess = createServerFn({ method: 'GET' }).handler(async () => {
  const { ownerState } = await import('./access.server');
  return ownerState();
});
export const unlockOwner = createServerFn({ method: 'POST' }).inputValidator(z.object({ key: z.string().max(256) })).handler(async ({ data }) => {
  const { getRequestHeader, useSession, setResponseHeader } = await import('@tanstack/react-start/server');
  const { sessionConfig } = await import('./access.server');
  const { acceptsKey, credentialVersion } = await import('./access-policy.server');
  setResponseHeader('Cache-Control', 'private, no-store');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const addressKey = `shared:owner:${getRequestHeader('cf-connecting-ip') ?? 'none'}`;
  for (const [key, limit, window] of [[addressKey,30,'15 minutes'],['shared:owner',3000,'1 hour']] as const) {
    const result = await supabaseAdmin.rpc('take_sign_in_attempt', { _key: key, _limit: limit, _window: window });
    if (result.error || result.data !== true) return { ok: false, message: 'Zbyt wiele prób. Spróbuj ponownie później.' };
  }
  const expected = process.env['OWNER_ACCESS_KEY'];
  if (!expected || expected.length < 12) return { ok: false, message: 'Ustaw klucz właściciela o długości co najmniej 12 znaków w ustawieniach projektu.' };
  if (!acceptsKey(expected, data.key)) return { ok: false, message: 'Nieprawidłowy klucz dostępu.' };
  const session = await useSession<{ version?: string }>(sessionConfig());
  await session.update({ version: credentialVersion(expected) });
  await supabaseAdmin.from('sign_in_attempts').delete().eq('key', addressKey);
  await supabaseAdmin.rpc('return_sign_in_attempt', { _key: 'shared:owner' });
  return { ok: true, message: '' };
});
export const lockOwner = createServerFn({ method: 'POST' }).handler(async () => {
  const { sessionConfig } = await import('./access.server');
  const { useSession, setResponseHeader } = await import('@tanstack/react-start/server');
  setResponseHeader('Cache-Control', 'private, no-store');
  await (await useSession(sessionConfig())).clear();
  return { ok: true };
});
