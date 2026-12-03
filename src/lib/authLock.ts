import { navigatorLock } from '@supabase/supabase-js';

/**
 * قفل الجلسة بحد أقصى للانتظار.
 *
 * Supabase بيقفل الجلسة بقفل مشترك بين كل نوافذ نفس الموقع على الجهاز (التبويب في المتصفح +
 * التطبيق المتنزّل). لو تبويب اتجمّد في الخلفية وهو ماسك القفل، كل النوافذ التانية بتستنى
 * للأبد: مفيش داتا بتحمّل، الحساب يبان «خارج»، والحفظ يفشل. هنا بنستنى ٥ ثواني بالكتير
 * وبعدها بنكمّل من غير القفل (Supabase بيسمح بإعادة استخدام توكن التجديد لثواني، فده آمن).
 * لما الانتظار يكون 0 (محاولة سريعة من التجديد التلقائي) بنسيب السلوك الأصلي زي ما هو.
 */
const MAX_WAIT_MS = 5_000;

export async function safeAuthLock<R>(name: string, acquireTimeout: number, fn: () => Promise<R>): Promise<R> {
  if (typeof navigator === 'undefined' || !navigator.locks?.request) return fn();
  if (acquireTimeout === 0) return navigatorLock(name, 0, fn);
  const wait = acquireTimeout > 0 ? Math.min(acquireTimeout, MAX_WAIT_MS) : MAX_WAIT_MS;
  try {
    return await navigatorLock(name, wait, fn);
  } catch (e) {
    if ((e as { isAcquireTimeout?: boolean } | null)?.isAcquireTimeout) return fn();
    throw e;
  }
}
