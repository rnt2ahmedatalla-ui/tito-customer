import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { MARK_ESPRESSO } from './markEspresso';
import { MenuIcon } from './menuIcons';
import { useMenuItems, type MenuItem } from './useMenuItems';
import { cn } from '@/lib/cn';

/**
 * قائمة الرئيسية: زرار عايم مكان زرار الواتساب القديم (تحت شمال)، بيفتح عجلة
 * فيها أصناف القائمة. الأصناف بتيجي من الداتابيز، وعددها متغيّر.
 *
 * سلوك العجلة حسب العدد:
 *  ١–٦ أصناف: دايرة واحدة مريحة (قطر ١٠٤، أيقونة ٥٤).
 *  ٧–١٠: دايرة واحدة أضيق (١١٨ / ٤٨) — ده الوضع الحالي بتسعة.
 *  ١١–١٦: دايرتين (داخلية ٧٢ وخارجية ١٣٠) — الأسماء بتصغر سنة.
 *  أكتر من ١٦: أول ١٦ بس اللي بيظهروا، والباقي بيتجاهل (الأفضل يتقفل من الأدمن).
 *
 * العجلة بتطلع من الزرار: فيه قطاع فاضي تحت شمال مكان الزرار بالظبط.
 */

const GAP_DEG = 0; // دايرة كاملة زي الموكاب اللي اتوافق عليه

type Placed = { item: MenuItem; x: number; y: number; size: number; small: boolean; featured: boolean };

function layout(items: MenuItem[]): { box: number; placed: Placed[] } {
  const n = items.length;
  if (n === 0) return { box: 0, placed: [] };

  // ٣–١١ صنف: الصنف الأول (احجز) دايرة دهبية كبيرة في النص، والباقي بيلف حواليها
  // بنص خطوة عشان مفيش صنف يقع فوقها بالظبط — ده تكوين الموكاب اللي اتوافق عليه.
  if (n >= 3 && n <= 11) {
    const R = 136;
    const size = 50;
    const centerSize = 100;
    const box = R * 2 + size;
    const c = box / 2;
    const [featured, ...rest] = items;
    const step = 360 / rest.length;
    const start = 270 + step / 2;
    const ring = rest.map((item, i) => {
      const rad = ((start + step * i) * Math.PI) / 180;
      return {
        item,
        x: c + R * Math.cos(rad) - size / 2,
        y: c + R * Math.sin(rad) - size / 2,
        size,
        small: false,
        featured: false,
      };
    });
    return {
      box,
      placed: [
        { item: featured, x: c - centerSize / 2, y: c - centerSize / 2, size: centerSize, small: false, featured: true },
        ...ring,
      ],
    };
  }

  if (n <= 10) {
    const R = n <= 6 ? 108 : n <= 8 ? 114 : 118;
    const size = n <= 6 ? 52 : n <= 8 ? 46 : 44;
    const box = R * 2 + size;
    const c = box / 2;
    const span = 360 - GAP_DEG;
    const start = 270;
    const placed = items.map((item, i) => {
      const ang = n === 1 ? 270 : start + (span * i) / n;
      const rad = (ang * Math.PI) / 180;
      return {
        item,
        x: c + R * Math.cos(rad) - size / 2,
        y: c + R * Math.sin(rad) - size / 2,
        size,
        small: false,
        featured: false,
      };
    });
    return { box, placed };
  }

  const shown = items.slice(0, 16);
  if (items.length > 16 && import.meta.env.DEV) {
    console.warn(`[QuickMenu] ${items.length} items — showing the first 16.`);
  }
  const innerCount = Math.ceil(shown.length / 2);
  const inner = shown.slice(0, innerCount);
  const outer = shown.slice(innerCount);
  const R_OUT = 150;
  const R_IN = 86;
  const sizeOut = 40;
  const sizeIn = 36;
  const box = R_OUT * 2 + sizeOut;
  const c = box / 2;
  const span = 360 - GAP_DEG;
  const start = 270;
  const place = (list: MenuItem[], R: number, size: number, offset: number) =>
    list.map((item, i) => {
      const ang = start + (span * (i + offset)) / Math.max(list.length, 1);
      const rad = (ang * Math.PI) / 180;
      return { item, x: c + R * Math.cos(rad) - size / 2, y: c + R * Math.sin(rad) - size / 2, size, small: true, featured: false };
    });
  return { box, placed: [...place(inner, R_IN, sizeIn, 0.5), ...place(outer, R_OUT, sizeOut, 0)] };
}

