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
  const { t, i18n } = useTranslation();
  const ar = !!i18n.language?.startsWith('ar');
  const hasName = !!initialName.trim();
  const hasPhone = !!initialPhone.trim();
  const [fullName, setFullName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  // اللي متسجل في الحساب مش بنسأل عليه تاني: بيبان سطر مقروء، و«تعديل» بيفتحه لو عايز يغيّره
  const [editName, setEditName] = useState(!hasName);
  const [editPhone, setEditPhone] = useState(!hasPhone);
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({});
  const updateProfile = useUpdateProfile();
  const waPhone = useWhatsAppPhone(open);

  useEffect(() => {
    if (open) {
      setFullName(initialName);
      setPhone(initialPhone);
      setEditName(!initialName.trim());
      setEditPhone(!initialPhone.trim());
      setErrors({});
    }
  }, [open, initialName, initialPhone]);

  const handleSave = async () => {
    // بناخد من الحساب اللي مش بنسأل عليه، ومن الحقل اللي اتفتح بس
    const cleanName = (editName ? fullName : initialName).trim().replace(/\s+/g, ' ');
    const cleanPhone = normalizePhone(editPhone ? phone : initialPhone);
    if (cleanPhone !== phone) setPhone(cleanPhone);
    const result = profileSchema.safeParse({ fullName: cleanName, phone: cleanPhone });
    if (!result.success) {
      const fieldErrors: { fullName?: string; phone?: string } = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (field === 'fullName' || field === 'phone') fieldErrors[field] = issue.message;
      });
      // قيمة قديمة غلط في الحساب: بنفتح الحقل نفسه بدل ما نمنع الحجز من غير ما يبان السبب
      if (fieldErrors.fullName && !editName) setEditName(true);
      if (fieldErrors.phone && !editPhone) setEditPhone(true);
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
        {hasName && !editName ? (
          <div className="flex items-center justify-between gap-3 rounded-btn border border-default bg-white px-3 py-2">
            <span className="min-w-0">
              <span className="block text-xs text-ink-70">{t('profile.fullName')}</span>
              <span className="block truncate text-sm font-semibold text-espresso">{initialName}</span>
            </span>
            <button type="button" onClick={() => setEditName(true)} className="shrink-0 text-xs font-semibold text-bark underline">{ar ? 'تعديل' : 'Edit'}</button>
          </div>
        ) : (
          <Input
            label={t('profile.fullName')}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors.fullName}
          />
        )}
        {hasPhone && !editPhone ? (
          <div className="flex items-center justify-between gap-3 rounded-btn border border-default bg-white px-3 py-2">
            <span className="min-w-0">
              <span className="block text-xs text-ink-70">{t('profile.phone')}</span>
              <span className="block truncate font-latin text-sm font-semibold text-espresso" dir="ltr">{initialPhone}</span>
            </span>
            <button type="button" onClick={() => setEditPhone(true)} className="shrink-0 text-xs font-semibold text-bark underline">{ar ? 'تعديل' : 'Edit'}</button>
          </div>
        ) : (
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
        )}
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
