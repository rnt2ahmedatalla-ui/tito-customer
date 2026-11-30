import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Scissors } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { galleryUrl } from '@/features/gallery/useGallery';
import { useServices } from '@/features/home/useHomeData';
import { formatEGP } from '@/lib/money';
import { useGrowthFlags, useL, useStyles, type StyleRow, type StylePhoto } from './useGrowth';

type Full = StyleRow & { photos: StylePhoto[] };

/** عنوان الصفحة ووصفها وبيانات جوجل — بيرجعوا زي ما كانوا لما تخرج */
function useSeo(title: string, desc: string, jsonLd?: object) {
  useEffect(() => {
    const prevTitle = document.title;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const created = !meta;
    if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); }
    const prevDesc = meta.content;
    document.title = title;
    meta.content = desc.slice(0, 160);
    let ld: HTMLScriptElement | null = null;
    if (jsonLd) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.text = JSON.stringify(jsonLd); document.head.appendChild(ld); }
    return () => {
      document.title = prevTitle;
      if (created) meta?.remove(); else if (meta) meta.content = prevDesc;
      ld?.remove();
    };
  }, [title, desc, jsonLd]);
}

function usePrice() {
  const services = useServices();
  return (s: StyleRow) => s.price_from ?? (services.data ?? []).find((x) => x.id === s.service_id)?.price_egp ?? null;
}

export function StylesList() {
  const { ar, L } = useL();
  const flags = useGrowthFlags();
  const styles = useStyles(!!flags.data?.styles_enabled);
  const price = usePrice();
  useSeo(L("قصّات Tito's Studio", "Tito's Studio styles"), L('شوف القصّات بالصور والأسعار واحجز اللي عجبتك بضغطة.', 'Browse our cuts with photos and prices and book in one tap.'));
  if (flags.isLoading || styles.isLoading) return <PageShell><Skeleton className="h-72" /></PageShell>;
  if (!flags.data?.styles_enabled || !(styles.data ?? []).length) return <PageShell><p className="py-16 text-center text-ink">{L('مفيش قصّات متاحة دلوقتي', 'No styles yet')}</p></PageShell>;
  return (
    <PageShell>
      <h1 className="flex items-center gap-2 text-2xl font-bold text-espresso"><Scissors className="size-6 text-gold" />{L('القصّات', 'Styles')}</h1>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(styles.data ?? []).map((s) => {
          const cover = s.photos[0];
          const p = price(s);
          return (
            <Link key={s.id} to={`/styles/${s.slug}`} className="group overflow-hidden rounded-card border border-default bg-white shadow-warm transition-transform active:scale-[0.98]">
              <span className="block aspect-[4/5] overflow-hidden bg-sand">{cover ? <img src={galleryUrl(cover.thumb_path)} alt={ar ? s.title_ar : s.title_en || s.title_ar} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" /> : null}</span>
              <span className="block p-2.5">
                <span className="block font-semibold text-espresso">{ar ? s.title_ar : s.title_en || s.title_ar}</span>
                {p != null ? <span className="block font-latin text-xs text-bark">{L('من ', 'from ')}{formatEGP(Number(p))}</span> : null}
              </span>
            </Link>
          );
        })}
      </div>
    </PageShell>
  );
}

export function StyleDetail() {
  const { slug = '' } = useParams();
  const { ar, L } = useL();
  const flags = useGrowthFlags();
  const styles = useStyles(!!flags.data?.styles_enabled);
  const price = usePrice();
  const s = (styles.data ?? []).find((x) => x.slug === slug) as Full | undefined;
  const [i, setI] = useState(0);
  const title = s ? (ar ? s.title_ar : s.title_en || s.title_ar) : '';
  const desc = s ? (ar ? s.desc_ar : s.desc_en || s.desc_ar) ?? '' : '';
  const p = s ? price(s) : null;
  const shop = flags.data?.shop_name || "Tito's Studio";
  const jsonLd = useMemo(() => (s ? {
    '@context': 'https://schema.org', '@type': 'Service', name: title, description: desc || undefined,
    provider: { '@type': 'HairSalon', name: shop, url: location.origin },
    image: s.photos.map((x) => galleryUrl(x.full_path || x.thumb_path)),
    offers: p != null ? { '@type': 'Offer', price: Number(p), priceCurrency: 'EGP' } : undefined,
  } : undefined), [s, title, desc, p, shop]);
  useSeo(s ? `${title} · Tito's Studio` : "Tito's Studio", desc || title, jsonLd);
  if (flags.isLoading || styles.isLoading) return <PageShell><Skeleton className="h-96" /></PageShell>;
  if (!s) return <PageShell><p className="py-16 text-center text-ink">{L('القصّة دي مش موجودة', 'Style not found')}</p><Link to="/styles" className="block text-center font-semibold text-bark underline">{L('كل القصّات', 'All styles')}</Link></PageShell>;
  const shown = s.photos[Math.min(i, s.photos.length - 1)];
  const bookTo = s.service_id ? `/book?service=${s.service_id}&step=datetime` : '/book';
  return (
    <PageShell withActionBar>
      <div className="md:grid md:grid-cols-2 md:items-start md:gap-8">
        <div>
          <div className="overflow-hidden rounded-card bg-sand">
            {shown ? <img src={galleryUrl(shown.full_path || shown.thumb_path)} alt={title} className="aspect-square w-full object-cover md:aspect-[4/5] md:max-h-[72vh]" /> : <div className="aspect-square md:aspect-[4/5]" />}
          </div>
          {s.photos.length > 1 ? (
            <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
              {s.photos.map((ph, k) => (
                <button key={ph.id} type="button" aria-label={`${k + 1}`} onClick={() => setI(k)} className={`size-16 shrink-0 overflow-hidden rounded-btn ring-2 ${k === i ? 'ring-gold' : 'ring-transparent'}`}>
                  <img src={galleryUrl(ph.thumb_path)} alt="" loading="lazy" className="size-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="md:sticky md:top-24">
          <h1 className="mt-4 text-2xl font-bold text-espresso md:mt-0 md:text-3xl">{title}</h1>
          {p != null ? <p className="mt-1 font-latin text-lg font-semibold text-bark">{L('يبدأ من ', 'From ')}{formatEGP(Number(p))}</p> : null}
          {desc ? <p className="mt-3 whitespace-pre-line leading-relaxed text-ink">{desc}</p> : null}
          <div className="mt-6">
            <Link to={bookTo} className="block"><Button fullWidth size="lg" className="shadow-warm-raised">{L('احجز القصّة دي', 'Book this style')}</Button></Link>
          </div>
          <Link to="/styles" className="mb-4 mt-4 inline-flex min-h-10 items-center text-sm font-semibold text-bark underline-offset-4 hover:underline">{L('كل القصّات', 'All styles')}</Link>
        </div>
      </div>
    </PageShell>
  );
}
