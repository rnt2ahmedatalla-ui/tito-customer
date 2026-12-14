import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarCheck2, CalendarX2, Clock, MessageCircle } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { supabase } from '@/lib/supabase';
import { buildWhatsAppUrl } from '@/lib/urls';
import { formatCairoDate, formatCairoTime } from '@/lib/time';
import { useSettings } from '@/features/home/useHomeData';
import { cancelAllowed, useCancelSettings } from './cancelSettings';
import { forgetGuestBooking, readGuestBookings } from './guestBookings';

type Info = {
  ok?: boolean;
  name?: string | null;
  start_at?: string;
  status?: string;
  attendance?: string | null;
  service_ar?: string | null;
  service_en?: string | null;
  opens_at?: string | null;
  past?: boolean;
};

/**
 * كارت «حجزك القادم» لأي حد حجز من غير حساب على نفس الموبايل:
 * أول ما يرجع للموقع يلاقي حجزه وزرار «إلغاء» جنبه (وزرار «أنا جاي» لو التأكيد فتح).
 */
export function NextBookingCard() {
  const { i18n } = useTranslation();
  const ar = !i18n.language?.startsWith('en');
  const L = (a: string, e: string) => (ar ? a : e);
  const cancel = useCancelSettings();
  const settings = useSettings();
  const qc = useQueryClient();
  const [askCancel, setAskCancel] = useState(false);
  const [gone, setGone] = useState<string[]>([]);

  // أقرب حجز محفوظ على الموبايل
  const token = useMemo(() => {
    const rows = readGuestBookings()
      .filter((r) => !gone.includes(r.token))
      .sort((a, b) => +new Date(a.start_at) - +new Date(b.start_at));
    return rows[0]?.token ?? null;
  }, [gone]);

  const info = useQuery({
    queryKey: ['guest-next', token],
    enabled: cancel.card && !!token,
    retry: 1,
    queryFn: async (): Promise<Info> => {
      const { data, error } = await supabase.rpc('attendance_info', { p_token: token as string });
      if (error) throw error;
      return (data ?? {}) as Info;
    },
  });

  const answer = useMutation({
    mutationFn: async (coming: boolean) => {
      const fn = coming ? 'attendance_by_token' : 'cancel_by_token';
      const args = coming ? { p_token: token as string, p_coming: true } : { p_token: token as string };
      const { data, error } = await supabase.rpc(fn as never, args as never);
      if (error) throw error;
      return String(data);
    },
    onSuccess: (r) => {
      setAskCancel(false);
      if (r === 'not_coming') {
        if (token) {
          forgetGuestBooking(token);
          setGone((g) => [...g, token]);
        }
        toast.success(L('الحجز اتلغى، المعاد اتفضّى', 'Booking cancelled, the slot is free again'));
      } else {
        toast.success(L('تمام، مستنيينك!', 'Great, see you then!'));
      }
      void qc.invalidateQueries({ queryKey: ['guest-next'] });
      void qc.invalidateQueries({ queryKey: ['slots'] });
    },
    onError: (e) => {
      const msg = String((e as { message?: string })?.message ?? e);
      setAskCancel(false);
      if (/CANCEL_CLOSED/.test(msg)) {
        toast.error(L('فات ميعاد الإلغاء من الموقع. كلّمنا على واتساب.', 'The online cancel window has passed. Message us on WhatsApp.'));
      } else if (/CANCEL_LINK_OFF/.test(msg)) {
        toast.error(L('الإلغاء من الموقع مقفول دلوقتي. كلّمنا على واتساب.', 'Online cancellation is off right now. Message us on WhatsApp.'));
      } else if (/TOO_EARLY/.test(msg)) {
        toast.message(L('لسه بدري على التأكيد — هتقدر تأكد قبل معادك بشوية', 'Too early to confirm — you can confirm closer to your time'));
      } else if (/NOT_ACTIVE|NOT_FOUND/.test(msg)) {
        if (token) {
          forgetGuestBooking(token);
          setGone((g) => [...g, token]);
        }
      } else {
        toast.error(L('حصلت مشكلة، اتأكد من النت وجرّب تاني', 'Something went wrong, check your connection and try again'));
      }
    },
  });

  const v = info.data;
  if (!cancel.card || !token || !v?.ok || v.past || v.status !== 'confirmed' || !v.start_at) return null;

  const service = ar ? v.service_ar : v.service_en || v.service_ar;
  const canCancel = cancelAllowed(v.start_at, cancel.deadline, cancel.hours);
  const opensAt = v.opens_at ? new Date(v.opens_at).getTime() : 0;
  const canConfirm = !v.attendance && (!opensAt || opensAt <= Date.now());
  const whatsapp = settings.data?.shop_whatsapp
    ? buildWhatsAppUrl(
        settings.data.shop_whatsapp,
        L(`أهلاً، بخصوص حجزي ${formatCairoDate(v.start_at, i18n.language)} · ${formatCairoTime(v.start_at, i18n.language)}`, `Hi, about my booking on ${formatCairoDate(v.start_at, i18n.language)} · ${formatCairoTime(v.start_at, i18n.language)}`),
      )
    : null;

  return (
    <div className="animate-rise rounded-2xl border border-gold/40 bg-gradient-to-br from-[#4a2a17] to-[#2b1409] p-3.5 text-cream shadow-warm-raised">
      <p className="flex items-center gap-2 text-sm font-semibold text-gold">
        <CalendarCheck2 className="size-4" aria-hidden />
        {L('حجزك القادم', 'Your next booking')}
      </p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <div className="min-w-0">
          {service ? <p className="truncate text-sm font-semibold">{service}</p> : null}
          <p className="mt-1 flex items-center gap-1.5 text-sm text-cream/90">
            <Clock className="size-3.5 text-gold" aria-hidden />
            <span className="font-latin">{formatCairoDate(v.start_at, i18n.language)}</span>
            <span className="font-latin font-bold">{formatCairoTime(v.start_at, i18n.language)}</span>
          </p>
          {v.attendance === 'coming' ? (
            <p className="mt-1 text-xs text-success">{L('مأكد إنك جاي ✓', 'You confirmed ✓')}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col gap-2">
          {canConfirm ? (
            <button
              type="button"
              onClick={() => answer.mutate(true)}
              disabled={answer.isPending}
              className="min-h-10 rounded-btn bg-gold px-3 text-xs font-bold text-espresso disabled:opacity-60"
            >
              {L('أنا جاي', "I'm coming")}
            </button>
          ) : null}
          {canCancel ? (
            <button
              type="button"
              onClick={() => setAskCancel(true)}
              className="min-h-10 rounded-btn border border-cream/30 px-3 text-xs font-semibold text-cream"
            >
              {L('إلغاء', 'Cancel')}
            </button>
          ) : whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-btn bg-[#25D366] px-3 text-xs font-bold text-[#0b3d1e]"
            >
              <MessageCircle className="size-3.5" aria-hidden />
              {L('كلّمنا', 'Message us')}
            </a>
          ) : null}
        </div>
      </div>

      {!canCancel ? (
        <p className="mt-2 text-xs text-cream/70">
          {L(`الإلغاء من الموقع بيتقفل قبل المعاد ${cancel.hours === 1 ? 'بساعة' : cancel.hours === 2 ? 'بساعتين' : `بـ ${cancel.hours} ساعات`}.`, `Online cancellation closes ${cancel.hours === 1 ? '1 hour' : `${cancel.hours} hours`} before your time.`)}
        </p>
      ) : null}

      <Sheet open={askCancel} onClose={() => setAskCancel(false)} title={L('إلغاء الحجز', 'Cancel booking')}>
        <p className="text-sm text-ink">
          {L('متأكد إنك عايز تلغي الحجز؟ المعاد هيتفضّى لحد تاني.', 'Are you sure you want to cancel? The slot will open up for someone else.')}
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Button
            variant="danger"
            fullWidth
            loading={answer.isPending}
            onClick={() => answer.mutate(false)}
          >
            {L('أكد الإلغاء', 'Yes, cancel it')}
          </Button>
          <Button variant="secondary" fullWidth onClick={() => setAskCancel(false)}>
            {L('رجوع', 'Back')}
          </Button>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink">
          <CalendarX2 className="size-3.5" aria-hidden />
          {L('تقدر تحجز معاد تاني في أي وقت.', 'You can book another time whenever you like.')}
          <Link to="/book" className="font-semibold underline underline-offset-4">{L('احجز', 'Book')}</Link>
        </p>
      </Sheet>
    </div>
  );
}
