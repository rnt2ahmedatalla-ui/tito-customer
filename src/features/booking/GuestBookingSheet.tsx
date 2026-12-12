import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { supabase } from '@/lib/supabase';
import { extractErrorCode } from '@/lib/errors';
import { buildWhatsAppUrl } from '@/lib/urls';
import { formatCairoDate, formatCairoTime } from '@/lib/time';

/*
 * حجز من غير حساب: اسم + رقم موبايل بس.
 * للي مش فاكر باسورد جوجل، أو معاه آيفون من غير حساب جوجل، أو مش فاهم شاشة الدخول.
 * الحجز بيتأكد على طول والدفع في المحل. بعدها زرار «ابعتلنا على واتساب» (ببلاش، الزبون هو اللي بيبعت)
 * ولينك «إدارة الحجز» (تأكيد الحضور أو الإلغاء) بيتحفظ على الجهاز.
 */
type Props = {
  open: boolean;
  onClose: () => void;
  serviceId: string;
  startAt: string;
  extraIds: string[];
  notes: string | null;
  serviceName: string;
  shopWhatsapp: string | null | undefined;
  onSignInInstead: () => void;
};

type Done = { id: string; token: string; start_at: string; price: number; phone: string };

const GUEST_KEY = 'tito_guest_bookings';
const NAME_KEY = 'tito_guest_profile';

function rememberGuest(d: Done, name: string) {
  try {
    const list = JSON.parse(localStorage.getItem(GUEST_KEY) ?? '[]') as Array<{ token: string; start_at: string }>;
    const keep = list.filter((x) => new Date(x.start_at).getTime() > Date.now() - 86_400_000).slice(-9);
    localStorage.setItem(GUEST_KEY, JSON.stringify([...keep, { token: d.token, start_at: d.start_at }]));
    localStorage.setItem(NAME_KEY, JSON.stringify({ name, phone: d.phone }));
  } catch { /* المتصفح مانع التخزين: عادي */ }
}

function savedGuest(): { name: string; phone: string } {
  try { return { name: '', phone: '', ...(JSON.parse(localStorage.getItem(NAME_KEY) ?? '{}') as object) }; } catch { return { name: '', phone: '' }; }
}

