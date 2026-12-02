import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BellRing, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/profile/useAuth';
import { enablePushDetailed, onPushChanged, pushIsOn, pushSupported, resyncPush, withTimeout } from '@/lib/push';
import { IosInstallGuide } from '@/components/layout/IosInstallGuide';

/** إخفاء لآخر الزيارة بس: أول ما يفتح الموقع تاني بيظهر، وبيقف خالص أول ما يفعّل الإشعارات */
const HIDE_KEY = 'tito.notify.banner.hidden';

/**
 * شريط صغير فوق كل حاجة في الرئيسية: «فعّل الإشعارات».
 * - بيظهر كل مرة يفتح الموقع طول ما الإشعارات مش مفعّلة (مفيش تأجيل لأسبوع).
 * - بيختفي أول ما التفعيل يتم، أو لو الإشعارات مرفوضة من المتصفح (ساعتها مفيش فايدة من الطلب).
 * - ده الطلب الوحيد في التطبيق: مفيش نافذة خطوات تانية بتطلب نفس الحاجة.
 */
export function NotifyBanner() {
  const { i18n } = useTranslation();
  const isAr = !!i18n.language?.startsWith('ar');
  const { user } = useAuth();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [guide, setGuide] = useState(false);

  // معاينة للمالك بس — على فرع المعاينة الشريط بيظهر دايمًا عشان يقدر يشوفه ويحكم عليه.
  // (قبل أي دمج: PREVIEW_FORCE تتشال ويرجع الشرط الحقيقي تحت)
  const PREVIEW_FORCE = true;
  const demo = PREVIEW_FORCE || (typeof location !== 'undefined' && location.search.includes('notifyDemo=1'));

  useEffect(() => {
    if (demo) { setShow(true); return; }
    if (!user) { setShow(false); return; }
    let alive = true;
    void (async () => {
      if (!pushSupported()) return;
      if (await withTimeout(pushIsOn(), 2500).catch(() => false)) { void resyncPush(isAr ? 'ar' : 'en'); return; }
      if (Notification.permission === 'denied') return;
      try {
        if (sessionStorage.getItem(HIDE_KEY) === '1') return;
      } catch {
        /* ignore */
      }
      if (alive) setShow(true);
    })();
    return () => { alive = false; };
  }, [user, isAr, demo]);

  useEffect(() => {
    if (demo) return undefined;
    return onPushChanged(() => {
      void withTimeout(pushIsOn(), 2500).then((on) => { if (on) setShow(false); }).catch(() => undefined);
    });
  }, [demo]);

  if (!show) return null;

  const hideForVisit = () => {
    try {
      sessionStorage.setItem(HIDE_KEY, '1');
    } catch {
      /* ignore */
    }
    setShow(false);
  };

  const iosNeedsInstall = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.matchMedia?.('(display-mode: standalone)').matches;

  const turnOn = async () => {
    if (iosNeedsInstall) { setGuide(true); return; }
    setBusy(true);
    try {
      const r = await enablePushDetailed(isAr ? 'ar' : 'en', true);
      if (r === 'ok') {
        toast.success(isAr ? 'تمام! هنفكّرك قبل كل معاد' : 'Done! We will remind you');
        setShow(false);
      } else if (r === 'denied') {
        setShow(false);
      } else {
        toast.error(isAr ? 'التفعيل أخد وقت. اتأكد من النت وجرّب تاني' : 'That took too long. Check your connection and try again');
      }
    } catch {
      toast.error(isAr ? 'حصل خطأ، جرّب تاني' : 'Something went wrong, try again');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-3 flex items-center gap-2.5 rounded-2xl border border-gold/45 bg-cream px-3 py-2.5 shadow-warm-sm">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold/25 text-espresso"><BellRing className="size-4.5" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-bold leading-tight text-espresso">{isAr ? 'فعّل الإشعارات' : 'Turn on notifications'}</p>
        <p className="mt-0.5 truncate text-[11.5px] leading-tight text-ink">
          {isAr ? 'هنفكّرك بمعادك والخصومات والعروض' : 'Reminders for your appointment, discounts and offers'}
        </p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => void turnOn()}
        className="shrink-0 rounded-btn bg-gold px-3 py-1.5 text-[12px] font-bold text-espresso disabled:opacity-60"
      >
        {busy ? (isAr ? '...' : '...') : (isAr ? 'فعّل' : 'Turn on')}
      </button>
      <button type="button" onClick={hideForVisit} aria-label={isAr ? 'إخفاء' : 'Hide'} className="-me-1 flex size-7 shrink-0 items-center justify-center rounded-full text-ink-70 hover:bg-sand/60">
        <X className="size-3.5" aria-hidden />
      </button>
      <IosInstallGuide open={guide} onClose={() => setGuide(false)} />
    </div>
  );
}
