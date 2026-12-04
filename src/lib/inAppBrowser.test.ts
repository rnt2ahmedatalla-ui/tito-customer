import { describe, expect, it } from 'vitest';
import { chromeIntentUrl, detectInApp } from './inAppBrowser';

const FB = 'Mozilla/5.0 (Linux; Android 15; CPH2481) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/450.0.0.0;]';
const IG_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605 Mobile/15E148 Instagram 300.0';
const CHROME = 'Mozilla/5.0 (Linux; Android 15; CPH2481) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36';

describe('detectInApp', () => {
  it('finds Facebook on Android', () => expect(detectInApp(FB)).toEqual({ name: 'Facebook', android: true, ios: false }));
  it('finds Instagram on iPhone', () => expect(detectInApp(IG_IOS)).toEqual({ name: 'Instagram', android: false, ios: true }));
  it('ignores plain Chrome', () => expect(detectInApp(CHROME)).toBeNull());
});
describe('chromeIntentUrl', () => {
  it('keeps path, query and fallback unchanged', () => {
    const u = chromeIntentUrl('https://tito-customer.pages.dev/book?a=1&fbclid=x#h');
    expect(u).toBe('intent://tito-customer.pages.dev/book?a=1&fbclid=x#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Ftito-customer.pages.dev%2Fbook%3Fa%3D1%26fbclid%3Dx%23h;end');
  });
});
