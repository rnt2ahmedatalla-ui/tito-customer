import { normalizePhone } from '@/lib/phone';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Copy, Gift, MessageCircle, Share2 } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { SignInButton } from '@/components/auth/SignInButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/profile/useAuth';
import { cn } from '@/lib/cn';
import { formatEGP } from '@/lib/money';
import { from, rpc, useGrowthFlags, useL } from './useGrowth';

type MyCard = { id: string; code: string; amount_egp: number; balance_egp: number; status: 'pending' | 'active' | 'used' | 'cancelled'; recipient_name: string | null; recipient_phone: string | null; message: string | null; expires_at: string | null; created_at: string };
const field = 'min-h-12 w-full rounded-btn border border-default bg-white px-3';

export function giftShareText(c: { code: string; amount_egp: number; recipient_name: string | null; message: string | null }, ar: boolean) {
  const url = `${location.origin}/gift/${c.code}`;
  return ar
    ? `🎁 ${c.recipient_name ? `${c.recipient_name}، ` : ''}ليك هدية من Tito's Studio بقيمة ${Number(c.amount_egp)} جنيه${c.message ? `\n«${c.message}»` : ''}\nالكود: ${c.code}\n${url}`
    : `🎁 ${c.recipient_name ? `${c.recipient_name}, ` : ''}you've got a gift from Tito's Studio worth ${Number(c.amount_egp)} EGP${c.message ? `\n"${c.message}"` : ''}\nCode: ${c.code}\n${url}`;
}

