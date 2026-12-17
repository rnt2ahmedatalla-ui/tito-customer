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

// مقاسات العجلة — النسخة المضغوطة اللي اختارها: دايرة ٥٤px، أيقونة ٢٨px، الاسم ١٢px
type Dim = { cell: number; icon: number; label: number; labelH: number };

const COMPACT: Dim = { cell: 52, icon: 27, label: 10.5, labelH: 13 };
const PANEL_DIM: Dim = COMPACT;

/** نصف قطر الحلقة، وحجم المربع اللي بيحتويها مع الأسماء اللي تحت الدواير */
const RING_R = 120;
const RING_PAD = 20; // مساحة الاسم تحت الدايرة (٤px فراغ + الاسم)

/**
 * ترتيب العجلة — من فوق وباتجاه عقارب الساعة:
 * احجز، قيّمنا، واتساب، لوكيشن، فيسبوك، انستجرام، تيك توك، يوتيوب، كاش، إنستاباي
 */
const PANEL_ORDER = ['احجز', 'قيّمنا', 'واتساب', 'لوكيشن', 'فيسبوك', 'انستجرام', 'تيك توك', 'يوتيوب', 'كاش', 'إنستاباي'];

type Cell = { item: MenuItem; x: number; y: number; row: number };
type PanelLayout = { w: number; h: number; cells: Cell[]; close: { x: number; y: number }; dim: Dim };

