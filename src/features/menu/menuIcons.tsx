import type { ComponentType } from 'react';
import {
  CalendarCheck,
  MessageCircle,
  Star,
  Instagram,
  Youtube,
  Phone,
  MapPin,
  CreditCard,
  Wallet,
  Gift,
  Scissors,
  Sparkles,
  Clock,
  ShoppingBag,
  Camera,
  Mail,
  Globe,
  Link2,
  Info,
  Banknote,
  User,
  Tag,
  Send,
  Music2,
  Ticket,
  Heart,
  Car,
} from 'lucide-react';

/**
 * أيقونات القائمة: كلها مجانية (lucide) + علامات السوشيال والدفع اللي مش موجودة
 * في lucide مرسومة هنا بالـSVG. المفتاح (key) هو اللي بيتخزن في الداتابيز.
 */

type IconProps = { className?: string };

function Brand({ d, fill = true, className }: { d: string; fill?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill={fill ? 'currentColor' : 'none'}
      stroke={fill ? 'none' : 'currentColor'} strokeWidth={fill ? undefined : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const WHATSAPP = 'M20.5 11.7a8.3 8.3 0 01-12.3 7.3L3.6 20.4l1.5-4.4a8.3 8.3 0 1115.4-4.3z';
const TIKTOK = 'M15.1 3.5c.4 2.4 1.8 3.8 4.2 4v2.7c-1.5.1-2.9-.4-4.1-1.2v5.7a4.7 4.7 0 11-4.7-4.7c.3 0 .6 0 .9.1v2.8a2 2 0 101.5 1.9V3.5z';
const FACEBOOK = 'M13.9 21v-7.5h2.5l.4-2.9h-2.9V8.8c0-.8.2-1.4 1.4-1.4h1.5V4.8c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.9H8.1v2.9h2.5V21z';
const INSTAPAY = 'M3.5 7.5h17a1.5 1.5 0 011.5 1.5v7a1.5 1.5 0 01-1.5 1.5h-17A1.5 1.5 0 012 16v-7a1.5 1.5 0 011.5-1.5zM2 11h20M6 14.5h4';
const CASH = 'M4 8.5h16a1.5 1.5 0 011.5 1.5v6a1.5 1.5 0 01-1.5 1.5H4A1.5 1.5 0 012.5 16v-6A1.5 1.5 0 014 8.5z';

/** الأيقونات المتاحة في لوحة التحكم عند إضافة صنف جديد */
export const MENU_ICONS: Record<string, { label: string; Comp: ComponentType<IconProps> }> = {
  whatsapp: { label: 'واتساب', Comp: ({ className }) => <Brand d={WHATSAPP} fill={false} className={className} /> },
  facebook: { label: 'فيسبوك', Comp: ({ className }) => <Brand d={FACEBOOK} className={className} /> },
  instagram: { label: 'انستجرام', Comp: ({ className }) => <Instagram className={className} /> },
  tiktok: { label: 'تيك توك', Comp: ({ className }) => <Brand d={TIKTOK} className={className} /> },
  youtube: { label: 'يوتيوب', Comp: ({ className }) => <Youtube className={className} /> },
  instapay: { label: 'إنستاباي', Comp: ({ className }) => <Brand d={INSTAPAY} fill={false} className={className} /> },
  cash: { label: 'كاش', Comp: ({ className }) => <Brand d={CASH} fill={false} className={className} /> },
  calendar: { label: 'حجز / موعد', Comp: ({ className }) => <CalendarCheck className={className} /> },
  message: { label: 'رسالة', Comp: ({ className }) => <MessageCircle className={className} /> },
  star: { label: 'تقييم', Comp: ({ className }) => <Star className={className} /> },
  phone: { label: 'تليفون', Comp: ({ className }) => <Phone className={className} /> },
  location: { label: 'مكان', Comp: ({ className }) => <MapPin className={className} /> },
  card: { label: 'دفع', Comp: ({ className }) => <CreditCard className={className} /> },
  wallet: { label: 'محفظة', Comp: ({ className }) => <Wallet className={className} /> },
  money: { label: 'فلوس', Comp: ({ className }) => <Banknote className={className} /> },
  gift: { label: 'هدية', Comp: ({ className }) => <Gift className={className} /> },
  scissors: { label: 'قص', Comp: ({ className }) => <Scissors className={className} /> },
  sparkles: { label: 'عناية', Comp: ({ className }) => <Sparkles className={className} /> },
  clock: { label: 'مواعيد', Comp: ({ className }) => <Clock className={className} /> },
  shop: { label: 'منتجات', Comp: ({ className }) => <ShoppingBag className={className} /> },
  camera: { label: 'صور', Comp: ({ className }) => <Camera className={className} /> },
  mail: { label: 'إيميل', Comp: ({ className }) => <Mail className={className} /> },
  globe: { label: 'موقع', Comp: ({ className }) => <Globe className={className} /> },
  link: { label: 'لينك', Comp: ({ className }) => <Link2 className={className} /> },
  info: { label: 'معلومة', Comp: ({ className }) => <Info className={className} /> },
  user: { label: 'حساب', Comp: ({ className }) => <User className={className} /> },
  tag: { label: 'عرض', Comp: ({ className }) => <Tag className={className} /> },
  send: { label: 'إرسال', Comp: ({ className }) => <Send className={className} /> },
  music: { label: 'موسيقى', Comp: ({ className }) => <Music2 className={className} /> },
  ticket: { label: 'تذكرة', Comp: ({ className }) => <Ticket className={className} /> },
  heart: { label: 'مفضّل', Comp: ({ className }) => <Heart className={className} /> },
  car: { label: 'توصيل', Comp: ({ className }) => <Car className={className} /> },
};

export const ICON_KEYS = Object.keys(MENU_ICONS);

export function MenuIcon({ name, className }: { name: string; className?: string }) {
  const entry = MENU_ICONS[name] ?? MENU_ICONS.link;
  const Comp = entry.Comp;
  return <Comp className={className} />;
}
