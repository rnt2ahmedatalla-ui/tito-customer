import { useSettings } from '@/features/home/useHomeData';

/**
 * طرق الدخول والحجز اللي صاحب المحل مشغلها من إعدادات الأدمن (تاب «طرق الدخول والحجز»).
 * لو الإعدادات لسه ماوصلتش: جوجل والإيميل شغالين، والحجز من غير حساب مقفول (زي ما كان).
 */
export type LoginMethods = { google: boolean; email: boolean; guest: boolean; lookup: boolean };

export function readLoginMethods(s: Record<string, unknown> | null | undefined): LoginMethods {
  const google = s?.login_google !== false;
  const email = s?.login_email !== false;
  return {
    // لازم طريقة واحدة على الأقل: لو الاتنين اتقفلوا بالغلط، الإيميل يفضل شغال
    google,
    email: email || !google,
    guest: s?.guest_booking_enabled !== false && s?.guest_booking_closed !== true && !!s?.allow_pay_at_shop,
    lookup: s?.mybooking_lookup !== false,
  };
}

export function useLoginMethods(): LoginMethods {
  const settings = useSettings();
  return readLoginMethods(settings.data as Record<string, unknown> | null | undefined);
}
