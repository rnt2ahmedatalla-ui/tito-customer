import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCircle2, XCircle, CalendarClock, BellRing, AlertTriangle, ChevronRight, Gift } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/profile/useAuth';
import { cn } from '@/lib/cn';
import { useDialogBehavior, usePresence } from '@/lib/dialogBehavior';
import { openNotificationDetail } from './NotificationDetail';

export type CustomerNotification = {
  id: string;
  kind: string;
  title_ar: string;
  title_en: string;
  body_ar: string | null;
  body_en: string | null;
  entity: string | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
};

export function useCustomerNotifications() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // لحظي: أول ما إشعار جديد يتسجل، الجرس يتحدّث (لو Realtime متفعّل)
  useEffect(() => {
    if (!user) return undefined;
    const ch = supabase
      .channel(`cn-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'customer_notifications', filter: `user_id=eq.${user.id}` }, () => {
        void queryClient.invalidateQueries({ queryKey: ['customer-notifications'] });
      })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [user, queryClient]);

  const query = useQuery({
    queryKey: ['customer-notifications', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customer_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as CustomerNotification[];
    },
    staleTime: 10_000,
    refetchInterval: user ? 20_000 : false,
    refetchOnWindowFocus: true,
  });

  const markAll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('customer_mark_notifications_read');
      if (error) throw error;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['customer-notifications'] }),
  });

  const markOne = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('customer_mark_notifications_read', { p_ids: [id] });
      if (error) throw error;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['customer-notifications'] }),
  });

  const data = query.data ?? [];
  const unread = data.filter((n) => !n.is_read).length;
  // عدّاد على أيقونة التطبيق (لو المتصفح بيدعم)
  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    try {
      if (unread > 0) void nav.setAppBadge?.(unread);
      else void nav.clearAppBadge?.();
    } catch { /* ignore */ }
  }, [unread]);

  return { data, unread, markAll, markOne, isLoading: query.isLoading };
}

type Tone = 'reject' | 'cancel' | 'ok' | 'move' | 'info' | 'gift';

function toneOf(kind: string): Tone {
  const k = kind.toLowerCase();
  if (k.includes('payment') && (k.includes('reject') || k.includes('fail'))) return 'reject';
  if (k.includes('reject') || k.includes('fail')) return 'cancel';
  if (k.includes('cancel') || k.includes('declined')) return 'cancel';
  if (k.includes('confirm') || k.includes('approved') || k.includes('paid')) return 'ok';
  if (k.includes('move') || k.includes('resched')) return 'move';
  if (k === 'birthday' || k === 'product') return 'gift';
  return 'info';
}

const TONES: Record<Tone, { Icon: typeof Bell; badge: string }> = {
  reject: { Icon: AlertTriangle, badge: 'bg-danger/15 text-danger' },
  cancel: { Icon: XCircle, badge: 'bg-bark/10 text-bark' },
  ok: { Icon: CheckCircle2, badge: 'bg-success/15 text-success' },
  move: { Icon: CalendarClock, badge: 'bg-gold/25 text-espresso' },
  info: { Icon: BellRing, badge: 'bg-gold/25 text-espresso' },
  gift: { Icon: Gift, badge: 'bg-gold text-espresso' },
};

// بعض النصوص بتيجي من قاعدة البيانات بالإنجليزي، فبنترجمها هنا
function localize(text: string, isAr: boolean): string {
  if (!text) return text;
  if (isAr) {
    return text
      .replace(/سبب الإلغاء:\s*cancelled by admin/gi, 'الحجز اتلغى من المحل')
      .replace(/سبب الإلغاء:\s*cancelled by customer/gi, 'إنت لغيت الحجز')
      .replace(/cancelled by admin/gi, 'اتلغى من المحل')
      .replace(/cancelled by customer/gi, 'إنت لغيت الحجز');
  }
  return text
    .replace(/cancelled by admin/gi, 'cancelled by the shop')
    .replace(/cancelled by customer/gi, 'cancelled by you');
}

function timeAgo(iso: string, isAr: boolean): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return isAr ? 'دلوقتي' : 'now';
  if (mins < 60) return isAr ? `من ${mins} د` : `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return isAr ? `من ${h} س` : `${h}h ago`;
  const d = Math.round(h / 24);
  if (!isAr) return `${d}d ago`;
  if (d === 1) return 'من يوم';
  if (d === 2) return 'من يومين';
  return d <= 10 ? `من ${d} أيام` : `من ${d} يوم`;
}

const DESKTOP_BREAKPOINT = 640;
const PANEL_WIDTH = 380;

export function CustomerNotificationsBell({ dark = false }: { dark?: boolean }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { data, unread, markAll, markOne } = useCustomerNotifications();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number | null }>({ top: 64, left: null });
  const btnRef = useRef<HTMLButtonElement>(null);
  const isAr = !!i18n.language?.startsWith('ar');

  // يقفل لما الصفحة تتغير أو تدوس Escape
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogBehavior(open, () => setOpen(false), panelRef);
  const { mounted: panelMounted, closing: panelClosing } = usePresence(open);

  if (!user) return null;

  const toggle = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const desktop = window.innerWidth >= DESKTOP_BREAKPOINT;
      setPos({
        top: rect.bottom + 8,
        // الموبايل: في نص الشاشة. اللابتوب: تحت الجرس وجوه الشاشة
        left: desktop ? Math.max(8, Math.min(rect.left + rect.width / 2 - PANEL_WIDTH / 2, window.innerWidth - PANEL_WIDTH - 8)) : null,
      });
    }
    setOpen((v) => !v);
  };

  const openItem = (n: CustomerNotification) => {
    setOpen(false);
    if (!n.is_read) void markOne.mutate(n.id);
    // بيفتح تفاصيل الإشعار نفسه (الحجز / الطلب / الكوبون) مش صفحة عامة
    openNotificationDetail(n);
  };

  const panel = (
    <>
      <div className={cn('fixed inset-0 z-[90] bg-espresso/30 sm:bg-transparent', panelClosing ? 'animate-backdrop-out' : 'animate-backdrop')} onClick={() => setOpen(false)} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('notifications.title')}
        style={pos.left !== null ? { top: pos.top, left: pos.left, width: PANEL_WIDTH } : { top: pos.top }}
        className={cn(
          'fixed z-[95] overflow-hidden rounded-card border border-default bg-white shadow-warm-raised',
          panelClosing ? 'pointer-events-none animate-sheet-out' : 'animate-sheet',
          pos.left === null && 'inset-x-3 mx-auto max-w-md',
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-default bg-cream px-4 py-3">
          <div className="flex items-center gap-2">
            <p className="text-base font-bold text-espresso">{t('notifications.title')}</p>
            {unread > 0 ? (
              <span className="rounded-full bg-gold px-2 py-0.5 font-latin text-xs font-bold text-espresso">
                {unread} {isAr ? 'جديد' : 'new'}
              </span>
            ) : null}
          </div>
          {unread > 0 ? (
            <button type="button" className="text-sm font-medium text-bark underline" onClick={() => void markAll.mutate()}>
              {t('notifications.markAll')}
            </button>
          ) : null}
        </div>

        <ul className="stagger max-h-[min(65dvh,26rem)] divide-y divide-default overflow-y-auto overscroll-contain">
          {data.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-ink">{t('notifications.empty')}</li>
          ) : (
            data.map((n) => {
              const tone = toneOf(n.kind ?? '');
              const { Icon, badge } = TONES[tone];
              const title = isAr ? n.title_ar : n.title_en;
              const body = localize((isAr ? n.body_ar : n.body_en) ?? '', isAr);
              const rejected = tone === 'reject';
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => openItem(n)}
                    className={cn(
                      'flex w-full items-start gap-3 px-4 py-3.5 text-start transition-colors hover:bg-sand/50',
                      rejected ? 'border-s-4 border-danger bg-danger/5' : !n.is_read && 'bg-gold/10',
                    )}
                  >
                    {tone === 'info' ? (
                      <img src={`${import.meta.env.BASE_URL}tito-icon-192.png`} alt="" className="mt-0.5 size-9 shrink-0 rounded-full object-cover ring-1 ring-gold/40" />
                    ) : (
                      <span className={cn('mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full', badge)}>
                        <Icon className="size-[18px]" aria-hidden />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className={cn('text-sm font-bold', rejected ? 'text-danger' : 'text-espresso')}>{title}</span>
                        {!n.is_read ? <span className="mt-1.5 size-2 shrink-0 rounded-full bg-gold" aria-hidden /> : null}
                      </span>
                      {body ? <span className="mt-1 block break-words text-sm leading-relaxed text-ink">{body}</span> : null}
                      {rejected ? (
                        <span className="mt-2 inline-flex items-center gap-1 rounded-btn bg-danger px-3 py-1.5 text-xs font-semibold text-[#fff]">
                          {isAr ? 'افتح التفاصيل' : 'Open details'}
                          <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
                        </span>
                      ) : null}
                      <span className="mt-1.5 block text-xs text-ink">{timeAgo(n.created_at, isAr)}</span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </>
  );

  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        className={cn(
          'relative inline-flex min-h-10 min-w-10 items-center justify-center rounded-btn p-2',
          unread > 0 && 'ring-2 ring-gold/60',
          dark ? 'border border-cream/20 text-cream hover:bg-cream/10' : 'border border-default text-ink hover:bg-sand',
        )}
        aria-label={t('notifications.title')}
        aria-expanded={open}
        onClick={toggle}
      >
        {unread > 0 ? <span className="pointer-events-none absolute inset-0 animate-ping rounded-btn bg-gold/30 motion-reduce:animate-none" aria-hidden /> : null}
        <Bell className={cn('relative size-5', unread > 0 && 'animate-[wiggle_1.2s_ease-in-out_2]')} />
        {unread > 0 ? (
          <span className="absolute -end-1.5 -top-1.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold leading-none text-espresso shadow-sm">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {panelMounted ? createPortal(panel, document.body) : null}
    </div>
  );
}
