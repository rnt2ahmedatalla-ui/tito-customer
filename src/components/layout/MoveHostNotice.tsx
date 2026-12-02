import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink, Link2, X } from 'lucide-react';
import { toast } from 'sonner';
import { isStandalone } from '@/lib/install';

const NEW_URL = 'https://tito-customer.pages.dev';
const KEY = 'tito.move.host.notice.hidden';

/**
 * للمثبّتين على اللينك القديم (Vercel) بس: إشعار هادي إنهم ينزّلوا النسخة الجديدة من كلاود فلير.
 * التطبيق اللي في إيدهم شغال زي ما هو — مفيش تحويل ولا منع.
 * بيظهر في كل فتح جديد وفي خطوة الحجز، والإغلاق بيخفيه للزيارة دي بس (sessionStorage).
 */
export function MoveHostNotice() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar') ?? true;
  const [hidden, setHidden] = useState(() => {
    try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
  });
  if (typeof location === 'undefined') return null;
  if (location.hostname !== 'tito-customer.vercel.app' || !isStandalone() || hidden) return null;

  const dismiss = () => {
    setHidden(true);
    try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(NEW_URL);
      toast.success(ar ? 'اللينك اتنسخ — افتحه في المتصفح وثبّت التطبيق' : 'Link copied — open it in your browser and install');
    } catch {
      toast.error(ar ? 'مقدرناش ننسخ، افتح اللينك من الزرار التاني' : 'Could not copy, use the other button');
    }
  };

  return (
    <div className="mb-3 rounded-2xl border border-gold/45 bg-cream px-3 py-3 shadow-warm-sm">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-gold/25 text-espresso"><Link2 className="size-4.5" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold leading-tight text-espresso">
            {ar ? 'التطبيق اللي في إيدك على اللينك القديم' : 'This installed app uses the old link'}
          </p>
          <p className="mt-1 text-[11.5px] leading-snug text-ink">
            {ar
              ? 'نزّل النسخة الجديدة من اللينك الجديد عشان يفضل شغال بعد ما نقفل القديم. حجوزاتك ونقاطك زي ما هي.'
              : 'Install the new one from the new link so it keeps working after we close the old one. Your bookings and points stay the same.'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <a
              href={NEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-btn bg-gold px-3 py-1.5 text-[12px] font-bold text-espresso"
            >
              <ExternalLink className="size-3.5" aria-hidden />
              {ar ? 'افتح اللينك الجديد' : 'Open the new link'}
            </a>
            <button type="button" onClick={() => void copy()} className="rounded-btn border border-bark/20 px-3 py-1.5 text-[12px] font-semibold text-espresso">
              {ar ? 'انسخ اللينك' : 'Copy link'}
            </button>
          </div>
        </div>
        <button type="button" onClick={dismiss} className="-me-1 flex size-7 shrink-0 items-center justify-center rounded-full text-ink-70 hover:bg-sand/60" aria-label={ar ? 'مش دلوقتي' : 'Not now'}>
          <X className="size-3.5" aria-hidden />
        </button>
      </div>
      <button type="button" onClick={dismiss} className="mt-1 text-[11px] font-semibold text-ink-70 underline-offset-2 hover:underline">
        {ar ? 'مش دلوقتي' : 'Not now'}
      </button>
    </div>
  );
}