export function GuestBookingSheet(p: Props) {
  const { i18n } = useTranslation();
  const ar = !i18n.language?.startsWith('en');
  const L = (a: string, e: string) => (ar ? a : e);
  const qc = useQueryClient();
  const [name, setName] = useState(() => savedGuest().name);
  const [phone, setPhone] = useState(() => savedGuest().phone);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const digits = phone.replace(/\D/g, '').replace(/^(?:0020|20)(?=1)/, '0');
  const phoneOk = /^01[0125]\d{8}$/.test(digits);
  const nameOk = name.trim().length >= 2;

  const submit = async () => {
    if (!nameOk) { setErr(L('اكتب اسمك', 'Enter your name')); return; }
    if (!phoneOk) { setErr(L('اكتب رقم موبايل مصري صح (11 رقم يبدأ بـ 01)', 'Enter a valid Egyptian mobile (11 digits, starts with 01)')); return; }
    setErr(null);
    setBusy(true);
    try {
      const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
      const { data, error } = await rpc('create_guest_booking', {
        p_name: name.trim(), p_phone: digits, p_service_id: p.serviceId, p_start_at: p.startAt,
        p_extra_ids: p.extraIds, p_notes: p.notes,
      });
      if (error) throw error;
      const d = data as Done;
      rememberGuest(d, name.trim());
      setDone(d);
      void qc.invalidateQueries({ queryKey: ['slots'] });
      void qc.invalidateQueries({ queryKey: ['next_slot'] });
      try { window.dispatchEvent(new Event('tito:booked')); } catch { /* ignore */ }
    } catch (e) {
      const raw = String((e as { message?: string })?.message ?? e);
      const code = extractErrorCode(e);
      setErr(
        /GUEST_HAS_BOOKING/.test(raw) ? L('الرقم ده عليه حجز جاي بالفعل. لو عايز تغيّره كلّمنا على واتساب.', 'This number already has an upcoming booking. Message us on WhatsApp to change it.')
        : /GUEST_BAD_PHONE/.test(raw) ? L('رقم الموبايل مش مظبوط', 'The mobile number is not valid')
        : /GUEST_BAD_NAME/.test(raw) ? L('اكتب اسمك (حرفين على الأقل)', 'Enter your name (at least 2 letters)')
        : code === 'SLOT_TAKEN' || code === 'SLOT_HELD' ? L('المعاد ده لسه اتحجز. ارجع واختار معاد تاني.', 'That time was just taken. Go back and pick another.')
        : code === 'DAY_FULL' ? L('اليوم ده اتملى. اختار يوم تاني.', 'That day is full. Pick another day.')
        : code === 'BLOCKED_USER' ? L('مش قادرين نكمّل الحجز ده. كلّمنا على واتساب.', "We can't complete this booking. Message us on WhatsApp.")
        : code === 'BOOKING_CLOSED' ? L('الحجز مقفول دلوقتي.', 'Booking is closed right now.')
        : code === 'NETWORK' ? L('النت فصل. جرّب تاني.', 'Connection dropped. Try again.')
        : /RATE_LIMITED/.test(raw) ? L('فيه ضغط على الحجز دلوقتي. جرّب كمان شوية.', 'Too many bookings right now. Try again shortly.')
        : /TOO_SOON/.test(raw) ? L('المعاد ده قريب أوي. اختار معاد أبعد شوية.', 'That time is too soon. Pick a later one.')
        : L('حصلت مشكلة. جرّب تاني أو كلّمنا على واتساب.', 'Something went wrong. Try again or message us on WhatsApp.'),
      );
    } finally {
      setBusy(false);
    }
  };

  const when = done ? `${formatCairoDate(done.start_at, i18n.language)} · ${formatCairoTime(done.start_at, i18n.language)}` : '';
  const manage = done ? `${window.location.origin}/attend/${done.token}` : '';
  const waUrl = done && p.shopWhatsapp
    ? buildWhatsAppUrl(p.shopWhatsapp, L(
      `أهلاً، أنا ${name.trim()} 👋\nحجزت ${p.serviceName}\n📅 ${when}\nرقمي: ${done.phone}`,
      `Hi, I'm ${name.trim()} 👋\nI booked ${p.serviceName}\n📅 ${when}\nMy number: ${done.phone}`,
    ))
    : null;

  return (
    <Sheet open={p.open} onClose={p.onClose} title={done ? L('الحجز اتأكد ✓', 'Booking confirmed ✓') : L('احجز برقم موبايلك', 'Book with your mobile number')}>
      {done ? (
        <div className="space-y-4 pb-2 text-center">
          <CheckCircle2 className="mx-auto size-12 text-success" aria-hidden />
          <div>
            <p className="text-lg font-bold text-espresso">{L(`مستنيينك يا ${name.trim().split(/\s+/)[0]}`, `See you, ${name.trim().split(/\s+/)[0]}`)}</p>
            <p className="mt-1 text-ink">{p.serviceName}</p>
            <p className="font-latin font-semibold text-espresso" dir="auto">{when}</p>
            <p className="mt-1 text-sm text-ink">{L('الدفع في المحل', 'Pay at the shop')}</p>
          </div>
          {waUrl ? (
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-btn bg-[#25D366] px-4 font-bold text-white">
              <MessageCircle className="size-5" aria-hidden />{L('ابعتلنا الحجز على واتساب', 'Send us the booking on WhatsApp')}
            </a>
          ) : null}
          <p className="text-xs text-ink">{L('لو حابب تلغي أو تأكد إنك جاي، من هنا (اتحفظ على موبايلك):', 'To cancel or confirm you’re coming (saved on this phone):')}</p>
          <Link to={`/attend/${done.token}`} onClick={p.onClose} className="block break-all rounded-btn border border-default bg-sand/40 px-3 py-2 text-sm font-semibold text-espresso" dir="ltr">{manage.replace(/^https?:\/\//, '')}</Link>
          <Button fullWidth variant="secondary" onClick={() => { p.onClose(); window.location.assign('/'); }}>{L('تمام', 'Done')}</Button>
        </div>
      ) : (
        <form className="space-y-3 pb-2" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <p className="text-sm text-ink">{L('من غير تسجيل دخول ولا باسورد. هنكلمك على الرقم ده لو حصل أي تغيير.', 'No sign-in, no password. We’ll contact you on this number if anything changes.')}</p>
          <Input label={L('اسمك', 'Your name')} autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <Input label={L('رقم موبايلك (واتساب)', 'Your mobile (WhatsApp)')} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="01xxxxxxxxx" maxLength={16} value={phone} onChange={(e) => setPhone(e.target.value)} />
          {err ? <p role="alert" className="rounded-btn bg-danger/10 p-2 text-sm text-danger">{err}</p> : null}
          <Button type="submit" fullWidth size="lg" loading={busy}>{L('أكد الحجز', 'Confirm booking')}</Button>
          <button type="button" onClick={p.onSignInInstead} className="w-full py-1 text-center text-sm font-semibold text-ink underline underline-offset-4">
            {L('عندك حساب؟ ادخل بجوجل', 'Have an account? Sign in with Google')}
          </button>
        </form>
      )}
    </Sheet>
  );
}
