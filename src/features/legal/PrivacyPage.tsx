import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeft, MessageCircle, ShieldCheck } from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import { useSettings } from '@/features/home/useHomeData';
import { useL } from '@/features/growth/useGrowth';
import { buildWhatsAppUrl } from '@/lib/urls';
import { brandName } from '@/lib/brand';

/**
 * صفحة سياسة الخصوصية: صفحة ثابتة، مفيش أي بيانات بتتطلب منها.
 * مكتوبة على اللي الموقع بيعمله فعلاً: الحجز، الحساب، الإشعارات، والحذف على واتساب.
 */
const UPDATED = '2026-12-13';

export function PrivacyPage() {
  const { ar, L } = useL();
  const settings = useSettings();
  const wa = settings.data?.shop_whatsapp;
  const waUrl = wa ? buildWhatsAppUrl(wa) : null;
  const shop = brandName(settings.data?.shop_name ?? undefined);
  const Back = ar ? ArrowRight : ArrowLeft;
  const date = new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(new Date(UPDATED + 'T12:00:00+02:00'));

  const H = ({ children }: { children: string }) => (
    <h2 className="mt-6 text-base font-bold text-espresso">{children}</h2>
  );
  const P = ({ children }: { children: React.ReactNode }) => (
    <p className="mt-2 text-sm leading-relaxed text-ink">{children}</p>
  );
  const UL = ({ items }: { items: React.ReactNode[] }) => (
    <ul className="mt-2 flex list-disc flex-col gap-1.5 ps-5 text-sm leading-relaxed text-ink">
      {items.map((x, i) => <li key={i}>{x}</li>)}
    </ul>
  );

  return (
    <PageShell>
      <Link to="/" className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-espresso">
        <Back className="size-4" aria-hidden />
        {L('رجوع', 'Back')}
      </Link>
      <h1 className="mt-3 flex items-center gap-2 text-2xl font-bold text-espresso">
        <ShieldCheck className="size-6 text-gold" aria-hidden />
        {L('سياسة الخصوصية', 'Privacy policy')}
      </h1>
      <p className="mt-2 text-sm text-ink">
        {L(
          `آخر تحديث: ${date}. الصفحة دي بتقول ببساطة إيه اللي بنجمعه عنك، وليه، وبيتحفظ فين، وإزاي تطلب حذفه.`,
          `Last updated: ${date}. This page says plainly what we collect about you, why, where it is kept, and how to ask us to delete it.`,
        )}
      </p>

      <H>{L('مين إحنا', 'Who we are')}</H>
      <P>
        {L(
          `${shop}، حلاقة رجالي في بني عامر، مركز الزقازيق، الشرقية، مصر. الموقع ${'tito-customer.pages.dev'} بتحجز منه أونلاين.`,
          `${shop}, a men's barber shop in Bani Amer, Zagazig, Sharqia, Egypt. You book online at tito-customer.pages.dev.`,
        )}
      </P>

      <H>{L('بنجمع إيه', 'What we collect')}</H>
      <UL items={[
        L('اسمك ورقم موبايلك، اللي بتكتبهم وقت الحجز أو لما تكمّل بيانات حسابك.', 'Your name and mobile number, which you type when you book or when you complete your profile.'),
        L('لو عملت حساب: إيميلك والباسورد. الباسورد بيتحفظ مشفّر عند خدمة تسجيل الدخول، وإحنا مش بنشوفه.', 'If you create an account: your email and password. The password is stored hashed by the sign-in service; we never see it.'),
        L('تفاصيل الحجز: الخدمة، الحلاق، اليوم والساعة، السعر، الإضافات، وأي ملاحظات بتكتبها.', 'The booking itself: service, barber, day and time, price, add-ons, and any notes you write.'),
        L('طريقة الدفع اللي اخترتها، وصورة التحويل لو بعتّها.', 'The payment method you choose, and the transfer screenshot if you send one.'),
        L('لو وافقت على الإشعارات: معرّف الجهاز اللي بيتبعت عليه التذكير.', 'If you allow notifications: the device identifier the reminder is sent to.'),
        L('على جهازك بنحفظ الوضع (نهاري/ليلي) وجلسة الدخول، عشان تفضل داخل ومش تسجّل كل مرة.', 'On your own device we keep your theme choice and your sign-in session, so you stay signed in.'),
      ]} />

      <H>{L('بنستخدمها ليه', 'Why we use it')}</H>
      <UL items={[
        L('نعمل الحجز ونديره: يظهر في «حجوزاتي»، وتقدر تأكد حضورك أو تلغيه أو تطلب تغيير الموعد.', 'To make and manage the booking: it shows in My bookings, and you can confirm attendance, cancel or ask to move it.'),
        L('نبعتلك تذكير قبل الموعد بإشعار على الموبايل لو فعّلت الإشعارات، والمحل ممكن يكلّمك على واتساب بخصوص حجزك.', 'To send you a reminder before the appointment as a notification, if you turned notifications on. The shop may also message you on WhatsApp about your booking.'),
        L('لو عملت حساب: نبعتلك رسالة تأكيد الإيميل، ولينك تغيير الباسورد لو نسيته.', 'If you have an account: to send the email that confirms your address, and the reset link if you forget your password.'),
      ]} />

      <H>{L('بيتحفظ فين', 'Where it is kept')}</H>
      <UL items={[
        L('بيانات الموقع بتتحفظ في قاعدة بيانات الموقع (مستضافة عند Supabase)، والصفحات مستضافة على Cloudflare، ورسايل الحساب بتتبعت عن طريق Brevo.', 'The site data is stored in the site database (hosted by Supabase), the pages are hosted on Cloudflare, and account emails are sent through Brevo.'),
        L('لو سجّلت دخول بحساب جوجل، جوجل بتشاركنا اسمك وإيميلك.', 'If you sign in with a Google account, Google shares your name and email with us.'),
        L('مش بنبيع بياناتك، ومش بنشاركها مع حد للإعلانات.', 'We do not sell your data, and we do not share it with anyone for advertising.'),
      ]} />

      <H>{L('حذف بياناتك', 'Deleting your data')}</H>
      <P>
        {L('تقدر تطلب حذف حسابك وبياناتك في أي وقت، من غير أسباب.', 'You can ask us to delete your account and your data at any time, no reason needed.')}
      </P>
      {waUrl ? (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-btn border border-gold/60 bg-gold px-4 text-sm font-bold text-espresso shadow-warm"
        >
          <MessageCircle className="size-4" aria-hidden />
          {L(`اطلب الحذف على واتساب ${wa}`, `Ask for deletion on WhatsApp ${wa}`)}
        </a>
      ) : null}
      <P>
        {L(
          'ابعتلنا من نفس الرقم اللي بتحجز بيه، وقول لنا تحذف حسابك، وبنحذف الحساب وبيانات البروفايل والإشعارات.',
          'Message us from the same number you book with, tell us to delete your account, and we delete the account, the profile data and the notifications.',
        )}
      </P>

      <p className="mt-8 border-t border-default pt-4 text-xs text-ink-70">
        {L(`آخر تحديث: ${date}`, `Last updated: ${date}`)}
      </p>
    </PageShell>
  );
}
