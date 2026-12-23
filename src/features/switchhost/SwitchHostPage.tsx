import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BellRing, CheckCircle2, Download, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { IosInstallGuide } from '@/components/layout/IosInstallGuide';
import { SignInButton } from '@/components/auth/SignInButton';
import { detectPlatform, useInstall } from '@/lib/install';
import { enablePush, pushIsOn, pushSupported } from '@/lib/push';
import { useAuth, useSignIn } from '@/features/profile/useAuth';
import { openOutside } from '@/components/layout/MoveHostNotice';
import { RemoveOldSteps } from '@/components/layout/RemoveOldSteps';

/**
 * صفحة التحويل من اللينك القديم (Vercel) للجديد (Cloudflare).
 * خطوة واحدة على الشاشة كل مرة: يثبّت، يشغّل الإشعارات، ويمسح القديم. الدخول بيتنقل لوحده.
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
  useEffect(() => { void pushIsOn().then(setPushOn).catch(() => undefined); }, []);
  const plat = detectPlatform();
  const ios = plat.startsWith('ios');
  const samsung = plat === 'android-samsung';
  // جوه شباك التطبيق القديم: لازم نفتح الصفحة في المتصفح الأول (هناك بس التثبيت بيشتغل)
  const openInBrowser = () => {
    const url = window.location.origin + window.location.pathname + window.location.search;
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

  // خطوة واحدة على الشاشة في كل مرة. الدخول بيتنقل لوحده من القديم، وخطوته بتظهر بس لو مانفعش
  const step = !installed ? 'install' : loading ? 'wait' : !user ? 'signin' : !pushOn && pushSupported() ? 'push' : 'done';
  const view = {
    wait: null,
    install: {
      icon: <Download className="size-8" aria-hidden />,
      title: L('ثبّت التطبيق الجديد', 'Install the new app'),
      hint: fromOld
        ? ios
          ? L('دوس زرار البوصلة تحت عشان تفتح الصفحة في Safari، وكمّل من هناك.', 'Tap the compass button below to open this page in Safari, then continue there.')
          : L('الصفحة مفتوحة جوه التطبيق القديم. افتحها في المتصفح وكمّل.', 'This page is open inside the old app. Open it in your browser to continue.')
        : canPrompt
          ? L('دوسة واحدة، وهتلاقي أيقونته على شاشتك.', 'One tap, and its icon appears on your home screen.')
          : howTo,
      action: fromOld && ios ? null : (
        <Button fullWidth size="lg" onClick={() => void doInstall()}>
          {fromOld ? L('افتح في المتصفح', 'Open in browser') : canPrompt ? L('ثبّت', 'Install') : L('وريني إزاي', 'Show me how')}
        </Button>
      ),
    },
    signin: {
      icon: <LogIn className="size-8" aria-hidden />,
      title: L('ادخل بحسابك', 'Sign in'),
      hint: L('مرة واحدة بس، وهتفضل داخل.', 'Just once. You stay signed in.'),
      action: <SignInButton onClick={() => void signIn()} />,
    },
    push: {
      icon: <BellRing className="size-8" aria-hidden />,
      title: L('شغّل الإشعارات', 'Turn on notifications'),
      hint: L('عشان يوصلك تذكير قبل معادك.', 'So you get a reminder before your appointment.'),
      action: <Button fullWidth size="lg" loading={busy} onClick={() => void doPush()}>{L('شغّل الإشعارات', 'Turn on notifications')}</Button>,
    },
    done: {
      icon: <CheckCircle2 className="size-8" aria-hidden />,
      title: L('تمام، التطبيق الجديد جاهز', 'The new app is ready'),
      hint: L('آخر حاجة: امسح الأيقونة القديمة.', 'One last thing: remove the old icon.'),
      action: <RemoveOldSteps ar={ar} ios={ios} desktop={desktop} />,
    },
  }[step];

  return (
    <PageShell>
      <div className="mx-auto max-w-md pt-4" data-step={step}>
        {view ? (
          <section key={step} className="animate-rise rounded-card border border-default bg-white p-5 text-center shadow-warm">
            <span className={`mx-auto flex size-16 items-center justify-center rounded-full ${step === 'done' ? 'bg-success/15 text-success' : 'bg-gold/20 text-espresso'}`}>{view.icon}</span>
            <h1 className="mt-3 text-2xl font-bold text-espresso">{view.title}</h1>
            <p className="mb-4 mt-1 text-sm text-ink">{view.hint}</p>
            <div className="flex flex-col items-stretch text-start">{view.action}</div>
          </section>
        ) : null}
        {step === 'push' || step === 'done' ? (
          <Link to="/" className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-btn font-semibold text-espresso underline underline-offset-4">
            {step === 'done' ? L('افتح تيتو', 'Open Tito') : L('مش دلوقتي', 'Not now')}
          </Link>
        ) : null}
      </div>
      <IosInstallGuide open={guide} onClose={() => setGuide(false)} />
    </PageShell>
  );
}
