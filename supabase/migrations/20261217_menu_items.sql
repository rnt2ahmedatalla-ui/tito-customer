-- قائمة الرئيسية: أصناف العجلة اللي بتفتح من الزرار العايم.
-- إضافي بالكامل: مفيش أي جدول أو عمود قديم بيتغيّر.

create table if not exists public.menu_items (
  id          uuid primary key default gen_random_uuid(),
  label       text        not null,
  icon        text        not null default 'link',
  url         text        not null,
  action      text        not null default 'open'
              check (action in ('open', 'internal', 'copy')),
  sort_order  integer     not null default 0,
  enabled     boolean     not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists menu_items_order_idx on public.menu_items (sort_order) where enabled;

create or replace function public.touch_menu_items() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists menu_items_touch on public.menu_items;
create trigger menu_items_touch before update on public.menu_items
  for each row execute function public.touch_menu_items();

-- القراءة للكل (الصفحة بتقراها بمفتاح anon)، والكتابة مش مفتوحة للـanon.
alter table public.menu_items enable row level security;

drop policy if exists "menu_items readable" on public.menu_items;
create policy "menu_items readable" on public.menu_items
  for select using (true);

-- ملاحظة مهمة للتنفيذ:
-- مفيش سياسة كتابة هنا، يعني الكتابة بتتم بمفتاح service_role بس (زي أي جدول إعدادات حسّاس).
-- لو الأدمن بيكتب بمفتاح anon بعد تسجيل دخول، شيل الكومنت عن السياسة دي (وعدّلها لتناسب
-- طريقة تعريف الأدمن عندك، مثلًا جدول profiles فيه is_admin):
--
-- create policy "menu_items admin write" on public.menu_items
--   for all to authenticated
--   using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))
--   with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- بذرة البداية: نفس الـ٩ أصناف اللي على الرئيسية دلوقتي، بلينكاتها الحقيقية من settings.
-- (لو الجدول فيه صفوف، مش هيتنفذ حاجة — تقدر تشغّله أكتر من مرة بأمان.)
with s as (select * from public.settings limit 1),
seed(label, icon, url, action, sort_order) as (
  select 'احجز', 'calendar', '/book', 'internal', 1
  union all
  select 'واتساب', 'whatsapp',
         'https://wa.me/20' || substr(regexp_replace(coalesce(s.shop_whatsapp, ''), '\D', '', 'g'), 2),
         'open', 2 from s
  union all
  select 'قيّمنا', 'star', s.greview_url, 'open', 3 from s
  union all
  select 'فيسبوك', 'facebook', s.social_facebook, 'open', 4 from s
  union all
  select 'انستجرام', 'instagram', s.social_instagram, 'open', 5 from s
  union all
  select 'تيك توك', 'tiktok', s.social_tiktok, 'open', 6 from s
  union all
  select 'يوتيوب', 'youtube', s.social_youtube, 'open', 7 from s
  union all
  select 'إنستاباي', 'instapay',
         coalesce(
           substring(s.instapay_number from 'https?://[^\s"'']+'),
           regexp_replace(coalesce(s.instapay_number, ''), '\D', '', 'g')
         ),
         case when s.instapay_number ~ 'https?://' then 'open' else 'copy' end, 8 from s
  union all
  select 'كاش', 'cash',
         regexp_replace(coalesce(s.vodafone_cash_number, ''), '\D', '', 'g'),
         'copy', 9 from s
)
insert into public.menu_items (label, icon, url, action, sort_order)
select label, icon, url, action, sort_order
from seed
where coalesce(url, '') <> ''
  and not exists (select 1 from public.menu_items);
