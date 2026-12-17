const BASE = self.registration.scope;
const CACHE_NAME = 'tito-static-v13';
const STATIC_ASSETS = ['manifest.webmanifest', 'favicon.ico'].map(
  (p) => new URL(p, BASE).pathname,
);

/** قشرة التطبيق: الصفحة + ملفاتها — علشان /qr تفتح أوفلاين من أول مرة */
async function precacheShell() {
  const cache = await caches.open(CACHE_NAME);
  const shellUrl = new URL('index.html', BASE).href;
  const res = await fetch(shellUrl, { cache: 'reload' });
  if (!res.ok) return;
  const html = await res.clone().text();
  await cache.put(new URL(shellUrl).pathname, res);
  const refs = Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g)).map((m) => m[1]);
  const files = Array.from(new Set(refs)).filter(
    (u) => u.startsWith('/') && /\.(js|css|woff2?|png|ico|webmanifest)$/i.test(u),
  );
  await Promise.all(
    files.map(async (u) => {
      try {
        if (await cache.match(u, { ignoreVary: true })) return;
        const r = await fetch(u);
        if (r.ok) await cache.put(u, r);
      } catch {
        /* ملف واحد مشي حاله */
      }
    }),
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS).catch(() => undefined))
      .then(() => precacheShell().catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Never touch third-party or API requests — let browser fetch directly
  if (url.origin !== self.location.origin) return;

  // Never cache navigations / HTML — always hit network for fresh app shell,
  // except /qr: العميل بيوصله من كود على التابلوه، فلازم الصفحة تفتح حتى لو النت قطع.
  if (request.mode === 'navigate' || request.destination === 'document') {
    if (!/\/qr\/?$/.test(url.pathname)) {
      event.respondWith(fetch(request));
      return;
    }
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() =>
          caches.match(request, { ignoreVary: true }).then((cached) => cached || caches.match(new URL('index.html', BASE).pathname, { ignoreVary: true }).then((shell) => shell || Response.error())),
        ),
    );
    return;
  }

  // Never cache Supabase, auth, API, or RPC endpoints
  if (
    url.pathname.includes('supabase') ||
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/storage/') ||
    url.searchParams.has('code')
  ) {
    return;
  }

  // Network-first for JS/CSS and the install manifest so deploys (and the install name) replace old copies immediately
  if (request.destination === 'script' || request.destination === 'style' || url.pathname.endsWith('/manifest.webmanifest')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Pages بيرجع صفحة HTML (SPA fallback) لو الملف مش موجود: نعتبرها فشل مش ملف عشان متتخزنش وتبوظ الشكل
          if ((response.headers.get('content-type') || '').indexOf('text/html') !== -1) {
            return Response.error();
          }
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request, { ignoreVary: true }).then((cached) => cached || Response.error())),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request).then((response) => {
        if (
          response.ok &&
          (request.destination === 'image' || request.destination === 'font') &&
          (response.headers.get('content-type') || '').indexOf('text/html') === -1
        ) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      }).catch(() => cached || Response.error()); // من غير نت: منرميش خطأ في الكونسول لكل صورة
      return cached ?? fetchPromise;
    }),
  );
});


// إشعارات التذكير
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = {}; }
  const title = data.title || 'tito';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      // على أندرويد اللوجو الصغير اللي على الشمال كفاية — من غير لوجو تاني كبير على اليمين
      icon: /Android/i.test(self.navigator.userAgent) ? undefined : new URL('tito-icon-192.png', BASE).pathname,
      badge: new URL('tito-badge-96.png', BASE).pathname,
      dir: data.dir || 'auto',
      lang: data.lang || undefined,
      tag: data.tag || undefined,
      renotify: false,
      timestamp: data.ts || Date.now(),
      actions: Array.isArray(data.actions) ? data.actions.slice(0, 2) : undefined,
      // طلب التقييم: يفضل ظاهر لحد ما العميل يتعامل معاه، واهتزاز مختلف
      requireInteraction: data.sticky === true,
      vibrate: data.kind === 'review' ? [200, 100, 200, 100, 400] : [120, 60, 120],
      data: { url: data.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  // روابط زي '/bookings' بتتفتح جوه مسار الموقع (base path) مش من أول الدومين
  const raw = (event.notification.data && event.notification.data.url) || '';
  const target = /^https?:\/\//i.test(raw) ? raw : new URL(String(raw).replace(/^\/+/, ''), BASE).href;
  const external = /^https?:\/\//i.test(raw) && new URL(raw).origin !== new URL(BASE).origin; // لينك برة الموقع (جوجل): نافذة جديدة، منسيبش الموقع
  // دوستين ورا بعض = فتحة واحدة بس
  const now = Date.now();
  if (self.__lastClick && now - self.__lastClick < 2500) return;
  self.__lastClick = now;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      if (external) return self.clients.openWindow(target);
      const mine = list.filter((c) => 'focus' in c && c.url.indexOf(new URL(BASE).origin) === 0);
      const c = mine.find((x) => x.focused) || mine.find((x) => x.visibilityState === 'visible') || mine[0];
      if (c) {
        // الموقع مفتوح: يروح للصفحة من جوه من غير تحميل تاني
        try { c.postMessage({ type: 'tito-nav', url: target }); } catch (e) { /* ignore */ }
        return c.focus();
      }
      return self.clients.openWindow(target);
    }),
  );
});
