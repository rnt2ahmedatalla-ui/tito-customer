import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { BellRing, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatDateKey, getCairoNow } from '@/lib/time';
import { seasonFor, seasonLocked, type SeasonPeriod } from '@/features/booking/useSeasons';
import type { DayStatus } from '@/features/booking/useDayStatuses';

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
  /** حالة كل يوم من الداتابيز (get_day_statuses). لو موجودة هي اللي بتتعرض بالظبط من غير تخمين */
  statuses?: Map<string, DayStatus>;
  /** أيام لسه بنسأل عنها: بتتعرض محايدة (من غير إطار «متاح») لحد ما الرد يوصل */
  pendingDays?: Set<string>;
  onSelect: (dateKey: string) => void;
}

export function DateStrip({ dates, selectedDate, closedDays, fullyBookedDays, openDays, waitlistEnabled, seasons, rosterDays, rosterLabel, statuses, pendingDays, onSelect }: DateStripProps) {
  const { t, i18n } = useTranslation();
  const ar = !i18n.language || i18n.language.startsWith('ar');
  const todayKey = formatDateKey(getCairoNow());
  // شبكة أيام من غير سحب بالعرض: ١٠ أيام ظاهرين مرة واحدة (٥ في الصف على الموبايل، صف واحد على الشاشة الكبيرة)
  const LIMIT = 10;
  const [all, setAll] = useState(false);
  const selIdx = selectedDate ? dates.findIndex((d) => formatDateKey(d) === selectedDate) : -1;
  const shown = all || selIdx >= LIMIT ? dates : dates.slice(0, LIMIT);
  const kinds = new Set<'open' | 'full' | 'off' | 'closed'>();

  const tiles = shown.map((date, idx) => {
        const key = formatDateKey(date);
        const st = statuses?.get(key);
        const season = seasonFor(seasons, key);
        // لما الحالة جاية من الداتابيز بنعرضها زي ما هي؛ غير كده (نسخة قديمة من الداتابيز) بنستنتجها زي الأول
        const locked = st ? st.status === 'soon' : seasonLocked(season);
        const isRoster = st
          ? st.status === 'off' && !!st.roster
          : !locked && (rosterDays?.has(key) ?? false) && (fullyBookedDays?.has(key) ?? false);
        // صاحب المحل مش موجود (دورة/مشوار/إجازة) أو النهارده خلص: «غير متاح» / «خلص» ومابيتداسش
        const isOff = !!st && st.status === 'off' && !st.roster;
        const isEnded = !!st && st.status === 'ended';
        const isPending = !st && (pendingDays?.has(key) ?? false);
        // يوم إجازة أسبوعية (من غير فتحة محفوظة) مينفعش يتعرض «مكتمل» ولا يدّي دعوة قايمة انتظار
        const weekdayClosed = st
          ? st.status === 'closed' || isOff || isEnded
          : season ? false : (closedDays.has(date.getDay()) && !(openDays?.has(key) ?? false));
        const isFull = st
          ? st.status === 'full'
          : !locked && !isRoster && !weekdayClosed && (fullyBookedDays?.has(key) ?? false);
        // اليوم المكتمل يفضل قابل للضغط لو قايمة الانتظار شغالة، ويوم المستشفى بيتداس عشان أقرب معاد أو معاد خاص
        const fullOpen = (isFull && (waitlistEnabled ?? false)) || isRoster;
        const isClosed = locked || weekdayClosed || (isFull && !fullOpen);
        const notSelectable = locked || weekdayClosed;
        const isSelected = selectedDate === key;
        const hasSlots = st ? st.status === 'open' : !isPending && !isClosed && !isFull && !isRoster && !locked;
        const isToday = key === todayKey;
        // الشكل: متاح (إطار دهبي) · مكتمل (إطار هادي + جرس) · غير متاح (إطار مقطّع) · إجازة (باهت والرقم مشطوب)
        const kind: 'open' | 'full' | 'off' | 'closed' | 'pending' = isPending ? 'pending'
          : hasSlots ? 'open'
          : isFull ? 'full'
          : isRoster || isOff || locked ? 'off'
          : 'closed';
        if (kind !== 'pending') kinds.add(kind);
        const weekday = new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en', { weekday: 'long' }).format(date);
        const dayNum = format(date, 'd');
        // الشهر بيظهر بس على أول يوم في شهر جديد (من غير زحمة على باقي الأيام)
        const monthLabel = date.getDate() === 1 && idx > 0
          ? new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en', { month: ar ? 'long' : 'short' }).format(date)
          : null;
        const stateText = locked ? (ar ? 'قريباً' : 'Soon')
          : isRoster ? (rosterLabel || (ar ? 'غير متاح' : 'Unavailable'))
          : isFull ? (ar ? 'مكتمل' : 'Full')
          : isEnded ? (ar ? 'خلص' : 'Done')
          : isClosed ? (ar ? 'غير متاح' : 'Unavailable')
          : null;

        return (
          <button
            key={key}
            type="button"
            role="option"
            data-day={key}
            data-kind={kind}
            aria-selected={isSelected}
            disabled={notSelectable}
            onClick={() => { if (!notSelectable) onSelect(key); }}
            className={cn(
              'relative flex min-h-[3.25rem] min-w-0 flex-col items-center justify-center rounded-[10px] px-0.5 py-1 leading-tight transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-brand active:scale-95',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2',
              notSelectable && 'cursor-not-allowed active:scale-100',
              isSelected && 'border-2 border-gold bg-gold text-espresso shadow-xs',
              !isSelected && kind === 'open' && 'border-2 border-gold bg-white text-espresso hover:bg-gold/10',
              !isSelected && kind === 'full' && 'border-[1.5px] border-default bg-white text-ink hover:border-gold/60',
              !isSelected && kind === 'off' && 'border-[1.5px] border-dashed border-ink/35 bg-transparent text-ink/80 hover:border-gold/60',
              !isSelected && kind === 'closed' && 'border border-transparent bg-sand/40 text-ink/45',
              !isSelected && kind === 'pending' && 'animate-pulse border border-default bg-cream text-ink/60',
            )}
          >
            {isToday ? <span aria-hidden className={cn('absolute start-1.5 top-1.5 size-1.5 rounded-full', isSelected ? 'bg-espresso' : 'bg-gold')} /> : null}
            {kind === 'full' && fullOpen ? <BellRing aria-hidden className={cn('absolute end-1 top-1 size-3', isSelected ? 'text-espresso' : 'text-gold')} /> : null}
            <span className={cn('max-w-full truncate text-[11px] font-medium', !isSelected && kind !== 'closed' && 'opacity-80')}>{weekday}</span>
            <span className={cn('font-latin text-base font-semibold', kind === 'closed' && !isSelected && 'line-through decoration-1')}>
              {dayNum}
              {monthLabel ? <span className={cn('ms-1 font-sans text-[10px] font-medium', isSelected ? 'text-espresso' : 'text-gold')}>{monthLabel}</span> : null}
            </span>
            {isToday || stateText ? (
              <span className="sr-only">
                {isToday ? ` ${t('home.today')}` : ''}{stateText ? ` ${stateText}` : ''}
              </span>
            ) : null}
          </button>
        );
      });

  const legend: Array<[typeof kinds extends Set<infer K> ? K : never, string, string]> = [
    ['open', ar ? 'متاح' : 'Available', 'border-2 border-gold bg-white'],
    ['full', ar ? 'مكتمل' : 'Full', ''],
    ['off', ar ? 'غير متاح' : 'Unavailable', 'border-[1.5px] border-dashed border-ink/35'],
    ['closed', ar ? 'إجازة' : 'Day off', 'bg-sand'],
  ];
  const legendShown = legend.filter(([k]) => kinds.has(k));

  return (
    <div>
      <div
        className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 sm:gap-2"
        role="listbox"
        aria-label={t('booking.selectDate')}
      >
        {tiles}
      </div>
      {dates.length > LIMIT && selIdx < LIMIT ? (
        <button type="button" onClick={() => setAll((x) => !x)} aria-expanded={all} className="press mt-1.5 flex min-h-9 w-full items-center justify-center gap-1 rounded-xl text-xs font-semibold text-bark">
          {all ? (ar ? 'أيام أقل' : 'Fewer days') : (ar ? 'أيام تانية' : 'More days')}
          <ChevronDown className={cn('size-3.5 transition-transform', all && 'rotate-180')} aria-hidden />
        </button>
      ) : null}
      {legendShown.length > 1 ? (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink" aria-hidden>
          {legendShown.map(([k, label, cls]) => (
            <span key={k} className="inline-flex items-center gap-1">
              {k === 'full' && waitlistEnabled ? <BellRing className="size-3 text-gold" /> : <i className={cn('inline-block size-2.5 rounded-[3px]', cls || 'border-[1.5px] border-default bg-white')} />}
              {label}
            </span>
          ))}
        </p>
      ) : null}
    </div>
  );
}
