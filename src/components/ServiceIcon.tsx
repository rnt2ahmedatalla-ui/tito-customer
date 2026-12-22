import {
  AirVent, Atom, Award, Baby, BadgeCheck, Bandage, Bath, Blend, Brush, Camera, Cherry, Citrus, Clover, Coffee, Crown, Diamond, Droplet, Droplets,
  Dumbbell, Eye, Fan, Feather, FlaskConical, Flame, Flower, Flower2, Gem, Gift, Glasses, Grape, Grip, HandHeart, Heart, Heater, Home, Hotel,
  Hourglass, Layers, Leaf, Lightbulb, Medal, Milk, Moon, Music, Orbit, Paintbrush, Palette, Percent, Pipette, Rainbow, Ribbon, Rows3, Shell,
  ShieldCheck, Shirt, ShowerHead, Smile, SmilePlus, Snowflake, Sparkles, Spline, SprayCan, Sprout, Star, Sun, Tag, Thermometer, Timer, WandSparkles,
  Waves, Wind, Zap, type LucideIcon,
} from 'lucide-react';

/** شعر — مقص واضح بخط تقيل */
function HairIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="5.8" cy="6.2" r="2.5" />
      <circle cx="5.8" cy="13.8" r="2.5" />
      <path d="M8 7.6 21 18.6" />
      <path d="M8 12.4 21 3.4" />
    </svg>
  );
}

/** موس الحلاقة — موس أمان بحدّة واضحة (مش موجود في المكتبة) */
function RazorIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M3.5 8.2h17a1 1 0 0 1 1 1v1.6a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1V9.2a1 1 0 0 1 1-1Z" />
      <path d="M12 11.8v6.6" />
      <path d="M9.6 18.4h4.8" />
      <path d="M6 13.6v1.6" />
      <path d="M18 13.6v1.6" />
    </svg>
  );
}

/** دقن — سوالف نازلة لحد دقن مليانة وشنب وفم: بتتقري دقن حتى وهي 14px (الشكل القديم كان بيبان مثلث ▾) */
function BeardIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M3 3h3.2v5.2c0 1.6 1.2 2.6 2.6 2.4C10 10.4 11 10 12 10s2 .4 3.2.6c1.4.2 2.6-.8 2.6-2.4V3H21v7c0 6.2-4 10.6-9 11.4C7 20.6 3 16.2 3 10V3Zm6.4 10.6c.8.9 1.7 1.3 2.6 1.3s1.8-.4 2.6-1.3c-.8-.4-1.7-.6-2.6-.6s-1.8.2-2.6.6Z"
      />
    </svg>
  );
}

/** شعر + دقن — المقص والدقن جنب بعض (مش رأس، ومش مقصين) */
function CutBeardIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <g transform="translate(0.1 3.4) scale(0.5)" fill="none" stroke="currentColor" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="5.8" cy="6.2" r="2.5" />
        <circle cx="5.8" cy="13.8" r="2.5" />
        <path d="M8 7.6 21 18.6" />
        <path d="M8 12.4 21 3.4" />
      </g>
      <g transform="translate(11.2 3) scale(0.53)">
        <path
          fill="currentColor"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M3 3h3.2v5.2c0 1.6 1.2 2.6 2.6 2.4C10 10.4 11 10 12 10s2 .4 3.2.6c1.4.2 2.6-.8 2.6-2.4V3H21v7c0 6.2-4 10.6-9 11.4C7 20.6 3 16.2 3 10V3Zm6.4 10.6c.8.9 1.7 1.3 2.6 1.3s1.8-.4 2.6-1.3c-.8-.4-1.7-.6-2.6-.6s-1.8.2-2.6.6Z"
        />
      </g>
    </svg>
  );
}