async function copyValue(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success('تم النسخ');
  } catch {
    toast(`انسخ: ${value}`);
  }
}

const FAB_SIZE = 44;
const FAB_EDGE = 10;
const DRAG_THRESHOLD = 8;
const FAB_STORE_KEY = 'tito.menu.fab';

function navHeight() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--nav-h').trim();
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : 64;
}

/** مكان مبدئي: تحت شمال مكان زرار الواتساب القديم، فوق النافيجيشن */
function defaultPos() {
  return { x: FAB_EDGE, y: window.innerHeight - navHeight() - FAB_SIZE - FAB_EDGE };
}

/** جوّه الشاشة، بعيد عن الحواف وفوق النافيجيشن */
function clampPos(p: { x: number; y: number }) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const maxX = Math.max(FAB_EDGE, w - FAB_SIZE - FAB_EDGE);
  const maxY = Math.max(FAB_EDGE, h - navHeight() - FAB_SIZE - FAB_EDGE);
  return {
    x: Math.min(Math.max(FAB_EDGE, p.x), maxX),
    y: Math.min(Math.max(FAB_EDGE, p.y), maxY),
  };
}

function readPos(): { x: number; y: number } | null {
  try {
    const raw = localStorage.getItem(FAB_STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { x?: unknown; y?: unknown };
    if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') return clampPos({ x: parsed.x, y: parsed.y });
  } catch {
    /* تخزين مقفول أو قيمة بايظة: نرجع للمكان الافتراضي */
  }
  return null;
}

function savePos(p: { x: number; y: number }) {
  try {
    localStorage.setItem(FAB_STORE_KEY, JSON.stringify(p));
  } catch {
    /* مفيش تخزين: المكان يفضل للجلسة الحالية بس */
  }
}

export function QuickMenu() {
  const { pathname } = useLocation();
  const { items } = useMenuItems();
  const [open, setOpen] = useState(false);
  const pushed = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);
  // مكان الزرار العايم (px من فوق الشمال) — بيتحفظ ويتحرك بالإصبع
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  // مقاس الشاشة الحالي: العجلة بتتحسب عليه عشان تفضل جوّه الشاشة
  const [vp, setVp] = useState(() => ({ w: 0, h: 0 }));
  const drag = useRef({ active: false, moved: false, wasOpen: false, id: -1, startX: 0, startY: 0, originX: 0, originY: 0 });

  useEffect(() => {
    setPos(readPos() ?? defaultPos());
  }, []);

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

  // بعد أي rotate أو resize: نرجّعه جوّه الشاشة ونسجّل المكان الصح
  useEffect(() => {
    const onResize = () => {
      setPos((current) => {
        const next = clampPos(current ?? defaultPos());
        savePos(next);
        return next;
      });
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    // وهي مفتوحة الزرار بيقفل بس (مش بيتسحب)
    const current = pos ?? defaultPos();
    drag.current = {
      active: true,
      moved: false,
      wasOpen: open,
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: current.x,
      originY: current.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d.active || d.id !== e.pointerId || d.wasOpen) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return; // دوسة، مش سحب
    d.moved = true;
    if (!dragging) setDragging(true);
    setPos(clampPos({ x: d.originX + dx, y: d.originY + dy }));
  };

  const endDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d.active || d.id !== e.pointerId) return;
    d.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (d.moved && !d.wasOpen) {
      // سحب: نثبّت المكان الجديد ومش بنفتح العجلة
      setDragging(false);
      setPos((current) => {
        const next = clampPos(current ?? defaultPos());
        savePos(next);
        return next;
      });
      return;
    }
    // دوسة عادية: بتفتح، ولو العجلة مفتوحة بتقفل
    if (d.wasOpen) close();
    else openMenu();
  };

  const onHome = pathname === '/';
  const visible = useMemo(() => items.filter((i) => !!i.url), [items]);
  const { box, placed } = useMemo(() => layout(visible), [visible]);

  // العجلة بتفتح حوالين الزرار: مركزها = مكان الزرار، ومتقصوصة جوّه الشاشة
  // (بهامش ٨px من الحواف وفوق النافيجيشن) — فمبتخرجش بره الشاشة على أي مقاس.
  const wheel = useMemo(() => {
    const half = box / 2;
    const pad = 8;
    const w = vp.w || window.innerWidth;
    const h = vp.h || window.innerHeight;
    const bx = (pos?.x ?? FAB_EDGE) + FAB_SIZE / 2;
    const by = (pos?.y ?? 0) + FAB_SIZE / 2;
    const minX = half + pad;
    const maxX = Math.max(minX, w - half - pad);
    const minY = half + pad;
    const maxY = Math.max(minY, h - navHeight() - half - pad);
    const cx = Math.min(Math.max(bx, minX), maxX);
    const cy = Math.min(Math.max(by, minY), maxY);
    return { cx, cy, left: cx - half, top: cy - half, originX: bx - (cx - half), originY: by - (cy - half) };
  }, [box, pos, vp]);

  // مكان علامة الإغلاق وهي مفتوحة: بتفضل مكان الزرار بالظبط، ولو الزرار بقى جوّه
  // العجلة بتقعد في الفراغ بين الدايرة الدهبية الكبيرة وحلقة الأصناف — مش فوق أي صنف.
  const closeAt = useMemo(() => {
    const bx = (pos?.x ?? FAB_EDGE) + FAB_SIZE / 2;
    const by = (pos?.y ?? 0) + FAB_SIZE / 2;
    const dx = bx - wheel.cx;
    const dy = by - wheel.cy;
    const d = Math.hypot(dx, dy);
    if (d >= 140) return { x: bx - FAB_SIZE / 2, y: by - FAB_SIZE / 2 };
    const ux = d > 1 ? dx / d : Math.SQRT1_2;
    const uy = d > 1 ? dy / d : -Math.SQRT1_2;
    const R = 80;
    return { x: wheel.cx + ux * R - FAB_SIZE / 2, y: wheel.cy + uy * R - FAB_SIZE / 2 };
  }, [pos, wheel]);

  const close = useCallback((fromHistory = false) => {
    setOpen(false);
    if (!fromHistory && pushed.current) {
      pushed.current = false;
      window.history.back();
    }
  }, []);

  const openMenu = useCallback(() => {
    setOpen(true);
    // زرار الرجوع في الموبايل يقفل العجلة الأول، مش يخرج من الصفحة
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

  // لو خرج من الرئيسية والعجلة مفتوحة: نقفلها
  useEffect(() => {
    if (!onHome && open) setOpen(false);
  }, [onHome, open]);

  if (!onHome || visible.length === 0) return null;

  return (
    <>
      <div
        className={cn(
          // سكریم غامق + بلور خفيف: الصفحة اللي ورا بتبان بس مبتنافسش الأيقونات والكلام
          'fixed inset-0 z-[55] bg-[rgba(18,9,4,.84)] transition-opacity duration-200 ease-out motion-reduce:transition-none',
          open ? 'opacity-100 backdrop-blur-[1.5px]' : 'pointer-events-none opacity-0',
        )}
        onClick={() => close()}
        aria-hidden
      />

      <div
        className="pointer-events-none fixed z-[60]"
        style={{ left: wheel.left, top: wheel.top, width: box, height: box }}
        aria-hidden={!open}
      >
        <div
          ref={boxRef}
          style={{ transformOrigin: `${wheel.originX}px ${wheel.originY}px` }}
          className={cn(
            // بتكبر من ناحية الزرار بالظبط، وترجع تنطبق على نفسها وهي بتقفل
            'relative h-full w-full transition-[transform,opacity] ease-[cubic-bezier(0.22,1.02,0.36,1)] motion-reduce:transition-none',
            open
              ? 'scale-100 opacity-100 duration-[420ms]'
              : 'pointer-events-none scale-[0.74] opacity-0 duration-[170ms]',
          )}
          role="menu"
          aria-label="القائمة"
        >
        {placed.map(({ item, x, y, size, small, featured }, i) => {
          const label = (
            <span
              className={cn(
                'whitespace-nowrap rounded-pill bg-[rgba(38,19,6,.96)] px-2 py-[2px] text-[10px] font-bold leading-[14px] text-gold-soft',
                small && 'text-[9px]',
              )}
            >
              {item.label}
            </span>
          );
          const inner = (
            <>
              <span
                className={cn(
                  'grid place-items-center rounded-full border border-bark/10 bg-white text-bark shadow-warm-raised',
                  (featured || item.icon === 'calendar') &&
                    'border-[#B4802C] bg-gradient-to-br from-[#D8A555] to-[#C08B36] text-[#2B1607]',
                )}
                style={{ width: size, height: size }}
              >
                <MenuIcon
                  name={item.icon}
                  className={featured ? 'size-[38px]' : size >= 48 ? 'size-[24px]' : 'size-[19px]'}
                />
              </span>
              {label}
            </>
          );
          const common = cn(
            'absolute flex flex-col items-center gap-1 transition-[transform,opacity] ease-[cubic-bezier(0.22,1.02,0.36,1)] motion-reduce:transition-none',
            open ? 'translate-y-0 scale-100 opacity-100 duration-[240ms]' : 'translate-y-1.5 scale-[0.96] opacity-0 duration-[140ms]',
          );
          // احجز بيطلع الأول، وباقي الأصناف بيتبعوه واحد ورا التاني بفارق صغير
          const delay = featured ? 0 : 24 + (i - 1) * 16;
          const style = { left: x, top: y, width: size, transitionDelay: open ? `${delay}ms` : '0ms' };

          if (item.action === 'internal') {
            return (
              <Link
                key={item.id}
                to={item.url}
                className={common}
                style={style}
                role="menuitem"
                aria-label={item.label}
                onClick={() => close()}
              >
                {inner}
              </Link>
            );
          }
          if (item.action === 'copy') {
            return (
              <button
                key={item.id}
                type="button"
                className={common}
                style={style}
                role="menuitem"
                aria-label={item.label}
                onClick={() => {
                  void copyValue(item.url);
                  close();
                }}
              >
                {inner}
              </button>
            );
          }
          return (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={common}
              style={style}
              role="menuitem"
              aria-label={item.label}
              onClick={() => close()}
            >
              {inner}
            </a>
          );
        })}
        </div>
      </div>

      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="القائمة"
        style={{
          left: open ? closeAt.x : (pos?.x ?? FAB_EDGE),
          top: open ? closeAt.y : (pos?.y ?? undefined),
          width: FAB_SIZE,
          height: FAB_SIZE,
          touchAction: 'none',
        }}
        className={cn(
          'fixed z-[61] grid place-items-center rounded-full',
          // أثناء السحب: مفيش transition خالص، الإصبع بيحركه 1:1
          dragging
            ? 'transition-none'
            : 'transition-[background-color,box-shadow,opacity,transform,left,top] duration-200 ease-brand',
          open
            ? 'bg-espresso text-gold opacity-100 ring-2 ring-gold/60 shadow-warm-raised'
            : // دهبي شبه شفاف + أيقونة إسبريسو + ظل غامق ناعم: بيبان على الهيرو الغامق وعلى الأقسام الفاتحة
              'bg-gold/85 text-espresso ring-1 ring-[#F3DCAF]/80 shadow-[0_6px_18px_rgba(18,9,4,0.45)] backdrop-blur-[2px] active:scale-95',
          'motion-reduce:transition-none',
        )}
      >
        {open ? (
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <img
            src={MARK_ESPRESSO}
            alt=""
            width={24}
            height={24}
            draggable={false}
            className="pointer-events-none size-6 select-none"
          />
        )}
      </button>
    </>
  );
}
