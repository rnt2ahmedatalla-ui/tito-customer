import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { daysLabel, splitCountdown } from './countdown';
import { DEFAULT_TURN_CONFIG, normalizeTurnConfig, turnVars, TURN_FONTS, type TurnBlockKey } from './turnConfig';
import '@fontsource/tajawal/500.css';
import '@fontsource/tajawal/700.css';
import '@fontsource/tajawal/800.css';
import '@fontsource/cairo/500.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BellRing, Moon, CalendarPlus, Clock, Hourglass, Scissors, Share2, Users } from 'lucide-react';
import { cn } from '@/lib/cn';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/profile/useAuth';
import { SignInButton } from '@/components/auth/SignInButton';
import { PRAYER_NAMES, fmtLeft, nextPrayer, usePrayerTimes } from '@/lib/usePrayer';
import { stripAyahMarks, useFaithRotator } from '@/lib/useFaith';

type Rpc = (fn: string, a?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
const rpc = supabase.rpc.bind(supabase) as unknown as Rpc;
type Chair = { state: 'busy' | 'prayer' | 'lunch' | 'break' | 'away' | 'free' | 'closed'; label: string; until?: string | null; next_at?: string | null; next_label?: string | null };
type Turn = { status: string; start_at: string; ahead: number; busy_now: boolean; eta: string; late_min: number; called_at: string | null; my_eta_minutes: number | null; chair?: Chair | null };
type NextB = { id: string; start_at: string; end_at: string; status: string; service_name_ar: string | null; service_name_en: string | null };

const cairoDay = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(ms);

function useWakeLock() {
  useEffect(() => {
    type S = { release: () => Promise<void> };
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<S> } };
    let lock: S | null = null;
    const req = () => { if (document.visibilityState === 'visible' && nav.wakeLock) nav.wakeLock.request('screen').then((l) => (lock = l)).catch(() => undefined); };
    req();
    document.addEventListener('visibilitychange', req);
    return () => { document.removeEventListener('visibilitychange', req); void lock?.release().catch(() => undefined); };
  }, []);
}

