import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Logo } from '@/components/brand/Logo';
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

export function QuickMenu() {
  const { pathname } = useLocation();
  const { items } = useMenuItems();
  const [open, setOpen] = useState(false);
  const pushed = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const onHome = pathname === '/';
  const visible = useMemo(() => items.filter((i) => !!i.url), [items]);
  const { box, placed } = useMemo(() => layout(visible), [visible]);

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
        className="pointer-events-none fixed left-1/2 top-[29%] z-[60] -translate-x-1/2 -translate-y-1/2"
        style={{ width: box, height: box }}
        aria-hidden={!open}
      >
        <div
          ref={boxRef}
          className={cn(
            // بتكبر من ناحية الزرار (تحت شمال) وترجع تنطبق على نفسها وهي بتقفل
            'relative h-full w-full origin-bottom-left transition-[transform,opacity] ease-brand motion-reduce:transition-none',
            open
              ? 'scale-100 opacity-100 duration-300'
              : 'pointer-events-none scale-[0.72] opacity-0 duration-150',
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
            'absolute flex flex-col items-center gap-1 transition-[transform,opacity] ease-brand motion-reduce:transition-none',
            open ? 'translate-y-0 scale-100 opacity-100 duration-200' : 'translate-y-1.5 scale-90 opacity-0 duration-150',
          );
          // احجز بيطلع الأول، وباقي الأصناف بيتبعوه واحد ورا التاني بفارق صغير
          const delay = featured ? 0 : 40 + (i - 1) * 16;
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
        onClick={() => (open ? close() : openMenu())}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="القائمة"
        className={cn(
          'fixed bottom-[calc(4.6rem+env(safe-area-inset-bottom))] left-[10px] z-[61] grid size-14 place-items-center rounded-full',
          'bg-espresso text-gold shadow-warm-raised ring-2 ring-gold/60 transition-transform duration-300 ease-brand active:scale-95 motion-reduce:transition-none',
        )}
      >
        {open ? (
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <Logo mark height={30} className="pointer-events-none select-none" />
        )}
      </button>
    </>
  );
}
