import { Providers } from './providers';
import { AppRouter } from './router';
import { ErrorBoundary } from './ErrorBoundary';
import { ReferralClaimer, captureReferral } from '@/features/referral/Referral';

captureReferral();

export function App() {
  return (
    <ErrorBoundary>
      <Providers>
        <ReferralClaimer />
        <AppRouter />
      </Providers>
    </ErrorBoundary>
  );
}
