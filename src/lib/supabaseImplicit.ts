import { createClient } from '@supabase/supabase-js';
import { timedFetch } from './supabase';

/**
 * عميل تاني لإيميلات التأكيد وتغيير الباسورد بس (من غير حفظ جلسة).
 * الـ PKCE مش بيشتغل لو الزبون فتح اللينك من تطبيق الإيميل أو متصفح تاني،
 * فهنا اللينك بيرجع بالتوكن في الـ hash وبنكمّله يدوي في useAuth.
 */
export const supabaseImplicit = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    global: { fetch: timedFetch },
    auth: { flowType: 'implicit', detectSessionInUrl: false, persistSession: false, autoRefreshToken: false, storageKey: 'tito-auth-mail' },
  },
);
