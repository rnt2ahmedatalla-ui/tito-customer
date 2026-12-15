import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, BellRing, CheckCircle2, Download, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { IosInstallGuide } from '@/components/layout/IosInstallGuide';
import { SignInButton } from '@/components/auth/SignInButton';
import { detectPlatform, useInstall } from '@/lib/install';
import { enablePush, pushIsOn, pushSupported } from '@/lib/push';
import { useAuth, useSignIn } from '@/features/profile/useAuth';
import { openOutside } from '@/components/layout/MoveHostNotice';

/**
 * صفحة التحويل من اللينك القديم (Vercel) للجديد (Cloudflare).
 * التطبيق القديم بيفتح الصفحة دي بزرار واحد، وهنا بيعمل ٣ حاجات بالترتيب:
 * يثبّت التطبيق الجديد، يدخل بحسابه، ويشغّل الإشعارات — وبعدها يقفل الصفحة.
 */
export default function SwitchHostPage() {
  const { i18n } = useTranslation();
  const ar = !i18n.language?.startsWith('en');
  const L = (a: string, e: string) => (ar ? a : e);
  const { installed: rawInstalled, canPrompt, promptInstall } = useInstall();
  // لو الصفحة اتفتحت جوه شباك التطبيق القديم، الشباك نفسه «مثبّت» بس ده القديم مش الجديد
  const fromOld = typeof document !== 'undefined' && /vercel\.app/.test(document.referrer);
  const installed = rawInstalled && !fromOld;
  const desktop = detectPlatform().startsWith('desktop');
  const { user, loading } = useAuth();
  const signIn = useSignIn();
  const [busy, setBusy] = useState(false);
  const [pushOn, setPushOn] = useState(false);
  const [guide, setGuide] = useState(false);
  const plat = detectPlatform();
  const ios = plat.startsWith('ios');
  const samsung = plat === 'android-samsung';
  // جوه شباك التطبيق القديم: لازم نفتح الصفحة في المتصفح الأول (هناك بس التثبيت بيشتغل)
  const openInBrowser = () => {
    const url = window.location.origin + window.location.pathname;
    if (desktop) { window.open(url, '_blank', 'noopener'); return; }
    window.location.href = openOutside(url);
  };
  // طريقة التثبيت مكتوبة قدامه على حسب جهازه — مش رسالة بتختفي
  const howTo = ios
    ? L('دوس زرار المشاركة ⬆️ تحت، وبعدين «إضافة إلى الشاشة الرئيسية».', 'Tap Share ⬆️, then “Add to Home Screen”.')
    : desktop
      ? L('اضغط أيقونة التثبيت في آخر شريط العنوان فوق، أو من قايمة المتصفح ⋮ «تثبيت تيتو».', 'Click the install icon at the end of the address bar, or menu ⋮ → “Install Tito”.')
      : samsung
        ? L('من قايمة المتصفح ☰ تحت ← «إضافة صفحة إلى» ← «الشاشة الرئيسية».', 'Menu ☰ → “Add page to” → “Home screen”.')
        : L('من قايمة كروم ⋮ فوق ← «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».', 'Chrome menu ⋮ → “Install app” or “Add to Home screen”.');

  const doInstall = async () => {
    if (canPrompt) {
      const ok = await promptInstall();
      if (ok) toast.success(L('تمام، التطبيق اتثبت', 'Done, the app is installed'));
      return;
    }
    if (fromOld && !ios) { openInBrowser(); return; }
    if (ios) { setGuide(true); return; }
    toast.message(howTo, { duration: 10000 });
  };

  const doPush = async () => {
    if (!pushSupported()) {
      toast.error(L('المتصفح ده مش بيدعم الإشعارات. افتح اللينك من Chrome.', "This browser can't show notifications. Open the link in Chrome."));
      return;
    }
    setBusy(true);
    try {
      const ok = await enablePush(ar ? 'ar' : 'en');
      setPushOn(ok || (await pushIsOn().catch(() => false)));
      if (!ok) toast.error(L('مقدرناش نشغّل الإشعارات. جرّب تاني من «حسابي».', 'Could not turn notifications on. Try again from My account.'));
    } finally {
      setBusy(false);
    }
  };

  const Step = ({ done, icon, title, hint, action }: { done: boolean; icon: React.ReactNode; title: string; hint: string; action: React.ReactNode }) => (
    <div className={`rounded-card border p-3.5 ${done ? 'border-success/40 bg-success/5' : 'border-default bg-white'}`}>
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ${done ? 'bg-success/15 text-success' : 'bg-gold/20 text-espresso'}`}>
          {done ? <CheckCircle2 className="size-5" aria-hidden /> : icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-espresso">{title}</p>
          <p className="mt-0.5 text-xs text-ink">{hint}</p>
          {!done ? <div className="mt-2">{action}</div> : null}
        </div>
      </div>
    </div>
  );

  return (
    <PageShell>
      <h1 className="text-2xl font-bold text-espresso">{L('التطبيق الجديد من تيتو', 'The new Tito app')}</h1>
      <p className="mt-1 text-sm text-ink">
        {L(
          'التطبيق اللي في إيدك على اللينك القديم، والجديد بقى على tito-customer.pages.dev. تلات خطوات قصيرة: ثبّت الجديد، ادخل بحسابك، وشغّل الإشعارات — وحجوزاتك ونقاطك زي ما هي.',
          'The app in your hands uses the old link; the new one is on tito-customer.pages.dev. Three short steps: install it, sign in, and turn notifications on. Your bookings and points stay the same.',
        )}
      </p>

      <div className="mt-5 space-y-3">
        <Step
          done={installed}
          icon={<Download className="size-5" aria-hidden />}
          title={installed ? L('التطبيق الجديد متثبت ✓', 'The new app is installed ✓') : L('١) ثبّت التطبيق الجديد', '1) Install the new app')}
          hint={installed
            ? L('افتحه من الأيقونة الجديدة على شاشتك.', 'Open it from the new icon on your home screen.')
            : fromOld
              ? (ios
                ? L('إنت فاتح الصفحة جوه التطبيق القديم. افتحها في Safari الأول (زرار البوصلة أو «فتح في Safari») وبعدين ثبّت من هناك.', 'You opened this inside the old app. Open it in Safari first, then install there.')
                : L('إنت فاتح الصفحة جوه التطبيق القديم. دوس «افتح في المتصفح» وكمّل من هناك.', 'You opened this inside the old app. Tap “Open in browser” and continue there.'))
              : canPrompt
                ? (desktop ? L('هيظهر كبرنامج على الكمبيوتر وأيقونة في شريط المهام.', 'It appears as a desktop app with a taskbar icon.') : L('هيظهر كأيقونة على شاشة موبايلك زي القديم بالظبط.', 'It appears as an icon on your phone exactly like the old one.'))
                : howTo}
          action={installed ? null : <Button size="sm" onClick={() => void doInstall()}>{fromOld && !ios ? L('افتح في المتصفح', 'Open in browser') : canPrompt ? L('ثبّت دلوقتي', 'Install now') : ios ? L('وريني إزاي', 'Show me how') : L('مش لاقيه؟', "Can't find it?")}</Button>}
        />
        <Step
          done={!!user}
          icon={<LogIn className="size-5" aria-hidden />}
          title={L('٢) ادخل بحسابك', '2) Sign in')}
          hint={L('نفس الحساب اللي بتحجز بيه — حجوزاتك هتلاقيها زي ما هي.', 'The same account you book with — your bookings will be there.')}
          action={loading ? null : <SignInButton onClick={() => void signIn()} />}
        />
        <Step
          done={pushOn}
          icon={<BellRing className="size-5" aria-hidden />}
          title={L('٣) شغّل الإشعارات', '3) Turn on notifications')}
          hint={L('عشان يوصلك تذكير قبل معادك وأي تغيير فيه.', 'So reminders and changes reach you.')}
          action={<Button size="sm" loading={busy} onClick={() => void doPush()}>{L('شغّل الإشعارات', 'Turn on notifications')}</Button>}
        />
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <Link to="/" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-btn bg-espresso px-4 font-semibold text-cream">
          <ArrowLeft className="size-4" aria-hidden />
          {L('تمام، افتح التطبيق', 'Done, open the app')}
        </Link>
        <p className="text-center text-xs text-ink">
          {L('لو الأيقونة القديمة لسه على شاشتك، امسحها بعد ما تتأكد إن الجديدة شغالة.', 'If the old icon is still on your home screen, delete it once the new one works.')}
        </p>
      </div>
      <IosInstallGuide open={guide} onClose={() => setGuide(false)} />
    </PageShell>
  );
}
