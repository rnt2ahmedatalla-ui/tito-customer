import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { detectPlatform, isStandalone } from '@/lib/install';
import { mintHandoff, withHandoff } from '@/lib/handoff';
import { turnPushOffHere } from '@/lib/push';
import { RemoveOldSteps } from './RemoveOldSteps';

const NEW_URL = 'https://tito-customer.pages.dev/switch';
const OLD_HOST = 'tito-customer.vercel.app';
const KEY = 'tito.move.host.sheet.hidden';

/** على لينك بريفيو (*.pages.dev مش الأساسي) بنفضل في نفس المكان عشان الصفحة تكون موجودة */
function target(): string {
  if (typeof location === 'undefined') return NEW_URL;
  const h = location.hostname;
  if (h.endsWith('.pages.dev') && h !== 'tito-customer.pages.dev') return `${location.origin}/switch`;
  return NEW_URL;
}

/** على أندرويد: لينك بيفتح كروم نفسه (ولو مش موجود يفتح المتصفح العادي) */
export function openOutside(url: string): string {
  if (!detectPlatform().startsWith('android')) return url;
  const u = new URL(url);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
}

/** العميل داس «حدّث» قبل كده من التطبيق القديم ده */
const MOVED = 'tito.move.started';

/**
 * للمثبّتين على اللينك القديم (Vercel) بس. المتصفح مابيسمحش لموقع يمسح تطبيق متثبت أو يستبدله، فبنقصّر الطريق:
 *  - أول مرة: زرار واحد بيفتح الجديد والعميل داخل بحسابه جاهز.
 *  - بعد كده: التطبيق القديم بيقول عن نفسه «أنا القديم، امسحني» وبيوريه إزاي، وبيقفل إشعاراته عشان ماتوصلش مرتين.
 */
export function MoveHostNotice() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar') ?? true;
  const L = (a: string, e: string) => (ar ? a : e);
  const [hidden, setHidden] = useState(() => {
    try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
  });
  const [moved] = useState(() => {
    try { return localStorage.getItem(MOVED) !== null; } catch { return false; }
  });
  const [removing, setRemoving] = useState(false);
  const [url, setUrl] = useState(target);
  // ?tito-update-sheet=1 للمعاينة — ممنوعة على لينك كلاودفلير الأساسي عشان الشيت ما يظهرش هناك أبداً
  const forced = typeof location !== 'undefined' && new URLSearchParams(location.search).has('tito-update-sheet') && location.hostname !== 'tito-customer.pages.dev';
  const show = !hidden && typeof location !== 'undefined' && (forced || (location.hostname === OLD_HOST && isStandalone()));

  // الكود بيتجهز قبل ما يدوس، عشان الدوسة تفتح المتصفح على طول
  useEffect(() => {
    if (!show) return;
    let on = true;
    void mintHandoff().then((code) => { if (on && code) setUrl(withHandoff(target(), code)); });
    return () => { on = false; };
  }, [show]);

  if (!show) return null;
  const plat = detectPlatform();
  const ios = plat.startsWith('ios');

  const close = () => {
    setHidden(true);
    try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ }
  };
  const go = () => {
    try { localStorage.setItem(MOVED, String(Date.now())); } catch { /* ignore */ }
    close();
  };
  const openNew = (label: string, primary: boolean) => (
    <a
      // نفتح الجديد في المتصفح الحقيقي (كروم على الموبايل، تابة على الكمبيوتر) مش جوه شباك التطبيق القديم
      href={openOutside(url)}
      {...(plat.startsWith('desktop') ? { target: '_blank', rel: 'noopener' } : {})}
      onClick={go}
      className={`inline-flex min-h-12 w-full items-center justify-center rounded-btn px-4 text-base font-bold ${primary ? 'bg-gold text-espresso' : 'border border-default text-espresso'}`}
    >
      {label}
    </a>
  );

  if (moved) {
    return (
      <Sheet open onClose={close} title={L('ده تطبيق تيتو القديم', 'This is the old Tito app')}>
        <div className="space-y-4 pb-2">
          {removing ? (
            <>
              <RemoveOldSteps ar={ar} ios={ios} desktop={plat.startsWith('desktop')} />
              <Button fullWidth variant="secondary" onClick={close}>{L('تمام', 'Got it')}</Button>
            </>
          ) : (
            <>
              <p className="text-center text-base font-semibold text-espresso">{L('ثبّت التطبيق الجديد خلاص؟', 'Did you install the new app?')}</p>
              <div className="flex flex-col gap-2">
                <Button fullWidth onClick={() => { setRemoving(true); void turnPushOffHere(); }}>{L('أيوه، امسح القديم', 'Yes, remove the old one')}</Button>
                {openNew(L('لأ، افتح الجديد', 'No, open the new one'), false)}
              </div>
            </>
          )}
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open onClose={close} title={L('نسخة جديدة من تطبيق تيتو', 'A new version of the Tito app')}>
      <div className="space-y-4 pb-2 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-gold/20 text-espresso">
          <Download className="size-7" aria-hidden />
        </span>
        <p className="text-base font-semibold text-espresso">
          {L('دوس «حدّث»، وبعدها «ثبّت». بس كده.', 'Tap “Update”, then “Install”. That’s it.')}
        </p>
        <p className="text-sm text-ink">
          {L('حجوزاتك ونقاطك زي ما هي.', 'Your bookings and points stay the same.')}
        </p>
        <div className="flex flex-col gap-2">
          {openNew(L('حدّث التطبيق', 'Update the app'), true)}
          <Button fullWidth variant="secondary" onClick={close}>
            {L('مش دلوقتي', 'Not now')}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
