/** أول يوم فيه مواعيد فاضية (من النهارده لقدام)، بيدوّر على دفعات عشان مايبطّأش الصفحة */
export async function findFirstOpenDay(
  today: string,
  hasSlots: (day: string) => Promise<boolean>,
  maxDays = 21,
  batch = 7,
): Promise<string | null> {
  const days: string[] = [];
  const base = new Date(`${today}T12:00:00Z`).getTime();
  for (let i = 0; i < maxDays; i++) days.push(new Date(base + i * 86_400_000).toISOString().slice(0, 10));
  for (let i = 0; i < days.length; i += batch) {
    const chunk = days.slice(i, i + batch);
    const res = await Promise.all(chunk.map((d) => hasSlots(d).catch(() => false)));
    const k = res.indexOf(true);
    if (k >= 0) return chunk[k] ?? null;
  }
  return null;
}
