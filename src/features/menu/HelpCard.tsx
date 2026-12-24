import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ChevronLeft, CircleHelp, Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { MenuIcon } from './menuIcons';
import { useMenuItems, type MenuItem } from './useMenuItems';
import { useUpcomingBookings } from '@/features/products/useStore';
import { useAuth, useProfile } from '@/features/profile/useAuth';
import { useDialogBehavior } from '@/lib/dialogBehavior';
import { useSettings } from '@/features/home/useHomeData';

/**
 * مساعد تيتو (الشكل ٣ — كارت صغير): زرار صغير في الركن بيكبر لكارت من نفس المكان.
 * فاهم العميل واقف فين في الموقع، وكل إجابة فيها زرار بيوديه للمكان على طول.
 * التواصل والسوشيال والدفع جايين من جدول menu_items (بيتظبط من لوحة التحكم):
 * الدفع: لو اللي متسجل لينك بيفتحه، ولو رقم بينسخه — من غير ما العميل يختار.
 */

type Cat = 'book' | 'mine' | 'pay' | 'acc' | 'shop' | 'help';
type Act = { to: string } | { menu: string };
type Faq = { id: string; cat: Cat; q: [string, string]; a: [string, string]; k: string; act: [string, string]; go: Act };

const FAQ: Faq[] = [
  { id: 'soon', cat: 'book', q: ['احجز في أقرب ميعاد', 'Book the nearest time'], a: ['افتح «احجز»، اختار الخدمة، والأيام اللي فيها مواعيد فاضية بتظهر منورة.', 'Open Book, pick a service — days with free times are highlighted.'], k: 'احجز حجز اقرب النهارده بكرة book soon today', act: ['احجز دلوقتي', 'Book now'], go: { to: '/book' } },
  { id: 'noslot', cat: 'book', q: ['مش لاقي ميعاد مناسب', 'No time that suits me'], a: ['جرّب يوم تاني، أو سجّل في قايمة الانتظار من صفحة الحجز — أول ما حد يلغي في الوقت ده بيجيلك إشعار.', 'Try another day, or join the waitlist on the booking page — you’re notified when a time frees up.'], k: 'مفيش ميعاد فاضي مليان زحمة انتظار full waitlist', act: ['افتح الحجز', 'Open booking'], go: { to: '/book' } },
  { id: 'group', cat: 'book', q: ['أحجز لأكتر من شخص', 'Book for several people'], a: ['الحجز الجماعي بيحجز لكذا شخص ورا بعض في نفس اليوم، كل واحد بخدمته.', 'Group booking books several people back to back, each with their own service.'], k: 'جماعي اتنين صحاب ابني اخويا group friends kid', act: ['حجز جماعي', 'Group booking'], go: { to: '/book/group' } },
  { id: 'prices', cat: 'book', q: ['الأسعار والخدمات', 'Prices and services'], a: ['كل خدمة بسعرها ومدتها في «احجز»، والإضافات (ماسك، سشوار…) بتختارها في نفس الخطوة.', 'Every service with its price and time is in Book; add-ons are picked in the same step.'], k: 'سعر بكام اسعار خدمات خدمة price cost', act: ['شوف الخدمات', 'See services'], go: { to: '/book' } },
  { id: 'styles', cat: 'book', q: ['مش عارف أختار قصة', 'Help me choose a style'], a: ['صفحة «القصّات» فيها كل قصة بصورها، ومنها تحجزها على طول.', 'The Styles page shows each cut with photos — book it from there.'], k: 'قصة قصات شكل ستايل style cut', act: ['افتح القصّات', 'Open styles'], go: { to: '/styles' } },
  { id: 'resched', cat: 'mine', q: ['عايز أغيّر ميعادي', 'Change my time'], a: ['من «حجوزاتي» افتح الحجز ودوس «غيّر المعاد» واختار وقت فاضي.', 'In My bookings open the booking and tap Change time.'], k: 'غير نقل ميعاد معاد اأجل change move reschedule', act: ['افتح حجوزاتي', 'My bookings'], go: { to: '/bookings' } },
  { id: 'late', cat: 'mine', q: ['هتأخر شوية', 'I’ll be a bit late'], a: ['من «الدور لايف» أو «حجوزاتي» قولنا هتتأخر قد إيه، ولو ينفع نستناك هنأكدلك.', 'Tell us how late from Live turn or My bookings — we’ll confirm if we can wait.'], k: 'متأخر هتأخر اتأخر زحمة late delay', act: ['الدور لايف', 'Live turn'], go: { to: '/turn' } },
  { id: 'cancel', cat: 'mine', q: ['عايز ألغي', 'Cancel my booking'], a: ['من «حجوزاتي» افتح الحجز ← إلغاء. لو الإلغاء مش ظاهر يبقى الميعاد قرّب — كلّمنا واتساب.', 'In My bookings open it and cancel. If you can’t, it’s too close — message us.'], k: 'الغي إلغاء الغاء كانسل مش جاي cancel', act: ['افتح حجوزاتي', 'My bookings'], go: { to: '/bookings' } },
  { id: 'check', cat: 'mine', q: ['حجزي اتسجل؟', 'Is my booking confirmed?'], a: ['أي حجز متأكد بيظهر في «حجوزاتي»، وبيجيلك تذكير قبله.', 'Confirmed bookings show in My bookings and you get a reminder.'], k: 'اتسجل اتأكد متأكد حجزي confirmed', act: ['افتح حجوزاتي', 'My bookings'], go: { to: '/bookings' } },
  { id: 'turn', cat: 'mine', q: ['الدور فين دلوقتي؟', 'Where’s the queue now?'], a: ['«الدور لايف» بيوريك مين قبلك ووقتك المتوقع.', 'Live turn shows who’s before you and your expected time.'], k: 'دور لايف قبلي كام queue turn', act: ['الدور لايف', 'Live turn'], go: { to: '/turn' } },
  { id: 'pay', cat: 'pay', q: ['إزاي أدفع؟', 'How do I pay?'], a: ['في المحل، أو بالتحويل (إنستاباي أو كاش) من تحت وبعدها ابعت صورة الإيصال على واتساب.', 'At the shop, or transfer (InstaPay / cash wallet) below, then send the receipt on WhatsApp.'], k: 'دفع ادفع انستاباي كاش فيزا تحويل pay transfer', act: ['افتح حجوزاتي', 'My bookings'], go: { to: '/bookings' } },
  { id: 'receipt', cat: 'pay', q: ['بعت التحويل، أعمل إيه؟', 'I transferred — now what?'], a: ['ابعت صورة الإيصال على واتساب، وأول ما نأكد التحويل الحجز بيتأكد.', 'Send the receipt on WhatsApp — the booking confirms once we check it.'], k: 'ايصال إيصال صورة حولت transfer receipt', act: ['ابعت على واتساب', 'Send on WhatsApp'], go: { menu: 'whatsapp' } },
  { id: 'coupon', cat: 'pay', q: ['معايا كود خصم', 'I have a discount code'], a: ['اكتبه في آخر خطوة في الحجز وهيبانلك السعر بعد الخصم قبل ما تأكد.', 'Enter it in the last booking step — you’ll see the new price before confirming.'], k: 'كود خصم كوبون عرض code coupon discount', act: ['ابدأ الحجز', 'Start booking'], go: { to: '/book' } },
  { id: 'loyalty', cat: 'pay', q: ['خصم الزيارات', 'Visit rewards'], a: ['كل كام زيارة بتاخد خصم — عدّادك ظاهر في «حجوزاتي» و«حسابي».', 'Every few visits earns a discount — your count is in My bookings and Profile.'], k: 'ولاء نقاط زيارات خصم loyalty points', act: ['افتح حسابي', 'Profile'], go: { to: '/profile' } },
  { id: 'login', cat: 'acc', q: ['مش عارف أسجّل دخول', 'I can’t sign in'], a: ['سجّل برقمك أو بجوجل من «حسابي». لو الكود مجاش خلال دقيقة اطلب تاني.', 'Sign in with your number or Google from Profile. No code after a minute? Ask again.'], k: 'دخول تسجيل كود حساب login sign', act: ['افتح حسابي', 'Profile'], go: { to: '/profile' } },
  { id: 'notif', cat: 'acc', q: ['الإشعارات مش بتيجي', 'Not getting notifications'], a: ['شغّلها من «حسابي». وعلى الآيفون لازم تنزّل الموقع كتطبيق الأول من زرار «نزّل كتطبيق».', 'Turn them on in Profile. On iPhone, install the app first with “Get the app”.'], k: 'اشعار اشعارات تنبيه notification', act: ['افتح حسابي', 'Profile'], go: { to: '/profile' } },
  { id: 'edit', cat: 'acc', q: ['أغيّر اسمي أو رقمي', 'Change my name or number'], a: ['من «حسابي» تقدر تعدّل اسمك ورقمك وعيد ميلادك (وفي عيد ميلادك هدية).', 'Edit your name, number and birthday in Profile (there’s a birthday gift).'], k: 'اسم رقم تعديل عيد ميلاد name phone birthday', act: ['افتح حسابي', 'Profile'], go: { to: '/profile' } },
  { id: 'where', cat: 'shop', q: ['المحل فين؟', 'Where’s the shop?'], a: ['دوس «لوكيشن» تحت وهيفتحلك الخريطة على المحل.', 'Tap Location below to open the map.'], k: 'مكان عنوان فين لوكيشن خريطة where location map', act: ['افتح الخريطة', 'Open map'], go: { menu: 'location' } },
  { id: 'hours', cat: 'shop', q: ['المحل فاتح إمتى؟', 'Opening hours'], a: ['مواعيد النهارده في الرئيسية، وأي يوم إجازة بيبان مقفول في الحجز.', 'Today’s hours are on Home; closed days show as closed in booking.'], k: 'مواعيد فاتح قافل امتى hours open', act: ['الرئيسية', 'Home'], go: { to: '/' } },
  { id: 'work', cat: 'shop', q: ['شوف شغلنا', 'See our work'], a: ['«شغلنا» فيها صور حقيقية من المحل.', 'Our work shows real photos from the shop.'], k: 'صور شغل معرض gallery photos', act: ['شغلنا', 'Our work'], go: { to: '/gallery' } },
  { id: 'products', cat: 'shop', q: ['منتجات للشعر والدقن', 'Hair & beard products'], a: ['«منتجاتنا» فيها اللي بنستخدمه، وتقدر تطلبه وتستلمه في زيارتك.', 'Products shows what we use — order and collect on your visit.'], k: 'منتج منتجات واكس زيت products', act: ['منتجاتنا', 'Products'], go: { to: '/products' } },
  { id: 'app', cat: 'help', q: ['أنزّل الموقع كتطبيق', 'Install as an app'], a: ['دوس «نزّل كتطبيق» فوق — بيفتح أسرع وبتوصلك الإشعارات.', 'Tap “Get the app” at the top — faster, and you get notifications.'], k: 'تطبيق نزل تحميل app install', act: ['الرئيسية', 'Home'], go: { to: '/' } },
  { id: 'slow', cat: 'help', q: ['الموقع بطيء أو مش بيفتح', 'Site is slow or stuck'], a: ['اسحب الصفحة لتحت عشان تتحدث، أو اقفل التاب وافتحه تاني. لو لسه، ابعتلنا واتساب.', 'Pull down to refresh, or reopen the tab. Still stuck? Message us.'], k: 'بطيء مش بيفتح مشكلة عطل slow error', act: ['كلّمنا واتساب', 'WhatsApp us'], go: { menu: 'whatsapp' } },
  { id: 'talk', cat: 'help', q: ['عايز أكلّم حد', 'Talk to someone'], a: ['ابعتلنا واتساب وهنرد عليك بسرعة وقت الشغل.', 'WhatsApp us — we reply quickly during working hours.'], k: 'كلم حد واتساب تواصل talk whatsapp contact', act: ['واتساب', 'WhatsApp'], go: { menu: 'whatsapp' } },
];

