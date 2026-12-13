import { useSettings } from '@/features/home/useHomeData';

/**
 * مفاتيح «إلغاء الحجز من الموقع» اللي الأدمن بيشغّلها ويقفلها من الإعدادات.
 * الافتراضي إن كل حاجة شغّالة، ولو العمود لسه مش موجود في القاعدة بنعتبره شغّال.
 */
export type CancelFlags = {
  cancel_card_enabled?: boolean | null;
  cancel_code_enabled?: boolean | null;
  cancel_wa_link_enabled?: boolean | null;
  cancel_deadline_enabled?: boolean | null;
  cancel_window_hours?: number | null;
};

export function useCancelSettings() {
  const settings = useSettings();
  const s = (settings.data ?? {}) as CancelFlags;
  const hours = Number(s.cancel_window_hours ?? 3);
  return {
    ready: !!settings.data,
    /** كارت «حجزك القادم» على نفس الموبايل */
    card: s.cancel_card_enabled !== false,
    /** كود ٤ أرقام وصفحة «حجزي» */
    code: s.cancel_code_enabled !== false,
    /** زرار «ابعت تأكيد الحجز على واتساب» واللينك اللي جواه */
    waLink: s.cancel_wa_link_enabled !== false,
    /** آخر ميعاد للإلغاء من الموقع شغّال ولا لأ */
    deadline: s.cancel_deadline_enabled !== false,
    hours: Number.isFinite(hours) && hours > 0 ? hours : 0,
  };
}

/** لسه مسموح يلغي من الموقع؟ (نفس القاعدة اللي على السيرفر في cancel_deadline_ok) */
export function cancelAllowed(startAt: string, deadline: boolean, hours: number) {
  if (!deadline) return true;
  return new Date(startAt).getTime() > Date.now() + hours * 3_600_000;
}
