import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { PageShell } from '@/components/layout/PageShell';
import { useSettings } from '@/features/home/useHomeData';
import { buildWhatsAppUrl, isSafeUrl } from '@/lib/urls';
import { instapayLink } from '@/lib/payLinks';
import { cn } from '@/lib/cn';
import type { Settings } from '@/types/database';

/**
 * صفحة الـQR: العميل بيوصلها من الكود اللي على التابلوه، فمفيش أي لينك ليها في القوايم.
 * كل اللي فيها أيقونات كبيرة — دوسة واحدة توديه على الحاجة، من غير كلام.
 */

type QrKey = 'book' | 'whatsapp' | 'review' | 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'instapay' | 'cash';

type QrItem = {
  key: QrKey;
  label: string;
  /** لينك جوه الموقع (نفس التاب، علشان زرار الرجوع يرجّعه للصفحة) */
  to?: string;
  /** لينك برّه الموقع (تاب جديد، والصفحة تفضل مكانها) */
  href?: string;
  /** قيمة بتتنسخ (رقم دفع) */
  copy?: string;
  hero?: boolean;
};

const CACHE_KEY = 'tito.qrCache.v1';

/** آخر نسخة من لينكات الصفحة — علشان الصفحة تفتح أوفلاين بعد أول مرة */
type CachedLinks = Record<string, string | null>;

function readCache(): CachedLinks | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as CachedLinks) : null;
  } catch {
    return null;
  }
}

function writeCache(links: CachedLinks) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(links));
  } catch {
    /* التخزين مقفول: الصفحة بتشتغل عادي من غير كاش */
  }
}

/** قيم الدفع في الإعدادات ممكن تكون رقم أو لينك أو لينك وبعده كلام — نطلّع اللينك الأول لو موجود */
function pickUrl(value: string | null | undefined): string | null {
  const v = (value ?? '').trim();
  if (!v) return null;
  const found = v.match(/https?:\/\/[^\s"'<>]+/i);
  if (found && isSafeUrl(found[0])) return found[0];
  const ipn = instapayLink(v.split(/\s+/)[0]);
  return ipn && isSafeUrl(ipn) ? ipn : null;
}

/** أول حاجة تتنسخ من قيمة الدفع: الرقم لو الرقم موجود، وإلا اللينك نفسه */
function pickCopy(value: string | null | undefined): string | null {
  const v = (value ?? '').trim();
  if (!v) return null;
  const digits = v.match(/\d{8,}/);
  return (digits ? digits[0] : v.split(/\s+/)[0]) || null;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success('تم النسخ');
  } catch {
    // المتصفح رافض الـclipboard: نعلّم العميل ينسخ بنفسه بدل ما يفضل مستني
    toast(`انسخ الرقم: ${text}`);
  }
}

function icon(key: QrKey) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (key) {
    case 'book':
      return (
        <svg viewBox="0 0 24 24" {...p} strokeWidth={1.9}>
          <rect x="3.5" y="5" width="17" height="15.5" rx="3.5" />
          <path d="M8 3v4M16 3v4M3.5 10h17" />
          <path d="M8.7 14.6l2 2 4-4" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <path d="M20.5 11.7a8.3 8.3 0 01-12.3 7.3L3.6 20.4l1.5-4.4a8.3 8.3 0 1115.4-4.3z" />
        </svg>
      );
    case 'review':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M13.9 21v-7.5h2.5l.4-2.9h-2.9V8.8c0-.8.2-1.4 1.4-1.4h1.5V4.8c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.9H8.1v2.9h2.5V21z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <path d="M17.2 6.9h.01" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M15.1 3.5c.4 2.4 1.8 3.8 4.2 4v2.7c-1.5.1-2.9-.4-4.1-1.2v5.7a4.7 4.7 0 11-4.7-4.7c.3 0 .6 0 .9.1v2.8a2 2 0 101.5 1.9V3.5z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <rect x="2.6" y="5.6" width="18.8" height="12.8" rx="4" />
          <path d="M10.3 9.4l4.6 2.6-4.6 2.6z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'instapay':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <rect x="2.8" y="5.8" width="18.4" height="12.4" rx="3" />
          <path d="M2.8 10h18.4" />
          <path d="M6.6 14.4h4.2" />
        </svg>
      );
    case 'cash':
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <rect x="2.8" y="6.6" width="18.4" height="10.8" rx="2.6" />
          <circle cx="12" cy="12" r="2.4" />
          <path d="M6 12h.01M18 12h.01" />
        </svg>
      );
  }
}

