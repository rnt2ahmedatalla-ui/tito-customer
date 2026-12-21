import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { isSafeUrl } from '@/lib/urls';

/**
 * أصناف قائمة الرئيسية — بتتقرا من جدول menu_items عشان أحمد يتحكم فيها من الأدمن.
 *
 * القراءة: label, icon, url, action من public.menu_items
 *          حيث enabled = true، مرتّبة بـ sort_order.
 *
 * لو الجدول لسه مش موجود، أو فاضي، أو الاستعلام فشل: بنرجع بذرة ثابتة في الكود
 * (نفس صفوف البذرة اللي في الـmigration بالحرف) فالعجلة بتشتغل عادي، ومفيش أي
 * رسالة بتظهر للمستخدم في الحالة دي.
 */

export type MenuAction = 'open' | 'internal' | 'copy';

export type MenuItem = {
  id: string;
  label: string;
  /** الاسم الإنجليزي (اختياري) — لو فاضي الواجهة الإنجليزية بتستخدم العربي */
  label_en?: string | null;
  icon: string;
  url: string;
  action: MenuAction;
  sort_order: number;
};

type MenuRow = {
  id: string;
  label: string;
  label_en?: string | null;
  icon: string | null;
  url: string;
  action: string | null;
  sort_order: number | null;
};

export const MENU_TABLE = 'menu_items';

/**
 * البذرة الثابتة — لازم تفضل مطابقة لصفوف الـmigration (نفس الترتيب ونفس اللينكات).
 * دي اللي بتظهر لو الجدول مش موجود أو الاستعلام فشل.
 */
export const SEED_MENU: ReadonlyArray<MenuItem> = [
  { id: 'seed-1', label: 'احجز', icon: 'calendar', url: '/book', action: 'internal', sort_order: 1 },
  { id: 'seed-2', label: 'واتساب', icon: 'whatsapp', url: 'https://wa.me/201008304382', action: 'open', sort_order: 2 },
  {
    id: 'seed-3',
    label: 'قيّمنا',
    icon: 'star',
    url: 'https://search.google.com/local/writereview?placeid=ChIJawUGEy739xQRUA8nF38iwkc',
    action: 'open',
    sort_order: 3,
  },
  { id: 'seed-4', label: 'فيسبوك', icon: 'facebook', url: 'https://www.facebook.com/share/1A4qZ2JHg6/', action: 'open', sort_order: 4 },
  { id: 'seed-5', label: 'انستجرام', icon: 'instagram', url: 'https://www.instagram.com/rnt2care', action: 'open', sort_order: 5 },
  { id: 'seed-6', label: 'تيك توك', icon: 'tiktok', url: 'https://www.tiktok.com/@ahmed.atalla68', action: 'open', sort_order: 6 },
  { id: 'seed-7', label: 'يوتيوب', icon: 'youtube', url: 'https://youtube.com/@ahmedatalla7670', action: 'open', sort_order: 7 },
  {
    id: 'seed-8',
    label: 'إنستاباي',
    icon: 'instapay',
    url: 'https://ipn.eg/S/rnahmedatallat2/instapay/9GkEjx',
    action: 'open',
    sort_order: 8,
  },
  { id: 'seed-9', label: 'كاش', icon: 'cash', url: '01008304382', action: 'copy', sort_order: 9 },
  {
    id: 'seed-10',
    label: 'لوكيشن',
    icon: 'location',
    url: 'https://www.google.com/maps/place/?q=place_id:ChIJawUGEy739xQRUA8nF38iwkc',
    action: 'open',
    sort_order: 10,
  },
];

/** لينكات أساسية لازم تفضل ظاهرة حتى لو الجدول لسه مفيهوش صفها */
const REQUIRED_IF_MISSING = ['لوكيشن'];

function toAction(value: string | null | undefined): MenuAction {
  return value === 'internal' || value === 'copy' ? value : 'open';
}

function usable(item: MenuItem): boolean {
  if (!item.url) return false;
  if (item.action === 'copy') return true;
  if (item.action === 'internal') return item.url.startsWith('/');
  return isSafeUrl(item.url);
}

/** البذرة جاهزة للعرض (نسخة جديدة كل مرة عشان ما حدش يعدّل الثابت) */
export function defaultMenuItems(): MenuItem[] {
  return SEED_MENU.filter(usable).map((item) => ({ ...item }));
}

/** بنكمّل من البذرة أي لينك أساسي لسه مش متسجّل في الجدول (زي لوكيشن) */
function withRequired(rows: MenuItem[]): MenuItem[] {
  const have = new Set(rows.map((r) => r.label));
  const extra = defaultMenuItems().filter((i) => REQUIRED_IF_MISSING.includes(i.label) && !have.has(i.label));
  return extra.length > 0 ? [...rows, ...extra] : rows;
}

export function useMenuItems() {
  const query = useQuery({
    queryKey: ['menu_items'],
    queryFn: async (): Promise<MenuItem[]> => {
      // menu_items مش في أنواع Supabase المولّدة لسه، فبنقراه من غير أنواع (ده اللي كان موقّع الـCI)
      const untyped = supabase as unknown as { from: (t: string) => ReturnType<typeof supabase.from> };
      const { data, error } = await untyped
        .from(MENU_TABLE)
        .select('id,label,label_en,icon,url,action,sort_order')
        .eq('enabled', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return ((data ?? []) as unknown as MenuRow[])
        .map((row) => ({
          id: row.id,
          label: row.label,
          label_en: row.label_en ?? null,
          icon: row.icon || 'link',
          url: row.url ?? '',
          action: toAction(row.action),
          sort_order: row.sort_order ?? 0,
        }))
        .filter(usable);
    },
    // جدول مش موجود؟ منعيدش المحاولة — بنرجع للبذرة على طول
    retry: 0,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  const fromDb = query.data ?? [];
  const items = fromDb.length > 0 ? withRequired(fromDb) : defaultMenuItems();
  return { items, source: fromDb.length > 0 ? ('db' as const) : ('seed' as const), isLoading: query.isLoading };
}
