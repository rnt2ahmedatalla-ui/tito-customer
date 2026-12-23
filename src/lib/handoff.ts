import { supabase } from './supabase';

/**
 * نقل الدخول من اللينك القديم للجديد من غير ما العميل يسجّل تاني.
 * الدالة session-handoff بتدّي كود لمرة واحدة لصاحب الجلسة، والموقع الجديد بيعمل بيه جلسة جديدة مستقلة
 * (مابننقلش نفس التوكن: لو مكانين استخدموا نفس التوكن السيرفر بيقفل الاتنين).
 */
export async function mintHandoff(timeoutMs = 5_000): Promise<string | null> {
  try {
    const run = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return null;
      const { data: r, error } = await supabase.functions.invoke('session-handoff', { body: {} });
      const code = (r as { code?: string } | null)?.code;
      return !error && typeof code === 'string' ? code : null;
    };
    return await Promise.race([run(), new Promise<null>((res) => setTimeout(() => res(null), timeoutMs))]);
  } catch {
    return null;
  }
}

export function withHandoff(url: string, code: string | null): string {
  if (!code) return url;
  const u = new URL(url);
  u.searchParams.set('ho', code);
  return u.toString();
}

/** بيحوّل الكود لجلسة جديدة على الجهاز ده */
export async function redeemHandoff(code: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: code, type: 'magiclink' });
    return !error && !!data.session;
  } catch {
    return false;
  }
}

const OLD_HOST = 'tito-customer.vercel.app';
const NEW_ORIGIN = 'https://tito-customer.pages.dev';
const MARK = 'tito.host.redirect';

/** زائر المتصفح على اللينك القديم وهو داخل بحسابه: boot-guard بيسيبه للتطبيق، وهنا بنحوّله ومعاه دخوله */
export async function moveBrowserVisitor(): Promise<void> {
  if (location.hostname !== OLD_HOST || sessionStorage.getItem(MARK) !== 'app') return;
  sessionStorage.setItem(MARK, '1');
  const code = await mintHandoff();
  location.replace(withHandoff(NEW_ORIGIN + location.pathname + location.search + location.hash, code));
}
