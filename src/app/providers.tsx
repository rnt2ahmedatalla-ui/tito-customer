import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { useEffect } from 'react';
import { supabase, getSupabaseOrigin } from '@/lib/supabase';
import { AuthProvider } from '@/features/profile/useAuth';
import { reloadOnceForNewVersion } from './ErrorBoundary';
import { startFreshnessWatch } from './freshness';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});
// وضع الفحص (QA): بيشتغل بس لو حد فتح الصفحة بـ ?qa=1 على جهازه — بيسمح للفحص الآلي يحدّث البيانات
try {
  if (new URLSearchParams(window.location.search).get('qa') === '1') sessionStorage.setItem('tito.qa', '1');
  if (sessionStorage.getItem('tito.qa') === '1') (window as unknown as { __titoQC?: QueryClient }).__titoQC = queryClient;
} catch { /* */ }

export { queryClient };

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // بعد أي تحديث للموقع: لو ملف قديم اتشال، نحدّث الصفحة تلقائي بدل ما العميل يتطرد
    const onPreloadError = (e: Event) => {
      // نمنع الخطأ بس لو هنحدّث فعلاً؛ غير كده الاستيراد بيرجع فاضي والصفحة بتقع («reading 'default'»)
      if (reloadOnceForNewVersion()) e.preventDefault();
    };
    window.addEventListener('vite:preloadError', onPreloadError);
    const stopFresh = startFreshnessWatch();
    const origin = getSupabaseOrigin();
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = origin;
    document.head.appendChild(link);

    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      const swUrl = `${import.meta.env.BASE_URL}sw.js`.replace(/\/{2,}/g, '/');
      navigator.serviceWorker.register(swUrl).catch(() => {
        /* SW registration optional */
      });
    }

    // Subscribe to realtime database changes so any admin edit reflects immediately
    const channel = supabase
      .channel('customer-live-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['settings'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'services' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['services'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['products'] });
        void queryClient.invalidateQueries({ queryKey: ['product'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'working_hours' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['working_hours'] });
        void queryClient.invalidateQueries({ queryKey: ['next_slot'] });
        void queryClient.invalidateQueries({ queryKey: ['slots'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recurring_breaks' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['slots'] });
        void queryClient.invalidateQueries({ queryKey: ['next_slot'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'time_off' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['slots'] });
        void queryClient.invalidateQueries({ queryKey: ['next_slot'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['review-stats'] });
        void queryClient.invalidateQueries({ queryKey: ['recent-reviews'] });
      })
      .subscribe();

    return () => {
      stopFresh();
      window.removeEventListener('vite:preloadError', onPreloadError);
      void supabase.removeChannel(channel);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            classNames: {
              toast: 'font-arabic bg-espresso text-cream border border-bark',
            },
          }}
          richColors
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
