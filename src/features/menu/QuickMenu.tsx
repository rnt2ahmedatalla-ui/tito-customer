import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { MARK_ESPRESSO } from './markEspresso';
import { MenuIcon } from './menuIcons';
import { useMenuItems, type MenuItem } from './useMenuItems';
import { cn } from '@/lib/cn';

/**
 * قائمة الرئيسية: زرار عايم في نفس مكان وحجم زرار الواتساب القديم (تحت شمال،
 * 44×44، 12px من الشمال و12px فوق الناف بار). الزرار بينبض نبضة هادية، ولما
 * يتداس الأصناف بتتفرش في نص الشاشة واحدة ورا التانية، وعلامة الإغلاق بترجّعهم
 * نفس المكان واحد ورا التاني. مفيش سحب ومفيش تحريك.
 */

type Dim = { cell: number; icon: number; label: number; labelH: number };

const COMPACT: Dim = { cell: 52, icon: 27, label: 10.5, labelH: 13 };
const PANEL_DIM: Dim = COMPACT;

/**
 * ترتيب القائمة النهائي — من أول واحد لآخر واحد:
 * احجز، واتساب، فيسبوك، انستجرام، تيك توك، يوتيوب، إنستاباي، كاش، لوكيشن، قيّمنا
 */
const PANEL_ORDER = ['احجز', 'واتساب', 'فيسبوك', 'انستجرام', 'تيك توك', 'يوتيوب', 'إنستاباي', 'كاش', 'لوكيشن', 'قيّمنا'];

/** العجلة: نصف القطر، والمساحة اللي بتاخدها الأسماء تحت كل دايرة */
const RING_R = 120;
const LABEL_GAP = 4;
const RING_PAD = 20;

type Slot = { item: MenuItem; x: number; y: number; index: number };

type Layout = { w: number; h: number; slots: Slot[]; close: { x: number; y: number }; dim: Dim };

function layout(items: MenuItem[], dim: Dim): Layout {
  const ordered = [...items].sort((a, b) => {
    const ia = PANEL_ORDER.indexOf(a.label);
    const ib = PANEL_ORDER.indexOf(b.label);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const n = Math.max(ordered.length, 1);
  const step = 360 / n;
  const side = 2 * (RING_R + dim.cell / 2 + RING_PAD);
  const c = side / 2;
  const slots: Slot[] = ordered.map((item, i) => {
    const rad = ((270 + step * i) * Math.PI) / 180;
    return {
      item,
      x: c + RING_R * Math.cos(rad) - dim.cell / 2,
      y: c + RING_R * Math.sin(rad) - dim.cell / 2,
      index: i,
    };
  });
  return { w: side, h: side, slots, close: { x: c - dim.cell / 2, y: c - dim.cell / 2 }, dim };
}

/** أسماء الأصناف في الوضع الإنجليزي — المفتاح هو الاسم العربي المخزّن في menu_items */
const LABEL_KEY: Record<string, string> = {
  'احجز': 'book', 'قيّمنا': 'rate', 'واتساب': 'whatsapp', 'فيسبوك': 'facebook', 'انستجرام': 'instagram',
  'تيك توك': 'tiktok', 'يوتيوب': 'youtube', 'إنستاباي': 'instapay', 'كاش': 'cash', 'لوكيشن': 'location',
};

async function copyValue(value: string, msg: { copied: string; copy: string }) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(msg.copied);
  } catch {
    toast(msg.copy.replace('{{value}}', value));
  }
}

// نفس مقاس زرار الواتساب القديم على الموقع: size-11 = 44px، end-3 = 12px من الشمال،
// و12px فوق الناف بار
const FAB_SIZE = 44;
const FAB_LEFT = 12;
const FAB_ABOVE_NAV = 12;

function navHeight() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--nav-h').trim();
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : 64;
}

