import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export type RosterDay = { day: string; special: boolean; from: string | null; to: string | null };
export type RosterInfo = { label: string; nearest: boolean; days: Map<string, RosterDay> };

/** أيام المستشفى (الحلاق مش موجود): الزبون بيشوفها «غير متاح» من غير أي تفاصيل */
export function useRosterDays(from: string | null, to: string | null) {
  return useQuery({
    queryKey: ['roster-days', from, to],
    enabled: !!from && !!to,
    staleTime: 60_000,
    queryFn: async (): Promise<RosterInfo> => {
      const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
      const r = await rpc('get_roster_days', { p_from: from, p_to: to });
      if (r.error || !r.data) return { label: 'غير متاح', nearest: true, days: new Map() };
      const d = r.data as { label?: string; nearest?: boolean; days?: RosterDay[] };
      return {
        label: d.label || 'غير متاح',
        nearest: d.nearest ?? true,
        days: new Map((d.days ?? []).map((x) => [x.day, x])),
      };
    },
  });
}

/** «20:30» → «8:30 م» */
export function fmtClock(hhmm: string | null, ar: boolean) {
  if (!hhmm) return '';
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  const d = new Date(Date.UTC(2000, 0, 1, h, m));
  return new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }).format(d);
}
