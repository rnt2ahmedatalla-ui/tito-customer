import { normalizePhone } from '@/lib/phone';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MessageCircle, Search } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { supabase } from '@/lib/supabase';
import { buildWhatsAppUrl } from '@/lib/urls';
import { useSettings } from '@/features/home/useHomeData';
import { useCancelSettings } from './cancelSettings';
import { readLoginMethods } from '@/lib/loginMethods';

/**
 * صفحة «حجزي»: الزبون اللي حجز من غير حساب يكتب رقمه + كود الحجز (٤ أرقام)
 * من أي موبايل، ونوديه على صفحة حجزه اللي فيها الإلغاء وتأكيد الحضور.
 */
export default function MyBookingPage() {
  const { i18n } = useTranslation();
  const ar = !i18n.language?.startsWith('en');
  const L = (a: string, e: string) => (ar ? a : e);
  const cancel = useCancelSettings();
  const settings = useSettings();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const digits = normalizePhone(phone);
  const phoneOk = /^01[0125]\d{8}$/.test(digits);
  const codeOk = /^\d{4}$/.test(code);
  const whatsapp = settings.data?.shop_whatsapp
    ? buildWhatsAppUrl(settings.data.shop_whatsapp, L('أهلاً، عايز ألغي أو أعدّل حجزي ومش لاقي الكود', "Hi, I want to cancel or change my booking and I can't find the code"))
    : null;

  const submit = async () => {
    if (!phoneOk) { setErr(L('اكتب رقم موبايل مصري صح (11 رقم يبدأ بـ 01)', 'Enter a valid Egyptian mobile (11 digits, starts with 01)')); return; }
    if (!codeOk) { setErr(L('اكتب كود الحجز (٤ أرقام)', 'Enter the 4-digit booking code')); return; }
    setErr(null);
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('booking_by_phone_code' as never, { p_phone: digits, p_code: code } as never);
      if (error) throw error;
      const r = data as { ok?: boolean; token?: string };
      if (!r?.ok || !r.token) throw new Error('NOT_FOUND');
      navigate(`/attend/${r.token}`, { replace: true });
    } catch (e) {
      const msg = String((e as { message?: string })?.message ?? e);
      setErr(
        /NOT_FOUND/.test(msg)
          ? L('الرقم أو الكود مش مظبوط. اتأكد من الاتنين وجرّب تاني.', 'The number or the code is not right. Check both and try again.')
          : /TOO_MANY_TRIES/.test(msg)
            ? L('محاولات كتير غلط. جرّب بعد شوية أو كلّمنا على واتساب.', 'Too many wrong tries. Try again shortly or message us on WhatsApp.')
            : /CANCEL_CODE_OFF/.test(msg)
              ? L('البحث بالكود مقفول دلوقتي. كلّمنا على واتساب.', 'Looking up by code is off right now. Message us on WhatsApp.')
              : /BAD_INPUT/.test(msg)
                ? L('اتأكد من الرقم والكود', 'Check the number and the code')
                : L('حصلت مشكلة، اتأكد من النت وجرّب تاني', 'Something went wrong, check your connection and try again'),
      );
    } finally {
      setBusy(false);
    }
  };

  const lookupOff = settings.data ? !readLoginMethods(settings.data as Record<string, unknown>).lookup : false;
  if ((cancel.ready && !cancel.code) || lookupOff) {
    return (
      <PageShell>
        <section role="alert" className="mx-auto mt-6 max-w-md rounded-card border border-default bg-white p-6 text-center">
          <p className="text-base font-semibold text-espresso">{L('البحث بكود الحجز مقفول دلوقتي', 'Booking-code lookup is off right now')}</p>
          <p className="mt-1 text-sm text-ink">{L('كلّمنا على واتساب ونظبطلك الحجز.', 'Message us on WhatsApp and we will sort out your booking.')}</p>
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-btn bg-[#25D366] px-4 text-sm font-semibold text-white">
              <MessageCircle className="size-4" aria-hidden />
              {L('كلّمنا على واتساب', 'Message us on WhatsApp')}
            </a>
          ) : null}
        </section>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <h1 className="text-2xl font-bold text-espresso">{L('حجزي', 'My booking')}</h1>
      <p className="mt-1 text-sm text-ink">
        {L(
          'لو حجزت من غير حساب: اكتب رقم موبايلك وكود الحجز اللي ظهرلك آخر الحجز، وتقدر تلغي أو تتأكد إنك جاي من أي موبايل.',
          'If you booked without an account: enter your mobile number and the booking code you got at the end of booking to cancel or confirm you are coming, from any phone.',
        )}
      </p>
      <form
        className="mt-5 space-y-3 rounded-card border border-default bg-white p-4 shadow-2xs"
        onSubmit={(e) => { e.preventDefault(); void submit(); }}
      >
        <Input
          label={L('رقم موبايلك', 'Your mobile number')}
          type="tel"
          inputMode="tel"
          dir="ltr"
          autoComplete="tel"
          placeholder="01xxxxxxxxx"
          maxLength={26}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Input
          label={L('كود الحجز (٤ أرقام)', 'Booking code (4 digits)')}
          inputMode="numeric"
          dir="ltr"
          autoComplete="one-time-code"
          placeholder="0000"
          maxLength={4}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
        />
        {err ? <p role="alert" className="rounded-btn bg-danger/10 p-2 text-sm text-danger">{err}</p> : null}
        <Button type="submit" fullWidth size="lg" loading={busy}>
          <Search className="size-4" aria-hidden />
          {L('دوّر على حجزي', 'Find my booking')}
        </Button>
      </form>
      <div className="mt-4 space-y-2 text-sm text-ink">
        <p>
          {L('نسيت الكود؟ ', 'Forgot the code? ')}
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
              {L('كلّمنا على واتساب', 'Message us on WhatsApp')}
            </a>
          ) : null}
        </p>
        <p>
          {L('عندك حساب على الموقع؟ ', 'Have an account? ')}
          <Link to="/bookings" className="font-semibold underline underline-offset-4">{L('حجوزاتك من هنا', 'Your bookings are here')}</Link>
        </p>
      </div>
    </PageShell>
  );
}
