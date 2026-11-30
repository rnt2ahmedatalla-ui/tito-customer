import { useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const NEW_HOST = 'https://tito-customer.pages.dev';
const KEY = 'tito_move_host_dismissed';

/** لو العميل فاتح من لينك Vercel القديم: شريط صغير يوديه للينك الجديد (Cloudflare) بنفس الصفحة. */
export function MoveHostBanner() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar') ?? true;
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
  });
  if (typeof location === 'undefined' || !location.hostname.endsWith('vercel.app') || hidden) return null;
  const to = NEW_HOST + location.pathname + location.search;
  return (
    <div className="relative z-30 flex items-center gap-2 bg-gold px-3 py-2 text-sm text-espresso" role="status">
      <a href={to} className="min-w-0 flex-1 font-semibold underline-offset-2 hover:underline">
        {ar ? 'لينكنا اتغيّر — افتح الموقع الجديد واحفظه بدل ده ←' : 'We moved — open the new site and save it instead →'}
      </a>
      <button type="button" aria-label={ar ? 'إخفاء' : 'Hide'} onClick={() => { setHidden(true); try { localStorage.setItem(KEY, '1'); } catch { /* */ } }} className="flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-black/10">
        <X className="size-4" />
      </button>
    </div>
  );
}
