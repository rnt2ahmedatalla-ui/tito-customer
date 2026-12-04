import { Providers } from './providers';
import { AppRouter } from './router';
import { ErrorBoundary } from './ErrorBoundary';
import { InAppBrowserNotice } from '@/components/layout/InAppBrowserNotice';
import { ReferralClaimer, captureReferral } from '@/features/referral/Referral';

captureReferral();

export function App() {
  return (
    <ErrorBoundary>
      <Providers>
        <ReferralClaimer />
        <InAppBrowserNotice />
        <AppRouter />
      </Providers>
    </ErrorBoundary>
  );
}
