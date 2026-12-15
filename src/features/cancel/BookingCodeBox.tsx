import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { KeyRound, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl, appUrl } from '@/lib/urls';
import { formatCairoDate, formatCairoTime } from '@/lib/time';
import { brandName } from '@/lib/brand';
import { useSettings } from '@/features/home/useHomeData';
import { useCancelSettings } from './cancelSettings';

/**
 * آخر خطوة في الحجز: كود الحجز (٤ أرقام) + زرار يبعت التأكيد على واتساب المحل
 * وجواه لينك الحجز الخاص. الاتنين بيتقفلوا من إعدادات الأدمن.
 */
type Props = {
  code?: string | null;
  token?: string | null;
  startAt: string;
  serviceName: string;
  name?: string | null;
  dark?: boolean;
};

export function BookingCodeBox({ code, token, startAt, serviceName, name, dark = false }: Props) {
  const { i18n } = useTranslation();
  const ar = !i18n.language?.startsWith('en');
  const L = (a: string, e: string) => (ar ? a : e);
  const cancel = useCancelSettings();
  const settings = useSettings();

  const showCode = cancel.code && !!code;
  const link = token ? appUrl(`/attend/${token}`) : null;
  const shopWhatsapp = settings.data?.shop_whatsapp;
  const when = `${formatCairoDate(startAt, i18n.language)} · ${formatCairoTime(startAt, i18n.language)}`;
  const waUrl = cancel.waLink && link && shopWhatsapp
    ? buildWhatsAppUrl(
        shopWhatsapp,
        L(
          `أهلاً ${brandName(settings.data?.shop_name ?? undefined)} 👋\nأنا ${name ?? ''}\nحجزت ${serviceName}\n📅 ${when}${showCode ? `\nكود الحجز: ${code}` : ''}\n🔗 ${link}`,
          `Hi ${brandName(settings.data?.shop_name ?? undefined)} 👋\nI'm ${name ?? ''}\nI booked ${serviceName}\n📅 ${when}${showCode ? `\nBooking code: ${code}` : ''}\n🔗 ${link}`,
        ),
      )
    : null;

  if (!showCode && !waUrl) return null;

  const box = dark
    ? 'rounded-btn bg-white/10 text-cream'
    : 'rounded-btn border border-gold/40 bg-gold/10 text-espresso';

  return (
    <div className="space-y-3 text-start">
      {showCode ? (
        <div className={`${box} p-3`}>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound className="size-4 text-gold" aria-hidden />
            {L('كود حجزك', 'Your booking code')}
          </p>
          <p className="mt-1 text-center font-latin text-3xl font-bold tracking-[0.35em] text-gold" dir="ltr">{code}</p>
          <p className={`mt-1 text-xs ${dark ? 'text-cream/80' : 'text-ink'}`}>
            {L(
              'من أي موبايل: افتح «حجزي»، اكتب رقمك والكود ده، وتقدر تلغي أو تتأكد إنك جاي. الكود ده اللي بيمنع حد تاني يلغي حجزك.',
              'From any phone: open “My booking”, enter your number and this code to cancel or confirm you are coming. The code is what stops anyone else cancelling your booking.',
            )}
          </p>
          <Link to="/my-booking" className={`mt-2 inline-flex min-h-9 items-center rounded-btn px-3 text-xs font-semibold ${dark ? 'bg-white/10 text-cream' : 'bg-white text-espresso'}`}>
            {L('افتح «حجزي»', 'Open “My booking”')}
          </Link>
        </div>
      ) : null}
      {waUrl ? (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-btn bg-[#25D366] px-4 font-bold text-[#0b3d1e]"
        >
          <MessageCircle className="size-5" aria-hidden />
          {L('ابعت تأكيد الحجز على واتساب', 'Send the booking confirmation on WhatsApp')}
        </a>
      ) : null}
      {waUrl ? (
        <p className={`text-xs ${dark ? 'text-cream/75' : 'text-ink'}`}>
          {L(
            'اللينك اللي جوه الرسالة بيفضل في شات الواتساب بتاعك، ومنه تلغي في أي وقت قبل المعاد.',
            'The link inside the message stays in your WhatsApp chat, and you can cancel from it any time before your appointment.',
          )}
        </p>
      ) : null}
    </div>
  );
}
