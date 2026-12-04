import { useEffect, useState } from 'react';
import { ExternalLink, Copy, X } from 'lucide-react';
import { useL } from '@/features/growth/useGrowth';
import { chromeIntentUrl, copyText, detectInApp } from '@/lib/inAppBrowser';

const KEY = 'tito.iab.dismissed';

/** شريط صغير لو العميل فاتح من فيسبوك/إنستجرام/ماسنجر: يفتح في كروم. لو حصل خطأ بيظهر أوضح. */
export function InAppBrowserNotice() {
  const { L } = useL();
  const [app] = useState(() => detectInApp());
  const [dismissed, setDismissed] = useState(() => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } });
  const [trouble, setTrouble] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!app) return;
    const on = () => { setTrouble(true); setDismissed(false); };
    window.addEventListener('error', on);
    window.addEventListener('unhandledrejection', on);
    return () => { window.removeEventListener('error', on); window.removeEventListener('unhandledrejection', on); };
  }, [app]);

  if (!app || dismissed) return null;

  const close = () => { setDismissed(true); try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ } };
  const copy = async () => { setCopied(await copyText(location.href)); window.setTimeout(() => setCopied(false), 2500); };

  return (
    <div role={trouble ? 'alert' : 'note'} className="keep-light-tokens relative z-[60] flex flex-wrap items-center gap-x-3 gap-y-2 bg-gradient-to-l from-[#1c0f08] via-[#3a2112] to-[#1c0f08] px-3 py-2 text-[#FAF6F0]">
      <p className="min-w-0 flex-1 basis-44 text-xs leading-5">
        {app.ios
          ? L('الحجز مش ماشي معاك؟ من النقط الثلاثة (⋯) فوق اختار «افتح في المتصفح»، أو انسخ اللينك وافتحه في سفاري.', 'Booking acting up? Tap the three dots (⋯) and choose “Open in browser”, or copy the link.')
          : trouble
          ? L('حصلت مشكلة في متصفح فيسبوك. افتح الموقع في كروم وهيشتغل تمام.', 'Something went wrong in this in-app browser. Open the site in Chrome.')
          : L('الحجز مش ماشي معاك؟ افتح الموقع في كروم (Google Chrome).', 'If booking acts up here, open the site in Chrome for a smoother experience.')}
      </p>
      <div className="flex shrink-0 items-center gap-1.5">
        {app.android ? (
          <a href={chromeIntentUrl()} className="press inline-flex min-h-9 items-center gap-1 rounded-full bg-[#E6C878] px-3 text-xs font-bold text-[#1c0f08]"><ExternalLink className="size-3.5" aria-hidden />{L('افتح في كروم', 'Open in Chrome')}</a>
        ) : null}
        <button type="button" onClick={() => void copy()} className="press inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#FAF6F0] ring-1 ring-[#E6C878]/60"><Copy className="size-3.5" aria-hidden />{copied ? L('اتنسخ، الصقه في المتصفح', 'Copied, paste in browser') : L('انسخ اللينك', 'Copy link')}</button>
        <button type="button" onClick={close} aria-label={L('اقفل', 'Close')} className="press flex size-8 items-center justify-center rounded-full text-[#FAF6F0]/80"><X className="size-4" /></button>
      </div>
    </div>
  );
}
