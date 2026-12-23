import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Sheet } from '@/components/ui/Sheet';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { egyptianPhoneSchema, normalizePhone } from '@/lib/phone';
import { useWhatsAppPhone, WhatsAppFields } from '@/features/profile/WhatsAppField';
import { useUpdateProfile } from '@/features/profile/useProfile';
import { oddName } from '@/lib/nameCheck';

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
  /** الاسم اللي جاي من جوجل مش شكله اسم: نسأله «نناديك بإيه؟» */
  askName?: boolean;
}

export function ProfileModal({
  open,
  onClose,
  onComplete,
  initialName = '',
  initialPhone = '',
  askName = false,
}: ProfileModalProps) {
  const { t, i18n } = useTranslation();
  const ar = !!i18n.language?.startsWith('ar');
  const hasName = !!initialName.trim();
  const hasPhone = !!initialPhone.trim();
  const [fullName, setFullName] = useState(askName ? '' : initialName);
  /** كتب اسم غريب تاني: بننبّهه مرة، ولو داس حفظ تاني بنقبله */
  const [warned, setWarned] = useState<string | null>(null);
  const [phone, setPhone] = useState(initialPhone);
  // اللي متسجل في الحساب مش بنسأل عليه تاني: بيبان سطر مقروء، و«تعديل» بيفتحه لو عايز يغيّره
  const [editName, setEditName] = useState(!hasName || askName);
  const [editPhone, setEditPhone] = useState(!hasPhone);
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({});
  const updateProfile = useUpdateProfile();
  const waPhone = useWhatsAppPhone(open);

  useEffect(() => {
    if (open) {
      setFullName(askName ? '' : initialName);
      setWarned(null);
      setPhone(initialPhone);
      setEditName(!initialName.trim() || askName);
      setEditPhone(!initialPhone.trim());
      setErrors({});
    }
  }, [open, initialName, initialPhone, askName]);

  const handleSave = async (keepName = false) => {
    // بناخد من الحساب اللي مش بنسأل عليه، ومن الحقل اللي اتفتح بس
    const cleanName = (editName && !keepName ? fullName : initialName).trim().replace(/\s+/g, ' ');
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
    if (!keepName && editName && cleanName !== initialName.trim() && oddName(cleanName) && warned !== cleanName) {
      setWarned(cleanName);
      return;
    }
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
    <Sheet open={open} onClose={onClose} title={askName && hasPhone ? (ar ? 'نناديك بإيه؟' : 'What should we call you?') : t('profile.completeProfile')}>
      <p className="mb-4 text-sm text-ink">
        {askName
          ? ar ? <>اسمك على حساب جوجل «<b>{initialName}</b>». اكتب اسمك عشان نعرفك لما توصل. مرة واحدة بس.</> : <>Your Google account says “<b>{initialName}</b>”. Tell us your name so we know you when you arrive. Just once.</>
          : t('profile.completeProfileDesc')}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSave();
        }}
        className="flex flex-col gap-4"
      >
        {hasName && !editName && !askName ? (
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
            onChange={(e) => { setFullName(e.target.value); setWarned(null); }}
            error={errors.fullName}
            autoComplete="off"
            placeholder={askName ? (ar ? 'مثلاً: أحمد محمد' : 'e.g. Ahmed Mohamed') : undefined}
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
        {warned ? <p role="status" className="-mt-2 rounded-btn bg-gold/15 px-3 py-2 text-sm text-espresso">{ar ? `متأكد إن اسمك «${warned}»؟ هنناديك بيه في المحل.` : `Is “${warned}” your name? That’s what we’ll call you.`}</p> : null}
        <WhatsAppFields s={waPhone} />
        <p className="-mt-2 text-xs text-ink-70">{t('profile.phoneWa')}</p>
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={updateProfile.isPending}
          className="mt-2"
        >
          {warned ? (ar ? 'أيوه، احفظه كده' : 'Yes, keep it') : t('profile.save')}
        </Button>
        {askName ? (
          <button type="button" disabled={updateProfile.isPending} onClick={() => void handleSave(true)} className="-mt-1 min-h-11 text-sm font-semibold text-bark underline underline-offset-4 disabled:opacity-50">
            {ar ? `«${initialName}» ده اسمي فعلاً` : `“${initialName}” is my real name`}
          </button>
        ) : null}
      </form>
    </Sheet>
  );
}