/** «شاشة الدور» بتاعة العميل — نفس روح شاشة المحل بس على موبايله، وتتثبّت على الشاشة الرئيسية زي الـ widget */
export default function TurnScreenPage() {
  const { id } = useParams();
  const { i18n } = useTranslation();
  const ar = !!i18n.language?.startsWith('ar');
  const L = (a: string, e: string) => (ar ? a : e);
  const { user, loading, signIn } = useAuth();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);
  useWakeLock();

  const next = useQuery({
    queryKey: ['turn-next', user?.id, id],
    enabled: !!user,
    refetchInterval: 60_000,
    queryFn: async () => {
      const base = supabase.from('bookings').select('id,start_at,end_at,status,service:services(name_ar,name_en)').eq('user_id', user!.id).is('guest_name', null);
      const { data, error } = id ? await base.eq('id', id).limit(1) : await base.eq('status', 'confirmed').gt('end_at', new Date().toISOString()).order('start_at').limit(1);
      if (error) throw error;
      const row = (data ?? [])[0] as unknown as { id: string; start_at: string; end_at: string; status: string; service: { name_ar: string; name_en: string | null } | Array<{ name_ar: string; name_en: string | null }> | null } | undefined;
      if (!row) return null;
      const sv = Array.isArray(row.service) ? row.service[0] : row.service;
      return { id: row.id, start_at: row.start_at, end_at: row.end_at, status: row.status, service_name_ar: sv?.name_ar ?? null, service_name_en: sv?.name_en ?? null } as NextB;
    },
  });
  const b = next.data;
  const isToday = !!b && cairoDay(Date.parse(b.start_at)) === cairoDay(now);
  const turn = useQuery({
    queryKey: ['my-turn', b?.id],
    enabled: !!b && isToday,
    refetchInterval: 15_000,
    queryFn: async () => {
      const r = await rpc('my_turn', { p_booking_id: b!.id });
      if (r.error) throw new Error(r.error.message);
      return r.data as Turn;
    },
  });
  const t = turn.data;
  const prayers = usePrayerTimes();
  const np = nextPrayer(prayers.data, now);
  const called = !!t?.called_at && now - Date.parse(t.called_at) < 10 * 60_000;
  useEffect(() => { if (called && 'vibrate' in navigator) navigator.vibrate?.([300, 120, 300]); }, [called]);

  const timeFmt = useMemo(() => new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-US', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' }), [ar]);
  const dayFmt = useMemo(() => new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-US', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long' }), [ar]);
  const target = t ? Date.parse(t.eta) : b ? Date.parse(b.start_at) : 0;
  const left = Math.max(0, target - now);
  const { days, hh, mm, ss } = splitCountdown(left);
  const pad = (n: number) => String(n).padStart(2, '0');
  const clock = hh > 0 || days > 0 ? `${pad(hh)}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`;

  const cfgQ = useQuery({
    queryKey: ['turn-screen-config'],
    refetchInterval: 120_000,
    staleTime: 60_000,
    queryFn: async () => {
      const r = await rpc('get_turn_screen_config');
      return r.error ? DEFAULT_TURN_CONFIG : normalizeTurnConfig(r.data);
    },
  });
  const tcfg = cfgQ.data ?? DEFAULT_TURN_CONFIG;
  const msgText = (ar ? tcfg.message_ar : tcfg.message_en || tcfg.message_ar).trim();
  const parts: Record<TurnBlockKey, ReactNode> = {
    countdown: b && !called ? (<>
            <div>
              <p className="flex items-center justify-center gap-2 text-sm font-semibold text-[rgb(var(--t-gold))]">
                {isToday ? <><span className="relative flex size-2.5"><span className="absolute inset-0 animate-ping rounded-full bg-red-500/70" /><span className="relative size-2.5 rounded-full bg-red-500" /></span>{L('لايف', 'LIVE')}</> : dayFmt.format(Date.parse(b.start_at))}
              </p>
              <p className="mt-1 text-[rgb(var(--t-w)/0.70)]">{ar ? b.service_name_ar : b.service_name_en || b.service_name_ar}</p>
            </div>
            <div className="w-full rounded-[2rem] border border-[rgb(var(--t-gold)/0.30)] bg-[rgb(var(--t-w)/0.05)] p-6 backdrop-blur">
              <p className="text-sm text-[rgb(var(--t-w)/0.70)]">{L('فاضل على دورك', 'Time to your turn')}</p>
              {days > 0 ? (
                <p className="font-latin text-3xl font-black text-[rgb(var(--t-gold))]">{daysLabel(days, ar)} {ar ? 'و' : '+'}</p>
              ) : null}
              <p className={cn('font-latin font-black tabular-nums tracking-tight text-[rgb(var(--t-gold))]', days > 0 ? 'text-5xl' : 'text-6xl')} dir="ltr">{clock}</p>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-[rgb(var(--t-w)/0.80)]"><Clock className="size-4" />{L('معادك', 'Your time')} <span className="font-latin font-bold">{timeFmt.format(target)}</span></p>
            </div>
    </>) : null,
    ahead: b && !called ? (<>
            {isToday && t ? (
              <div className="grid w-full grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[rgb(var(--t-w)/0.05)] p-4"><Users className="mx-auto size-5 text-[rgb(var(--t-gold))]" /><p className="mt-1 font-latin text-4xl font-black">{t.ahead}</p><p className="text-xs text-[rgb(var(--t-w)/0.70)]">{L('قدامك', 'Ahead of you')}</p></div>
                <ChairCard t={t} ar={ar} timeFmt={timeFmt} />
              </div>
            ) : null}
    </>) : null,
    late: b && !called ? (<>
            {t && t.late_min > 0 ? <p className="rounded-full bg-amber-500/15 px-4 py-2 text-sm text-amber-300">{L(`الشغل متأخر حوالي ${t.late_min} دقيقة — الوقت فوق محسوب`, `Running ~${t.late_min} min late — included above`)}</p> : null}
    </>) : null,
    hint: b && !called ? (<>
            <p className="text-xs text-[rgb(var(--t-w)/0.50)]">{L('الشاشة بتتحدّث لوحدها وهتنوّر وتهزّ لما ينادوا عليك، وهيوصلك إشعار لما يقرب دورك حتى لو قفلتها.', 'Updates live and lights up when you are called — and you get a notification when your turn is near, even if you close it.')}</p>
    </>) : null,
    message: msgText ? <p className="w-full rounded-2xl border border-[rgb(var(--t-gold)/0.30)] bg-[rgb(var(--t-gold)/0.10)] px-4 py-3 text-base font-semibold text-[rgb(var(--t-fg))]" dir="auto">{msgText}</p> : null,
    faith: <FaithCard ar={ar} />,
    prayer: (<>
        {np ? (
          <p className="flex items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200">
            <Moon className="size-4" />{L(`صلاة ${PRAYER_NAMES[np.key]![0]} بعد`, `${PRAYER_NAMES[np.key]![1]} in`)} <span className="font-latin font-bold tabular-nums" dir="ltr">{fmtLeft(np.at - now)}</span>
          </p>
        ) : null}
    </>),
  };

  const pctOf: Partial<Record<TurnBlockKey, number>> = { countdown: tcfg.countdown_pct, ahead: tcfg.ahead_pct, message: tcfg.message_pct, faith: tcfg.faith_pct, prayer: tcfg.prayer_pct };
  const blk = (k: TurnBlockKey) => (
    <div key={k} style={pctOf[k] && pctOf[k] !== 100 ? { zoom: (pctOf[k] as number) / 100 } : undefined} className={cn('flex w-full flex-col empty:hidden', tcfg.align === 'start' ? 'items-stretch' : 'items-center')}>{parts[k]}</div>
  );

  const share = () => {
    const url = window.location.origin + (import.meta.env.BASE_URL || '/').replace(/\/$/, '') + '/turn';
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share) void nav.share({ title: 'tito', url }).catch(() => undefined);
    else void navigator.clipboard?.writeText(url).catch(() => undefined);
  };

  return (
    <div dir={ar ? 'rtl' : 'ltr'} style={{ ...(turnVars(tcfg) as React.CSSProperties), ...(TURN_FONTS[tcfg.font] ? { fontFamily: TURN_FONTS[tcfg.font] } : {}) }} className="keep-light-tokens relative flex min-h-dvh flex-col overflow-hidden bg-[rgb(var(--t-bg))] text-[rgb(var(--t-fg))]">
      {tcfg.show_glow ? <div aria-hidden className="pointer-events-none absolute -top-40 start-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-[rgb(var(--t-gold)/0.15)] blur-3xl rtl:translate-x-1/2" /> : null}
      <header className="relative z-10 flex items-center justify-between px-5 pt-[max(env(safe-area-inset-top),1rem)]">
        {tcfg.show_back ? <Link to="/bookings" className="flex size-11 items-center justify-center rounded-full bg-[rgb(var(--t-w)/0.10)]" aria-label={L('رجوع', 'Back')}><ArrowRight className="size-5 ltr:rotate-180" /></Link> : <span className="size-11" />}
        {tcfg.show_logo ? <img src={`${import.meta.env.BASE_URL}tito-logo-horizontal-gold-on-dark-1200.png`} alt="tito" className="h-7 w-auto" /> : <span />}
        {tcfg.show_share ? <button type="button" onClick={share} className="flex size-11 items-center justify-center rounded-full bg-[rgb(var(--t-w)/0.10)]" aria-label={L('مشاركة', 'Share')}><Share2 className="size-5" /></button> : <span className="size-11" />}
      </header>

      <main style={{ maxWidth: `calc(28rem * ${tcfg.width_pct / 100})`, gap: `calc(1.5rem * var(--t-gap))`, zoom: tcfg.text_pct === 100 ? undefined : tcfg.text_pct / 100 }} className={cn('relative z-10 mx-auto flex w-full flex-1 flex-col justify-center px-5 py-8', tcfg.align === 'start' ? 'items-stretch text-start' : 'items-center text-center')}>
        {!user && !loading ? (
          <>
            <Scissors className="size-12 text-[rgb(var(--t-gold))]" />
            <p className="text-xl font-bold">{L('سجّل دخول عشان تشوف دورك لايف', 'Sign in to see your live turn')}</p>
            <SignInButton onClick={() => void signIn()} />
          </>
        ) : next.isLoading || loading ? (
          <div className="size-16 animate-spin rounded-full border-4 border-[rgb(var(--t-gold)/0.30)] border-t-[rgb(var(--t-gold))]" />
        ) : !b ? (
          <>
            <CalendarPlus className="size-12 text-[rgb(var(--t-gold))]" />
            <p className="text-xl font-bold">{L('مفيش حجز جاي', 'No upcoming booking')}</p>
            <Link to="/book" className="rounded-full bg-[rgb(var(--t-gold))] px-6 py-3 font-bold text-[rgb(var(--t-bg))]">{L('احجز دورك', 'Book now')}</Link>
          </>
        ) : called ? (
          <div className="flex flex-col items-center gap-4">
            <span className="relative flex size-40 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/30" />
              <span className="relative flex size-36 items-center justify-center rounded-full bg-emerald-500 shadow-[0_0_60px_rgba(16,185,129,.6)]"><BellRing className="size-16 text-[rgb(var(--t-w))]" /></span>
            </span>
            <p className="text-4xl font-black">{L('دورك! 💈', "It's your turn! 💈")}</p>
            <p className="text-lg text-[rgb(var(--t-w)/0.80)]">{L('الحلاق جاهزلك دلوقتي، اتفضل', 'Your barber is ready now')}</p>
          </div>
        ) : null}
        {tcfg.order.filter((k) => !tcfg.hidden.includes(k)).map((k) => (b && user && !loading ? blk(k) : k === 'faith' || k === 'prayer' || k === 'message' ? blk(k) : null))}
      </main>
    </div>
  );
}

