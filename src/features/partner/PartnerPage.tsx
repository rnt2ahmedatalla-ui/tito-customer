import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, Clock, Repeat, Star, TrendingUp, Users } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatEGP } from '@/lib/money';
import { rpc, useL } from '@/features/growth/useGrowth';

type Month = { month: string; revenue: number; services: number; products: number; expenses: number; profit: number; bookings: number; customers: number };
type Snap = {
  error?: string; shop: string; label: string | null; since: string; as_of: string;
  months: Month[]; this_month: Month; last_month: Month; days_left: number; days_in_month: number;
  kpi: { completed_90d: number; customers_90d: number; returning_pct: number | null; avg_ticket: number | null; no_show_pct: number | null;
    rating: number | null; reviews: number; occupancy_pct: number | null; open_hours_4w: number; booked_hours_4w: number };
};

function useNoIndex() {
  useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex,nofollow';
    document.head.appendChild(m);
    return () => m.remove();
  }, []);
}

/** صفحة الشريك/المستثمر: أرقام المحل الحقيقية (مجمّعة، من غير أي بيانات عملاء)، قراءة بس، بتتحدث لوحدها */
export default function PartnerPage() {
  useNoIndex();
  const { token = '' } = useParams();
  const { ar, L } = useL();
  const q = useQuery({
    queryKey: ['partner', token],
    enabled: token.length >= 32,
    queryFn: async () => {
      const { data, error } = await rpc('partner_snapshot', { p_token: token });
      if (error) throw error;
      return data as Snap;
    },
    refetchInterval: 5 * 60_000,
  });
  const s = q.data;
  const nf = (n: number) => new Intl.NumberFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB').format(n);
  const mLabel = (iso: string, long = false) => new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', { month: long ? 'long' : 'short', year: long ? 'numeric' : undefined, timeZone: 'UTC' }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));

  if (q.isLoading || (!s && token.length >= 32 && !q.isError)) return <PageShell><Skeleton className="h-96" /></PageShell>;
  if (!s || s.error) {
    return <PageShell><p className="py-16 text-center text-ink">{L('اللينك ده مش شغال. اطلب لينك جديد من صاحب المحل.', 'This link is not active. Ask the owner for a new one.')}</p></PageShell>;
  }

  const k = s.kpi;
  const elapsed = Math.max(1, s.days_in_month - s.days_left);
  const projected = Math.round((s.this_month.revenue / elapsed) * s.days_in_month);
  const growth = s.last_month.revenue > 0 ? Math.round(((projected - s.last_month.revenue) / s.last_month.revenue) * 100) : null;
  const max = Math.max(1, ...s.months.map((m) => Math.max(m.revenue, m.expenses)));
  const stats: Array<[typeof Users, string, string, string?]> = [
    [CalendarCheck, L('خدمات خلصت (90 يوم)', 'Services done (90d)'), nf(k.completed_90d)],
    [Users, L('عملاء (90 يوم)', 'Customers (90d)'), nf(k.customers_90d)],
    [Repeat, L('بيرجعوا تاني', 'Come back'), k.returning_pct != null ? `${k.returning_pct}%` : '–', L('من عملاء الـ90 يوم جم مرتين أو أكتر', 'of 90-day customers came 2+ times')],
    [Clock, L('الإشغال', 'Occupancy'), k.occupancy_pct != null ? `${k.occupancy_pct}%` : '–', L(`${nf(k.booked_hours_4w)} من ${nf(k.open_hours_4w)} ساعة مفتوحة (4 أسابيع)`, `${k.booked_hours_4w} of ${k.open_hours_4w} open hours (4 weeks)`)],
    [Star, L('التقييم', 'Rating'), k.rating != null ? `${Number(k.rating).toFixed(1)} ★` : '–', L(`${nf(k.reviews)} تقييم`, `${k.reviews} reviews`)],
    [TrendingUp, L('متوسط الفاتورة', 'Avg ticket'), k.avg_ticket != null ? formatEGP(Number(k.avg_ticket)) : '–', k.no_show_pct != null ? L(`الغياب ${k.no_show_pct}%`, `No-show ${k.no_show_pct}%`) : undefined],
  ];

  return (
    <PageShell>
      <div className="space-y-4">
        <div className="keep-light-tokens relative overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-[#4a2a17] via-[#341A0E] to-[#1f0e06] p-5 text-cream shadow-warm-raised">
          <span className="pointer-events-none absolute -end-10 -top-10 size-40 rounded-full bg-gold/15 blur-2xl" aria-hidden />
          <p className="text-xs tracking-[0.3em] text-cream/60">{(s.shop || "TITO'S STUDIO").toUpperCase()}</p>
          <h1 className="mt-1 text-xl font-bold">{s.label ? L(`أرقام المحل — لـ ${s.label}`, `Shop numbers — for ${s.label}`) : L('أرقام المحل', 'Shop numbers')}</h1>
          <p className="mt-1 text-xs text-cream/70">{L(`شغالين من ${mLabel(s.since, true)} · الأرقام حقيقية وبتتحدث لوحدها`, `Open since ${mLabel(s.since, true)} · live numbers`)}</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[11px] text-cream/60">{L('إيراد الشهر ده لحد النهارده', 'Revenue this month so far')}</p>
              <p className="font-latin text-2xl font-bold text-gold">{formatEGP(s.this_month.revenue)}</p>
            </div>
            <div>
              <p className="text-[11px] text-cream/60">{L('متوقع آخر الشهر', 'Projected month-end')}</p>
              <p className="font-latin text-2xl font-bold">{formatEGP(projected)}</p>
              {growth != null ? <p className={`text-[11px] font-semibold ${growth >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{growth >= 0 ? '▲' : '▼'} {Math.abs(growth)}% {L('عن الشهر اللي فات', 'vs last month')}</p> : null}
            </div>
          </div>
        </div>

        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {stats.map(([Icon, label, v, sub]) => (
            <div key={label} className="rounded-card border border-default bg-white p-3 shadow-warm">
              <p className="flex items-center gap-1.5 text-[11px] text-ink"><Icon className="size-3.5 text-gold" aria-hidden />{label}</p>
              <p className="mt-1 font-latin text-xl font-bold text-espresso">{v}</p>
              {sub ? <p className="text-[10px] leading-4 text-ink">{sub}</p> : null}
            </div>
          ))}
        </section>

        <section className="rounded-card border border-default bg-white p-4 shadow-warm">
          <h2 className="font-semibold text-espresso">{L('الإيراد والمصاريف كل شهر', 'Revenue and expenses by month')}</h2>
          <div className="mt-3 flex h-40 items-end gap-2" dir="ltr">
            {s.months.map((m) => (
              <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-32 w-full items-end justify-center gap-0.5">
                  <div className="w-1/2 rounded-t bg-gold" style={{ height: `${Math.max(2, (m.revenue / max) * 128)}px` }} title={`${m.revenue}`} />
                  <div className="w-1/2 rounded-t bg-espresso/30" style={{ height: `${Math.max(2, (m.expenses / max) * 128)}px` }} title={`${m.expenses}`} />
                </div>
                <span className="text-[10px] text-ink">{mLabel(m.month)}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 flex gap-3 text-[11px] text-ink"><span className="inline-flex items-center gap-1"><i className="inline-block size-2.5 rounded-sm bg-gold" />{L('إيراد', 'Revenue')}</span><span className="inline-flex items-center gap-1"><i className="inline-block size-2.5 rounded-sm bg-espresso/30" />{L('مصاريف', 'Expenses')}</span></p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-[11px] text-ink"><th className="py-1 text-start font-medium">{L('الشهر', 'Month')}</th><th className="text-end font-medium">{L('إيراد', 'Revenue')}</th><th className="text-end font-medium">{L('ربح', 'Profit')}</th><th className="text-end font-medium">{L('خدمات', 'Services')}</th></tr></thead>
              <tbody>
                {[...s.months].reverse().map((m) => (
                  <tr key={m.month} className="border-t border-default">
                    <td className="py-1.5">{mLabel(m.month, true)}</td>
                    <td className="text-end font-latin">{formatEGP(m.revenue)}</td>
                    <td className={`text-end font-latin ${m.profit < 0 ? 'text-danger' : 'text-success'}`}>{formatEGP(m.profit)}</td>
                    <td className="text-end font-latin">{nf(m.bookings)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <p className="px-1 text-center text-[11px] leading-5 text-ink">
          {L('الإيراد = الخدمات اللي خلصت + المنتجات اللي اتسلمت. المصاريف = مصاريف المحل (من غير سحب صاحب المحل). الصفحة دي للقراية بس ومفيهاش أي بيانات عملاء.', 'Revenue = completed services + delivered products. Expenses = shop expenses (excluding owner draws). Read-only, no customer data.')}
        </p>
      </div>
    </PageShell>
  );
}
