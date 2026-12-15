import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BellRing, Camera, Check, Copy, Gift } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/profile/useAuth';
import { cn } from '@/lib/cn';

type Progress = {
  enabled: boolean;
  every?: number;
  total?: number;
  done?: number;
  left?: number;
  reward_ar?: string;
  reward_en?: string;
  coupon?: { code: string; until: string | null } | null;
};

export function useVisitProgress() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['visit-progress', user?.id],
    enabled: !!user,
    retry: false,
    staleTime: 60_000,
    queryFn: async (): Promise<Progress> => {
      const { data, error } = await supabase.rpc('my_visit_progress');
      if (error || !data) return { enabled: false };
      return data as Progress;
    },
  });
}

/** هدية الزيارات: فاضلك كام زيارة على الهدية، والكود لو الهدية وصلت */
export function VisitProgressCard({ compact = false }: { compact?: boolean }) {
  const { i18n } = useTranslation();
  const ar = !i18n.language?.startsWith('en');
  const L = (a: string, e: string) => (ar ? a : e);
  const q = useVisitProgress();
  const p = q.data;
  if (!p?.enabled || !p.every) return null;
  const every = p.every;
  const done = p.done ?? 0;
  const left = p.left ?? every;
  const reward = (ar ? p.reward_ar : p.reward_en) || L('هدية', 'a gift');
  const copy = (code: string) =>
    void navigator.clipboard?.writeText(code).then(() => toast.success(L('اتنسخ الكود ✓', 'Code copied ✓'))).catch(() => undefined);

  return (
    <div className={cn('animate-rise rounded-card border border-default bg-white p-4 shadow-warm', compact && 'p-3')}>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-espresso text-gold"><Gift className="size-5" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          {p.coupon ? (
            <>
              <p className="font-semibold text-espresso">{L(`هديتك جاهزة: ${reward} 🎁`, `Your gift is ready: ${reward} 🎁`)}</p>
              <p className="mt-0.5 text-sm text-ink">{L('استخدم الكود ده وإنت بتحجز.', 'Use this code when you book.')}</p>
            </>
          ) : (
            <>
              <p className="font-semibold text-espresso">
                {left === 1 ? L(`فاضلك زيارة واحدة وتاخد ${reward} 🎁`, `One more visit to get ${reward} 🎁`) : left === 2 ? L(`فاضلك زيارتين وتاخد ${reward} 🎁`, `2 more visits to get ${reward} 🎁`) : L(`فاضلك ${left} زيارات وتاخد ${reward} 🎁`, `${left} more visits to get ${reward} 🎁`)}
              </p>
              <p className="mt-0.5 text-sm text-ink">{L(`كل ${every} حلاقات ليك هدية.`, `A gift every ${every} haircuts.`)}</p>
            </>
          )}
        </div>
      </div>
      {/* كارت أختام: كل زيارة ختم */}
      <div className="mt-3 flex items-center justify-between gap-1" aria-label={L(`${done} من ${every}`, `${done} of ${every}`)}>
        {Array.from({ length: every }, (_, i) => {
          const on = i < done || !!p.coupon;
          const last = i === every - 1;
          return (
            <span
              key={i}
              style={{ animationDelay: `${i * 60}ms` }}
              className={cn(
                'animate-pop flex aspect-square w-full max-w-11 items-center justify-center rounded-full border-2 font-latin text-xs font-bold transition-colors',
                on ? 'border-gold bg-gold text-espresso' : 'border-dashed border-bark/25 text-ink',
              )}
            >
              {on ? <Check className="size-4" strokeWidth={3} /> : last ? <Gift className="size-4 text-gold" /> : i + 1}
            </span>
          );
        })}
      </div>
      {p.coupon ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => copy(p.coupon!.code)} className="flex flex-1 items-center justify-between gap-3 rounded-btn border-2 border-dashed border-gold bg-gold/10 px-4 py-2.5">
            <span className="font-latin text-lg font-bold tracking-widest text-espresso">{p.coupon.code}</span>
            <span className="flex items-center gap-1 text-sm font-medium text-bark"><Copy className="size-4" aria-hidden /> {L('انسخ', 'Copy')}</span>
          </button>
          <Link to="/book" className="inline-flex min-h-11 items-center justify-center rounded-btn bg-espresso px-4 font-semibold text-cream">
            {L('احجز دلوقتي', 'Book now')}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

const WEEKS = [2, 3, 4, 6] as const;
const wkAr = (w: number) => (w === 1 ? 'أسبوع' : w === 2 ? 'أسبوعين' : `${w} أسابيع`);