/** آية / حديث متجددين — «التالي» بيجيب واحد جديد من غير تكرار، والشرح يتفتح بلمسة */
/** حالة الكرسي دلوقتي زي شاشة الدور: مشغول لحد إمتى، صلاة/غدا لحد إمتى، أو فاضي (وإيه اللي جاي قريب) */
function ChairCard({ t, ar, timeFmt }: { t: Turn; ar: boolean; timeFmt: Intl.DateTimeFormat }) {
  const L = (a: string, e: string) => (ar ? a : e);
  const c = t.chair;
  const st = c?.state ?? (t.busy_now ? 'busy' : 'free');
  const icon = st === 'prayer' ? '🕌' : st === 'lunch' ? '🍽️' : st === 'break' ? '☕' : st === 'away' ? '⏸️' : st === 'closed' ? '🔒' : '';
  const en = { busy: 'Chair busy', prayer: 'Prayer break', lunch: 'Lunch break', break: 'Short break', away: 'Barber away', free: 'Chair free', closed: 'Closed now' } as const;
  const label = ar ? c?.label ?? (st === 'busy' ? 'الكرسي مشغول' : 'الكرسي فاضي') : en[st];
  const until = c?.until ? timeFmt.format(new Date(c.until)) : null;
  const sub = until ? `${L('لحد', 'until')} ${until}`
    : st === 'free' && c?.next_at ? `${L('بعدها', 'next')}${ar && c.next_label ? ` ${c.next_label}` : ''} ${timeFmt.format(new Date(c.next_at))}`
    : L('دلوقتي', 'Right now');
  return (
    <div className="rounded-2xl bg-[rgb(var(--t-w)/0.05)] p-4">
      {icon ? <span className="block text-xl leading-5" aria-hidden>{icon}</span> : <Hourglass className="mx-auto size-5 text-[rgb(var(--t-gold))]" />}
      <p className="mt-1 text-lg font-bold leading-tight">{label}</p>
      <p className="text-xs text-[rgb(var(--t-w)/0.70)]">{sub}</p>
    </div>
  );
}

