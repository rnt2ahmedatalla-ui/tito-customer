import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Gift } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatEGP } from '@/lib/money';
import { rpc, useL } from './useGrowth';

type View = { code: string; amount: number; balance: number; status: 'pending' | 'active' | 'used' | 'cancelled' | 'expired'; expires_at: string | null; recipient_name: string | null; message: string | null; buyer_name: string | null } | null;

/** صفحة الهدية اللي بتوصل للي اتهادى: المبلغ والرسالة والرصيد وزرار احجز */
export default function GiftViewPage() {
  const { code = '' } = useParams();
  const { ar, L } = useL();
  const q = useQuery({
    queryKey: ['gift-view', code],
    enabled: code.length >= 8,
    queryFn: async () => {
      const { data, error } = await rpc('get_gift_card', { p_code: code });
      if (error) throw error;
      return data as View;
    },
  });
  const g = q.data;
  const date = (iso: string) => new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  return (
    <PageShell>
      {q.isLoading ? <Skeleton className="h-72" /> : !g ? (
        <p className="py-16 text-center text-ink">{L('الكود ده مش موجود — اتأكد إنه مكتوب صح', 'Gift code not found')}</p>
      ) : (
        <div className="space-y-5">
          <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-[#4a2a17] via-[#341A0E] to-[#1f0e06] p-6 text-center text-cream shadow-warm-raised">
            <span className="pointer-events-none absolute -end-10 -top-10 size-40 rounded-full bg-gold/15 blur-2xl" aria-hidden />
            <Gift className="mx-auto size-12 text-gold" aria-hidden />
            <p className="mt-3 text-sm text-cream/70">{g.recipient_name ? L(`${g.recipient_name}، ليك هدية`, `${g.recipient_name}, a gift for you`) : L('ليك هدية', 'A gift for you')}{g.buyer_name ? L(` من ${g.buyer_name}`, ` from ${g.buyer_name}`) : ''}</p>
            <p className="mt-1 font-latin text-5xl font-bold text-gold">{formatEGP(Number(g.amount))}</p>
            <p className="mt-1 text-xs tracking-[0.3em] text-cream/60">TITO&apos;S STUDIO</p>
            {g.message ? <p className="mx-auto mt-4 max-w-xs text-base leading-relaxed text-cream">«{g.message}»</p> : null}
            <p dir="ltr" className="mt-5 inline-block rounded-full border border-gold/40 px-4 py-1.5 font-latin text-sm font-bold tracking-widest text-gold">{g.code}</p>
          </div>
          {g.status === 'active' ? (
            <>
              <p className="text-center text-sm text-ink">
                {Number(g.balance) < Number(g.amount) ? L(`الرصيد الباقي ${formatEGP(Number(g.balance))}`, `Remaining ${formatEGP(Number(g.balance))}`) : L('الكارت جاهز للاستخدام', 'Ready to use')}
                {g.expires_at ? L(` · صالح لحد ${date(g.expires_at)}`, ` · valid until ${date(g.expires_at)}`) : ''}
              </p>
              <Link to="/book" className="block"><Button fullWidth size="lg">{L('احجز دلوقتي', 'Book now')}</Button></Link>
              <p className="text-center text-xs text-ink">{L('قول الكود في المحل وهيتخصم من الرصيد.', 'Show the code at the shop and it will be deducted.')}</p>
            </>
          ) : (
            <p className="rounded-card border border-default bg-white p-4 text-center text-sm text-ink">
              {g.status === 'pending' ? L('الكارت لسه متفعّلش — هيتفعّل أول ما الدفع يوصل.', 'Not activated yet.') : g.status === 'used' ? L('الكارت ده اتصرف بالكامل.', 'This card has been fully used.') : g.status === 'expired' ? L('مدة الكارت خلصت.', 'This card has expired.') : L('الكارت ده ملغي.', 'This card was cancelled.')}
            </p>
          )}
        </div>
      )}
    </PageShell>
  );
}
