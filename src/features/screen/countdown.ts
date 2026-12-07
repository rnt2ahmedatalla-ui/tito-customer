/** تقسيم الوقت الباقي لأيام وساعات ودقايق وثواني (عشان العداد مايبقاش "187 ساعة") */
export function splitCountdown(ms: number): { days: number; hh: number; mm: number; ss: number } {
  const left = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const totalSec = Math.floor(left / 1000);
  return {
    days: Math.floor(totalSec / 86_400),
    hh: Math.floor((totalSec % 86_400) / 3600),
    mm: Math.floor((totalSec % 3600) / 60),
    ss: totalSec % 60,
  };
}

/** "يوم" / "يومين" / "٣ أيام" / "١٥ يوم" — بالإنجليزي "1 day" / "7 days" */
export function daysLabel(days: number, ar: boolean): string {
  if (ar) return days === 1 ? 'يوم' : days === 2 ? 'يومين' : days <= 10 ? `${days} أيام` : `${days} يوم`;
  return days === 1 ? '1 day' : `${days} days`;
}
