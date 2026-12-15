import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { detectPlatform, isStandalone } from '@/lib/install';

const NEW_URL = 'https://tito-customer.pages.dev/switch';
const OLD_HOST = 'tito-customer.vercel.app';
const KEY = 'tito.move.host.sheet.hidden';

/** على لينك بريفيو (*.pages.dev مش الأساسي) بنفضل في نفس المكان عشان الصفحة تكون موجودة */
function target(): string {
  if (typeof location === 'undefined') return NEW_URL;
  const h = location.hostname;
  if (h.endsWith('.pages.dev') && h !== 'tito-customer.pages.dev') return `${location.origin}/switch`;
  return NEW_URL;
}

/** على أندرويد: لينك بيفتح كروم نفسه (ولو مش موجود يفتح المتصفح العادي) */
export function openOutside(url: string): string {
  if (!detectPlatform().startsWith('android')) return url;
  const u = new URL(url);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
}

/**
 * للمثبّتين على اللينك القديم (Vercel) بس: شيت هادي فيه زرار واحد «حدّث التطبيق»
 * بيفتح صفحة التحويل على كلاودفلير، اللي فيها التثبيت والدخول والإشعارات خطوة خطوة.
 * التطبيق القديم شغال زي ما هو — مفيش تحويل ولا منع.
 * «مش دلوقتي» بيخفيها للزيارة دي بس.
 */
export function MoveHostNotice() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar') ?? true;
  const L = (a: string, e: string) => (ar ? a : e);
  const [hidden, setHidden] = useState(() => {
    try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
  });
  if (typeof location === 'undefined') return null;
  // ?tito-update-sheet=1 بتوري الشيت على أي جهاز (للمعاينة بس — مابتغيرش أي حاجة تانية)
  // ?tito-update-sheet=1 للمعاينة — ممنوعة على لينك كلاودفلير الأساسي عشان الشيت ما يظهرش على كلاودفلير أبداً
  const forced = new URLSearchParams(location.search).has('tito-update-sheet') && location.hostname !== 'tito-customer.pages.dev';
  if (hidden) return null;
  if (!forced && (location.hostname !== OLD_HOST || !isStandalone())) return null;

  const close = () => {
    setHidden(true);
    try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ }
  };

  return (
    <Sheet open onClose={close} title={L('نسخة جديدة من تطبيق تيتو', 'A new version of the Tito app')}>
      <div className="space-y-4 pb-2 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-gold/20 text-espresso">
          <Download className="size-7" aria-hidden />
        </span>
        <p className="text-base font-semibold text-espresso">
          {L('التطبيق اللي في إيدك على اللينك القديم.', 'The app in your hands uses the old link.')}
        </p>
        <p className="text-sm text-ink">
          {L(
            'دوسة واحدة: بنفتحلك النسخة الجديدة، تثبتها كأيقونة على شاشتك، وتشغّل الإشعارات عليها. حجوزاتك ونقاطك زي ما هي.',
            'One tap: we open the new version, you install it as an icon on your home screen and turn notifications on there. Your bookings and points stay the same.',
          )}
        </p>
        <div className="flex flex-col gap-2">
          <a
            // نفتح الجديد في المتصفح الحقيقي (كروم على الموبايل، تابة على الكمبيوتر) مش جوه شباك التطبيق القديم،
            // عشان زرار «ثبّت» يشتغل هناك ومايبقاش فيه لخبطة
            href={openOutside(target())}
            {...(detectPlatform().startsWith('desktop') ? { target: '_blank', rel: 'noopener' } : {})}
            onClick={close}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-btn bg-gold px-4 text-base font-bold text-espresso"
          >
            {L('حدّث التطبيق', 'Update the app')}
          </a>
          <Button fullWidth variant="secondary" onClick={close}>
            {L('مش دلوقتي', 'Not now')}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