const PAY_AT_SHOP: [string, string] = ['بتدفع في المحل بعد ما تخلص — مفيش أي دفع وانت بتحجز.', 'You pay at the shop after your cut — nothing to pay when you book.'];

/**
 * قد إيه الزرار يطلع لفوق عشان مايغطيش أي شريط ثابت تحت (زي «التالي» في الحجز أو ملخص السعر).
 * أي عنصر عليه data-fab-avoid وقريب من تحت الشاشة بيتحسب.
 */
function useFabLift(): number {
  const [lift, setLift] = useState(0);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const vh = window.innerHeight;
      const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 0;
      const floor = vh - navH;
      let top = floor;
      document.querySelectorAll<HTMLElement>('[data-fab-avoid]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.height || r.top >= floor || r.bottom < floor - 160) return;
        top = Math.min(top, r.top);
      });
      const v = Math.max(0, Math.round(floor - top));
      setLift((p) => (Math.abs(p - v) > 1 ? v : p));
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(measure); };
    req();
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    const mo = new MutationObserver(req);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', req); window.removeEventListener('resize', req); mo.disconnect(); };
  }, []);
  return lift;
}

const CTX: Array<[RegExp, string[], [string, string], [string, string]]> = [
  [/^\/book\/group/, ['group', 'noslot', 'prices'], ['الحجز الجماعي', 'Group booking'], ['حجز لكذا شخص؟', 'Booking a group?']],
  [/^\/book/, ['noslot', 'prices', 'coupon', 'pay'], ['صفحة الحجز', 'Booking'], ['مش لاقي ميعاد؟', 'No suitable time?']],
  [/^\/bookings|^\/my-booking/, ['resched', 'late', 'cancel', 'receipt'], ['حجوزاتي', 'My bookings'], ['تغيّر ميعادك؟', 'Change your time?']],
  [/^\/turn/, ['late', 'turn', 'where'], ['الدور لايف', 'Live turn'], ['هتتأخر؟', 'Running late?']],
  [/^\/profile/, ['notif', 'edit', 'loyalty', 'login'], ['حسابي', 'Profile'], ['محتاج مساعدة؟', 'Need help?']],
  [/^\/products/, ['products', 'pay', 'where'], ['المنتجات', 'Products'], ['محتاج مساعدة؟', 'Need help?']],
  [/^\/styles|^\/gallery/, ['styles', 'soon', 'prices'], ['القصّات والشغل', 'Styles'], ['عجبتك قصة؟', 'Like a style?']],
  [/.*/, ['soon', 'prices', 'where', 'resched'], ['الرئيسية', 'Home'], ['محتاج مساعدة؟', 'Need help?']],
];
const CATS: Array<[Cat | 'all', string, string]> = [['all', 'مقترح', 'For you'], ['book', 'الحجز', 'Booking'], ['mine', 'حجزي', 'My booking'], ['pay', 'الدفع', 'Payment'], ['acc', 'حسابي', 'Account'], ['shop', 'المحل', 'The shop']];