export function QuickMenu() {
  const { pathname } = useLocation();
  const { t, i18n } = useTranslation();
  /** اسم الصنف بلغة الواجهة — العربي المخزّن في الداتابيز هو المفتاح */
  const en = (i18n.language || '').startsWith('en');
  /** الاسم بلغة الواجهة: الإنجليزي المخزّن في الجدول ← قاموس الترجمة ← العربي زي ما هو */
  const labelOf = (item: { label: string; label_en?: string | null }) => {
    if (en && item.label_en && item.label_en.trim()) return item.label_en.trim();
    const k = LABEL_KEY[item.label];
    return k ? t(`quickMenu.${k}`, { defaultValue: item.label }) : item.label;
  };
  const { items } = useMenuItems();
  const [open, setOpen] = useState(false);
  const pushed = useRef(false);
  const [vp, setVp] = useState(() => ({ w: 0, h: 0 }));
  // وقت الفتح: أي دوسة جاية من نفس اللمسة اللي فتحت القائمة بتتتجاهل
  const openedAt = useRef(0);
  const justOpened = () => Date.now() - openedAt.current < 350;

  useEffect(() => {
    const sync = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  const visible = useMemo(() => items.filter((i) => !!i.url), [items]);
  const box = useMemo(() => layout(visible, PANEL_DIM), [visible]);

  const vw = vp.w || (typeof window === 'undefined' ? 390 : window.innerWidth);
  const vh = vp.h || (typeof window === 'undefined' ? 844 : window.innerHeight);
  const fabY = vh - navHeight() - FAB_ABOVE_NAV - FAB_SIZE;
  const fabCx = FAB_LEFT + FAB_SIZE / 2;
  const fabCy = fabY + FAB_SIZE / 2;

  // العجلة في نص المساحة الظاهرة بين الهيدر والناف بار
  const panel = useMemo(() => {
    const nav = navHeight();
    const topBound = 64; // ارتفاع الهيدر
    const centreY = topBound + (vh - topBound - nav) / 2;
    const left = Math.max(10, (vw - box.w) / 2);
    const top = Math.min(Math.max(10, centreY - box.h / 2), Math.max(10, vh - nav - box.h - 10));
    return { left, top };
  }, [vw, vh, box.w, box.h]);

  const close = useCallback((fromHistory = false) => {
    setOpen(false);
    if (!fromHistory && pushed.current) {
      pushed.current = false;
      window.history.back();
    }
  }, []);

  // إغلاق قبل التنقل: مفيش history.back عشان ما يلغيش التنقل نفسه
  const closeForNavigation = useCallback(() => {
    setOpen(false);
    pushed.current = false;
  }, []);

  const openMenu = useCallback(() => {
    openedAt.current = Date.now();
    setOpen(true);
    // زرار الرجوع في الموبايل يقفل القائمة الأول، مش يخرج من الصفحة
    window.history.pushState({ quickMenu: 1 }, '');
    pushed.current = true;
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPop = () => {
      pushed.current = false;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  // الزرار بيختفي على الموبايل في الأماكن اللي مش ليه لازمة فيها:
  // - مسار الحجز كله (/book و/book/*): فيه شريط «التالي» ثابت تحت، والزرار كان بيغطي طرفه.
  // - صفحة المنتج الواحد (/products/:id): فيها شريط «ضيف للسلة» ثابت تحت.
  // - شاشات العرض والشركاء (/turn و/screen و/partner): شاشات عرض مش تصفّح.
  // شاشة تسجيل الدخول مش محتاجة شرط: الـSheet بتاعها z-[120] فوق الزرار (z-[61]) فبتغطيه.
  const onBookingFlow =
    pathname.startsWith('/book') || /^\/products\/[^/]+/.test(pathname);
  const onDisplayScreen = /^\/(turn|screen|partner)(\/|$)/.test(pathname) || /^\/qr$/.test(pathname);
  const hiddenOnMobile = onBookingFlow || onDisplayScreen;

  if (visible.length === 0) return null;

  const total = box.slots.length;

  return (
    <>
      {/* الـkeyframes جوه المكوّن نفسه: كده الزرار شغّال حتى لو ملف الـCSS العام
          ما اتنقلش في النزول. نفس التعريف موجود في index.css كمان. */}
      <style>{`@keyframes fab-pulse{0%{transform:scale(1);opacity:.55}70%{transform:scale(1.5);opacity:0}100%{transform:scale(1.5);opacity:0}}`}</style>

      <div
        className={cn(
          'fixed inset-0 z-[55] bg-[rgba(18,9,4,.6)] transition-opacity duration-200 ease-out motion-reduce:transition-none',
          open ? 'opacity-100 backdrop-blur-[5px]' : 'pointer-events-none opacity-0',
        )}
        onClick={() => {
          if (justOpened()) return;
          close();
        }}
        aria-hidden
      />

      <div
        className="pointer-events-none fixed z-[60]"
        style={{ left: panel.left, top: panel.top, width: box.w, height: box.h }}
        aria-hidden={!open}
      >
        <div role="menu" aria-label={t('quickMenu.menu')} className="relative h-full w-full">
          {box.slots.map(({ item, x, y, index }) => {
            const cx = panel.left + x + box.dim.cell / 2;
            const cy = panel.top + y + box.dim.cell / 2;
            // مكان الزرار بالنسبة لمركز الصنف: منه بيطلع وبيته فيه
            const dx = fabCx - cx;
            const dy = fabCy - cy;
            const delay = open ? 40 + index * 45 : 40 + (total - 1 - index) * 32;

            const style: React.CSSProperties = {
              left: x,
              top: y,
              width: box.dim.cell,
              height: box.dim.cell + LABEL_GAP + box.dim.labelH,
              transform: open ? 'translate(0,0) scale(1)' : `translate(${dx}px, ${dy}px) scale(.35)`,
              opacity: open ? 1 : 0,
              transitionDelay: `${delay}ms`,
              transitionProperty: 'transform, opacity',
              transitionDuration: open ? '420ms' : '320ms',
              transitionTimingFunction: 'cubic-bezier(.22,1.02,.36,1)',
            };

            const circle = (
              <span
                className="grid place-items-center rounded-full border border-[rgba(216,164,86,0.75)] bg-[rgba(216,164,86,0.10)] text-white backdrop-blur-[3px] dark:text-[#E9C485]"
                style={{ width: box.dim.cell, height: box.dim.cell }}
              >
                <span className="block" style={{ width: box.dim.icon, height: box.dim.icon }}>
                  <MenuIcon name={item.icon} className="h-full w-full" />
                </span>
              </span>
            );

            const label = (
              <span
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-bold text-white [text-shadow:0_1px_3px_rgba(18,9,4,0.55),0_1px_10px_rgba(18,9,4,0.9)] dark:text-gold"
                style={{ top: box.dim.cell + LABEL_GAP, fontSize: box.dim.label, lineHeight: `${box.dim.labelH}px` }}
              >
                {labelOf(item)}
              </span>
            );

            const tapClass = 'pointer-events-auto block rounded-full motion-reduce:transition-none';

            return (
              <div key={item.id} className="pointer-events-none absolute motion-reduce:!transition-none" style={style}>
                {item.action === 'internal' ? (
                  <Link
                    to={item.url}
                    className={tapClass}
                    role="menuitem"
                    aria-label={labelOf(item)}
                    onClick={(e) => {
                      if (justOpened()) {
                        e.preventDefault();
                        return;
                      }
                      // بنقفل من غير history.back: الرجوع كان بيلغي التنقل للصفحة
                      closeForNavigation();
                    }}
                  >
                    {circle}
                  </Link>
                ) : item.action === 'copy' ? (
                  <button
                    type="button"
                    className={tapClass}
                    role="menuitem"
                    aria-label={labelOf(item)}
                    onClick={() => {
                      if (justOpened()) return;
                      void copyValue(item.url, { copied: t('quickMenu.copied'), copy: t('quickMenu.copy') });
                      close();
                    }}
                  >
                    {circle}
                  </button>
                ) : (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={tapClass}
                    role="menuitem"
                    aria-label={labelOf(item)}
                    onClick={(e) => {
                      if (justOpened()) {
                        e.preventDefault();
                        return;
                      }
                      close();
                    }}
                  >
                    {circle}
                  </a>
                )}
                {label}
              </div>
            );
          })}

          {/* علامة الإغلاق في مركز العجلة */}
          <button
            type="button"
            onClick={() => {
              if (justOpened()) return;
              close();
            }}
            aria-label={t('quickMenu.close')}
            className={cn(
              'pointer-events-auto absolute grid place-items-center rounded-full border border-[rgba(216,164,86,0.9)] bg-[rgba(216,164,86,0.25)] text-white backdrop-blur-[3px] motion-reduce:!transition-none',
              open ? 'opacity-100' : 'opacity-0',
            )}
            style={{
              left: box.close.x,
              top: box.close.y,
              width: box.dim.cell,
              height: box.dim.cell,
              transform: open ? 'scale(1)' : 'scale(.5)',
              transitionProperty: 'transform, opacity',
              transitionDuration: open ? '360ms' : '220ms',
              transitionDelay: open ? '180ms' : '0ms',
              transitionTimingFunction: 'cubic-bezier(.22,1.02,.36,1)',
            }}
          >
            <svg
              viewBox="0 0 24 24"
              style={{ width: box.dim.icon, height: box.dim.icon }}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              aria-hidden
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>

      {/* هالة الزرار: نبضة هادية، وبتقف خالص لو المستخدم طالب تقليل الحركة */}
      {!open ? (
        <span
          aria-hidden
          className={cn(
            'pointer-events-none fixed z-[60] animate-[fab-pulse_2.8s_ease-out_infinite] rounded-full border-[3px] border-gold motion-reduce:hidden',
            hiddenOnMobile && 'max-sm:hidden',
          )}
          style={{ left: FAB_LEFT, top: fabY, width: FAB_SIZE, height: FAB_SIZE }}
        />
      ) : null}

      <button
        type="button"
        onClick={() => {
          if (open) {
            if (justOpened()) return;
            close();
          } else {
            openMenu();
          }
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={open ? t('quickMenu.close') : t('quickMenu.menu')}
        style={{ left: FAB_LEFT, top: fabY, width: FAB_SIZE, height: FAB_SIZE }}
        className={cn(
          'fixed z-[61] grid place-items-center rounded-full',
          'bg-gold/85 text-espresso ring-1 ring-[#F3DCAF]/80 shadow-[0_6px_18px_rgba(18,9,4,0.45)] backdrop-blur-[2px]',
          'transition-[background-color,box-shadow,opacity,transform] duration-200 ease-brand active:scale-95 motion-reduce:transition-none',
          open && 'pointer-events-none opacity-0',
          hiddenOnMobile && 'max-sm:hidden',
        )}
      >
        <img
          src={MARK_ESPRESSO}
          alt=""
          width={24}
          height={24}
          draggable={false}
          className="pointer-events-none size-6 select-none"
        />
      </button>
    </>
  );
}
