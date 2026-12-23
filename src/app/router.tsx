import { BRAND } from '@/lib/brand';
import { useEffect, useLayoutEffect } from 'react';
import { useAuth } from '@/features/profile/useAuth';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { Suspense } from 'react';
import { lazyPage } from '@/lib/lazyPage';
import { RouteError } from './RouteError';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { VT } from '@/lib/viewTransition';
import { Skeleton } from '@/components/ui/Skeleton';

const HomePage = lazyPage(() => import('@/features/home/HomePage'));
const BookingPage = lazyPage(() => import('@/features/booking/BookingPage'));
const GroupBookingPage = lazyPage(() => import('@/features/booking/GroupBookingPage'));
const BookingsPage = lazyPage(() => import('@/features/bookings/BookingsPage'));
const MovePage = lazyPage(() => import('@/features/move/MovePage'));
const AttendPage = lazyPage(() => import('@/features/attend/AttendPage'));
const RatePage = lazyPage(() => import('@/features/rate/RatePage'));
const ReviewPage = lazyPage(() => import('@/features/rate/ReviewPage'));
const ProductsPage = lazyPage(() => import('@/features/products/ProductsPage'));
const ProductOrderPage = lazyPage(() => import('@/features/products/ProductOrderPage'));
const ProfilePage = lazyPage(() => import('@/features/profile/ProfilePage'));
const NotFoundPage = lazyPage(() => import('@/features/NotFoundPage'));
const GalleryPage = lazyPage(() => import('@/features/gallery/GalleryPage'));
const QueueScreenPage = lazyPage(() => import('@/features/screen/QueueScreenPage'));
const GiftsPage = lazyPage(() => import('@/features/growth/GiftsPage'));
const GiftViewPage = lazyPage(() => import('@/features/growth/GiftViewPage'));
const StylesList = lazyPage(() => import('@/features/growth/StylesPages').then((m) => ({ default: m.StylesList })));
const StyleDetail = lazyPage(() => import('@/features/growth/StylesPages').then((m) => ({ default: m.StyleDetail })));
const PartnerPage = lazyPage(() => import('@/features/partner/PartnerPage'));
const TurnScreenPage = lazyPage(() => import('@/features/screen/TurnScreenPage'));
const MyBookingPage = lazyPage(() => import('@/features/cancel/MyBookingPage'));
const SwitchHostPage = lazyPage(() => import('@/features/switchhost/SwitchHostPage'));
const PrivacyPage = lazyPage(() => import('@/features/legal/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const QrPage = lazyPage(() => import('@/features/qr/QrPage'));

// بعد ما الموقع يفتح: نحمّل باقي الصفحات في الخلفية علشان التنقل يبقى فوري من غير تقطيع
const PRELOAD = [
  () => import('@/features/NotFoundPage'),
  () => import('@/features/attend/AttendPage'),
  () => import('@/features/booking/BookingPage'),
  () => import('@/features/booking/GroupBookingPage'),
  () => import('@/features/bookings/BookingsPage'),
  () => import('@/features/gallery/GalleryPage'),
  () => import('@/features/home/HomePage'),
  () => import('@/features/move/MovePage'),
  () => import('@/features/products/ProductOrderPage'),
  () => import('@/features/products/ProductsPage'),
  () => import('@/features/profile/ProfilePage'),
  () => import('@/features/rate/RatePage'),
  () => import('@/features/rate/ReviewPage'),
  () => import('@/features/screen/QueueScreenPage'),
];
if (typeof window !== 'undefined') {
  const run = () => PRELOAD.forEach((f, i) => window.setTimeout(() => void f().catch(() => undefined), i * 120));
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  window.addEventListener('load', () => (w.requestIdleCallback ? w.requestIdleCallback(run, { timeout: 4000 }) : window.setTimeout(run, 2500)), { once: true });
}


function PageLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-cream p-8">
      <Skeleton className="h-8 w-48" />
    </div>
  );
}

/** كل صفحة جديدة تبدأ من فوق (مش من نفس مكان الصفحة اللي قبلها) */
function ScrollTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

