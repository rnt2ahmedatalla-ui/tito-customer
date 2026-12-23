import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { assetUrl } from '@/lib/urls';
import { MenuIcon } from '@/features/menu/menuIcons';
import { useMenuItems, type MenuItem } from '@/features/menu/useMenuItems';

/**
 * صفحة الـQR: شاشة واحدة، مفيش سكرول.
 * كل اللينكات بتيجي من جدول menu_items وقت العرض (sort_order + enabled)،
 * مفيش أي لينك مكتوب في الكود. لو الجدول مش موجود بترجع البذرة من useMenuItems.
 *
 * الأقسام أربعة: BOOK / SOCIAL / PAY / REVIEW، وكل صنف بيتحط في قسمه حسب اسمه،
 * وأي صنف جديد مش معروف بيتحط في BOOK لو داخلي، وإلا في SOCIAL.
 */

type SectionKey = 'BOOK' | 'SOCIAL' | 'PAY' | 'REVIEW';

const SOCIAL_LABELS = ['واتساب', 'فيسبوك', 'انستجرام', 'تيك توك', 'يوتيوب'];
const PAY_LABELS = ['إنستاباي', 'انستاباي', 'انستاباى', 'كاش', 'فودافون كاش'];
const REVIEW_LABELS = ['قيّمنا', 'قيمنا', 'تقييم'];

/** أسماء البذرة بالإنجليزي (لو الجدول ماجاش) */
const SEED_EN: Record<string, string> = { احجز: 'Book', واتساب: 'WhatsApp', 'قيّمنا': 'Rate us', فيسبوك: 'Facebook', انستجرام: 'Instagram', 'تيك توك': 'TikTok', يوتيوب: 'YouTube', إنستاباي: 'InstaPay', كاش: 'Cash', لوكيشن: 'Location' };

function sectionOf(item: MenuItem): SectionKey {
  if (SOCIAL_LABELS.includes(item.label)) return 'SOCIAL';
  if (PAY_LABELS.includes(item.label)) return 'PAY';
  if (REVIEW_LABELS.includes(item.label)) return 'REVIEW';
  if (item.action === 'internal' || item.label === 'لوكيشن') return 'BOOK';
  return 'SOCIAL';
}

const KICKERS: Array<[SectionKey, string]> = [
  ['BOOK', 'BOOK'],
  ['SOCIAL', 'SOCIAL'],
  ['PAY', 'PAY'],
  ['REVIEW', 'REVIEW'],
];

async function copyValue(value: string, ar: boolean) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      toast.success(ar ? 'تم نسخ الرقم' : 'Number copied');
      return;
    }
  } catch {
    /* بنكمل على الطريقة القديمة */
  }
  // طريقة احتياطية للمتصفحات اللي بترفض الـclipboard API — الرقم مش بيظهر على الشاشة في أي حالة
  try {
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    if (ok) {
      toast.success(ar ? 'تم نسخ الرقم' : 'Number copied');
      return;
    }
  } catch {
    /* ignore */
  }
  toast.error(ar ? 'النسخ مش متاح على المتصفح ده' : 'Copying is not available in this browser');
}

