import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { BellRing } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatDateKey, getCairoNow } from '@/lib/time';
import { seasonFor, seasonLocked, type SeasonPeriod } from '@/features/booking/useSeasons';

interface DateStripProps {
  dates: Date[];
  selectedDate: string | null;
  closedDays: Set<number>;
  fullyBookedDays?: Set<string>;
  /** الأيام اللي فيها مواعيد متاحة فعلاً — يوم إجازة اتفتح بمواعيد مايتعرضش كأنه مقفول */
  openDays?: Set<string>;
  waitlistEnabled?: boolean;
  seasons?: SeasonPeriod[];
  /** أيام المستشفى: بتفضل موجودة وتتداس، بس مكتوب عليها «غير متاح» بدل «مكتمل» ومن غير جرس */
  rosterDays?: Set<string>;
  rosterLabel?: string;
  onSelect: (dateKey: string) => void;
}

export function DateStrip({ dates, selectedDate, closedDays, fullyBookedDays, openDays, waitlistEnabled, seasons, rosterDays, rosterLabel, onSelect }: DateStripProps) {
  const { t, i18n } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const todayKey = formatDateKey(getCairoNow());

  // اليوم المختار (من الرابط أو بعد الرجوع) بيتوسّط في الشريط دايماً.
  // المتصفح هو اللي يوسّطه (scrollIntoView) مش offset محسوب: بيحسب اتجاه RTL بنفسه
  // ومابيتأثرش بمقاسات لسه ماستقرّتش.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !selectedDate) return;
    const btn = el.querySelector<HTMLElement>(`[data-day="${selectedDate}"]`);
    if (!btn || el.clientWidth === 0) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce ? 'instant' as ScrollBehavior : 'smooth' });
  }, [selectedDate, dates.length]);

  return (
    <div
      ref={ref}
      className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:scroll-px-0 sm:px-0"
      role="listbox"
      aria-label={t('booking.selectDate')}
    >
      {dates.map((date) => {
        const key = formatDateKey(date);
        const season = seasonFor(seasons, key);
        const locked = seasonLocked(season);
        const isRoster = !locked && (rosterDays?.has(key) ?? false) && (fullyBookedDays?.has(key) ?? false);
        // يوم إجازة أسبوعية (من غير فتحة محفوظة) مينفعش يتعرض «مكتمل» ولا يدّي دعوة قايمة انتظار
        const weekdayClosed = season ? false : (closedDays.has(date.getDay()) && !(openDays?.has(key) ?? false));
        const isFull = !locked && !isRoster && !weekdayClosed && (fullyBookedDays?.has(key) ?? false);
        // اليوم المكتمل يفضل قابل للضغط لو قايمة الانتظار شغالة (العميل يضيف نفسه منها)
        // ويوم المستشفى بنفس الشكل بالظبط، بيتداس عشان يشوف أقرب معاد أو يطلب معاد خاص
        const fullOpen = (isFull && (waitlistEnabled ?? false)) || isRoster;
        // اليوم بيتقفل لو إجازة أو مواعيده خلصت وقايمة الانتظار مقفولة (أيام الموسم المفتوحة بتتجاهل الإجازة الأسبوعية)
        const isClosed = locked || weekdayClosed || (isFull && !fullOpen);
        // اليوم المقفول مش بيتختار خالص (كان بيتحدد دهبي وبعدها يقول «غير متاح»)
        const notSelectable = locked || weekdayClosed;
        const isSelected = selectedDate === key;
        // الأيام اللي فيها مواعيد متاحة فعلاً: هي بس اللي بتاخد إطار دهبي
        const hasSlots = !isClosed && !isFull && !isRoster && !locked;
        const isToday = key === todayKey;
        const weekday = new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-EG' : 'en', {
          weekday: 'short',
        }).format(date);

        return (
          <button
            key={key}
            type="button"
            role="option"
            data-day={key}
            aria-selected={isSelected}
            disabled={notSelectable}
            onClick={() => { if (!notSelectable) onSelect(key); }}
            className={cn(
              'flex w-[4.5rem] shrink-0 snap-start flex-col items-center gap-0.5 rounded-btn border px-1 py-2.5 transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-brand active:scale-95',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2',
              // اليوم المختار: مليان دهبي
              isSelected && 'border-gold bg-gold text-espresso shadow-xs',
              locked && 'cursor-not-allowed border-gold/40 bg-gold/10 text-ink/60',
              notSelectable && 'cursor-not-allowed',
              // يوم فيه مواعيد متاحة: إطار دهبي بس من غير مليان
              !isSelected && hasSlots && 'border-2 border-gold bg-cream text-espresso hover:bg-gold/10',
              // «غير متاح» / مكتمل: عادي من غير دهبي، بس بيتداس عشان المعاد الخاص
              !isSelected && !hasSlots && 'border-default bg-sand/40 text-ink/70 hover:border-gold/60 hover:text-espresso',
            )}
          >
            <span className="max-w-full truncate text-[11px] font-medium leading-tight">{weekday}</span>
            <span className="text-lg font-semibold font-latin">{format(date, 'd')}</span>
            {locked ? (
              <span className="text-[10px] font-medium text-gold">{i18n.language === 'ar' ? 'قريباً' : 'Soon'}</span>
            ) : isRoster ? (
              <span className={cn('max-w-full truncate text-[10px] font-semibold', isSelected ? 'text-espresso' : 'text-gold')}>
                {rosterLabel || (i18n.language === 'ar' ? 'غير متاح' : 'Unavailable')}
              </span>
            ) : isFull ? (
              fullOpen ? (
                <span className={cn('flex items-center gap-0.5 text-[10px] font-semibold', isSelected ? 'text-espresso' : 'text-gold')}>
                  <BellRing className="size-3" aria-hidden />{i18n.language === 'ar' ? 'مكتمل' : 'Full'}
                </span>
              ) : (
                <span className="text-[10px] font-medium">{i18n.language === 'ar' ? 'مكتمل' : 'Full'}</span>
              )
            ) : isClosed ? (
              // يوم مقفول (إجازة أسبوعية): يبان «غير متاح» زي أيام المستشفى، عادي وبيتداس
              <span className="text-[10px] font-medium">{i18n.language === 'ar' ? 'غير متاح' : 'Unavailable'}</span>
            ) : isToday ? (
              <span className={cn('text-[10px] font-medium', isSelected ? 'text-espresso' : 'text-gold')}>
                {t('home.today')}
              </span>
            ) : null}
          </button>
        );
      })}
      {/* مساحة زيادة في آخر الشريط: من غيرها آخر يوم مايقدرش يتوسّط وبيقف على الحرف */}
      <span aria-hidden className="w-1/2 shrink-0" />
    </div>
  );
}
