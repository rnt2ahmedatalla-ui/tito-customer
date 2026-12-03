import { navigatorLock } from '@supabase/supabase-js';

/**
 * قفل الجلسة بحد أقصى للانتظار.
 * المكتبة بتستنى القفل للأبد، فلو تبويب/تطبيق مثبّت متجمّد في الخلفية ماسك القفل، الموقع كله بيقف
 * (العميل يبان كأنه مش مسجّل دخول، وأي حفظ ما يتبعتش). هنا بنستنى 5 ثواني بالكتير وبعدين نكمّل.
 * ملحوظة: لما الانتظار بيتلغي المتصفح بيرمي AbortError (مش خطأ المكتبة)، فبنتعامل معاه هنا بنفسنا.
 */
const MAX_WAIT_MS = 5_000;
/** بعد ما القفل يعلّق مرة، الطلبات اللي بعدها ما تستناش 5 ثواني تاني (لمدة دقيقة) */
let stuckUntil = 0;

export async function safeAuthLock<R>(name: string, acquireTimeout: number, fn: () => Promise<R>): Promise<R> {
  if (typeof navigator === 'undefined' || !navigator.locks?.request) return fn();
  if (acquireTimeout === 0) return navigatorLock(name, 0, fn);
  if (Date.now() < stuckUntil) {
    // القفل لسه متعلّق غالباً: لو فاضي ناخده، لو مش فاضي نكمّل على طول
    let ran = false;
    try {
      return await navigator.locks.request(name, { mode: 'exclusive', ifAvailable: true }, async (lock) => {
        ran = true;
        if (lock) stuckUntil = 0;
        return fn();
      });
    } catch (e) {
      if (!ran) return fn();
      throw e;
    }
  }
  const wait = acquireTimeout > 0 ? Math.min(acquireTimeout, MAX_WAIT_MS) : MAX_WAIT_MS;
  const ctrl = new AbortController();
  let started = false;
  const timer = setTimeout(() => ctrl.abort(), wait);
  try {
    return await navigator.locks.request(name, { mode: 'exclusive', signal: ctrl.signal }, async () => {
      started = true;
      clearTimeout(timer);
      return fn();
    });
  } catch (e) {
    // القفل ما اتاخدش في الوقت: نكمّل من غيره (أحسن من إن الموقع يقف)
    if (!started) {
      stuckUntil = Date.now() + 60_000;
      return fn();
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
