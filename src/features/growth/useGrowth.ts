import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';

export function useL() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar') ?? true;
  return { ar, L: (a: string, e: string) => (ar ? a : e) };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args?: Record<string, unknown>) => Promise<{ data: any; error: { message: string; code?: string } | null }>;
export const from = (t: string) => (supabase as any).from(t);
/* eslint-enable @typescript-eslint/no-explicit-any */

export type OffRule = { on?: boolean; days?: number[]; from?: string; to?: string; pct?: number; services?: string[] };
export type GrowthFlags = {
  greview_enabled: boolean; greview_url: string; greview_min_stars: number; greview_text_ar: string; greview_text_en: string;
  gift_enabled: boolean; gift_online: boolean; gift_amounts: number[]; gift_custom: boolean; gift_min: number; gift_max: number; gift_valid_days: number; gift_note_ar: string; gift_note_en: string;
  offpeak_enabled: boolean; offpeak_rules: OffRule[]; offpeak_badge: boolean; offpeak_with_coupon: boolean;
  styles_enabled: boolean; styles_on_home: boolean;
  shop_name: string | null; shop_whatsapp: string | null;
};
const COLS = 'greview_enabled,greview_url,greview_min_stars,greview_text_ar,greview_text_en,gift_enabled,gift_online,gift_amounts,gift_custom,gift_min,gift_max,gift_valid_days,gift_note_ar,gift_note_en,offpeak_enabled,offpeak_rules,offpeak_badge,offpeak_with_coupon,styles_enabled,styles_on_home,shop_name,shop_whatsapp';

export function useGrowthFlags() {
  return useQuery({
    queryKey: ['growth-flags'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await from('settings').select(COLS).limit(1).maybeSingle();
      if (error) throw error;
      return (data ?? null) as GrowthFlags | null;
    },
  });
}

/** نفس حساب قاعدة البيانات (offpeak_pct) عشان نعرض الخصم على المواعيد — القاعدة هي اللي بتطبّقه فعلياً */
export function offpeakPct(flags: GrowthFlags | null | undefined, startIso: string, serviceId?: string | null): number {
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

export type StyleRow = { id: string; slug: string; title_ar: string; title_en: string | null; desc_ar: string | null; desc_en: string | null; service_id: string | null; price_from: number | null; photo_ids: string[]; sort: number };
export type StylePhoto = { id: string; thumb_path: string; full_path: string | null; caption_ar: string | null; caption_en: string | null };

export function useStyles(enabled = true) {
  return useQuery({
    queryKey: ['styles'],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await from('styles').select('id,slug,title_ar,title_en,desc_ar,desc_en,service_id,price_from,photo_ids,sort').order('sort').order('created_at');
      if (error) throw error;
      const styles = (data ?? []) as StyleRow[];
      const ids = Array.from(new Set(styles.flatMap((s) => s.photo_ids ?? [])));
      let photos: StylePhoto[] = [];
      if (ids.length) {
        const r = await from('gallery_items').select('id,thumb_path,full_path,caption_ar,caption_en').in('id', ids);
        photos = (r.data ?? []) as StylePhoto[];
      }
      const byId = new Map(photos.map((p) => [p.id, p]));
      return styles.map((s) => ({ ...s, photos: (s.photo_ids ?? []).map((id) => byId.get(id)).filter(Boolean) as StylePhoto[] }));
    },
  });
}
