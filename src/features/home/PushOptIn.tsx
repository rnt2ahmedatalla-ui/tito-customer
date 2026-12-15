import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BellRing, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/profile/useAuth';
import { enablePushDetailed, onPushChanged, pushIsOn, pushSupported, resyncPush, withTimeout } from '@/lib/push';
import { notifySnoozed, snoozeNotify } from '@/lib/notifyPrompt';
import { IosInstallGuide } from '@/components/layout/IosInstallGuide';

/** كارت: فعّل تذكيرات المواعيد على موبايلك (إشعار قبل المعاد).
 *  afterBooking: بيظهر بعد الحجز على طول — أهم لحظة — حتى لو العميل قفل الكارت قبل كده */
export function PushOptIn({ afterBooking = false }: { afterBooking?: boolean } = {}) {
  const { i18n } = useTranslation();
  const isAr = !!i18n.language?.startsWith('ar');
  const { user } = useAuth();
  const [state, setState] = useState<'hidden' | 'on' | 'ask' | 'busy' | 'ios' | 'denied' | 'unsupported'>('hidden');
  const [guide, setGuide] = useState(false);

  useEffect(() => {
    if (!user) { setState('hidden'); return; }
    // «مش دلوقتي» بيخفيها 3 أيام بس، وبعدين بترجع لحد ما يفعّلها
    const dismissed = afterBooking ? false : notifySnoozed();
    void (async () => {
      if (!pushSupported()) {
        const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
        const standalone = window.matchMedia?.('(display-mode: standalone)').matches;
        if (dismissed) { setState('hidden'); return; }
        setState(ios && !standalone ? 'ios' : 'unsupported');
        return;
      }
      if (await withTimeout(pushIsOn(), 3000).catch(() => false)) { void resyncPush(isAr ? 'ar' : 'en'); setState(afterBooking ? 'on' : 'hidden'); return; }
      if (dismissed) { setState('hidden'); return; }
      setState(Notification.permission === 'denied' ? 'denied' : 'ask');
    })();
  }, [user, isAr, afterBooking]);

  useEffect(() => onPushChanged(() => { void withTimeout(pushIsOn(), 3000).then((on) => { if (on) setState(afterBooking ? 'on' : 'hidden'); }).catch(() => undefined); }), [afterBooking]);

  if (state === 'hidden') return null;
  if (state === 'on') {
    // بعد الحجز والإشعارات شغالة أصلاً: نطمّنه إن التذكير هيوصله (بدل ما يبعت على واتساب)
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-gold/40 bg-cream p-3.5 text-start shadow-warm-raised">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold/25 text-espresso"><BellRing className="size-5" /></span>
        <p className="text-sm text-espresso">{isAr ? 'الإشعارات شغالة ✓ هيوصلك تأكيد وتذكير قبل معادك وأي تغيير فيه — مش محتاج تبعت حاجة.' : 'Notifications are on ✓ You will get a reminder and any change — nothing else to send.'}</p>
      </div>
    );
  }
  const hide = () => { if (!afterBooking) snoozeNotify(); setState('hidden'); };

  return (
    <div className="relative animate-rise rounded-2xl border border-gold/40 bg-cream p-3.5 pe-11 shadow-warm-raised">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold/25 text-espresso"><BellRing className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-espresso">{isAr ? 'فعّل الإشعارات' : 'Turn on notifications'}</p>
          {state === 'denied' ? (
            <p className="mt-0.5 text-sm text-ink">
              {isAr ? 'الإشعارات مقفولة من المتصفح. اضغط على علامة القفل 🔒 جنب اللينك فوق ← الإشعارات ← «سماح»، وبعدين ارجع هنا. عشان يوصلك تذكير قبل معادك وأي تغيير فيه.' : 'Notifications are blocked in your browser. Tap the 🔒 next to the address → Notifications → Allow, then come back — so you get reminders and updates about your appointment.'}
            </p>
          ) : state === 'unsupported' ? (
            <p className="mt-0.5 text-sm text-ink">
              {isAr ? 'المتصفح ده مش بيدعم الإشعارات (غالباً فاتح من فيسبوك أو إنستجرام). افتح الموقع من Chrome عشان توصلك تذكيرات مواعيدك.' : "This browser can't show notifications (likely opened inside Facebook/Instagram). Open the site in Chrome to get reminders."}
            </p>
          ) : state === 'ios' ? (
            <>
              <p className="mt-0.5 text-sm text-ink">
                {isAr ? 'على الآيفون لازم تضيف tito للشاشة الرئيسية الأول عشان التذكير يوصلك.' : 'On iPhone, add tito to your Home Screen first so reminders can reach you.'}
              </p>
              <button type="button" onClick={() => setGuide(true)} className="mt-2 inline-flex min-h-10 items-center justify-center rounded-btn bg-gold px-4 text-sm font-semibold text-espresso">
                {isAr ? 'اشرحلي خطوة بخطوة' : 'Show me how'}
              </button>
              <IosInstallGuide open={guide} onClose={() => setGuide(false)} />
            </>
          ) : (
            <>
              <p className="mt-0.5 text-sm text-ink">
                {afterBooking
                  ? (isAr ? 'عشان يوصلك تذكير قبل معادك، وسؤال «هتيجي؟» قبلها بشوية، وأي تغيير في المعاد — حتى والموقع مقفول.' : 'So you get a reminder before your appointment, the «are you coming?» check, and any change — even when the site is closed.')
                  : (isAr ? 'فعّلها عشان توصلك تذكيرات مواعيدك وأي تغيير فيها والعروض — حتى والموقع مقفول.' : 'Turn them on to get appointment reminders, changes and offers — even when the site is closed.')}
              </p>
              <button
                type="button"
                disabled={state === 'busy'}
                onClick={async () => {
                  setState('busy');
                  try {
                    const r = await enablePushDetailed(isAr ? 'ar' : 'en', true);
                    if (r === 'ok') { toast.success(isAr ? 'تمام! هنفكّرك قبل كل معاد' : 'Done! We will remind you'); setState(afterBooking ? 'on' : 'hidden'); }
                    else if (r === 'denied') { setState('denied'); }
                    else if (r === 'timeout' || r === 'error') { toast.error(isAr ? 'التفعيل أخد وقت. اتأكد من النت وجرّب تاني' : 'That took too long. Check your connection and try again'); setState('ask'); }
                    else { setState('ask'); }
                  } catch { toast.error(isAr ? 'حصل خطأ، جرّب تاني' : 'Something went wrong, try again'); setState('ask'); }
                }}
                className="mt-2 inline-flex min-h-10 items-center justify-center rounded-btn bg-gold px-4 text-sm font-semibold text-espresso disabled:opacity-60"
              >
                {isAr ? 'فعّل الإشعارات' : 'Turn on'}
              </button>
            </>
          )}
        </div>
      </div>
      <button type="button" onClick={hide} aria-label={isAr ? 'إخفاء' : 'Dismiss'} className="absolute end-2 top-2 flex size-8 items-center justify-center rounded-full text-ink/60 hover:bg-sand">
        <X className="size-4" />
      </button>
    </div>
  );
}
