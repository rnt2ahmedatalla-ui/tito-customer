import { useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useDialogBehavior, usePresence, useSwipeDown } from '@/lib/dialogBehavior';
import { cn } from '@/lib/cn';

/** نافذة منبثقة فوق كل حاجة: على الموبايل بتطلع من تحت وبتنزل، على الشاشة الكبيرة في النص */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: ReactNode; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogBehavior(open, onClose, ref);
  const { mounted, closing } = usePresence(open);
  const panelRef = useRef<HTMLDivElement>(null);
  useSwipeDown(panelRef, onClose, open, mounted);
  if (!mounted) return null;
  return createPortal(
    <div ref={ref} className={cn('fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-3 sm:pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] sm:pt-[calc(env(safe-area-inset-top,0px)+0.75rem)]', closing && 'pointer-events-none')} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
      <div className={cn('absolute inset-0 bg-espresso/50', closing ? 'animate-backdrop-out' : 'animate-backdrop')} onClick={onClose} aria-hidden />
      <div ref={panelRef} className={cn('relative flex max-h-[min(88dvh,40rem)] w-full max-w-md flex-col overflow-hidden rounded-t-[1.5rem] bg-white shadow-warm-raised sm:rounded-card', closing ? 'animate-sheet-out' : 'animate-sheet')}>
        <div className="flex items-center justify-between gap-2 border-b border-default px-4 py-3">
          <h2 className="min-w-0 truncate text-lg font-bold text-espresso">{title}</h2>
          <button type="button" aria-label="close" onClick={onClose} className="flex size-10 shrink-0 items-center justify-center rounded-full text-ink hover:bg-sand"><X className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] sm:pb-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
