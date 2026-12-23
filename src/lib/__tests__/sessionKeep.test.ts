import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isAccountGone, isFinalAuthError, keepToken, keptTokens } from '../sessionKeep';
// @ts-expect-error plain JS Pages function
import { onRequest } from '../../../functions/api/keep.js';

describe('never sign a customer out by mistake', () => {
  it('only a deleted account counts as gone', () => {
    expect(isAccountGone({ code: 'user_not_found', status: 403, message: 'User from sub claim in JWT does not exist' })).toBe(true);
    // ساعة الموبايل غلط أو توكن قديم
    expect(isAccountGone({ code: 'bad_jwt', status: 403, message: 'invalid JWT: token has invalid claims: token is expired' })).toBe(false);
    expect(isAccountGone({ code: 'session_not_found', status: 403, message: 'Session from session_id claim in JWT does not exist' })).toBe(false);
  });
  it('network and server failures keep the backup', () => {
    expect(isFinalAuthError({ name: 'AuthRetryableFetchError', status: 0 })).toBe(false);
    expect(isFinalAuthError({ name: 'AuthApiError', status: 500 })).toBe(false);
    expect(isFinalAuthError({ name: 'AuthApiError', status: 400 })).toBe(true);
  });
});

describe('token backup cookie', () => {
  beforeEach(() => { keepToken(null); vi.restoreAllMocks(); });
  it('keeps, reads and clears', async () => {
    keepToken('abc123def');
    expect(await keptTokens()).toEqual(['abc123def']);
    keepToken(null);
    expect(await keptTokens()).toEqual([]);
  });
});

describe('/api/keep', () => {
  const call = (method: string, headers: Record<string, string>, body?: string) =>
    onRequest({ request: { method, headers: new Headers(headers), json: async () => JSON.parse(body ?? '') } }) as Promise<Response>;
  it('refuses calls without the app header', async () => {
    expect((await call('GET', { cookie: 'tito_keep=abc123' })).status).toBe(403);
  });
  it('stores in an HttpOnly cookie and reads it back', async () => {
    const r = await call('POST', { 'x-tito': '1' }, '{"rt":"abc123def"}');
    const c = r.headers.get('set-cookie')!;
    expect(c).toMatch(/^tito_keep=abc123def; Max-Age=34560000;.*HttpOnly; Secure; SameSite=Strict/);
    expect(await (await call('GET', { 'x-tito': '1' })).json()).toEqual({ rt: null });
  });
  it('rejects junk', async () => {
    expect((await call('POST', { 'x-tito': '1' }, '{"rt":"a; Domain=x"}')).status).toBe(400);
    expect((await call('POST', { 'x-tito': '1' }, 'nope')).status).toBe(400);
  });
});