/** نفس أشكال الأيقونات اللي في التصميم المعتمد — وأي مفتاح جديد بيرجع لأيقونات لوحة التحكم */
const PATHS: Record<string, string> = {
  calendar:
    'M8 2.5v4M16 2.5v4M3.5 9.5h17M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v12A2.5 2.5 0 0 1 18 21.5H6A2.5 2.5 0 0 1 3.5 19V7A2.5 2.5 0 0 1 6 4.5zM8.2 13.2l1.6 1.6 3-3.2',
  location: 'M12 21.2s7.2-6 7.2-11.4A7.2 7.2 0 1 0 4.8 9.8c0 5.4 7.2 11.4 7.2 11.4zM14.7 9.6a2.7 2.7 0 1 1-5.4 0 2.7 2.7 0 0 1 5.4 0z',
  whatsapp:
    'M20.5 11.8a8.5 8.5 0 0 1-12.7 7.5L3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 20.5 11.8zM8.8 8.6c.3-.1.7 0 .9.4l.6 1.2c.1.3 0 .6-.2.8l-.5.5c.5 1.1 1.4 2 2.5 2.5l.5-.5c.2-.2.5-.3.8-.2l1.2.6c.4.2.5.6.4.9-.3.9-1.2 1.5-2.2 1.4-2.8-.3-5-2.5-5.3-5.3-.1-1 .5-1.9 1.3-2.3z',
  facebook: 'M15.2 3.2h-2.4A4.6 4.6 0 0 0 8.2 7.8V10H5.4v3.8h2.8v7.4h3.9v-7.4h2.8l.8-3.8h-3.6V7.9c0-.6.4-1 1-1h2.1z',
  instagram: 'M8.4 3.2h7.2a5.2 5.2 0 0 1 5.2 5.2v7.2a5.2 5.2 0 0 1-5.2 5.2H8.4a5.2 5.2 0 0 1-5.2-5.2V8.4a5.2 5.2 0 0 1 5.2-5.2zM16.1 12a4.1 4.1 0 1 1-8.2 0 4.1 4.1 0 0 1 8.2 0zM17.2 5.65h.01',
  tiktok: 'M14.6 3.2v9.9a3.7 3.7 0 1 1-3.7-3.7M14.6 3.2c.6 2.4 2.4 4 4.9 4.3',
  youtube: 'M7 5.4h10a4.2 4.2 0 0 1 4.2 4.2v4.8a4.2 4.2 0 0 1-4.2 4.2H7a4.2 4.2 0 0 1-4.2-4.2V9.6A4.2 4.2 0 0 1 7 5.4zM10.4 9.4l5.2 2.6-5.2 2.6z',
  wallet:
    'M3.5 8.2A2.7 2.7 0 0 1 6.2 5.5h11.6a2.7 2.7 0 0 1 2.7 2.7v8.6a2.7 2.7 0 0 1-2.7 2.7H6.2a2.7 2.7 0 0 1-2.7-2.7zM20.5 11h-4.2a2 2 0 0 0 0 4h4.2',
  cash: 'M5.2 6.4h13.6a2.6 2.6 0 0 1 2.6 2.6v6a2.6 2.6 0 0 1-2.6 2.6H5.2a2.6 2.6 0 0 1-2.6-2.6v-6a2.6 2.6 0 0 1 2.6-2.6zM14.6 12a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0zM6 12h.01M18 12h.01',
  star: 'M12 3.4l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6L3.3 9.8l6-.9z',
};

const ALIAS: Record<string, string> = { instapay: 'wallet', vcash: 'cash' };

function Icon({ name }: { name: string }) {
  const key = ALIAS[name] ?? name;
  const path = PATHS[key];
  if (!path) {
    return (
      <span className="qrp-ico">
        <MenuIcon name={name} className="h-full w-full" />
      </span>
    );
  }
  return (
    <svg className="qrp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={path} />
    </svg>
  );
}

