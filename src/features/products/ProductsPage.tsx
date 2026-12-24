import { useMemo, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { CalendarClock, PackageSearch } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatCairoDate, formatCairoTime } from '@/lib/time';
import { useFeatureFlags } from '@/features/extras/useExtras';
import { useSettings } from '@/features/home/useHomeData';
import { CategoryTabs, MyStorePanel, ProductCard, RequestSheet } from './StoreParts';
import { useLang, useStoreCategories, useStoreProducts, useUpcomingBookings } from './useStore';

/** متجر المنتجات: أقسام + شبكة منتجات + طلباتي + «اطلب منتج مش موجود» */
export default function ProductsPage() {
  const { ar, L } = useLang();
  const [sp] = useSearchParams();
  const bookingId = sp.get('booking');
  const flags = useFeatureFlags();
  // الدفع الأونلاين مقفول: مانقولش «أو أونلاين»
  const onlineOn = useSettings().data?.online_payment_enabled === true;
  const cats = useStoreCategories();
  const products = useStoreProducts();
  const upcoming = useUpcomingBookings();
  const [cat, setCat] = useState('all');
  const [reqOpen, setReqOpen] = useState(false);

  const list = useMemo(() => (products.data ?? []).filter((p) => cat === 'all' || p.category_id === cat), [products.data, cat]);
  // الأقسام اللي فيها منتجات بس
  const usedCats = useMemo(() => (cats.data ?? []).filter((c) => (products.data ?? []).some((p) => p.category_id === c.id)), [cats.data, products.data]);
  const catName = useMemo(() => new Map((cats.data ?? []).map((c) => [c.id, ar ? c.name_ar : c.name_en || c.name_ar])), [cats.data, ar]);
  const forBooking = bookingId ? (upcoming.data ?? []).find((b) => b.id === bookingId) : null;

  if (flags.data && !flags.data.products) return <Navigate to="/" replace />;

  return (
    <PageShell>
      <header className="animate-rise mb-5 pt-1">
        <p className="flex items-center gap-2 font-latin text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">
          <span className="h-px w-6 bg-gold/60" aria-hidden />Tito&apos;s Studio · Shop
        </p>
        <h1 className="mt-1.5 text-[1.7rem] font-extrabold leading-tight text-espresso sm:text-4xl">{L('منتجات العناية', 'Grooming essentials')}</h1>
        <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-ink">{onlineOn ? L('اللي بنستخدمه في المحل، تاخده معاك. احجزه واستلمه مع حلاقتك، وادفع كاش أو أونلاين.', 'What we use in the chair, to take home. Reserve it, pick it up with your cut, pay cash or online.') : L('اللي بنستخدمه في المحل، تاخده معاك. احجزه واستلمه وادفع مع حلاقتك.', 'What we use in the chair, to take home. Reserve it, then pick it up and pay with your cut.')}</p>
      </header>

      {forBooking ? (
        <p className="mb-4 flex items-center gap-2 rounded-btn bg-espresso px-3 py-2.5 text-sm text-cream">
          <CalendarClock className="size-4 shrink-0 text-gold" />
          {L('هتاخد اللي تختاره مع حلاقتك', 'Pick-up with your cut on')} {formatCairoDate(forBooking.start_at, ar ? 'ar' : 'en')} · <span className="font-latin" dir="ltr">{formatCairoTime(forBooking.start_at, ar ? 'ar' : 'en')}</span>
        </p>
      ) : null}

      <div className="mb-4 empty:hidden"><MyStorePanel /></div>

      {usedCats.length > 0 ? <div className="mb-4"><CategoryTabs cats={usedCats} value={cat} onChange={setCat} /></div> : null}

      {products.isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-[1.35rem]" />)}
        </div>
      ) : list.length === 0 ? (
        <p className="rounded-card border border-dashed border-default bg-white/60 p-8 text-center text-ink">{L('مفيش منتجات هنا دلوقتي', 'No products here yet')}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {list.map((p, i) => <ProductCard key={p.id} p={p} bookingId={bookingId} catLabel={catName.get(p.category_id ?? '') ?? null} className="animate-rise" style={{ animationDelay: `${Math.min(i, 10) * 45}ms` }} />)}
        </div>
      )}

      <button
        type="button"
        onClick={() => setReqOpen(true)}
        className="mt-6 flex w-full items-center gap-3 rounded-card border border-default bg-white p-4 text-start shadow-warm transition hover:border-gold/60"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-espresso text-gold"><PackageSearch className="size-5" /></span>
        <span className="min-w-0">
          <span className="block font-semibold text-espresso">{L('مش لاقي اللي بتدوّر عليه؟', 'Can’t find what you need?')}</span>
          <span className="block text-sm text-ink">{L('اطلبه وهنبلّغك أول ما يوصل المحل', 'Request it and we’ll notify you when it’s in')}</span>
        </span>
      </button>

      <RequestSheet open={reqOpen} onClose={() => setReqOpen(false)} cats={cats.data ?? []} />
    </PageShell>
  );
}