const PAGE_NAMES: Array<[RegExp, string, string]> = [
  [/^\/partner\//, 'أرقام المحل', 'Shop numbers'],
  [/^\/book\/group/, 'حجز جماعي', 'Group booking'],
  [/^\/book(\/|$)/, 'احجز دورك', 'Book'],
  [/^\/bookings/, 'حجوزاتي', 'My bookings'],
  [/^\/my-booking/, 'حجزي', 'My booking'],
  [/^\/switch/, 'التطبيق الجديد', 'New app'],
  [/^\/products/, 'منتجاتنا', 'Products'],
  [/^\/profile/, 'حسابي', 'My account'],
  [/^\/gallery/, 'شغلنا', 'Our work'],
  [/^\/turn/, 'دوري لايف', 'Live turn'],
  [/^\/review/, 'تقييم', 'Review'],
  [/^\/screen/, 'شاشة الدور', 'Queue screen'],
  [/^\/qr$/, 'روابطنا', 'Links'],
  [/^\/gifts/, 'الهدايا', 'Gifts'],
  [/^\/privacy/, 'سياسة الخصوصية', 'Privacy policy'],
  [/^\/styles/, 'القصّات', 'Styles'],
  [/^\/move\//, 'تغيير المعاد', 'Change time'],
  [/^\/attend\//, 'تأكيد الحضور', 'Confirm attendance'],
  [/^\/rate\//, 'قيّم زيارتك', 'Rate your visit'],
  [/^\/gift\//, 'هدية', 'Gift'],
];

const PUBLIC_ORIGIN = import.meta.env.VITE_PUBLIC_ORIGIN || 'https://tito-customer.pages.dev';
const DESCRIPTION_AR = 'احجز دورك في tito — صالون حلاقة فاخر في مصر';
const DESCRIPTION_EN = 'Book your slot at tito, a premium barbershop in Egypt';

function setMeta(name: string, content: string, property = false) {
  const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    if (property) el.setAttribute('property', name); else el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(url: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = url;
}

/** عنوان تاب واحد متّسق: «Tito Studio | الصفحة» */
function PageTitle() {
  const { pathname } = useLocation();
  const { i18n } = useTranslation();
  const ar = !!i18n.language?.startsWith('ar');
  const shop = BRAND;
  useEffect(() => {
    const hit = PAGE_NAMES.find(([re]) => re.test(pathname));
    const label = pathname === '/' ? '' : hit ? (ar ? hit[1] : hit[2]) : ar ? 'الصفحة مش موجودة' : 'Page not found';
    const title = label ? `${shop} | ${label}` : shop;
    const url = `${PUBLIC_ORIGIN}${pathname === '/' ? '/' : pathname}`;
    const base = ar ? DESCRIPTION_AR : DESCRIPTION_EN;
    const description = hit ? `${ar ? hit[1] : hit[2]} — ${base}` : base;
    document.title = title;
    setCanonical(url);
    setMeta('description', description);
    setMeta('og:title', title, true);
    setMeta('og:description', description, true);
    setMeta('og:url', url, true);
    setMeta('twitter:title', title);
    setMeta('twitter:description', description);
  }, [pathname, shop, ar]);
  const { user, loading } = useAuth();
  const hit = PAGE_NAMES.find(([re]) => re.test(pathname));
  const needsH1 = !!hit && (pathname === '/turn' || (!user && !loading && ['/book/group', '/bookings', '/profile'].includes(pathname)));
  return needsH1 ? <h1 className="sr-only">{ar ? hit![1] : hit![2]}</h1> : null;
}

function withSuspense(Component: React.ComponentType) {
  return (
    <Suspense fallback={<PageLoader />}>
      <ScrollTop />
      <PageTitle />
      <Component />
    </Suspense>
  );
}

const basename = (import.meta.env.BASE_URL || '/').replace(/\/$/, '') || undefined;

const router = createBrowserRouter(
  ([
    { path: '/', element: withSuspense(HomePage) },
    { path: '/book', element: withSuspense(BookingPage) },
    { path: '/book/group', element: withSuspense(GroupBookingPage) },
    { path: '/bookings', element: withSuspense(BookingsPage) },
    { path: '/my-booking', element: withSuspense(MyBookingPage) },
    { path: '/switch', element: withSuspense(SwitchHostPage) },
    { path: '/move/:token', element: withSuspense(MovePage) },
    { path: '/attend/:token', element: withSuspense(AttendPage) },
    { path: '/rate/:token', element: withSuspense(RatePage) },
    { path: '/review', element: withSuspense(ReviewPage) },
    { path: '/products', element: withSuspense(ProductsPage) },
    { path: '/products/:id', element: withSuspense(ProductOrderPage) },
    { path: '/profile', element: withSuspense(ProfilePage) },
    { path: '/gallery', element: withSuspense(GalleryPage) },
    { path: '/gifts', element: withSuspense(GiftsPage) },
    { path: '/gift/:code', element: withSuspense(GiftViewPage) },
    { path: '/styles', element: withSuspense(StylesList) },
    { path: '/privacy', element: withSuspense(PrivacyPage) },
    { path: '/qr', element: withSuspense(QrPage) },
    { path: '/styles/:slug', element: withSuspense(StyleDetail) },
    { path: '/screen/:token', element: withSuspense(QueueScreenPage) },
    { path: '/turn', element: withSuspense(TurnScreenPage) },
    { path: '/turn/:id', element: withSuspense(TurnScreenPage) },
    { path: '/partner/:token', element: withSuspense(PartnerPage) },
    { path: '*', element: withSuspense(NotFoundPage) },
  ] as const).map((r) => ({ ...r, errorElement: <RouteError /> })),
  { basename },
);

if (VT) {
  const nav = router.navigate.bind(router);
  router.navigate = ((to: unknown, opts?: Record<string, unknown>) =>
    (typeof to === 'number' ? nav(to as never) : nav(to as never, { ...(opts ?? {}), viewTransition: true } as never))) as typeof router.navigate;
}

// دوسة على إشعار والتطبيق مفتوح: الـ SW بيبعت الرابط والتطبيق يفتحه بنفسه (navigate بيترفض أحياناً)
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e: MessageEvent) => {
    const d = e.data as { type?: string; url?: string } | null;
    if (!d || d.type !== 'tito-nav' || typeof d.url !== 'string') return;
    try {
      const u = new URL(d.url);
      if (u.origin !== window.location.origin) return;
      const b = basename ?? '';
      const path = b && u.pathname.startsWith(b) ? u.pathname.slice(b.length) || '/' : u.pathname;
      void router.navigate(`${path}${u.search}${u.hash}`);
    } catch { /* ignore */ }
  });
}

export function AppRouter() {
  return <RouterProvider router={router} />;
}
