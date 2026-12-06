import { useTranslation } from 'react-i18next';
import { Check, Info } from 'lucide-react';
import { formatEGP } from '@/lib/money';
import { cn } from '@/lib/cn';
import { ServiceIcon } from '@/components/ServiceIcon';

export interface ServiceTileData {
  id: string;
  name_ar: string;
  name_en?: string | null;
  price_egp: number | string;
  duration_minutes: number;
  description_ar?: string | null;
  description_en?: string | null;
  location?: string | null;
  icon?: string | null;
}

/**
 * كارت الخدمة المضغوط: نفس شكل ليستة الحجز العادي بالظبط (أيقونة + اسم + سعر·مدة + شيب «تفاصيل»).
 * مستخدم في الحجز العادي والجماعي عشان الشكل يبقى واحد.
 */
export function ServiceTile({
  service,
  selected,
  onSelect,
  index = 0,
  price,
  onDetails,
  detailsSeen = false,
}: {
  service: ServiceTileData;
  selected?: boolean;
  onSelect: () => void;
  index?: number;
  price?: number;
  onDetails?: () => void;
  detailsSeen?: boolean;
}) {
  const { i18n } = useTranslation();
  const isAr = !!i18n.language?.startsWith('ar');
  const name = isAr ? service.name_ar : service.name_en || service.name_ar;
  const descText = (isAr ? service.description_ar : service.description_en || service.description_ar)?.trim();
  const loc = service.location;
  return (
    <div className="relative flex flex-col">
      <button
        type="button"
        aria-pressed={!!selected}
        onClick={onSelect}
        style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
        className={cn(
          'animate-rise relative flex min-h-[7.5rem] flex-1 flex-col items-center justify-center gap-1.5 rounded-card border p-2.5 text-center transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-300 ease-brand active:scale-[0.97]',
          selected ? 'border-gold bg-gold/10 shadow-warm ring-1 ring-gold' : 'border-default bg-white hover:border-gold/50',
        )}
      >
        {selected ? <span className="absolute end-2 top-2 flex size-5 animate-pop items-center justify-center rounded-full bg-gold text-espresso"><Check className="size-3" strokeWidth={3} /></span> : null}
        <span className={cn('flex size-10 items-center justify-center rounded-xl transition-colors duration-300', selected ? 'bg-gold text-espresso' : 'bg-espresso text-gold')}>
          <ServiceIcon name={`${service.name_ar} ${service.name_en ?? ''}`} icon={service.icon ?? undefined} className="size-5" />
        </span>
        <span className="line-clamp-2 text-[13px] font-semibold leading-tight text-espresso">{name}</span>
        {loc && loc !== 'shop' ? (
          <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-semibold text-bark">{loc === 'home' ? (isAr ? '🏠 في البيت' : '🏠 At home') : (isAr ? '🏛️ في القاعة' : '🏛️ At the venue')}</span>
        ) : null}
        <span className="flex items-center gap-1.5 font-latin text-[11px] text-ink">
          <span className="font-bold text-bark">{formatEGP(price ?? Number(service.price_egp))}</span>·<span>{service.duration_minutes}{isAr ? 'د' : 'm'}</span>
        </span>
      </button>
      {descText && onDetails ? (
        <button
          type="button"
          onClick={onDetails}
          className={cn('absolute start-1.5 top-1.5 flex items-center justify-center rounded-full bg-gold/20 text-bark hover:bg-gold/40', detailsSeen ? 'size-5' : 'h-5 gap-0.5 px-1.5 text-[9px] font-semibold')}
          aria-label={isAr ? 'تفاصيل الخدمة' : 'Service details'}
        >
          <Info className="size-3" />{detailsSeen ? null : (isAr ? 'تفاصيل' : 'Details')}
        </button>
      ) : null}
    </div>
  );
}