function layout(items: MenuItem[], dim: Dim): PanelLayout {
  const ordered = [...items].sort((a, b) => {
    const ia = PANEL_ORDER.indexOf(a.label);
    const ib = PANEL_ORDER.indexOf(b.label);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const n = Math.max(ordered.length, 1);
  const step = 360 / n;
  const side = 2 * (RING_R + dim.cell / 2 + RING_PAD);
  const c = side / 2;
  const cells = ordered.map((item, i) => {
    const rad = ((270 + step * i) * Math.PI) / 180;
    return {
      item,
      x: c + RING_R * Math.cos(rad) - dim.cell / 2,
      y: c + RING_R * Math.sin(rad) - dim.cell / 2,
      row: i,
    };
  });
  // علامة الإغلاق في نص العجلة، مكان دايرة احجز
  return { w: side, h: side, cells, close: { x: c - dim.cell / 2, y: c - dim.cell / 2 }, dim };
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
const FAB_ATTRACT_KEY = 'tito.menu.attract'; // أول زيارة بس: نبضة أوضح ٣ مرات

function navHeight() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--nav-h').trim();
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : 64;
}

/** المكان الافتراضي: تحت شمال، جوّه الشاشة ١٦px، وفوق النافيجيشن بـ١٢px */
const FAB_DEFAULT_LEFT = 16;
const FAB_DEFAULT_BOTTOM = 12;

function defaultPos() {
  return { x: FAB_DEFAULT_LEFT, y: window.innerHeight - navHeight() - FAB_SIZE - FAB_DEFAULT_BOTTOM };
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
  // أول زيارة: ٣ نبضات أوضح وبعدها النبضة الهادية المستمرة
  const [attract, setAttract] = useState(false);
  // مقاس الشاشة الحالي: العجلة بتتحسب عليه عشان تفضل جوّه الشاشة
  const [vp, setVp] = useState(() => ({ w: 0, h: 0 }));
  const drag = useRef({ active: false, moved: false, wasOpen: false, id: -1, startX: 0, startY: 0, originX: 0, originY: 0 });
  // وقت الفتح: أي دوسة جاية من نفس اللمسة اللي فتحت العجلة بتتتجاهل
  const openedAt = useRef(0);
  const justOpened = () => Date.now() - openedAt.current < 350;

  useEffect(() => {
    setPos(readPos() ?? defaultPos());
    // النبضة الأوضح مرة واحدة في العمر، وبتتسجل قبل ما تشتغل عشان ما تتكررش
    try {
      if (!localStorage.getItem(FAB_ATTRACT_KEY)) {
        localStorage.setItem(FAB_ATTRACT_KEY, '1');
        setAttract(true);
        window.setTimeout(() => setAttract(false), 3400);
      }
    } catch {
      /* مفيش تخزين: النبضة الهادية بس */
    }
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
    // دوسة عادية: مش بنفتح هنا — الفتح بيحصل على click، عشان اللمسة اللي فتحت
    // العجلة ما توصلش لعنصر جوه العجلة وتدوسه بالغلط (دوسة-من-غير-قصد).
  };

  const onTap = () => {
    if (drag.current.moved) {
      drag.current.moved = false; // ده كان سحب، مش دوسة
      return;
    }
    if (open) close();
    else openMenu();
  };

  const onHome = pathname === '/';
  const visible = useMemo(() => items.filter((i) => !!i.url), [items]);
  const box = useMemo(() => layout(visible, PANEL_DIM), [visible]);

  // اللوحة بتتعلّق بالزرار: خلية الإغلاق في نص الصف التالت بتقعد مكان الزرار بالظبط،
  // وبعدين اللوحة كلها بتتقص جوّه الشاشة (هامش ١٠px من الحواف وفوق النافيجيشن).
  const panel = useMemo(() => {
    const pad = 10;
    const vw = vp.w || window.innerWidth;
    const vh = vp.h || window.innerHeight;
    const bx = (pos?.x ?? FAB_EDGE) + FAB_SIZE / 2;
    const by = (pos?.y ?? 0) + FAB_SIZE / 2;
    const closeCx = box.close.x + box.dim.cell / 2;
    const closeCy = box.close.y + box.dim.cell / 2;
    const maxLeft = Math.max(pad, vw - box.w - pad);
    const maxTop = Math.max(pad, vh - navHeight() - box.h - pad);
    const left = Math.min(Math.max(bx - closeCx, pad), maxLeft);
    const top = Math.min(Math.max(by - closeCy, pad), maxTop);
    return { left, top, originX: bx - left, originY: by - top };
  }, [box, pos, vp]);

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
        <div
          ref={boxRef}
          style={{ transformOrigin: `${panel.originX}px ${panel.originY}px` }}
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
        {box.cells.map(({ item, x, y, row }) => {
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
          // الحركة على الحاوية، والدايرة لوحدها هي اللي بتتداس — فمساحة اللمس
          // هي الدايرة بس (٥٢px) والمسافة بين كل دايرة واللي جنبها ٧٤px، يعني
          // مستحيل تلمس صنف وتنفّذ اللي جنبه.
          const wrap = cn(
            'pointer-events-none absolute transition-[transform,opacity] ease-[cubic-bezier(0.22,1.02,0.36,1)] motion-reduce:transition-none',
            open ? 'translate-y-0 scale-100 opacity-100 duration-[240ms]' : 'translate-y-1.5 scale-[0.96] opacity-0 duration-[140ms]',
          );
          // الصفوف بتطلع من فوق لتحت: كل صف بعد اللي فوقه بـ٢٢ms
          const delay = 20 + row * 22;
          const wrapStyle = {
            left: x,
            top: y,
            width: box.dim.cell,
            height: box.dim.cell,
            transitionDelay: open ? `${delay}ms` : '0ms',
          };
          const tapClass = 'pointer-events-auto block rounded-full';
          const label = (
            <span
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-bold text-white [text-shadow:0_1px_8px_rgba(18,9,4,0.85)] dark:text-gold"
              style={{ top: box.dim.cell + 4, fontSize: box.dim.label, lineHeight: `${box.dim.labelH}px` }}
            >
              {item.label}
            </span>
          );

          if (item.action === 'internal') {
            return (
              <div key={item.id} className={wrap} style={wrapStyle}>
                <Link
                  to={item.url}
                  className={tapClass}
                  role="menuitem"
                  aria-label={item.label}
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
                {label}
              </div>
            );
          }
          if (item.action === 'copy') {
            return (
              <div key={item.id} className={wrap} style={wrapStyle}>
                <button
                  type="button"
                  className={tapClass}
                  role="menuitem"
                  aria-label={item.label}
                  onClick={() => {
                    if (justOpened()) return;
                    void copyValue(item.url);
                    close();
                  }}
                >
                  {circle}
                </button>
                {label}
              </div>
            );
          }
          return (
            <div key={item.id} className={wrap} style={wrapStyle}>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className={tapClass}
                role="menuitem"
                aria-label={item.label}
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
              {label}
            </div>
          );
        })}

          {/* علامة الإغلاق: خلية في نص الصف التالت، بنفس مادة الزجاج بس أقوى شوية */}
          <button
            type="button"
            onClick={() => {
              if (justOpened()) return;
              close();
            }}
            aria-label="إغلاق القائمة"
            className={cn(
              'pointer-events-auto absolute grid place-items-center rounded-full border border-[rgba(216,164,86,0.9)] bg-[rgba(216,164,86,0.25)] text-white backdrop-blur-[3px] transition-[transform,opacity] ease-[cubic-bezier(0.22,1.02,0.36,1)] motion-reduce:transition-none',
              open ? 'translate-y-0 scale-100 opacity-100 duration-[240ms]' : 'translate-y-1.5 scale-[0.96] opacity-0 duration-[140ms]',
            )}
            style={{ left: box.close.x, top: box.close.y, width: box.dim.cell, height: box.dim.cell }}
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

      {/* هالة الزرار: بتحسّسه إنه بيتداس، وبتقف خالص لو المستخدم طالب تقليل الحركة */}
      {!open && pos ? (
        <span
          aria-hidden
          className={cn(
            'pointer-events-none fixed z-[60] rounded-full border-2 border-gold motion-reduce:hidden',
            attract ? 'animate-[fab-attract_1.1s_ease-out_3]' : 'animate-[fab-pulse_2.6s_ease-out_infinite]',
          )}
          style={{ left: pos.x, top: pos.y, width: FAB_SIZE, height: FAB_SIZE }}
        />
      ) : null}

      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={onTap}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="القائمة"
        style={{
          left: pos?.x ?? FAB_EDGE,
          top: pos?.y ?? undefined,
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
            ? // واللوحة مفتوحة الزرار بيختفي — علامة الإغلاق بقت خلية في اللوحة
              'pointer-events-none opacity-0'
            : // دهبي شبه شفاف + أيقونة إسبريسو + ظل غامق ناعم: بيبان على الهيرو الغامق وعلى الأقسام الفاتحة
              'bg-gold/85 text-espresso ring-1 ring-[#F3DCAF]/80 shadow-[0_6px_18px_rgba(18,9,4,0.45)] backdrop-blur-[2px] active:scale-95',
          'motion-reduce:transition-none',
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