type IconC = LucideIcon | ((p: { className?: string }) => JSX.Element);
/** كل الأيقونات المتاحة للخدمات والإضافات — المفتاح بيتحفظ في services.icon */
export const SERVICE_ICONS: Array<[string, string, string, IconC]> = [
  ['cut', 'قص شعر', 'Haircut', HairIcon],
  ['beard', 'لحية / دقن', 'Beard', BeardIcon],
  ['cut_beard', 'شعر ودقن', 'Hair + beard', CutBeardIcon],
  ['shave', 'حلاقة بالموس', 'Shave', RazorIcon],
  ['kid', 'أطفال', 'Kids', Baby],
  ['combo', 'باقة متكاملة', 'Full package', Crown],
  ['groom', 'عريس', 'Groom', Gem],
  ['home', 'في البيت', 'At home', Home],
  ['hall', 'في القاعة', 'At the venue', Hotel],
  ['facial', 'بشرة / تنظيف', 'Facial', Sparkles],
  ['mask', 'ماسك / غسيل', 'Mask / wash', Droplets],
  ['blow', 'سشوار', 'Blow-dry', Wind],
  ['curly', 'كيرلي', 'Curly', Waves],
  ['straight', 'فرد / بروتين', 'Straightening', Brush],
  ['dye', 'صبغة', 'Colour', Palette],
  ['wax', 'شمع', 'Wax', Flame],
  ['thread', 'خيط', 'Threading', Spline],
  ['brow', 'حواجب', 'Eyebrows', Eye],
  ['care', 'عناية / مساج', 'Care / massage', HandHeart],
  // مكتبة أكبر للإضافات — كل إضافة أيقونة مختلفة (المفاتيح دي بتتحفظ، متغيّرش مفتاح موجود)
  ['protein', 'بروتين / كيراتين', 'Protein', FlaskConical], ['cream', 'حمام كريم', 'Hair cream', Milk],
  ['steam', 'بخار', 'Steam', Heater], ['wash', 'غسيل شعر', 'Hair wash', ShowerHead], ['bath', 'حمام', 'Bath', Bath],
  ['drop', 'زيت / سيروم', 'Oil / serum', Droplet], ['spray', 'سبراي', 'Spray', SprayCan], ['paint', 'رسم / تاتو', 'Design', Paintbrush],
  ['rows', 'تسريح', 'Styling lines', Rows3], ['comb', 'مشط', 'Comb', Grip], ['face', 'بشرة', 'Skin', Smile], ['facemask', 'ماسك وش', 'Face mask', SmilePlus],
  ['leaf', 'طبيعي', 'Natural', Leaf], ['flower', 'وردة', 'Flower', Flower], ['blossom', 'زهرة', 'Blossom', Flower2], ['sprout', 'إنبات', 'Growth', Sprout],
  ['sun', 'شمس', 'Sun', Sun], ['moon', 'قمر', 'Moon', Moon], ['snow', 'تبريد', 'Cooling', Snowflake], ['thermo', 'تدفئة', 'Warm', Thermometer],
  ['air', 'هوا', 'Air', AirVent], ['fan', 'مروحة', 'Fan', Fan], ['zap', 'سريع', 'Express', Zap], ['timer', 'وقت', 'Timer', Timer], ['hourglass', 'مدة', 'Duration', Hourglass],
  ['star', 'نجمة', 'Star', Star], ['heart', 'قلب', 'Heart', Heart], ['diamond', 'ماسة', 'Diamond', Diamond], ['award', 'جايزة', 'Award', Award], ['medal', 'ميدالية', 'Medal', Medal],
  ['badge', 'مضمون', 'Verified', BadgeCheck], ['shield', 'حماية', 'Protect', ShieldCheck], ['wand', 'لمسة سحرية', 'Magic touch', WandSparkles], ['feather', 'ريشة', 'Feather', Feather],
  ['gift', 'هدية', 'Gift', Gift], ['tag', 'عرض', 'Offer', Tag], ['percent', 'خصم', 'Discount', Percent], ['layers', 'طبقات', 'Layers', Layers], ['blend', 'دمج', 'Blend', Blend],
  ['orbit', 'دوران', 'Orbit', Orbit], ['atom', 'علمي', 'Science', Atom], ['pipette', 'قطارة', 'Dropper', Pipette], ['bandage', 'لصقة', 'Strip', Bandage],
  ['citrus', 'ليمون', 'Citrus', Citrus], ['cherry', 'كريز', 'Cherry', Cherry], ['grape', 'عنب', 'Grape', Grape], ['clover', 'برسيم', 'Clover', Clover], ['shell', 'صدفة', 'Shell', Shell],
  ['rainbow', 'ألوان', 'Rainbow', Rainbow], ['bulb', 'فكرة', 'Idea', Lightbulb], ['glasses', 'نضارة', 'Glasses', Glasses], ['shirt', 'قميص', 'Shirt', Shirt],
  ['ribbon', 'شريطة', 'Ribbon', Ribbon], ['camera', 'تصوير', 'Photo', Camera], ['music', 'مزيكا', 'Music', Music], ['coffee', 'قهوة', 'Coffee', Coffee], ['fitness', 'رياضة', 'Fitness', Dumbbell],
];

/** لو مفيش أيقونة متختارة: بنخمّن من اسم الخدمة */
export function guessServiceIcon(name: string): string {
  const n = name.toLowerCase();
  const has = (...ws: string[]) => ws.some((w) => n.includes(w));
  if (has('عريس', 'groom', 'wedding')) return 'groom';
  if (has('متكامل', 'تجربة', 'vip', 'full', 'experience', 'package', 'باقة')) return 'combo';
  if (has('طفل', 'أطفال', 'اطفال', 'kid', 'child', 'boy')) return 'kid';
  if (has('بيت', 'منزل', 'home')) return 'home';
  if (has('قاعة', 'hall', 'venue')) return 'hall';
  const hairish = has('شعر', 'hair');
  const beardish = has('لحية', 'لحيه', 'دقن', 'ذقن', 'beard');
  if (hairish && beardish) return 'cut_beard';
  if (beardish) return 'beard';
  if (has('موس', 'shave')) return 'shave';
  if (has('شمع', 'wax')) return 'wax';
  if (has('حواجب', 'brow')) return 'brow';
  if (has('خيط', 'thread')) return 'thread';
  if (has('صبغ', 'لون', 'dye', 'color', 'colour')) return 'dye';
  if (has('كيرل', 'curl', 'perm')) return 'curly';
  if (has('فرد', 'بروتين', 'كيراتين', 'straight', 'protein', 'keratin')) return 'straight';
  if (has('سشوار', 'استشوار', 'blow', 'dry')) return 'blow';
  if (has('ماسك', 'mask', 'غسيل', 'wash')) return 'mask';
  if (has('بشرة', 'تنظيف', 'skin', 'facial', 'clean')) return 'facial';
  if (has('مساج', 'massage', 'عناية', 'care')) return 'care';
  return 'cut';
}

export function ServiceIcon({ name, icon, className }: { name: string; icon?: string | null; className?: string }) {
  const key = icon && SERVICE_ICONS.some((x) => x[0] === icon) ? icon : guessServiceIcon(name);
  const C = (SERVICE_ICONS.find((x) => x[0] === key) ?? SERVICE_ICONS[0]!)[3];
  return <C className={className} aria-hidden />;
}