export default function QrPage() {
  const { items } = useMenuItems();
  const { i18n } = useTranslation();
  const ar = !i18n.language?.startsWith('en');
  const nameOf = (i: MenuItem) => (!ar && (i.label_en?.trim() || SEED_EN[i.label])) || i.label;
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);

  // دوسة على اللوجو: الصفحة بتخف شفافيتها 160ms وبعدين نروح الرئيسية — انتقال ناعم من غير تحميل
  const goHome = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => navigate('/'), 160);
  };

  const sections = useMemo(() => {
    const map: Record<SectionKey, MenuItem[]> = { BOOK: [], SOCIAL: [], PAY: [], REVIEW: [] };
    for (const item of items) {
      if (!item.url) continue;
      map[sectionOf(item)].push(item);
    }
    return map;
  }, [items]);

  const order: MenuItem[] = useMemo(
    () => KICKERS.flatMap(([key]) => sections[key]),
    [sections],
  );

  const delayOf = (item: MenuItem) => 130 + Math.max(0, order.findIndex((i) => i.id === item.id)) * 55;

  const tap = (item: MenuItem, cls: string, children: React.ReactNode) => {
    if (item.action === 'internal') {
      return (
        <Link key={item.id} to={item.url} className={cls} style={{ animationDelay: `${delayOf(item)}ms` }} aria-label={nameOf(item)}>
          {children}
        </Link>
      );
    }
    if (item.action === 'copy') {
      return (
        <button
          key={item.id}
          type="button"
          className={cls}
          style={{ animationDelay: `${delayOf(item)}ms` }}
          aria-label={nameOf(item)}
          onClick={() => void copyValue(item.url, ar)}
        >
          {children}
        </button>
      );
    }
    return (
      <a
        key={item.id}
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className={cls}
        style={{ animationDelay: `${delayOf(item)}ms` }}
        aria-label={nameOf(item)}
      >
        {children}
      </a>
    );
  };

  const kicker = (key: SectionKey) => (
    <div className="qrp-kick" key={`k-${key}`} style={{ animationDelay: `${delayOf(sections[key][0]) - 45}ms` }}>
      <b>{key}</b>
      <i />
    </div>
  );

  return (
    <div className={`qrp${leaving ? ' qrp-leaving' : ''}`}>
      <style>{CSS}</style>

      <header className="qrp-head">
        <Link to="/" className="qrp-home" aria-label={ar ? 'الصفحة الرئيسية' : 'Home'} onClick={goHome}>
          <span className="qrp-lockwrap">
            <span className="qrp-halo" aria-hidden />
            <img className="qrp-logo qrp-logo-l" src={assetUrl('/brand/tito-logo-horizontal-transparent-1200.png')} alt="tito" />
            <img className="qrp-logo qrp-logo-d" src={assetUrl('/brand/tito-logo-horizontal-gold-on-dark-1200.png')} alt="tito" />
          </span>
        </Link>
      </header>

      {/* العلامة المائية: في الفراغ بين الهيدر وأول قسم، على الشمال، باهتة جدًا */}
      <div className="qrp-wm" aria-hidden>
        <img className="qrp-wm-l" src={assetUrl('/brand/tito-icon-512.png')} alt="" />
        <img className="qrp-wm-d" src={assetUrl('/brand/tito-icon-gold-on-dark-512.png')} alt="" />
      </div>

      <main className="qrp-body">
        {KICKERS.map(([key]) => {
          const list = sections[key];
          if (list.length === 0) return null;

          if (key === 'BOOK') {
            return (
              <section key={key} className="qrp-sec">
                {kicker(key)}
                <div className="qrp-book">
                  {list.map((item, i) =>
                    tap(
                      item,
                      `qrp-card qrp-tap${i === 0 && item.action === 'internal' ? ' qrp-prime' : ''}`,
                      <>
                        <Icon name={item.icon} />
                        <span className="qrp-lab">{nameOf(item)}</span>
                      </>,
                    ),
                  )}
                </div>
              </section>
            );
          }

          if (key === 'SOCIAL') {
            return (
              <section key={key} className="qrp-sec">
                {kicker(key)}
                <div className="qrp-social">
                  {list.map((item) =>
                    tap(
                      item,
                      'qrp-soc qrp-tap',
                      <>
                        <span className="qrp-circ">
                          <Icon name={item.icon} />
                        </span>
                        <span className="qrp-lab">{nameOf(item)}</span>
                      </>,
                    ),
                  )}
                </div>
              </section>
            );
          }

          if (key === 'PAY') {
            return (
              <section key={key} className="qrp-sec">
                {kicker(key)}
                <div className="qrp-pay">
                  {list.map((item) =>
                    tap(
                      item,
                      'qrp-card qrp-paycard qrp-tap',
                      <>
                        <Icon name={item.icon} />
                        <span className="qrp-lab">{nameOf(item)}</span>
                      </>,
                    ),
                  )}
                </div>
              </section>
            );
          }

          return (
            <section key={key} className="qrp-sec">
              {kicker(key)}
              <div className="qrp-wide-wrap">
                {list.map((item) =>
                  tap(
                    item,
                    'qrp-card qrp-wide qrp-tap',
                    <>
                      <Icon name={item.icon} />
                      <span className="qrp-lab qrp-grow">{nameOf(item)}</span>
                      <svg className="qrp-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M14 6l-6 6 6 6" />
                      </svg>
                    </>,
                  ),
                )}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}

const CSS = `
.qrp{
  --qr-bg:#FAF6F0; --qr-fg:#341A0E; --qr-gold:#CC9542; --qr-kick:#B07E22;
  --qr-card:#FFFFFF; --qr-line:rgba(204,149,66,.26); --qr-line-strong:rgba(204,149,66,.55);
  --qr-shadow:0 6px 16px rgba(52,26,14,.05); --qr-shadow-prime:0 10px 22px rgba(204,149,66,.30);
  --qr-prime-a:#DCA85E; --qr-prime-b:#CC9542; --qr-wm:.035; --qr-ink-on-prime:#2B160C;
  position:relative; height:100svh; min-height:100svh; overflow:hidden;
  background:var(--qr-bg); color:var(--qr-fg);
  display:flex; flex-direction:column;
  font-family:Cairo,"IBM Plex Sans Arabic",system-ui,sans-serif;
  -webkit-tap-highlight-color:transparent;
}
html.dark .qrp{
  --qr-bg:#120B08; --qr-fg:#F3E7D6; --qr-gold:#D8A456; --qr-kick:#D8A456;
  --qr-card:#22130A; --qr-line:rgba(216,164,86,.20); --qr-line-strong:rgba(216,164,86,.45);
  --qr-shadow:none; --qr-shadow-prime:none;
  --qr-prime-a:#D8A456; --qr-prime-b:#BE8C3C; --qr-wm:.045;
}
.qrp *{box-sizing:border-box;margin:0;padding:0}
.qrp button{font:inherit;color:inherit;border:0;cursor:pointer;text-align:center;-webkit-appearance:none;appearance:none}

.qrp-wm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:var(--qr-wm);
  pointer-events:none;z-index:0}
.qrp-wm .qrp-wm-l{display:block}
.qrp-wm .qrp-wm-d{display:none}
html.dark .qrp-wm .qrp-wm-l{display:none}
html.dark .qrp-wm .qrp-wm-d{display:block}
.qrp-wm img{width:clamp(210px,74vw,296px);height:auto}

.qrp-head{position:relative;z-index:2;flex:0 0 auto;padding:clamp(22px,3.1svh,27px) 0 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}
.qrp-home{display:block;line-height:0;border-radius:10px;outline-offset:4px}
.qrp-home:active .qrp-logo{opacity:.72}
.qrp-lockwrap{position:relative;display:block;--qrp-lh:clamp(56px,8.4svh,74px)}
.qrp-logo{height:clamp(56px,8.4svh,74px);width:auto;display:block;transition:opacity .18s ease}
/* الهالة: دايرتها مطابقة للعلامة جوه اللوجو (مقاس 40px) */
.qrp-halo{position:absolute;left:calc(var(--qrp-lh) * 0.3674);top:0;width:calc(var(--qrp-lh) * 0.6823);height:calc(var(--qrp-lh) * 0.6823);border-radius:50%;
  border:2px solid var(--qr-gold);opacity:0;transform:scale(1);pointer-events:none;
  animation:qrp-halo 11.2s linear infinite}
.qrp-leaving{opacity:0;transition:opacity .16s ease-out}
.qrp-head .qrp-logo-l{display:block}
.qrp-head .qrp-logo-d{display:none}
html.dark .qrp-head .qrp-logo-l{display:none}
html.dark .qrp-head .qrp-logo-d{display:block}

.qrp-body{position:relative;z-index:2;flex:1;min-height:0;display:flex;flex-direction:column;
  justify-content:flex-start;gap:clamp(12px,2.4svh,20px);padding:clamp(26px,6.3svh,56px) 18px clamp(16px,2.6svh,24px)}

.qrp-sec{display:flex;flex-direction:column;min-height:0}
.qrp-kick{display:flex;align-items:center;gap:9px;margin-bottom:clamp(16px,3.2svh,27px);opacity:0;animation:qrp-in .55s cubic-bezier(.22,1,.36,1) forwards}
.qrp-kick b{font-size:9.5px;font-weight:700;letter-spacing:.34em;text-transform:uppercase;color:var(--qr-kick)}
.qrp-kick i{flex:1;height:1px;background:linear-gradient(90deg,var(--qr-line-strong),transparent)}

.qrp-book{display:grid;grid-template-columns:1.25fr 1fr;gap:10px}
.qrp-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;
  padding:12px 8px;min-height:clamp(80px,11.4svh,96px);border-radius:18px;gap:10px;
  background:var(--qr-card);border:1px solid var(--qr-line);box-shadow:var(--qr-shadow)}
.qrp-prime{background:linear-gradient(180deg,var(--qr-prime-a),var(--qr-prime-b));border-color:var(--qr-line-strong);box-shadow:var(--qr-shadow-prime);color:var(--qr-ink-on-prime)}
.qrp-ico{display:block;width:28px;height:28px;color:var(--qr-gold)}
.qrp-book .qrp-ico{width:28px;height:28px}
.qrp-prime .qrp-ico{color:var(--qr-ink-on-prime)}
.qrp-lab{font-size:13px;font-weight:700;line-height:1}
.qrp-book .qrp-lab{font-size:13px}

.qrp-social{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}
.qrp-soc{display:flex;flex-direction:column;align-items:center;gap:6px}
.qrp-circ{width:clamp(48px,15.4vw,60px);height:clamp(48px,15.4vw,60px);border-radius:50%;
  display:grid;place-items:center;background:var(--qr-card);border:1px solid var(--qr-line);box-shadow:var(--qr-shadow)}
.qrp-circ .qrp-ico{width:24px;height:24px}
.qrp-soc .qrp-lab{font-size:10px}

.qrp-pay{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.qrp-paycard{padding:12px 8px}

.qrp-wide-wrap{display:flex;flex-direction:column;gap:10px}
.qrp-wide{flex-direction:row;align-items:center;gap:11px;padding:0 16px}
.qrp-wide .qrp-ico{width:28px;height:28px}
.qrp-wide .qrp-lab{font-size:13px}
.qrp-grow{flex:1;text-align:right}
.qrp-chev{width:16px;height:16px;opacity:.5;flex:0 0 auto}
[dir=ltr] .qrp-chev{transform:scaleX(-1)}

.qrp-tap{opacity:0;animation:qrp-in .55s cubic-bezier(.22,1,.36,1) forwards;transition:transform .18s ease,box-shadow .18s ease}
.qrp-tap:active{transform:scale(.97)}
@media (hover:hover){.qrp-tap:hover{transform:translateY(-1px)}}

/* هالة حوالين العلامة: 3 نبضات (كل واحدة 2.4 ثانية) ثم راحة 4 ثواني — نفس فكرة fab-pulse */
@keyframes qrp-halo{
  0%{transform:scale(1);opacity:.55}
  21.42%{transform:scale(1.45);opacity:0}
  21.43%{transform:scale(1);opacity:.55}
  42.85%{transform:scale(1.45);opacity:0}
  42.86%{transform:scale(1);opacity:.55}
  64.28%{transform:scale(1.45);opacity:0}
  64.29%{transform:scale(1);opacity:0}
  100%{transform:scale(1);opacity:0}
}
@keyframes qrp-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}

@media (prefers-reduced-motion: reduce){
  .qrp *{animation:none!important;transition:none!important}
  .qrp-tap,.qrp-kick{opacity:1!important;transform:none!important}
  .qrp-halo{animation:none!important;opacity:0!important}
  .qrp-leaving{opacity:0!important}
}
`;
