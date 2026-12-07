import { useEffect } from 'react';
import { useRouteError } from 'react-router-dom';
import i18n from '@/i18n';
import { Button } from '@/components/ui/Button';
import { hardReload, isStaleChunkError } from '@/lib/staleChunk';
import { reportError } from '@/lib/errorReport';

/** شاشة خطأ الصفحات (بدل «Unexpected Application Error»): بعد تحديث الموقع بتحدّث لوحدها */
export function RouteError() {
  const error = useRouteError();
  const msg = error instanceof Error ? error.message : String((error as { statusText?: string } | null)?.statusText ?? error ?? '');
  const stale = isStaleChunkError(error) || /reading 'default'/.test(msg);
  useEffect(() => {
    if (stale) hardReload();
    else reportError(error, 'crash');
  }, [stale, error]);
  const ar = i18n.language?.startsWith('ar') ?? true;
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-cream p-8 text-center">
      <h1 className="text-xl font-bold text-espresso">{stale ? (ar ? 'الموقع اتحدّث ✨' : 'The site was updated ✨') : i18n.t('common.errorTitle')}</h1>
      <p className="text-ink">{stale ? (ar ? 'دوس تحديث عشان تفتح النسخة الجديدة.' : 'Tap refresh to open the new version.') : i18n.t('common.errorDesc')}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => { if (!hardReload()) window.location.reload(); }}>{i18n.t('common.reload')}</Button>
        <Button variant="secondary" onClick={() => window.location.assign(import.meta.env.BASE_URL || '/')}>{ar ? 'الرئيسية' : 'Home'}</Button>
      </div>
    </div>
  );
}
