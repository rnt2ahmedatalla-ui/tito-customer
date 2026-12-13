/**
 * الحجوزات اللي الزبون عملها من غير حساب: بنحفظ توكنها على موبايله بس،
 * عشان لما يرجع للموقع يلاقي كارت «حجزك القادم» ويعرف يلغي من نفسه.
 * (الملفات دي مش سرية: التوكن نفسه هو اللي بيفتح الحجز.)
 */
export const GUEST_KEY = 'tito_guest_bookings';
export const GUEST_NAME_KEY = 'tito_guest_profile';

export type GuestRow = { token: string; start_at: string };

export function readGuestBookings(): GuestRow[] {
  try {
    const list = JSON.parse(localStorage.getItem(GUEST_KEY) ?? '[]') as unknown;
    if (!Array.isArray(list)) return [];
    return list
      .filter((x): x is GuestRow => !!x && typeof (x as GuestRow).token === 'string' && typeof (x as GuestRow).start_at === 'string')
      .filter((x) => new Date(x.start_at).getTime() > Date.now() - 86_400_000);
  } catch {
    return [];
  }
}

export function rememberGuestBooking(row: GuestRow) {
  try {
    const keep = readGuestBookings().filter((x) => x.token !== row.token).slice(-9);
    localStorage.setItem(GUEST_KEY, JSON.stringify([...keep, row]));
  } catch {
    /* المتصفح مانع التخزين: عادي */
  }
}

export function forgetGuestBooking(token: string) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(readGuestBookings().filter((x) => x.token !== token)));
  } catch {
    /* ignore */
  }
}

export function savedGuestProfile(): { name: string; phone: string } {
  try {
    return { name: '', phone: '', ...(JSON.parse(localStorage.getItem(GUEST_NAME_KEY) ?? '{}') as object) };
  } catch {
    return { name: '', phone: '' };
  }
}

export function saveGuestProfile(name: string, phone: string) {
  try {
    localStorage.setItem(GUEST_NAME_KEY, JSON.stringify({ name, phone }));
  } catch {
    /* ignore */
  }
}
