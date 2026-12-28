import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { catalogSchema, listingSchema, type Listing } from './listings';
export const getListings = createServerFn({ method: 'GET' }).inputValidator(catalogSchema).handler(async ({ data }) => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  const client = createClient(process.env['SUPABASE_URL']!, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => { const headers = new Headers(init?.headers); if(key.startsWith('sb_')) headers.delete('Authorization'); headers.set('apikey',key); return fetch(input,{...init,headers}); } } });
  const page = Math.max(1, Math.min(10000, Math.floor(data.page)));
  let query = client.from('listings').select('*', { count: 'exact' });
  if (data.q.trim()) query = query.ilike('title', `%${data.q.trim().replace(/[%_]/g,'')}%`);
  if (data.category !== 'Wszystkie') query = query.eq('category',data.category);
  query = data.sort === 'price' ? query.order('price').order('id') : query.order('created_at',{ascending:false}).order('id');
  const result = await query.range((page-1)*12,page*12-1);
  if(result.error) throw new Error('Nie udało się pobrać ogłoszeń. Spróbuj ponownie.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const items = await Promise.all((result.data ?? []).map(async row => {
    const signed = await supabaseAdmin.storage.from('listing-photos').createSignedUrl(row['photo_path'] as string,3600);
    const rawUrl = signed.data?.signedUrl ?? '';
    const photo_url = rawUrl.replace(process.env['SUPABASE_URL']!, process.env['VITE_SUPABASE_URL'] ?? process.env['SUPABASE_URL']!);
    return { ...row, price: Number(row['price']), photo_url } as Listing;
  }));
  return { items, count: result.count ?? 0 };
});
export const saveListing = createServerFn({ method: 'POST' }).inputValidator((value: unknown) => {
  if (!(value instanceof FormData)) throw new Error('Nieprawidłowy formularz.');
  const fields = listingSchema.parse({ id: value.get('id') || undefined, title:value.get('title'), description:value.get('description'), price:value.get('price'), category:value.get('category'), condition:value.get('condition'), contact_email:value.get('contact_email'), sold:value.get('sold') === 'true' });
  const photo = value.get('photo');
  if (photo instanceof File && photo.size > 0 && (photo.size > 5*1024*1024 || !['image/jpeg','image/png','image/webp'].includes(photo.type))) throw new Error('Zdjęcie musi być JPG, PNG lub WebP, maksymalnie 5 MB.');
  if (!fields.id && (!(photo instanceof File) || !photo.size)) throw new Error('Dodaj zdjęcie rzeczy.');
  return { fields, photo: photo instanceof File && photo.size > 0 ? photo : null };
}).handler(async ({ data }) => {
  const { requireOwner } = await import('./access.server'); await requireOwner();
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const id = data.fields.id ?? crypto.randomUUID();
  let oldPath: string | undefined;
  if(data.fields.id) { const old = await supabaseAdmin.from('listings').select('photo_path').eq('id',id).single(); if(old.error) throw new Error('Nie znaleziono rzeczy.'); oldPath = old.data.photo_path; }
  let photo_path = oldPath ?? '';
  if(data.photo) {
    const bytes = new Uint8Array(await data.photo.arrayBuffer());
    const valid = (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) || (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) || (bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80);
    if(!valid) throw new Error('Ten plik nie jest obsługiwanym zdjęciem.');
    photo_path = `${id}/${crypto.randomUUID()}`;
    const upload = await supabaseAdmin.storage.from('listing-photos').upload(photo_path,bytes,{ contentType:data.photo.type });
    if(upload.error) throw new Error('Nie udało się zapisać zdjęcia.');
  }
  const result = await supabaseAdmin.from('listings').upsert({ ...data.fields,id,photo_path });
  if(result.error) { if(data.photo) await supabaseAdmin.storage.from('listing-photos').remove([photo_path]); throw new Error('Nie udało się zapisać ogłoszenia.'); }
  if(oldPath && oldPath !== photo_path) await supabaseAdmin.storage.from('listing-photos').remove([oldPath]);
  return { ok:true };
});
export const deleteListing = createServerFn({ method:'POST' }).inputValidator(z.object({ id:z.string().uuid() })).handler(async ({ data }) => {
  const { requireOwner } = await import('./access.server'); await requireOwner();
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const old = await supabaseAdmin.from('listings').select('photo_path').eq('id',data.id).single();
  if(old.error) throw new Error('Nie znaleziono rzeczy.');
  const result = await supabaseAdmin.from('listings').delete().eq('id',data.id);
  if(result.error) throw new Error('Nie udało się usunąć ogłoszenia.');
  await supabaseAdmin.storage.from('listing-photos').remove([old.data.photo_path]);
  return {ok:true};
});
