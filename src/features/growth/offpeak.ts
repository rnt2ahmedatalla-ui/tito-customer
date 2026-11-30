export type OffRule = { on?: boolean; days?: number[]; from?: string; to?: string; pct?: number; services?: string[] };

/** نفس حساب قاعدة البيانات (offpeak_pct) عشان نعرض الخصم على المواعيد — القاعدة هي اللي بتطبّقه فعلياً */
export function offpeakPct(flags: { offpeak_enabled: boolean; offpeak_rules: OffRule[] } | null | undefined, startIso: string, serviceId?: string | null): number {
  if (!flags?.offpeak_enabled) return 0;
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(startIso));
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.find((p) => p.type === 'weekday')?.value ?? '');
  const hm = `${parts.find((p) => p.type === 'hour')?.value ?? '00'}:${parts.find((p) => p.type === 'minute')?.value ?? '00'}`;
  let best = 0;
  for (const r of flags.offpeak_rules ?? []) {
    if (r.on === false) continue;
    if (r.days?.length && !r.days.includes(wd)) continue;
    if (hm < (r.from || '00:00') || hm >= (r.to || '23:59')) continue;
    if (r.services?.length && serviceId && !r.services.includes(serviceId)) continue;
    best = Math.max(best, Math.min(50, Math.max(0, Number(r.pct) || 0)));
  }
  return best;
}

