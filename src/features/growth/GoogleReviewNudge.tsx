import { Star } from 'lucide-react';
import { useGrowthFlags, useL } from './useGrowth';

/** بعد تقييم عالي: زرار يقيّمنا على جوجل ماب (بيتشغّل ويتقفل من الأدمن) */
export function GoogleReviewNudge({ rating }: { rating: number }) {
  const { ar, L } = useL();
  const f = useGrowthFlags().data;
  if (!f?.greview_enabled || !/^https:\/\//.test(f.greview_url ?? '') || rating < (f.greview_min_stars ?? 5)) return null;
  return (
    <div className="mt-5 animate-rise space-y-3 rounded-card border border-gold/50 bg-gold/10 p-4 text-center">
      <p className="text-sm font-semibold text-espresso">{(ar ? f.greview_text_ar : f.greview_text_en) || L('تقييمك على جوجل بيفرق معانا 🙏', 'A Google review helps us a lot 🙏')}</p>
      <a href={f.greview_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-btn bg-espresso px-4 font-semibold text-cream shadow-warm">
        <Star className="size-5 fill-gold text-gold" aria-hidden />{L('قيّمنا على جوجل', 'Review us on Google')}
      </a>
    </div>
  );
}
