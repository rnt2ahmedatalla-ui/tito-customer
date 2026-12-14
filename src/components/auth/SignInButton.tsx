import { type ButtonHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import { GoogleIcon } from './GoogleIcon';
import { MailGlyph } from './MailGlyph';
import { cn } from '@/lib/cn';
import { useLoginMethods } from '@/lib/loginMethods';

interface SignInButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  fullWidth?: boolean;
  label?: string;
}

/**
 * زر تسجيل الدخول الموحّد في كل شاشات الزبون: علامة جوجل وعلامة الإيميل جنب بعض (جوز واحد)،
 * وبعدهما «تسجيل دخول». بيغطي الطريقتين الشغالين بس: جوجل والإيميل، وبيفتح شيت الخيارين.
 */
export function SignInButton({
  loading = false,
  fullWidth = true,
  label,
  className,
  disabled,
  ...props
}: SignInButtonProps) {
  const { i18n } = useTranslation();
  const ar = !!i18n.language?.startsWith('ar');
  const text = label ?? (ar ? 'تسجيل دخول' : 'Sign in');
  const m = useLoginMethods();
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-label={ar ? 'تسجيل دخول' : 'Sign in'}
      className={cn(
        'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-btn border border-gold/40 bg-gold px-4 py-3 text-espresso shadow-warm transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-150 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60',
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      <span className="flex shrink-0 items-center gap-1.5">
        {m.google ? (
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white shadow-2xs">
            <GoogleIcon className="size-4 shrink-0" />
          </span>
        ) : null}
        {m.email ? (
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-bark shadow-2xs">
            <MailGlyph className="size-3.5" />
          </span>
        ) : null}
      </span>
      <span className="whitespace-nowrap text-sm font-bold sm:text-base">{text}</span>
    </button>
  );
}
