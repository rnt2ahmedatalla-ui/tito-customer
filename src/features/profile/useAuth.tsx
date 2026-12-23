import {
  useRef,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Session, User } from '@supabase/supabase-js';
import { BOOT_HANDOFF, BOOT_HASH, supabase } from '@/lib/supabase';
import { askPersistentStorage, isFinalAuthError, keepToken, keptTokens } from '@/lib/sessionKeep';
import { mintHandoff, moveBrowserVisitor, redeemHandoff } from '@/lib/handoff';
import { isStandalone } from '@/lib/install';
import type { Profile } from '@/types/database';
import { AuthSheet } from '@/components/auth/AuthSheet';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}


const AuthContext = createContext<AuthContextValue | null>(null);

/** Absolute redirect target for OAuth — always inside this SPA (respects Vite base). */
export function getOAuthRedirectTo(): string {
  const base = import.meta.env.BASE_URL || '/';
  const url = new URL(window.location.href);
  // Drop leftover OAuth params so a mid-booking return URL stays clean
  url.searchParams.delete('code');
  url.searchParams.delete('state');
  url.searchParams.delete('error');
  url.searchParams.delete('error_description');
  url.hash = '';

  // If somehow outside the app base (e.g. GH Pages root), force base home
  const basePath = base.endsWith('/') ? base.slice(0, -1) : base;
  if (basePath && basePath !== '/' && !url.pathname.startsWith(basePath)) {
    return `${url.origin}${basePath}/`;
  }
  return url.toString();
}

function stripOAuthParamsFromUrl() {
  const url = new URL(window.location.href);
  let dirty = false;
  for (const key of ['code', 'state', 'error', 'error_description']) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key);
      dirty = true;
    }
  }
  if (dirty) {
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const recoveryRef = useRef(false);
  recoveryRef.current = recovery;
  const manualOut = useRef(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    const hp = new URLSearchParams(BOOT_HASH.replace(/^#/, ''));
    const at = hp.get('access_token');
    const rt = hp.get('refresh_token');
    if (at && rt) {
      const type = hp.get('type');
      void supabase.auth.setSession({ access_token: at, refresh_token: rt }).then(({ error }) => {
        if (error) return;
        if (type === 'recovery') { setRecovery(true); setSheetOpen(true); }
      });
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const applySession = (next: Session | null) => {
      if (cancelled) return;
      setSession(next);
      setLoading(false);
      if (next) {
        stripOAuthParamsFromUrl();
        // متابعة اللينك القديم/الجديد (عشان نعرف إمتى نقفل القديم)
        try {
          const rpc = supabase.rpc.bind(supabase) as unknown as (f: string, a: Record<string, unknown>) => PromiseLike<unknown>;
          void Promise.resolve(rpc('touch_origin', { p_origin: window.location.origin })).catch(() => undefined);
        } catch {
          /* tracking only — never block sign-in */
        }
      }
    };

    /**
     * مفيش جلسة على الجهاز (المتصفح مسح التخزين، أو التطبيق لسه متثبت): نرجّعها من النسخة الاحتياطية.
     * العميل مابيخرجش إلا لو هو داس خروج، أو السيرفر رفض كل النسخ رفض نهائي.
     */
    let restoring: Promise<boolean> | null = null;
    const restore = () => {
      restoring ??= (async () => {
        if (BOOT_HANDOFF && (await redeemHandoff(BOOT_HANDOFF))) return true;
        const tokens = await keptTokens();
        let allRejected = tokens.length > 0;
        for (const refresh_token of tokens) {
          const { data, error } = await supabase.auth.refreshSession({ refresh_token });
          if (data.session) {
            // التطبيق المثبّت على الآيفون خد نسخة من جلسة Safari: نديله جلسة مستقلة عشان الاتنين مايقفلوش بعض
            if (isStandalone()) {
              const code = await mintHandoff();
              if (code) await redeemHandoff(code);
            }
            return true;
          }
          if (!isFinalAuthError(error)) allRejected = false;
        }
        if (allRejected) keepToken(null);
        return false;
      })().catch(() => false).finally(() => { restoring = null; });
      return restoring;
    };
    const restoreOrSignOut = () => {
      // النت بطيء: مانسيبش الصفحة مستنية — ولو الجلسة رجعت بعدها بتتطبّق لوحدها
      const slow = window.setTimeout(() => applySession(null), 4_000);
      void restore().then((ok) => {
        window.clearTimeout(slow);
        if (ok || cancelled) return;
        applySession(null);
        queryClient.clear();
      });
    };

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) console.error('[auth] getSession', error.message);
        if (data.session) {
          keepToken(data.session.refresh_token);
          askPersistentStorage();
          applySession(data.session);
          void moveBrowserVisitor().catch(() => undefined);
        } else restoreOrSignOut();
      })
      .catch((err) => {
        console.error('[auth] getSession failed', err);
        restoreOrSignOut();
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (newSession) {
        manualOut.current = false;
        applySession(newSession);
        if (newSession.refresh_token) keepToken(newSession.refresh_token);
        if (event === 'SIGNED_IN') askPersistentStorage();
      } else if (event === 'SIGNED_OUT') {
        if (manualOut.current) {
          keepToken(null);
          applySession(null);
          queryClient.clear();
        } else if (!restoring) {
          // خروج العميل ماطلبوش: نحاول نرجّعه (برا الـcallback عشان قفل الجلسة)
          window.setTimeout(restoreOrSignOut, 0);
        }
      }
      if (event === 'PASSWORD_RECOVERY') { setRecovery(true); setSheetOpen(true); }
      if (event === 'SIGNED_IN' && !recoveryRef.current) setSheetOpen(false);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [queryClient]);

  const signIn = useCallback(async () => { setRecovery(false); setSheetOpen(true); }, []);

  const signInGoogle = useCallback(async () => {
    const redirectTo = getOAuthRedirectTo();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: { access_type: 'offline', prompt: 'select_account' },
      },
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    manualOut.current = true;
    keepToken(null);
    await supabase.auth.signOut({ scope: 'local' });
    queryClient.clear();
    setSession(null);
  }, [queryClient]);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      signIn,
      signInGoogle,
      signOut,
    }),
    [session, loading, signIn, signInGoogle, signOut],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthSheet open={sheetOpen} recovery={recovery} onClose={() => { setSheetOpen(false); setRecovery(false); }} onGoogle={() => signInGoogle().catch(() => undefined)} />
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

export function useProfile() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async (): Promise<Profile | null> => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
    staleTime: 30_000,
    retry: 2,
  });
}

/** @deprecated Prefer useAuth().signIn — kept for call-site compatibility */
export function useSignIn() {
  const { signIn } = useAuth();
  return signIn;
}

/** @deprecated Prefer useAuth().signOut */
export function useSignOut() {
  const { signOut } = useAuth();
  return signOut;
}

export function isProfileComplete(profile: Profile | null | undefined): boolean {
  return !!(profile?.full_name?.trim() && profile?.phone?.trim());
}
