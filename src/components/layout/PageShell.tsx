import { assetUrl } from '@/lib/urls';
import { type ReactNode } from 'react';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { OfflineBanner } from './OfflineBanner';
import { MoveHostNotice } from './MoveHostNotice';
import { PendingHoldCard } from '@/features/home/QuickActions';
import { VT } from '@/lib/viewTransition';
import { cn } from '@/lib/cn';

interface PageShellProps {
  children: ReactNode;
  /** Full-bleed marketing layout (home) */
  marketing?: boolean;
  /** Transparent header over dark hero */
  darkHeader?: boolean;
  noPadding?: boolean;
  /** Extra space so a sticky action bar clears the mobile tab bar */
  withActionBar?: boolean;
}

export function PageShell({
  children,
  marketing = false,
  darkHeader = false,
  noPadding = false,
  withActionBar = false,
}: PageShellProps) {
  return (
    <div className="relative min-h-dvh overflow-x-clip bg-cream font-arabic text-espresso">
      <MoveHostNotice />
      {!marketing ? (
        <img
          src={assetUrl('/brand/tito-icon-512.png')}
          alt=""
          aria-hidden
          decoding="async"
          className="pointer-events-none absolute end-[-8%] top-[14rem] z-0 w-[min(55vw,280px)] opacity-[0.04] select-none"
          draggable={false}
        />
      ) : null}
      <OfflineBanner />
      <Header dark={darkHeader} />
      <main
        className={cn(
          'relative z-[1]',
          !VT && 'animate-page',
          marketing ? 'w-full' : 'mx-auto w-full max-w-5xl',
          !marketing &&
            !noPadding &&
            (withActionBar
              ? 'px-4 py-6 pb-[calc(18rem+env(safe-area-inset-bottom))] sm:pb-10'
              : 'px-4 py-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-8'),
          marketing && 'pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:pb-0',
        )}
      >
        {children}
      </main>
      <PendingHoldCard />
      <BottomNav />
    </div>
  );
}
