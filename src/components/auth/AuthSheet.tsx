import { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, Mail, ArrowRight, ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Sheet } from '@/components/ui/Sheet';
import { GoogleSignInButton } from './GoogleSignInButton';
import { MailProviderIcons } from './MailProviderIcons';
import { supabase } from '@/lib/supabase';
import { supabaseImplicit } from '@/lib/supabaseImplicit';
import { getOAuthRedirectTo } from '@/features/profile/useAuth';
import { useLoginMethods } from '@/lib/loginMethods';

type View = 'choose' | 'email' | 'forgot' | 'newpass' | 'sent';

/** أيقونات بسيطة خفيفة (من غير صور خارجية) للإيميلات اللي بتشتغل */
const MAILS: Array<{ k: string; bg: string; fg: string; ch: string; ar: string; en: string }> = [
  { k: 'gmail', bg: '#fdecea', fg: '#d93025', ch: 'M', ar: 'Gmail', en: 'Gmail' },
  { k: 'icloud', bg: '#e8f1fd', fg: '#2f7df6', ch: '☁', ar: 'iCloud', en: 'iCloud' },
  { k: 'outlook', bg: '#e6f0fa', fg: '#0a64c8', ch: 'O', ar: 'Outlook', en: 'Outlook' },
];

function errText(e: unknown, ar: boolean): string {
  const m = String((e as { message?: string })?.message ?? e).toLowerCase();
  if (m.includes('invalid login')) return ar ? 'الإيميل أو الباسورد غلط' : 'Wrong email or password';
  if (m.includes('not confirmed')) return ar ? 'أكّد الإيميل الأول من الرسالة اللي وصلتلك' : 'Please confirm your email first (check your inbox)';
  if (m.includes('already') || m.includes('registered')) return ar ? 'الإيميل ده مسجّل قبل كده، جرّب تسجيل الدخول' : 'This email is already registered, try signing in';
  if (m.includes('rate') || m.includes('seconds')) return ar ? 'استنى شوية وجرّب تاني' : 'Please wait a moment and try again';
  if (m.includes('password')) return ar ? 'الباسورد لازم يكون 6 حروف على الأقل' : 'Password must be at least 6 characters';
  if (m.includes('email')) return ar ? 'الإيميل مش صحيح' : 'Invalid email';
  return ar ? 'حصلت مشكلة، جرّب تاني' : 'Something went wrong, try again';
}