function FaithCard({ ar }: { ar: boolean }) {
  const [open, setOpen] = useState(false);
  const { item: it, next, loading } = useFaithRotator({ intervalSec: 35, auto: !open });
  if (!it) return null;
  const main = it.kind === 'ayah' ? `﴿${stripAyahMarks(it.text)}﴾` : it.text;
  const expl = it.kind === 'ayah' ? it.tafsir : it.explanation;
  return (
    <div dir="rtl" className="w-full rounded-[1.6rem] border border-emerald-400/25 bg-emerald-500/[0.07] p-4 text-start">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-emerald-300">{it.kind === 'ayah' ? `${it.surah} · ${it.num}` : (ar ? 'حديث شريف' : 'Hadith')}</p>
        <button type="button" disabled={loading} onClick={() => { setOpen(false); next(); }} className="min-h-10 rounded-full border border-emerald-400/30 px-3 text-xs font-semibold text-emerald-200 transition active:scale-95 disabled:opacity-50">
          {ar ? 'التالي ↻' : 'Next ↻'}
        </button>
      </div>
      <p key={it.text.slice(0, 24)} className="animate-rise mt-2 text-[1.05rem] font-semibold leading-[1.9] text-[rgb(var(--t-w)/0.95)]">{main}</p>
      {expl ? (
        <>
          <button type="button" onClick={() => setOpen((v) => !v)} className="mt-2 min-h-10 text-sm font-semibold text-[rgb(var(--t-gold))]">
            {open ? (ar ? 'اقفل الشرح' : 'Hide') : it.kind === 'ayah' ? (ar ? 'اقرأ التفسير' : 'Read tafsir') : (ar ? 'اقرأ الشرح' : 'Read explanation')}
          </button>
          {open ? <p className="animate-rise text-sm leading-relaxed text-[rgb(var(--t-w)/0.75)]">{expl}</p> : null}
        </>
      ) : null}
      <p className="mt-2 text-[11px] text-[rgb(var(--t-w)/0.45)]">{it.kind === 'hadith' ? `${it.attribution} · ${it.grade}` : it.source}</p>
    </div>
  );
}
