import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { buildWhatsAppUrl, isSafeUrl } from '@/lib/urls';
import { instapayLink } from '@/lib/payLinks';
import { useSettings } from '@/features/home/useHomeData';

/**
 * أصناف قائمة الرئيسية — بتتقرا من جدول menu_items عشان أحمد يتحكم فيها من الأدمن.
 * لو الجدول لسه مش موجود أو فاضي، بنبني نفس التسعة من جدول settings
 * (نفس اللينكات الحقيقية)، فالصفحة بتشتغل قبل الـmigration وبعده.
 */

export type MenuAction = 'open' | 'internal' | 'copy';

export type MenuItem = {
  id: string;
  label: string;
  icon: string;
  url: string;
  action: MenuAction;
  sort_order: number;
};

type MenuRow = {
  id: string;
  label: string;
  icon: string | null;
  url: string;
  action: string | null;
  sort_order: number | null;
  enabled: boolean | null;
};

export const MENU_TABLE = 'menu_items';

/** من قيمة الدفع: لو فيها لينك ناخده، وإلا نرجّع الرقم */
function pickUrl(value: string | null | undefined): string | null {
  const v = (value ?? '').trim();
  if (!v) return null;
  const found = v.match(/https?:\/\/[^\s"'<>]+/i);
  if (found && isSafeUrl(found[0])) return found[0];
  const ipn = instapayLink(v.split(/\s+/)[0]);
  return ipn && isSafeUrl(ipn) ? ipn : null;
}

function pickDigits(value: string | null | undefined): string | null {
  const v = (value ?? '').trim();
  if (!v) return null;
  const digits = v.match(/\d{8,}/);
  return (digits ? digits[0] : v.split(/\s+/)[0]) || null;
}

type SettingsLike = {
  shop_whatsapp?: string | null;
  greview_url?: string | null;
  social_facebook?: string | null;
  social_instagram?: string | null;
  social_tiktok?: string | null;
  social_youtube?: string | null;
  instapay_number?: string | null;
  vodafone_cash_number?: string | null;
};

/** التسعة الافتراضية من الإعدادات الحالية */
export function defaultMenuItems(s: SettingsLike | null | undefined): MenuItem[] {
  const wa = s?.shop_whatsapp ? buildWhatsAppUrl(s.shop_whatsapp) : null;
  const instapayUrl = pickUrl(s?.instapay_number);
  const instapayValue = pickDigits(s?.instapay_number);
  const cash = pickDigits(s?.vodafone_cash_number);
  const rows: Array<Omit<MenuItem, 'sort_order'> & { sort_order?: number }> = [
    { id: 'default-book', label: 'احجز', icon: 'calendar', url: '/book', action: 'internal' },
    { id: 'default-wa', label: 'واتساب', icon: 'whatsapp', url: wa ?? '', action: 'open' },
    { id: 'default-review', label: 'قيّمنا', icon: 'star', url: s?.greview_url && isSafeUrl(s.greview_url) ? s.greview_url : '', action: 'open' },
    { id: 'default-fb', label: 'فيسبوك', icon: 'facebook', url: s?.social_facebook && isSafeUrl(s.social_facebook) ? s.social_facebook : '', action: 'open' },
    { id: 'default-ig', label: 'انستجرام', icon: 'instagram', url: s?.social_instagram && isSafeUrl(s.social_instagram) ? s.social_instagram : '', action: 'open' },
    { id: 'default-tt', label: 'تيك توك', icon: 'tiktok', url: s?.social_tiktok && isSafeUrl(s.social_tiktok) ? s.social_tiktok : '', action: 'open' },
    { id: 'default-yt', label: 'يوتيوب', icon: 'youtube', url: s?.social_youtube && isSafeUrl(s.social_youtube) ? s.social_youtube : '', action: 'open' },
    instapayUrl
      ? { id: 'default-ip', label: 'إنستاباي', icon: 'instapay', url: instapayUrl, action: 'open' as const }
      : { id: 'default-ip', label: 'إنستاباي', icon: 'instapay', url: instapayValue ?? '', action: 'copy' as const },
    { id: 'default-cash', label: 'كاش', icon: 'cash', url: cash ?? '', action: 'copy' },
  ];
  return rows
    .filter((r) => !!r.url)
    .map((r, i) => ({ ...r, sort_order: i + 1, action: r.action as MenuAction }));
}

export function useMenuItems() {
  const settings = useSettings();
  const query = useQuery({
    queryKey: ['menu_items'],
    queryFn: async (): Promise<MenuItem[]> => {
      const { data, error } = await supabase
        .from(MENU_TABLE)
        .select('id,label,icon,url,action,sort_order,enabled')
        .eq('enabled', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return ((data ?? []) as MenuRow[])
        .filter((r) => !!r.url)
        .map((r) => ({
          id: r.id,
          label: r.label,
          icon: r.icon || 'link',
          url: r.url,
          action: (r.action === 'internal' || r.action === 'copy' ? r.action : 'open') as MenuAction,
          sort_order: r.sort_order ?? 0,
        }));
    },
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  const fromDb = query.data ?? [];
  const items = fromDb.length > 0 ? fromDb : defaultMenuItems(settings.data as SettingsLike | null | undefined);
  return { items, source: fromDb.length > 0 ? ('db' as const) : ('settings' as const), isLoading: query.isLoading && settings.isLoading };
}