const CONTACT_ICONS = ['whatsapp', 'phone', 'location', 'star', 'message', 'mail'];
const SOCIAL_ICONS = ['instagram', 'facebook', 'tiktok', 'youtube'];
const PAY_ICONS = ['instapay', 'cash', 'wallet', 'card', 'money'];
const SOCIAL_NAMES: Record<string, [string, string]> = { instagram: ['انستجرام', 'Instagram'], facebook: ['فيسبوك', 'Facebook'], tiktok: ['تيك توك', 'TikTok'], youtube: ['يوتيوب', 'YouTube'] };
const isLink = (v: string) => /^(https?:\/\/|www\.|ipn\.eg|wa\.me|\/)/i.test(v.trim());

export function HelpCard() {
  const { i18n } = useTranslation();
  const ar = !i18n.language || i18n.language.startsWith('ar');
  const L = (a: string, e: string) => (ar ? a : e);
  const { pathname } = useLocation();
  const nav = useNavigate();
  const { user } = useAuth();
  const profile = useProfile();
  const upcoming = useUpcomingBookings();
  const { items } = useMenuItems();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Cat | 'all'>('all');
  const [ans, setAns] = useState<Faq | null>(null);
  const [label, setLabel] = useState(true);
  const t = useRef<number | undefined>(undefined);
  const btn = useRef<HTMLButtonElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);

  // الدفع الأونلاين مقفول من الأدمن: الدفع في المحل بس — من غير إيصالات ولا أرقام تحويل
  const settings = useSettings();
  const onlineOn = settings.data?.online_payment_enabled === true;
  const faqs = useMemo(() => (onlineOn ? FAQ : FAQ.filter((f) => f.id !== 'receipt').map((f) => (f.id === 'pay' ? { ...f, a: PAY_AT_SHOP, act: ['ابدأ الحجز', 'Start booking'] as [string, string], go: { to: '/book' } } : f))), [onlineOn]);
  const ctxRaw = CTX.find(([re]) => re.test(pathname))!;
  const ctx: typeof ctxRaw = onlineOn ? ctxRaw : [ctxRaw[0], ctxRaw[1].map((id) => (id === 'receipt' ? 'check' : id)), ctxRaw[2], ctxRaw[3]];
  // زرار المساعدة مايغطيش «التالي» ولا أي شريط ثابت تحت: بيطلع فوقه
  const lift = useFabLift();
  // التلميحة بتظهر ٤ ثواني ونص مع كل صفحة جديدة وبعدين الزرار بيصغر
  useEffect(() => { setLabel(true); const id = window.setTimeout(() => setLabel(false), 4500); return () => window.clearTimeout(id); }, [pathname]);
  useEffect(() => { if (open) { setOpen(false); } /* أي تنقّل بيقفل الكارت */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  const toggle = (v: boolean) => {
    window.clearTimeout(t.current);
    if (v) { setMounted(true); requestAnimationFrame(() => setOpen(true)); }
    else { setOpen(false); t.current = window.setTimeout(() => { setMounted(false); setQ(''); setAns(null); setCat('all'); }, 320); }
  };
  useEffect(() => () => window.clearTimeout(t.current), []);
  // نفس سلوك كل نوافذ الموقع: زرار الرجوع وEsc بيقفلوها، والسكرول بيتقفل، والفوكس بيرجع للزرار
  useDialogBehavior(open, () => toggle(false), panel);
  // التنقّل بعد ما القفل يخلّص (القفل بيرجع خطوة في التاريخ — لو نقلنا قبله الرجوع هيلغي النقلة)
  const go = (to: string) => { toggle(false); window.setTimeout(() => nav(to), 200); };

  const byIcon = (keys: string[]) => keys.map((k) => items.find((i) => i.icon === k && i.url)).filter(Boolean) as MenuItem[];
  const contact = byIcon(CONTACT_ICONS);
  const socials = byIcon(SOCIAL_ICONS);
  const pays = onlineOn ? byIcon(PAY_ICONS) : [];
  const nameOf = (i: MenuItem) => (!ar && i.label_en?.trim() ? i.label_en.trim() : SOCIAL_NAMES[i.icon] ? SOCIAL_NAMES[i.icon]![ar ? 0 : 1] : i.label);

  const activate = async (i: MenuItem) => {
    const v = i.url.trim();
    if (i.action === 'internal' || v.startsWith('/')) { go(v); return; }
    if (!isLink(v)) {
      try { await navigator.clipboard.writeText(v); toast.success(L(`اتنسخ: ${v}`, `Copied: ${v}`)); } catch { toast(L(`الرقم: ${v}`, `Number: ${v}`)); }
      return;
    }
    window.open(/^https?:\/\//i.test(v) ? v : `https://${v}`, '_blank', 'noopener,noreferrer');
  };
  const run = (f: Faq) => {
    if ('to' in f.go) { go(f.go.to); return; }
    const key = f.go.menu;
    const it = items.find((i) => i.icon === key && i.url);
    if (it) void activate(it); else go('/');
  };

  const next = (upcoming.data ?? [])[0];
  const live = useMemo(() => {
    if (next) {
      const d = new Date(next.start_at);
      const when = new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-GB', { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(d);
      const days = Math.round((d.getTime() - Date.now()) / 86400_000);
      return { title: L(`حجزك الجاي ${when}`, `Next booking: ${when}`), sub: (ar ? next.service_name_ar : next.service_name_en || next.service_name_ar) + (days >= 1 ? L(` · فاضل ${days} يوم`, ` · in ${days}d`) : L(' · النهارده', ' · today')), cta: L('تفاصيل', 'Details'), to: '/bookings' };
    }
    if (!user) return { title: L('سجّل دخول عشان تحجز أسرع', 'Sign in to book faster'), sub: L('وتتابع حجوزاتك وخصم الزيارات', 'and track bookings & rewards'), cta: L('سجّل', 'Sign in'), to: '/profile' };
    return { title: L('مفيش حجز جاي', 'No upcoming booking'), sub: L('احجز دلوقتي في دقيقة', 'Book in a minute'), cta: L('احجز', 'Book'), to: '/book' };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next?.id, user?.id, ar]);

  const query = q.trim();
  const list = query
    ? faqs.filter((f) => query.split(/\s+/).some((w) => w.length > 1 && (f.k.includes(w.toLowerCase()) || f.q[0].includes(w) || f.q[1].toLowerCase().includes(w.toLowerCase()))))
    : cat === 'all' ? ctx[1].map((id) => faqs.find((f) => f.id === id)!).filter(Boolean) : faqs.filter((f) => f.cat === cat);
  const first = profile.data?.full_name?.split(' ')[0];

  return (
    <>
      <button
        ref={btn}
        type="button"
        onClick={() => toggle(!open)}
        aria-expanded={open}
        aria-label={L('مساعدة وتواصل', 'Help & contact')}
        data-testid="help-fab"
        className={cn('help-fab fixed z-[72] flex h-11 items-center gap-2 rounded-full border border-gold/50 bg-white text-bark shadow-warm transition-[padding,transform,bottom] duration-300 ease-brand active:scale-95 dark:bg-[#241b14] dark:text-gold', label && !open ? 'ps-3 pe-4' : 'w-11 justify-center')}
        style={{ insetInlineEnd: 12, bottom: `calc(max(var(--nav-h, 0px), env(safe-area-inset-bottom)) + ${12 + lift}px)` }}
      >
        {open ? <X className="size-5" aria-hidden /> : <CircleHelp className="size-5 shrink-0" aria-hidden />}
        {label && !open ? <span className="whitespace-nowrap text-[13px] font-semibold text-espresso">{L(ctx[3][0], ctx[3][1])}</span> : null}
      </button>
      {mounted ? (
        <>
          <div aria-hidden onClick={() => toggle(false)} className={cn('fixed inset-0 z-[70] bg-black/40 transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} />
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={L('مساعد تيتو', 'Tito helper')}
            tabIndex={-1}
            data-testid="help-card"
            className={cn('help-card fixed z-[71] flex flex-col overflow-hidden rounded-[22px] border border-default bg-cream shadow-[0_20px_60px_rgba(0,0,0,.35)] outline-none', open ? 'help-card-open' : 'help-card-closed')}
            style={{ insetInlineEnd: 12, bottom: `calc(max(var(--nav-h, 0px), env(safe-area-inset-bottom)) + ${64 + lift}px)`, width: 'min(360px, calc(100vw - 24px))', maxHeight: `min(600px, calc(100dvh - var(--nav-h, 0px) - ${140 + lift}px))` }}
          >
            <div className="flex items-center gap-2 px-4 pb-2 pt-3.5">
              <div className="min-w-0 flex-1">
                <b className="block text-[15px] text-espresso">{first ? L(`أهلاً يا ${first}`, `Hi ${first}`) : L('أهلاً بيك', 'Hi there')}</b>
                <span className="text-xs text-ink">{L(`إنت في ${ctx[2][0]}`, `You’re on ${ctx[2][1]}`)}</span>
              </div>
              <button type="button" onClick={() => toggle(false)} aria-label={L('قفل', 'Close')} className="grid size-9 place-items-center rounded-full bg-sand text-espresso active:scale-95"><X className="size-4" /></button>
            </div>
            <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-4 pb-4">
              <button type="button" onClick={() => go(live.to)} className="hc-in flex w-full items-center gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-3 text-start">
                <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden />
                <span className="min-w-0 flex-1"><b className="block truncate text-[13.5px] text-espresso">{live.title}</b><span className="block truncate text-xs text-ink">{live.sub}</span></span>
                <span className="shrink-0 rounded-btn bg-gold px-2.5 py-1.5 text-xs font-bold text-espresso">{live.cta}</span>
              </button>

              {ans ? (
                <div className="hc-in space-y-2 rounded-2xl border border-default bg-white p-3.5">
                  <b className="block text-sm text-espresso">{ans.q[ar ? 0 : 1]}</b>
                  <p className="text-[13.5px] leading-6 text-ink">{ans.a[ar ? 0 : 1]}</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => run(ans)} className="min-h-10 flex-1 rounded-btn bg-gold px-3 text-sm font-bold text-espresso active:scale-95">{ans.act[ar ? 0 : 1]}</button>
                    <button type="button" onClick={() => setAns(null)} className="min-h-10 rounded-btn border border-default px-3 text-sm text-espresso active:scale-95">{L('رجوع', 'Back')}</button>
                  </div>
                </div>
              ) : (
                <>
                  <label className="hc-in flex min-h-11 items-center gap-2 rounded-xl border border-default bg-white px-3">
                    <Search className="size-4 shrink-0 text-ink" aria-hidden />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('اكتب سؤالك… زي: هتأخر، بكام، فين', 'Ask… e.g. late, price, where')} aria-label={L('اكتب سؤالك', 'Your question')} className="h-10 min-w-0 flex-1 bg-transparent text-sm text-espresso outline-none placeholder:text-ink/70" />
                  </label>
                  {!query ? (
                    <div className="hc-in grid grid-cols-3 gap-1.5" role="tablist" aria-label={L('أقسام المساعدة', 'Help topics')}>
                      {CATS.map(([k, a, e]) => (
                        <button key={k} type="button" role="tab" aria-selected={cat === k} onClick={() => setCat(k)} className={cn('min-h-9 rounded-xl text-xs font-semibold transition-colors', cat === k ? 'bg-espresso text-cream' : 'border border-default bg-white text-espresso')}>{L(a, e)}</button>
                      ))}
                    </div>
                  ) : null}
                  <ul className="space-y-1.5">
                    {list.slice(0, 7).map((f, i) => (
                      <li key={f.id} className="hc-in" style={{ animationDelay: `${40 + i * 30}ms` }}>
                        <button type="button" onClick={() => { setAns(f); setQ(''); }} className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-default bg-white px-3 text-start text-[13.5px] font-semibold text-espresso active:scale-[.98]">
                          <span className="min-w-0 flex-1">{f.q[ar ? 0 : 1]}</span><ChevronLeft className="size-4 shrink-0 text-ink ltr:rotate-180" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                  {query && !list.length ? <p className="text-xs text-ink">{L('ملقيتش إجابة — ابعتلنا واتساب وهنرد بسرعة.', 'No answer found — WhatsApp us.')}</p> : null}
                </>
              )}

              {contact.length ? (
                <div className="hc-in grid gap-1.5 border-t border-default pt-3" style={{ gridTemplateColumns: `repeat(${Math.min(4, contact.length)}, minmax(0, 1fr))` }}>
                  {contact.map((i) => (
                    <button key={i.id} type="button" onClick={() => void activate(i)} className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl bg-white text-[11.5px] font-semibold text-espresso active:scale-95">
                      <MenuIcon name={i.icon} className="size-5 text-bark" /><span className="truncate">{nameOf(i)}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              {socials.length ? (
                <div className="hc-in grid grid-cols-2 gap-1.5">
                  {socials.map((i) => (
                    <button key={i.id} type="button" onClick={() => void activate(i)} className="flex min-h-10 items-center gap-2 rounded-xl bg-white px-2.5 text-xs font-semibold text-espresso active:scale-95">
                      <MenuIcon name={i.icon} className="size-4 shrink-0 text-bark" /><span className="truncate">{nameOf(i)}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              {pays.length ? (
                <div className="hc-in flex items-center gap-1.5 pt-0.5">
                  <span className="shrink-0 text-[11px] font-semibold text-ink">{L('ادفع:', 'Pay:')}</span>
                  {pays.map((i) => (
                    <button key={i.id} type="button" onClick={() => void activate(i)} className="flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-default bg-white px-2.5 text-xs font-semibold text-espresso active:scale-95">
                      <MenuIcon name={i.icon} className="size-4 shrink-0 text-bark" /><span className="truncate">{nameOf(i)}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