export function AuthSheet({ open, onClose, onGoogle, recovery }: { open: boolean; onClose: () => void; onGoogle: () => Promise<void>; recovery: boolean }) {
  const { i18n } = useTranslation();
  const ar = i18n.language === 'ar';
  const L = (a: string, e: string) => (ar ? a : e);
  const [view, setView] = useState<View>('choose');
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sentMsg, setSentMsg] = useState('');
  const methods = useLoginMethods();

  // لو الإيميل هو الطريقة الوحيدة الشغالة: نفتح على خانة الإيميل علطول من غير شاشة اختيار
  useEffect(() => { if (open) { setView(recovery ? 'newpass' : methods.google ? 'choose' : 'email'); setErr(''); setPw(''); } }, [open, recovery, methods.google]);

  const Back = ar ? ArrowRight : ArrowLeft;
  const run = async (fn: () => Promise<void>) => { setBusy(true); setErr(''); try { await fn(); } catch (e) { setErr(errText(e, ar)); } finally { setBusy(false); } };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    void run(async () => {
      const em = email.trim();
      if (view === 'forgot') {
        const { error } = await supabaseImplicit.auth.resetPasswordForEmail(em, { redirectTo: getOAuthRedirectTo() });
        if (error) throw error;
        setSentMsg(L('بعتنالك لينك على إيميلك لتغيير الباسورد. شوف الـ Inbox والـ Spam.', 'We sent a reset link to your email. Check Inbox and Spam.'));
        setView('sent');
      } else if (view === 'newpass') {
        const { error } = await supabase.auth.updateUser({ password: pw });
        if (error) throw error;
        onClose();
      } else if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email: em, password: pw });
        if (error) throw error;
        onClose();
      } else {
        const { data, error } = await supabaseImplicit.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: getOAuthRedirectTo() } });
        if (error) throw error;
        if (data.session) { onClose(); return; }
        // الإيميل عنده حساب بالفعل: سوبابيز بترجّع نجاح من غير ما تبعت أي رسالة (حماية من كشف الحسابات).
        // من غير السطر ده المستخدم بيشوف «شوف إيميلك» ومفيش إيميل بيوصل خالص.
        if ((data.user?.identities ?? []).length === 0) {
          setMode('in');
          setView('email');
          setErr(L('الإيميل ده عنده حساب بالفعل. اكتب الباسورد بتاعه وسجّل دخول — أو اضغط «نسيت الباسورد» لو مش فاكره.', 'This email already has an account. Enter its password to sign in — or tap “Forgot password” if you do not remember it.'));
          return;
        }
        setSentMsg(L('بعتنالك رسالة تأكيد على إيميلك. اضغط اللينك وبعدين سجّل دخول. شوف الـ Spam كمان.', 'We sent a confirmation email. Tap the link, then sign in. Check Spam too.'));
        setView('sent');
      }
    });
  };

  const inputCls = 'min-h-[44px] w-full rounded-btn border border-default bg-cream px-4 text-espresso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold';
  const title = view === 'choose' ? L('سجّل دخولك', 'Sign in') : view === 'forgot' ? L('نسيت الباسورد', 'Forgot password') : view === 'newpass' ? L('باسورد جديد', 'New password') : view === 'sent' ? L('شوف إيميلك', 'Check your email') : mode === 'in' ? L('دخول بالإيميل', 'Sign in with email') : L('حساب جديد بالإيميل', 'Create account with email');

  return (
    <Sheet open={open} title={title} onClose={onClose}>
      {view === 'choose' && (
        <div className="flex flex-col gap-3">
          {methods.google ? <GoogleSignInButton variant="white" label={L('كمّل بجوجل', 'Continue with Google')} onClick={() => void onGoogle()} /> : null}
          {methods.google && methods.email ? <div className="flex items-center gap-3 text-xs text-ink/70"><span className="h-px flex-1 bg-espresso/10" />{L('أو', 'or')}<span className="h-px flex-1 bg-espresso/10" /></div> : null}
          {methods.email ? <button type="button" onClick={() => setView('email')} className="inline-flex min-h-12 flex-col items-center justify-center gap-2 rounded-btn border-2 border-espresso/15 bg-white px-5 py-3 font-bold text-espresso transition hover:border-gold hover:bg-sand/30">
            <span className="inline-flex items-center gap-3"><Mail className="size-5 text-gold" />{L('كمّل بإيميل وباسورد', 'Continue with email & password')}</span>
            <MailProviderIcons />
          </button> : null}
        </div>
      )}
      {(view === 'email' || view === 'forgot' || view === 'newpass') && (
        <form onSubmit={submit} className="flex flex-col gap-3">
          {view !== 'newpass' && (
            <button type="button" onClick={() => { setView(view === 'forgot' ? 'email' : 'choose'); setErr(''); }} className="inline-flex w-fit items-center gap-1 text-sm text-ink hover:text-espresso"><Back className="size-4" />{L('رجوع', 'Back')}</button>
          )}
          {view !== 'newpass' && (
            <div className="rounded-btn bg-sand/40 p-3">
              <div className="flex justify-center gap-4">
                {MAILS.map((m) => (
                  <div key={m.k} className="flex flex-col items-center gap-1">
                    <span className="flex size-10 items-center justify-center rounded-full text-lg font-bold" style={{ background: m.bg, color: m.fg }} aria-hidden>{m.ch}</span>
                    <span className="text-[11px] text-ink">{ar ? m.ar : m.en}</span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-center text-xs text-ink">{L('استخدم إيميل شغّال، هتوصلك عليه رسالة تأكيد.', 'Use a working email, we send a confirmation to it.')}</p>
            </div>
          )}
          {view !== 'newpass' && (
            <input type="email" required autoComplete="email" inputMode="email" dir="ltr" placeholder="name@gmail.com" aria-label={L('الإيميل', 'Email')} value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          )}
          {view !== 'forgot' && (
            <div className="relative" dir="ltr">
              <input type={show ? 'text' : 'password'} required minLength={6} autoComplete={mode === 'in' && view === 'email' ? 'current-password' : 'new-password'} dir="ltr" placeholder={view === 'newpass' ? L('الباسورد الجديد', 'New password') : L('الباسورد (6 حروف على الأقل)', 'Password (min 6 characters)')} aria-label={L('الباسورد', 'Password')} value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls + ' pe-11 placeholder:text-start'} />
              <button type="button" aria-label="toggle" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-ink">{show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button>
            </div>
          )}
          {err ? <p role="alert" className="text-sm text-danger">{err}</p> : null}
          <button type="submit" disabled={busy} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-btn border border-gold/40 bg-gold px-5 py-3 font-bold text-espresso shadow-warm hover:brightness-105 disabled:opacity-60">
            {busy ? <Loader2 className="size-5 animate-spin" /> : null}
            {view === 'forgot' ? L('ابعتلي لينك', 'Send reset link') : view === 'newpass' ? L('حفظ الباسورد', 'Save password') : mode === 'in' ? L('دخول', 'Sign in') : L('إنشاء حساب', 'Create account')}
          </button>
          {view === 'email' && (
            <div className="flex flex-col items-center gap-1 text-sm">
              <button type="button" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(''); }} className="font-semibold text-espresso underline-offset-2 hover:underline">
                {mode === 'in' ? L('معنديش حساب؟ سجّل جديد', "No account? Create one") : L('عندي حساب؟ سجّل دخول', 'Have an account? Sign in')}
              </button>
              {mode === 'in' && <button type="button" onClick={() => { setView('forgot'); setErr(''); }} className="text-ink underline-offset-2 hover:underline">{L('نسيت الباسورد؟', 'Forgot password?')}</button>}
            </div>
          )}
        </form>
      )}
      {view === 'sent' && (
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <Mail className="size-10 text-gold" />
          <p className="text-sm text-espresso">{sentMsg}</p>
          <button type="button" onClick={() => { setView('email'); setMode('in'); }} className="text-sm font-semibold text-espresso underline">{L('رجوع لتسجيل الدخول', 'Back to sign in')}</button>
        </div>
      )}
    </Sheet>
  );
}
