import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { rawRpc, safeRpc } from '@/lib/rawRpc';
import { reportError } from '@/lib/errorReport';
import { extractErrorCode, getErrorReferenceId, mapErrorToI18nKey } from '@/lib/errors';

export function useUpdateProfile() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ fullName, phone }: { fullName: string; phone: string }) => {
      const args = { p_full_name: fullName.trim(), p_phone: phone.trim() };
      const retryable = (e: unknown) => ['NETWORK', 'UNKNOWN', 'SIGNED_OUT'].includes(extractErrorCode(e));
      try {
        // الطلب العادي، ولو فشل قبل ما يوصل أو علّق: طريق احتياطي مباشر (الحفظ آمن يتكرر)
        await safeRpc('update_my_profile', args, retryable);
      } catch (e) {
        if (!retryable(e)) throw e;
        await new Promise((r) => setTimeout(r, 1500));
        await rawRpc('update_my_profile', args);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success(t('profile.saved'));
    },
    onError: (error) => {
      const code = extractErrorCode(error);
      if (code === 'UNKNOWN' || code === 'NETWORK') reportHandled(error, 'profile-save');
      const key = mapErrorToI18nKey(code);
      toast.error(t(key), {
        description: code === 'UNKNOWN' ? t('errors.reference', { id: getErrorReferenceId(error) }) : undefined,
      });
    },
  });
}

/** الأخطاء اللي بتظهر للعميل برقم مرجع بتتسجل في سجل الأخطاء في الأدمن بنصها الكامل */
export function reportHandled(error: unknown, where: string) {
  const e = (error ?? {}) as { message?: string; details?: string; hint?: string; code?: string };
  const text = [e.message, e.code, e.hint].filter(Boolean).join(' | ') || String(error);
  const err = new Error(`${text} (ref ${getErrorReferenceId(error)})`);
  err.stack = [e.details, (error as Error)?.stack].filter(Boolean).join('\n');
  reportError(err, where);
}
