import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Sheet } from '@/components/ui/Sheet';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { egyptianPhoneSchema, normalizePhone } from '@/lib/phone';
import { useWhatsAppPhone, WhatsAppFields } from '@/features/profile/WhatsAppField';
import { useUpdateProfile } from '@/features/profile/useProfile';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'invalid_name').max(100, 'invalid_name'),
  phone: egyptianPhoneSchema,
});

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
  initialName?: string;
  initialPhone?: string;
}

export function ProfileModal({
  open,
  onClose,
  onComplete,
  initialName = '',
  initialPhone = '',
}: ProfileModalProps) {
  const { t } = useTranslation();
  const [fullName, setFullName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({});
  const updateProfile = useUpdateProfile();
  const waPhone = useWhatsAppPhone(open);

  useEffect(() => {
    if (open) {
      setFullName(initialName);
      setPhone(initialPhone);
      setErrors({});
    }
  }, [open, initialName, initialPhone]);

  const handleSave = async () => {
    const cleanName = fullName.trim().replace(/\s+/g, ' ');
    const cleanPhone = normalizePhone(phone);
    if (cleanPhone !== phone) setPhone(cleanPhone);
    const result = profileSchema.safeParse({ fullName: cleanName, phone: cleanPhone });
    if (!result.success) {
      const fieldErrors: { fullName?: string; phone?: string } = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (field === 'fullName' || field === 'phone') fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    try {
    if (!waPhone.validate()) return;
      await updateProfile.mutateAsync({ fullName: cleanName, phone: cleanPhone });
    await waPhone.save();
      onComplete();
      onClose();
    } catch {
      /* handled by mutation */
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('profile.completeProfile')}>
      <p className="mb-4 text-sm text-ink">{t('profile.completeProfileDesc')}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSave();
        }}
        className="flex flex-col gap-4"
      >
        <Input
          label={t('profile.fullName')}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />
        <Input
          label={t('profile.phone')}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={t('profile.phoneHint')}
          error={errors.phone}
          dir="ltr"
          className="font-latin"
          inputMode="numeric"
        />
        <WhatsAppFields s={waPhone} />
        <p className="-mt-2 text-xs text-ink-70">{t('profile.phoneWa')}</p>
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={updateProfile.isPending}
          className="mt-2"
        >
          {t('profile.save')}
        </Button>
      </form>
    </Sheet>
  );
}
