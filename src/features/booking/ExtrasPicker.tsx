import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatEGP } from '@/lib/money';
import { ServiceIcon } from '@/components/ServiceIcon';

export type PickerExtra = { id: string; name_ar: string; name_en?: string | null; price_egp: number | string; duration_minutes?: number | null; icon?: string | null };

/**
 * اختيار الإضافات — شكل واحد في كل الموقع (الحجز العادي، الحجز الجماعي، أي مكان تاني):
 * مربعات صغيرة بأيقونة واسم وسعر، صفين بس ظاهرين و«كمان N» للباقي، وسطر ملخص بالإجمالي والوقت.
 */
export function ExtrasPicker({ extras, selected, onToggle, disabled, priceOf, title, compact = false }: {
  extras: PickerExtra[];
  selected: string[];
  onToggle: (id: string) => void;
  disabled?: (id: string) => boolean;
  priceOf?: (e: PickerExtra) => number;
  title?: string;
  compact?: boolean;
}) {
  const { i18n } = useTranslation();
  const ar = !i18n.language || i18n.language.startsWith('ar');
  const [all, setAll] = useState(false);
  if (!extras.length) return null;
  // صفين بس: لحد ١٠ إضافات كلهم ظاهرين (٥ في الصف)، ولو أكتر بيظهر «كمان»
  const SHOW = 10;
  // المختار دايماً ظاهر حتى لو في آخر القايمة
  const visible = all ? extras : extras.filter((e, i) => i < SHOW || selected.includes(e.id));
  const hidden = extras.length - visible.length;
  const price = (e: PickerExtra) => (priceOf ? priceOf(e) : Number(e.price_egp) || 0);
  const chosen = extras.filter((e) => selected.includes(e.id));
  const addPrice = chosen.reduce((t, e) => t + price(e), 0);
  const addMin = chosen.reduce((t, e) => t + (Number(e.duration_minutes) || 0), 0);
  return (
    <div className="space-y-2" data-testid="extras-picker">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-bold text-espresso">{title ?? (ar ? 'ضيف على حلاقتك' : 'Add to your cut')}</p>
        <span className="text-[11.5px] text-ink">
          {chosen.length
            ? (ar ? `${chosen.length} مختارة · +${formatEGP(addPrice)}${addMin ? ` · +${addMin} د` : ''}` : `${chosen.length} picked · +${formatEGP(addPrice)}${addMin ? ` · +${addMin} min` : ''}`)
            : (ar ? 'اختياري' : 'Optional')}
        </span>
      </div>
      <div className={cn('grid gap-1.5', extras.length <= 8 ? 'grid-cols-4' : 'grid-cols-5', 'max-[330px]:grid-cols-4')}>
        {visible.map((e) => {
          const on = selected.includes(e.id);
          const off = disabled?.(e.id) ?? false;
          const name = ar ? e.name_ar : e.name_en || e.name_ar;
          return (
            <button
              key={e.id}
              type="button"
              aria-pressed={on}
              disabled={off}
              title={off ? (ar ? 'الحلاق المختار مش بيعمل الإضافة دي' : 'The chosen barber does not do this') : undefined}
              onClick={() => onToggle(e.id)}
              className={cn(
                'relative flex min-h-[68px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-0.5 py-1.5 text-center transition-[background-color,border-color,transform,opacity] duration-200 active:scale-95',
                off ? 'border-default bg-white opacity-40' : on ? 'border-gold bg-gold/12 shadow-warm' : 'border-default bg-white hover:border-gold/60',
              )}
            >
              <span className={cn('grid size-7 place-items-center rounded-lg transition-colors', on ? 'bg-gold text-espresso' : 'bg-sand text-bark')}><ServiceIcon name={`${e.name_ar} ${e.name_en ?? ''}`} icon={e.icon} className="size-4" /></span>
              <span className="line-clamp-2 w-full break-words text-[11.5px] font-bold leading-[1.15] text-espresso [hyphens:auto]">{name}</span>
              <span dir="ltr" className="font-latin text-[10.5px] font-bold text-bark">+{formatEGP(price(e))}</span>
              {on ? <span className="absolute end-1 top-1 grid size-4 place-items-center rounded-full bg-gold text-espresso"><Check className="size-2.5" strokeWidth={3.5} aria-hidden /></span> : null}
            </button>
          );
        })}
      </div>
      {hidden > 0 || all ? (
        <button type="button" onClick={() => setAll((x) => !x)} aria-expanded={all} className="press flex min-h-9 w-full items-center justify-center gap-1 rounded-xl text-xs font-semibold text-bark">
          {all ? (ar ? 'أقل' : 'Less') : ar ? `كمان ${hidden}` : `${hidden} more`}
          <ChevronDown className={cn('size-3.5 transition-transform', all && 'rotate-180')} aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
