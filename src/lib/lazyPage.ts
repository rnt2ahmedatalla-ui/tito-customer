import { lazy, type ComponentType } from 'react';
import { hardReload, isStaleChunkError } from './staleChunk';

/**
 * زي React.lazy بس آمنة بعد أي تحديث للموقع: لو ملف الصفحة القديم اتشال (أو رجع فاضي)،
 * بنعمل تحديث جامد مرة واحدة، ولو مانفعش بنرمي خطأ واضح تمسكه شاشة الخطأ بدل ما الصفحة تقع.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyPage<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      const m = await load();
      if (m && m.default) return m;
    } catch (e) {
      if (!isStaleChunkError(e)) throw e;
    }
    hardReload();
    throw new Error('ChunkLoadError: page file is from an older version');
  });
}
