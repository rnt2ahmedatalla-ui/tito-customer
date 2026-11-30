import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { formatCairoTime } from '@/lib/time';
import { cn } from '@/lib/cn';

interface SlotGridProps {
  slots: string[];
  selectedSlot: string | null;
  onSelect: (slot: string) => void;
  isLoading: boolean;
  isError: boolean;
  errorDetail?: string;
  onRetry: () => void;
  /** خصم الأوقات الهادية (٪) لكل ميعاد — 0 يعني مفيش */
  discountOf?: (slot: string) => number;
}

export function SlotGrid({ slots, selectedSlot, onSelect, isLoading, isError, errorDetail, onRetry, discountOf }: SlotGridProps) {
  const { t, i18n } = useTranslation();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2 min-[380px]:grid-cols-3 sm:grid-cols-4" aria-live="polite" aria-busy="true">
        {Array.from({ length: 9 }).map((_, i) => (
          <Skeleton key={i} className="h-11" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center" role="alert">
        <p className="text-ink">{t('errors.UNKNOWN')}</p>
        {errorDetail ? <p className="max-w-full break-words px-4 text-[11px] text-ink/50" dir="ltr">{errorDetail}</p> : null}
        <Button variant="secondary" onClick={onRetry}>{t('booking.retry')}</Button>
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <p className="py-8 text-center text-ink" aria-live="polite">
        {t('booking.noSlots')}
      </p>
    );
  }

  return (
    <div
      className="grid grid-cols-2 gap-2 min-[380px]:grid-cols-3 sm:grid-cols-4"
      role="listbox"
      aria-label={t('a11y.slotGrid')}
      aria-live="polite"
    >
      {slots.map((slot) => {
        const isSelected = selectedSlot === slot;
        const off = discountOf?.(slot) ?? 0;
        return (
          <button
            key={slot}
            type="button"
            role="option"
            aria-selected={isSelected}
            onClick={() => onSelect(slot)}
            className={cn(
              'relative min-h-11 rounded-btn border px-1 text-sm font-semibold font-latin transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-brand',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2',
              isSelected ? 'border-gold bg-gold text-espresso' : 'border-default bg-cream text-espresso hover:border-gold',
            )}
          >
            {formatCairoTime(slot, i18n.language)}
            {off > 0 ? (
              <span dir="ltr" className="absolute -top-2 end-1 rounded-full bg-success px-1.5 text-[10px] font-bold leading-4 text-white shadow-sm">
                -{off}%
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