/**
 * بعد أول فتح: ننزّل ملفات الصفحة نفسها في الكاش، علشان المرة الجاية تفتح من غير نت.
 * بنستخدم كاش لوحدنا (tito-qr-v1) والـservice worker بيلاقيه بـcaches.match عادي.
 */
function warmCache() {
  if (!('serviceWorker' in navigator) || !('caches' in window)) return;
  void (async () => {
    try {
      await navigator.serviceWorker.ready;
      const cache = await caches.open('tito-qr-v1');
      // الصفحة نفسها كمان: أول فتح مش بيكون متحكَّم فيه بالـservice worker، فمينفعش يعتمد عليه إنه يخزّنها
      const urls = new Set<string>([window.location.href]);
      for (const entry of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
        if (!entry.name.startsWith(window.location.origin)) continue;
        if (!/\.(js|css|woff2?|png|svg|ico)(\?|$)/i.test(entry.name)) continue;
        urls.add(entry.name);
      }
      await Promise.all(
        Array.from(urls).map(async (url) => {
          try {
            if (await cache.match(url)) return;
            const res = await fetch(url, { cache: 'reload' });
            if (res.ok) await cache.put(url, res);
          } catch {
            /* ملف واحد مشي حاله — الباقي يكفي */
          }
        }),
      );
    } catch {
      /* مفيش service worker أو الكاش مقفول */
    }
  })();
}

