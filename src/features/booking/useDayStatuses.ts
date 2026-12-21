import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

/**
 * حالة اليوم في شريط الأيام — جاية من الداتابيز (get_day_statuses) مش متخمّنة في المتصفح.
 * open = فيه مواعيد · full = الحجوزات ملته · off = صاحب المحل مش موجود (roster=true لو يوم مستشفى)
 * closed = إجازة أسبوعية · ended = النهارده خلص · soon = موسم لسه ماتفتحش
 */
export type DayStatus = {
  status: 'open' | 'full' | 'off' | 'closed' | 'ended' | 'soon';
  slots: number;
  roster?: boolean;
};

type Row = { day: string; slots: number; status: DayStatus['status']; roster?: boolean };

/** الدالة مش موجودة في الداتابيز (لسه التعديل ماتطبّقش) → بنرجع للطريقة القديمة يوم بيوم */
export class DayStatusUnavailable extends Error {}

export function useDayStatuses(args: {
  serviceId: string | null | undefined;
  from: string | null;
  to: string | null;
  /** null = من غير اختيار حلاق · 'any' · uuid الحلاق */
  staff: string | null;
  durationMin: number | null;
  enabled: boolean;
}) {
  const { serviceId, from, to, staff, durationMin, enabled } = args;
  return useQuery({
    queryKey: ['day-statuses', serviceId, from, to, staff, durationMin],
    enabled: enabled && !!serviceId && !!from && !!to,
    staleTime: 60_000,
    // الحالة بتتغيّر مع كل حجز جديد: بنحدّثها كل دقيقة والصفحة مفتوحة
    refetchInterval: 60_000,
    retry: (count, err) => !(err instanceof DayStatusUnavailable) && count < 2,
    queryFn: async (): Promise<Map<string, DayStatus>> => {
      const rpc = supabase.rpc.bind(supabase) as unknown as (
        fn: string,
        a: Record<string, unknown>,
      ) => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>;
      const { data, error } = await rpc('get_day_statuses', {
        p_service_id: serviceId,
        p_from: from,
        p_to: to,
        p_staff: staff,
        p_duration_min: durationMin,
      });
      if (error) {
        // PGRST202 / 42883 = الدالة مش موجودة
        if (error.code === 'PGRST202' || error.code === '42883') throw new DayStatusUnavailable(error.message);
        throw error;
      }
      const rows = (Array.isArray(data) ? data : []) as Row[];
      return new Map(rows.map((r) => [String(r.day).slice(0, 10), { status: r.status, slots: Number(r.slots) || 0, roster: !!r.roster }]));
    },
  });
}
