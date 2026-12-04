/** متصفح فيسبوك/إنستجرام/ماسنجر الداخلي: بيعمل مشاكل في الحجز، فبنطلب من العميل يفتح الموقع في كروم */
export type InApp = { name: 'Facebook' | 'Instagram' | 'Messenger'; android: boolean; ios: boolean };

export function detectInApp(ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''): InApp | null {
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua);
  if (/Instagram/i.test(ua)) return { name: 'Instagram', android, ios };
  if (/Messenger|MessengerLite|FB_IAB\/MESSENGER/i.test(ua)) return { name: 'Messenger', android, ios };
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A|FBSV/i.test(ua)) return { name: 'Facebook', android, ios };
  return null;
}

/** لينك أندرويد بيفتح نفس الصفحة في كروم (ولو كروم مش موجود بيكمل في نفس المتصفح) */
export function chromeIntentUrl(href = location.href): string {
  const u = new URL(href);
  const path = `${u.host}${u.pathname}${u.search}`;
  return `intent://${path}#Intent;scheme=${u.protocol.replace(':', '')};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