export default function QrPage() {
  const { i18n } = useTranslation();
  const ar = !!i18n.language?.startsWith('ar');
  const settings = useSettings();
  const [cached, setCached] = useState<CachedLinks | null>(null);

  useEffect(() => {
    setCached(readCache());
    // نخلي بالنا: بعد الرسم، نجهّز الكاش للفتحة الجاية (أوفلاين)
    const timer = window.setTimeout(warmCache, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  // بعض أعمدة الإعدادات (زي greview_url) موجودة في الداتابيز بس مش في الأنواع المولّدة بعد،
  // فبنوسّعها هنا بدل ما نعيد توليد الأنواع في نص شغل تاني.
  const s = (settings.data ?? null) as
    | (Settings & { qr_page_enabled?: boolean; greview_url?: string | null })
    | null;

  const links = useMemo(() => {
    const whatsapp = s?.shop_whatsapp ? buildWhatsAppUrl(s.shop_whatsapp) : null;
    const review = s?.greview_url && isSafeUrl(s.greview_url) ? s.greview_url : null;
    const facebook = s?.social_facebook && isSafeUrl(s.social_facebook) ? s.social_facebook : null;
    const instagram = s?.social_instagram && isSafeUrl(s.social_instagram) ? s.social_instagram : null;
    const tiktok = s?.social_tiktok && isSafeUrl(s.social_tiktok) ? s.social_tiktok : null;
    const youtube = s?.social_youtube && isSafeUrl(s.social_youtube) ? s.social_youtube : null;
    return {
      whatsapp,
      review,
      facebook,
      instagram,
      tiktok,
      youtube,
      instapay: pickUrl(s?.instapay_number),
      instapayCopy: pickCopy(s?.instapay_number),
      cash: pickCopy(s?.vodafone_cash_number),
    };
  }, [s]);

  // أول ما الإعدادات توصل: نخزّن اللينكات علشان المرة الجاية تفتح أوفلاين
  useEffect(() => {
    if (!settings.data) return;
    const flat: CachedLinks = {};
    for (const [k, v] of Object.entries(links)) flat[k] = typeof v === 'string' ? v : null;
    writeCache(flat);
  }, [settings.data, links]);

  const offline = !s && !!cached;
  const L = s ? links : ({ ...(cached ?? {}) } as CachedLinks);

  const items: QrItem[] = [
    { key: 'book', label: ar ? 'احجز' : 'Book', to: '/book', hero: true },
    { key: 'whatsapp', label: ar ? 'واتساب' : 'WhatsApp', href: L.whatsapp ?? undefined },
    { key: 'review', label: ar ? 'قيّمنا' : 'Review', href: L.review ?? undefined },
    { key: 'facebook', label: 'فيسبوك', href: L.facebook ?? undefined },
    { key: 'instagram', label: 'انستجرام', href: L.instagram ?? undefined },
    { key: 'tiktok', label: ar ? 'تيك توك' : 'TikTok', href: L.tiktok ?? undefined },
    { key: 'youtube', label: ar ? 'يوتيوب' : 'YouTube', href: L.youtube ?? undefined },
    { key: 'instapay', label: 'إنستاباي', href: L.instapay ?? undefined, copy: L.instapay && !L.instapayCopy ? undefined : (L.instapayCopy ?? undefined) },
    { key: 'cash', label: ar ? 'كاش' : 'Cash', copy: L.cash ?? undefined },
  ];

  const visible = items.filter((it) => it.to || it.href || it.copy);
  const loading = settings.isLoading && !cached;

  if (s && s.qr_page_enabled === false) {
    return (
      <PageShell>
        <div className="flex min-h-[50dvh] items-center justify-center text-center text-sm text-bark/70">
          {ar ? 'الصفحة متقفلة دلوقتي.' : 'This page is off right now.'}
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="flex min-h-[calc(100dvh-11rem)] items-center">
        {loading ? (
          <div className="grid w-full grid-cols-3 gap-3.5" aria-hidden>
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-white/70" />
            ))}
          </div>
        ) : (
          <div className="grid w-full grid-cols-3 gap-3.5">
            {visible.map((it) => {
              const body = (
                <>
                  <span
                    className={cn(
                      'grid h-[54px] w-[54px] place-items-center rounded-2xl transition-colors',
                      it.hero
                        ? 'bg-espresso/15 text-[#2B1607]'
                        : 'bg-gradient-to-b from-gold/20 to-gold/5 text-bark',
                    )}
                  >
                    <span className="block h-[27px] w-[27px] [&>svg]:h-full [&>svg]:w-full">{icon(it.key)}</span>
                  </span>
                  <b
                    className={cn(
                      'text-[13px] font-semibold',
                      it.hero ? 'text-[#2B1607]' : 'text-bark',
                    )}
                  >
                    {it.label}
                  </b>
                </>
              );

              const shell = cn(
                'flex aspect-[3/4] flex-col items-center justify-center gap-3 rounded-3xl border transition-transform duration-200 active:scale-[0.97]',
                it.hero
                  ? 'border-[#B4802C] bg-gradient-to-br from-[#D8A555] to-[#C08B36] shadow-warm-raised'
                  : 'border-bark/10 bg-white shadow-warm',
              );

              if (it.to) {
                return (
                  <Link key={it.key} to={it.to} className={shell} aria-label={it.label}>
                    {body}
                  </Link>
                );
              }

              if (it.href) {
                return (
                  <a
                    key={it.key}
                    href={it.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={shell}
                    aria-label={it.label}
                  >
                    {body}
                  </a>
                );
              }

              return (
                <button
                  key={it.key}
                  type="button"
                  onClick={() => void copyText(it.copy!)}
                  className={shell}
                  aria-label={it.label}
                >
                  {body}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {offline ? (
        <p className="sr-only" aria-live="polite">
          {ar ? 'الصفحة مفتوحة من غير نت' : 'Page opened offline'}
        </p>
      ) : null}
    </PageShell>
  );
}
