import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * سلوك موحّد لكل النوافذ: زرار الرجوع (history) بيقفل النافذة، Escape للأعلى بس،
 * قفل التمرير، الفوكس بيدخل النافذة ويرجع، وTab بيفضل جواها.
 * مفيش مكتبة ولا تكلفة: كله جافاسكربت صغير.
 */
interface Entry { id: number; dismissible: boolean; pushed: boolean; popped: boolean; root: RefObject<HTMLElement | null>; close: () => void }
const stack: Entry[] = [];
let seq = 0;
let ignorePop = 0;
let lockCount = 0;
let lockPrev = '';
let listening = false;

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function onKey(e: KeyboardEvent) {
  const top = stack[stack.length - 1];
  if (!top) return;
  if (e.key === 'Escape') {
    if (top.dismissible) { e.stopPropagation(); top.close(); }
    return;
  }
  if (e.key === 'Tab') {
    const root = top.root.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!items.length) { e.preventDefault(); root.focus({ preventScroll: true }); return; }
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const active = document.activeElement as HTMLElement | null;
    if (!active || !root.contains(active)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && (active === first || active === root)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  }
}

function onPop() {
  if (ignorePop > 0) { ignorePop -= 1; return; }
  const top = stack[stack.length - 1];
  if (top && top.pushed && !top.popped) { top.popped = true; top.close(); }
}

function ensureListeners() {
  if (listening) return;
  listening = true;
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('popstate', onPop);
}

export const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** root: عنصر النافذة (role=dialog). بيتحط عليه tabIndex=-1 من هنا. */
export function useDialogBehavior(open: boolean, onClose: () => void, root: RefObject<HTMLElement | null>, opts: { dismissible?: boolean } = {}) {
  const dismissible = opts.dismissible !== false;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    ensureListeners();
    const entry: Entry = { id: ++seq, dismissible, pushed: false, popped: false, root, close: () => closeRef.current() };
    stack.push(entry);
    const prevFocus = document.activeElement as HTMLElement | null;
    if (lockCount === 0) { lockPrev = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
    lockCount += 1;
    if (dismissible) {
      try { history.pushState({ ...(history.state ?? {}), __dlg: entry.id }, ''); entry.pushed = true; } catch { /* ignore */ }
    }
    const raf = requestAnimationFrame(() => {
      const el = root.current;
      if (el && !el.contains(document.activeElement)) { el.tabIndex = -1; el.style.outline = 'none'; el.focus({ preventScroll: true }); }
    });
    return () => {
      cancelAnimationFrame(raf);
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) document.body.style.overflow = lockPrev;
      if (entry.pushed && !entry.popped && (history.state as { __dlg?: number } | null)?.__dlg === entry.id) {
        ignorePop += 1;
        history.back();
      }
      if (prevFocus && document.contains(prevFocus) && typeof prevFocus.focus === 'function') prevFocus.focus({ preventScroll: true });
    };
  }, [open, dismissible, root]);
}

/** بيخلّي النافذة متركّبة لحد ما حركة القفل تخلص */
export function usePresence(open: boolean, ms = 170) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) { setMounted(true); return undefined; }
    if (prefersReducedMotion()) { setMounted(false); return undefined; }
    const t = window.setTimeout(() => setMounted(false), ms);
    return () => window.clearTimeout(t);
  }, [open, ms]);
  return { mounted: open || mounted, closing: !open && mounted };
}
