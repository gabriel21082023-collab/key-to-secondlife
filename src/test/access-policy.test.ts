import { describe, it, expect } from 'vitest';
import { acceptsKey, credentialVersion, sessionMatches } from '../lib/access-policy.server';
import { listingSchema } from '../lib/listings';
describe('Owner-only access', () => {
  it('accepts the correct key and rejects a visitor without it', () => { expect(acceptsKey('private-owner-key','private-owner-key')).toBe(true); expect(acceptsKey('private-owner-key','wrong-key')).toBe(false); expect(acceptsKey(undefined,'')).toBe(false); });
  it('rejects an owner key shorter than twelve characters', () => { expect(acceptsKey('short','short')).toBe(false); });
  it('ends access when the owner changes the key', () => { const version = credentialVersion('private-owner-key'); expect(sessionMatches('private-owner-key',version)).toBe(true); expect(sessionMatches('replacement-owner-key',version)).toBe(false); expect(sessionMatches('private-owner-key',undefined)).toBe(false); });
  it('requires contact details for purchase inquiries', () => { expect(listingSchema.safeParse({title:'Krzesło',description:'Moje używane krzesło',price:50,category:'Dom i wnętrze',condition:'Dobry',contact_email:''}).success).toBe(false); });
});