export default function GiftsPage() {
  const { ar, L } = useL();
  const qc = useQueryClient();
  const { user, signIn } = useAuth();
  const flags = useGrowthFlags();
  const f = flags.data;
  const [amount, setAmount] = useState<number | ''>('');
  const [custom, setCustom] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', msg: '' });
  const mine = useQuery({
    queryKey: ['my-gifts', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await from('gift_cards').select('id,code,amount_egp,balance_egp,status,recipient_name,recipient_phone,message,expires_at,created_at').eq('buyer_id', user!.id).order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as MyCard[];
    },
  });
  const value = amount === '' ? Number(custom) : amount;
  const okAmount = !!f && Number.isFinite(value) && value >= f.gift_min && value <= f.gift_max && (f.gift_custom || f.gift_amounts.includes(value));
  const buy = useMutation({
    mutationFn: async () => {
      const { data, error } = await rpc('request_gift_card', { p_amount: value, p_recipient_name: form.name, p_recipient_phone: normalizePhone(form.phone), p_message: form.msg });
      if (error) throw error;
      return data as { code: string };
    },
    onSuccess: () => {
      toast.success(L('وصل طلبك ✓ — ادفع وهيتفعّل الكارت ويوصلك إشعار بالكود', 'Request sent ✓ — pay and you will get the code'));
      setForm({ name: '', phone: '', msg: '' }); setAmount(''); setCustom('');
      void qc.invalidateQueries({ queryKey: ['my-gifts'] });
    },
    onError: (e) => {
      const m = (e as { message?: string }).message ?? '';
      toast.error(m.includes('TOO_MANY_PENDING') ? L('عندك 3 طلبات مستنية الدفع — ادفعهم الأول', 'You have 3 pending requests') : m.includes('GIFT_AMOUNT') ? L('المبلغ مش مسموح', 'Amount not allowed') : L('حصلت مشكلة، جرّب تاني', 'Something went wrong'));
    },
  });

  if (flags.isLoading) return <PageShell><Skeleton className="h-60" /></PageShell>;
  if (!f?.gift_enabled) {
    return <PageShell><p className="py-16 text-center text-ink">{L('الهدايا مش متاحة دلوقتي', 'Gift cards are not available right now')}</p></PageShell>;
  }
  const share = async (c: MyCard) => {
    const text = giftShareText(c, ar);
    if (navigator.share) { try { await navigator.share({ text }); return; } catch { /* cancelled */ } }
    await navigator.clipboard?.writeText(text);
    toast.success(L('اتنسخ — ابعته لصاحبك', 'Copied'));
  };
  const wa = (c: MyCard) => `https://wa.me/${normalizePhone(c.recipient_phone ?? '').replace(/^0/, '20')}?text=${encodeURIComponent(giftShareText(c, ar))}`;
  const ST: Record<MyCard['status'], string> = { pending: L('مستني الدفع', 'Awaiting payment'), active: L('جاهز ✓', 'Ready ✓'), used: L('اتصرف', 'Used'), cancelled: L('ملغي', 'Cancelled') };

  return (
    <PageShell>
      <div className="rounded-card bg-gradient-to-br from-[#4a2a17] to-[#2b1409] p-5 text-cream shadow-warm-raised">
        <Gift className="size-9 text-gold" aria-hidden />
        <h1 className="mt-2 text-2xl font-bold">{L('هادي حد بحلاقة', 'Gift a fresh cut')}</h1>
        <p className="mt-1 text-sm text-cream/75">{ar ? f.gift_note_ar : f.gift_note_en}</p>
      </div>

      {f.gift_online ? (
        <section className="mt-5 space-y-4">
          <div>
            <p className="mb-2 font-semibold text-espresso">{L('اختار المبلغ', 'Choose an amount')}</p>
            <div className="grid grid-cols-3 gap-2">
              {f.gift_amounts.map((a) => (
                <button key={a} type="button" onClick={() => { setAmount(a); setCustom(''); }} className={cn('min-h-14 rounded-btn border font-latin text-lg font-bold', amount === a ? 'border-gold bg-gold/15 text-espresso' : 'border-default bg-white')}>{a}<span className="ms-1 text-xs font-normal">{L('ج', 'EGP')}</span></button>
              ))}
            </div>
            {f.gift_custom ? (
              <input type="number" inputMode="numeric" className={cn(field, 'mt-2 font-latin')} placeholder={L(`مبلغ تاني (من ${f.gift_min} لـ ${f.gift_max})`, `Other (${f.gift_min}–${f.gift_max})`)} value={custom} onChange={(e) => { setCustom(e.target.value); setAmount(''); }} />
            ) : null}
          </div>
          <input className={field} placeholder={L('اسم اللي هتهاديه', "Recipient's name")} maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input dir="ltr" inputMode="tel" className={cn(field, 'font-latin')} placeholder={L('رقم واتسابه (اختياري)', 'WhatsApp (optional)')} maxLength={26} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <textarea className={cn(field, 'min-h-20 py-2')} placeholder={L('رسالة منك (اختياري)', 'Your message (optional)')} maxLength={300} value={form.msg} onChange={(e) => setForm({ ...form, msg: e.target.value })} />
          {user ? (
            <Button fullWidth size="lg" disabled={!okAmount || !form.name.trim()} loading={buy.isPending} onClick={() => buy.mutate()}>
              {okAmount ? L(`اطلب كارت بـ ${formatEGP(value)}`, `Request a ${formatEGP(value)} card`) : L('اطلب الكارت', 'Request card')}
            </Button>
          ) : (
            <SignInButton onClick={() => void signIn()} />
          )}
          <p className="text-xs text-ink">{L('بعد الطلب ادفع بالطريقة اللي بتدفع بيها الحجز، أو في المحل. أول ما الدفع يوصل بيتفعّل الكارت ويوصلك الكود تبعته لصاحبك.', 'After requesting, pay like you pay for bookings or at the shop. Once paid, the card is activated and you get the code to share.')}{f.gift_valid_days > 0 ? L(` الكارت صالح ${f.gift_valid_days} يوم من التفعيل.`, ` Valid ${f.gift_valid_days} days from activation.`) : ''}</p>
        </section>
      ) : (
        <p className="mt-5 rounded-card border border-default bg-white p-4 text-sm text-ink">{L('كروت الهدايا بتتباع في المحل — اسأل عليها في زيارتك الجاية.', 'Gift cards are sold at the shop — ask on your next visit.')}</p>
      )}

      {user && (mine.data ?? []).length ? (
        <section className="mt-8 space-y-2">
          <h2 className="font-semibold text-espresso">{L('هداياك', 'Your gifts')}</h2>
          {(mine.data ?? []).map((c) => (
            <div key={c.id} className="space-y-2 rounded-card border border-default bg-white p-3">
              <div className="flex items-center gap-2">
                <span className="font-latin text-lg font-bold">{formatEGP(Number(c.amount_egp))}</span>
                <span className="text-sm text-ink">{c.recipient_name ? L(`لـ ${c.recipient_name}`, `for ${c.recipient_name}`) : ''}</span>
                <span className="flex-1" />
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', c.status === 'active' ? 'bg-success/15 text-success' : 'bg-sand')}>{ST[c.status]}</span>
              </div>
              {c.status === 'active' ? (
                <>
                  <p dir="ltr" className="text-center font-latin text-xl font-bold tracking-widest text-espresso">{c.code}</p>
                  <div className="flex gap-2">
                    {c.recipient_phone ? <a href={wa(c)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-btn bg-[#25D366] font-semibold text-white"><MessageCircle className="size-4" />{L('واتساب', 'WhatsApp')}</a> : null}
                    <Button variant="secondary" className="flex-1" onClick={() => void share(c)}><Share2 className="size-4" />{L('ابعت', 'Share')}</Button>
                    <Button variant="ghost" aria-label={L('انسخ', 'Copy')} onClick={() => { void navigator.clipboard?.writeText(c.code); toast.success(L('اتنسخ', 'Copied')); }}><Copy className="size-4" /></Button>
                  </div>
                  {Number(c.balance_egp) < Number(c.amount_egp) ? <p className="text-xs text-ink">{L(`الباقي ${formatEGP(Number(c.balance_egp))}`, `Remaining ${formatEGP(Number(c.balance_egp))}`)}</p> : null}
                </>
              ) : c.status === 'pending' ? <p className="text-xs text-ink">{L('مستني الدفع — بعد ما تدفع هيتفعّل ويوصلك إشعار.', 'Waiting for payment.')}</p> : null}
            </div>
          ))}
        </section>
      ) : null}
      <Link to="/" className="mb-6 mt-8 inline-flex text-sm font-semibold text-bark underline-offset-4 hover:underline">{L('الرئيسية', 'Home')}</Link>
    </PageShell>
  );
}
