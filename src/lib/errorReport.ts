import { supabase } from '@/lib/supabase';

/** بيبعت أي خطأ بيحصل في المتصفح لسجل الأخطاء في الأدمن. مجاني ومن غير خدمة برّه.
 *  محدود: نفس الخطأ مرة واحدة في الجلسة، وبحد أقصى 10 أخطاء في الجلسة. */
const APP = 'customer';
const seen = new Set<string>();
let sent = 0;
const IGNORE = /ResizeObserver loop|Non-Error promise rejection|AbortError|The user aborted|Load failed|Failed to fetch|NetworkError|ChunkLoadError|Loading chunk|dynamically imported module|Importing a module script failed|top-level await|chrome-extension:|moz-extension:|safari-extension:/i;

export function reportError(err: unknown, where?: string) {
  try {
    const e = err instanceof Error ? err : new Error(typeof err === 'string' ? err : JSON.stringify(err ?? 'unknown'));
    const msg = (where ? `[${where}] ` : '') + (e.message || String(e)).slice(0, 480);
    if (IGNORE.test(msg) || IGNORE.test(e.stack ?? '')) return;
    if (seen.has(msg) || sent >= 10) return;
    seen.add(msg);
    sent += 1;
    const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args: Record<string, unknown>) => PromiseLike<unknown>;
    void Promise.resolve(rpc('log_client_error', {
      p_app: APP,
      p_message: msg,
      p_stack: (e.stack ?? '').slice(0, 3000),
      p_url: location.pathname + location.search,
      p_ua: navigator.userAgent.slice(0, 300),
    })).catch(() => undefined);
  } catch {
    /* reporting must never crash the app */
  }
}

export function installErrorReporter() {
  if (typeof window === 'undefined' || import.meta.env.DEV) return;
  window.addEventListener('error', (ev) => reportError(ev.error ?? ev.message));
  window.addEventListener('unhandledrejection', (ev) => reportError(ev.reason, 'promise'));
}