/** «فكّرني بالحلاقة الجاية»: العميل يختار بعد كام أسبوع ويوصله إشعار فيه زرار الحجز */
export function RebookReminderPicker({ bookingId, upcoming = false }: { bookingId: string; upcoming?: boolean }) {
  const { i18n } = useTranslation();
  const ar = !i18n.language?.startsWith('en');
  const L = (a: string, e: string) => (ar ? a : e);
  const qc = useQueryClient();
  const key = ['rebook-reminder', bookingId];

  const cfg = useQuery({
    queryKey: ['rebook-cfg'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.from('settings').select('rebook_enabled, rebook_weeks, rebook_hour').limit(1).maybeSingle();
      return (data ?? null) as { rebook_enabled?: boolean; rebook_weeks?: number[]; rebook_hour?: number } | null;
    },
  });
  // «زي عادتك»: كل كام أسبوع العميل ده بيحلق فعلاً (من حلاقاته هو بس، مش الحجوزات اللي باسم حد تاني)
  const habit = useQuery({
    queryKey: ['rebook-habit'],
    staleTime: 30 * 60_000,
    queryFn: async () => {
      const uid = (await supabase.auth.getUser()).data.user?.id;
      if (!uid) return null;
      const { data } = await supabase.from('bookings').select('start_at').eq('user_id', uid).eq('status', 'completed').is('guest_name', null).order('start_at', { ascending: false }).limit(8);
      const ts = ((data ?? []) as Array<{ start_at: string }>).map((r) => new Date(r.start_at).getTime());
      if (ts.length < 3) return null;
      const gaps = ts.slice(0, -1).map((t, i) => (t - ts[i + 1]!) / 86_400_000).filter((d) => d >= 5 && d <= 120).sort((a, b) => a - b);
      if (gaps.length < 2) return null;
      const median = gaps[Math.floor(gaps.length / 2)]!;
      return Math.max(1, Math.min(12, Math.round(median / 7)));
    },
  });
  const baseWeeks = cfg.data?.rebook_weeks?.length ? cfg.data.rebook_weeks : [...WEEKS];
  const weeksList = habit.data && !baseWeeks.includes(habit.data) ? [...baseWeeks, habit.data].sort((a, b) => a - b) : baseWeeks;
  const hour = cfg.data?.rebook_hour ?? 12;
  const hourLabel = `${hour % 12 === 0 ? 12 : hour % 12}${hour < 12 ? (ar ? ' الصبح' : ' AM') : ar ? (hour < 17 ? ' الضهر' : ' بالليل') : ' PM'}`;
  const cur = useQuery({
    queryKey: key,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.from('rebook_reminders').select('weeks, remind_at, sent_at').eq('booking_id', bookingId).maybeSingle();
      if (error) return null;
      return data;
    },
  });

  const set = useMutation({
    mutationFn: async (weeks: number | null) => {
      const { error } = await supabase.rpc('set_rebook_reminder', { p_booking: bookingId, p_weeks: weeks });
      if (error) throw error;
      return weeks;
    },
    onSuccess: (weeks) => {
      toast.success(weeks ? L(`تمام! هنفكّرك بعد ${wkAr(weeks)} ✂️`, `Done! We'll remind you in ${weeks} weeks ✂️`) : L('اتلغى التذكير', 'Reminder removed'));
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: () => toast.error(L('مقدرناش نحفظ، جرّب تاني', 'Could not save, try again')),
  });

  const chosen = cur.data && !cur.data.sent_at ? cur.data.weeks : null;
  const when = cur.data?.remind_at && chosen
    ? new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(cur.data.remind_at))
    : null;
  if (cur.data?.sent_at || cfg.data?.rebook_enabled === false) return null;

  return (
    <div className="mt-3 rounded-btn bg-sand/50 p-3">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-espresso">
        <BellRing className="size-4 text-gold" aria-hidden /> {upcoming ? L('فكّرني بالحلاقة اللي بعدها بعد:', 'After this cut, remind me in:') : L('فكّرني بالحلاقة الجاية بعد:', 'Remind me of my next cut in:')}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {weeksList.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={chosen === w}
            disabled={set.isPending}
            onClick={() => set.mutate(chosen === w ? null : w)}
            className={cn(
              'min-h-10 rounded-full border px-3 text-sm transition',
              chosen === w ? 'border-gold bg-gold font-semibold text-espresso' : 'border-default bg-white text-ink',
            )}
          >
            {L(wkAr(w), `${w} weeks`)}{habit.data === w ? <span className="ms-1 text-[11px] font-bold text-gold-dark">{L('· زي عادتك', '· your usual')}</span> : null}
          </button>
        ))}
      </div>
      {when ? <p className="mt-2 text-xs text-ink">{L(`هيوصلك إشعار ${when} الساعة ${hourLabel}. دوس تاني على نفس الاختيار عشان تلغيه.`, `You'll get a notification on ${when} at ${hourLabel}. Tap it again to cancel.`)}</p> : null}
    </div>
  );
}

/** للعميل اللي حلق قبل كده: ارفع صورة حلاقتك (تظهر في شغلنا وعلى شاشة المحل بعد الموافقة) */
export function PhotoPromptCard() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const ar = !i18n.language?.startsWith('en');
  const L = (a: string, e: string) => (ar ? a : e);
  const done = useQuery({
    queryKey: ['has-completed', user?.id],
    enabled: !!user,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { count } = await supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('user_id', user!.id).is('guest_name', null).eq('status', 'completed');
      return (count ?? 0) > 0;
    },
  });
  if (!user || !done.data) return null;
  return (
    <Link to="/profile#photos" className="flex items-center gap-3 rounded-card border border-default bg-white p-3 shadow-2xs hover:bg-sand/40">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-espresso text-gold"><Camera className="size-5" aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-espresso">{L('ارفع صورة حلاقتك 📸', 'Share a photo of your cut 📸')}</span>
        <span className="block text-xs text-ink">{L('بعد موافقتنا تظهر في «شغلنا» وعلى شاشة المحل.', 'Once approved it shows in “Our work” and on the shop screen.')}</span>
      </span>
    </Link>
  );
}
