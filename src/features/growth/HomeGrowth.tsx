import { Link } from 'react-router-dom';
import { ChevronLeft, Gift, Scissors } from 'lucide-react';
import { galleryUrl } from '@/features/gallery/useGallery';
import { useGrowthFlags, useL, useStyles } from './useGrowth';

/** الرئيسية: شريط القصّات + كارت الهدايا (كل واحد بيظهر بس لو متشغّل من الأدمن) */
export function HomeGrowth() {
  const { ar, L } = useL();
  const f = useGrowthFlags().data;
  const showStyles = !!f?.styles_enabled && f.styles_on_home !== false;
  const styles = useStyles(showStyles);
  const list = showStyles ? styles.data ?? [] : [];
  if (!f?.gift_enabled && !list.length) return null;
  return (
    <section className="mx-auto max-w-5xl space-y-4 px-5 py-6">
      {list.length ? (
        <div>
          <div className="mb-3 flex items-end justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold text-espresso"><Scissors className="size-5 text-gold" />{L('اختار قصّتك', 'Pick your style')}</h2>
            <Link to="/styles" className="inline-flex min-h-10 items-center gap-0.5 text-sm font-semibold text-bark">{L('الكل', 'All')}<ChevronLeft className="size-4 ltr:rotate-180" /></Link>
          </div>
          <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
            {list.slice(0, 10).map((s) => (
              <Link key={s.id} to={`/styles/${s.slug}`} className="w-36 shrink-0 snap-start overflow-hidden rounded-card border border-default bg-white shadow-warm">
                <span className="block aspect-[4/5] bg-sand">{s.photos[0] ? <img src={galleryUrl(s.photos[0].thumb_path)} alt="" loading="lazy" className="size-full object-cover" /> : null}</span>
                <span className="block truncate p-2 text-sm font-semibold text-espresso">{ar ? s.title_ar : s.title_en || s.title_ar}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
      {f?.gift_enabled ? (
        <Link to="/gifts" className="flex items-center gap-3 rounded-card border border-gold/50 bg-gradient-to-br from-gold/15 to-gold/5 p-4 shadow-warm transition-transform active:scale-[0.99]">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-espresso text-gold"><Gift className="size-6" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-espresso">{L('هادي حد بحلاقة 🎁', 'Gift a fresh cut 🎁')}</span>
            <span className="block text-sm text-ink">{ar ? f.gift_note_ar : f.gift_note_en}</span>
          </span>
          <ChevronLeft className="size-5 shrink-0 text-bark ltr:rotate-180" />
        </Link>
      ) : null}
    </section>
  );
}
