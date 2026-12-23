/* ===== تحويل اللينك القديم (Vercel) لكلاود فلير =====
   - المثبّت (standalone) مابنلمسوش خالص: التطبيق اللي في إيد العميل بيفضل زي ما هو.
   - اللينك اللي فيه كود دخول/استرجاع مابنلمسوش: نسيب التطبيق يكمّل الدخول.
   - أوفلاين مابنلمسوش: الكاش على فيرسل بيشغّل التطبيق، والتحويل هيوريه صفحة نت مقطوع.
   - صفحات pages.dev نفسها مفيهاش تحويل، فمفيش loop. وفيه علامة في sessionStorage كمان
     تمنع أي تحويل تاني لنفس التاب لو رجع للينك القديم.
   - بنحافظ على المسار والباراميترز والـhash عشان ما يضيعش حجز في نصه. */
(function () {
  var OLD_HOST = 'tito-customer.vercel.app';
  var NEW_ORIGIN = 'https://tito-customer.pages.dev';
  var MARK = 'tito.host.redirect';
  function standalone() {
    try {
      var mq = window.matchMedia;
      if (mq && mq('(display-mode: standalone)').matches) return true;
      if (mq && mq('(display-mode: fullscreen)').matches) return true;
      if (navigator.standalone === true) return true;
    } catch (e) { /* ignore */ }
    return false;
  }
  function hasAuth(href) {
    return /[?&#](code|access_token|refresh_token|token_hash|error|error_description)=/.test(href) ||
      /[?&#]type=(recovery|signup|magiclink|invite|email_change)/.test(href);
  }
  try {
    if (location.hostname !== OLD_HOST) return;
    if (standalone()) return;
    if (navigator.onLine === false) return;
    if (hasAuth(location.href)) return;
    try { if (sessionStorage.getItem(MARK) === '1') return; } catch (e) { /* ignore */ }
    // داخل بحسابه؟ التطبيق نفسه هو اللي يحوّله عشان ينقل دخوله معاه (src/lib/handoff.ts)
    try {
      for (var i = 0; i < localStorage.length; i++) {
        if (/^sb-.+-auth-token$/.test(localStorage.key(i) || '')) { sessionStorage.setItem(MARK, 'app'); return; }
      }
    } catch (e) { /* ignore */ }
    try { sessionStorage.setItem(MARK, '1'); } catch (e) { /* ignore */ }
    location.replace(NEW_ORIGIN + location.pathname + location.search + location.hash);
  } catch (e) { /* التحويل مايكسرش الصفحة لو حصل أي خطأ */ }
})();

(function () {
  var ROOT_ID = 'root';
  var RELOAD_KEY = 'tito-boot-reload';
  var cssErrored = false;
  var cssFixTried = false;
  function showFallback(msg, force) {
    if (window.__titoBooted && !force) return;
    if (document.getElementById('tito-boot-fallback')) return;
    document.body.style.background = '#FAF6F0';
    var box = document.createElement('div');
    box.id = 'tito-boot-fallback';
    box.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;background:#FAF6F0;z-index:99999;direction:rtl;text-align:center;padding:24px';
    var inner = document.createElement('div');
    var t = document.createElement('div');
    t.textContent = msg || 'الصفحة لسه بتفتح أو التحميل وقف';
    t.style.cssText = 'color:#341A0E;font-size:18px;font-weight:700;margin-bottom:8px';
    var sub = document.createElement('div');
    sub.textContent = 'لو النت ضعيف استنى ثانية، ولو مخلصش اضغط تحديث';
    sub.style.cssText = 'color:#7A5A44;font-size:14px;margin-bottom:16px';
    var btn = document.createElement('button');
    btn.textContent = 'تحديث الصفحة';
    btn.style.cssText = 'background:#341A0E;color:#FAF6F0;border:0;border-radius:12px;padding:12px 28px;font-size:16px;font-weight:700;cursor:pointer';
    btn.addEventListener('click', function () {
      try { sessionStorage.removeItem(RELOAD_KEY); } catch (e) {}
      location.reload();
    });
    inner.appendChild(t);
    inner.appendChild(sub);
    inner.appendChild(btn);
    // متصفح فيسبوك/إنستجرام/ماسنجر الداخلي: التحديث غالبًا مش هيحل، الحل كروم
    try {
      var ua = navigator.userAgent || '';
      if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A|Instagram|Messenger/i.test(ua)) {
        var ios = /iPhone|iPad|iPod/i.test(ua);
        sub.textContent = ios
          ? 'لو مفتحش: من النقط الثلاثة (⋯) فوق اختار «افتح في المتصفح»'
          : 'لو مفتحش، افتح الموقع في كروم (Google Chrome)';
        if (!ios) {
          var u = new URL(location.href);
          var a = document.createElement('a');
          a.textContent = 'افتح في كروم';
          a.href = 'intent://' + u.host + u.pathname + u.search + '#Intent;scheme=' + u.protocol.replace(':', '') + ';package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(location.href) + ';end';
          a.style.cssText = 'display:block;margin:12px auto 0;background:#E6C878;color:#1c0f08;border-radius:12px;padding:12px 28px;font-size:16px;font-weight:700;text-decoration:none;max-width:220px';
          inner.appendChild(a);
        }
      }
    } catch (e) { /* ignore */ }
    box.appendChild(inner);
    document.body.appendChild(box);
  }
  function reloadOnce(reason) {
    var n = 0;
    try { n = parseInt(sessionStorage.getItem(RELOAD_KEY) || '0', 10) || 0; } catch (e) {}
    if (n < 2) {
      try { sessionStorage.setItem(RELOAD_KEY, String(n + 1)); } catch (e) {}
      location.reload();
      return;
    }
    showFallback(reason === 'css' ? 'شكل الصفحة مش بيحمّل — اضغط تحديث' : 'الصفحة مش بتكمّل تحميل', reason === 'css');
  }
  function probeOk() {
    var probe = document.createElement('div');
    probe.className = 'tito-boot-probe';
    document.body.appendChild(probe);
    var ok = false;
    try { ok = window.getComputedStyle(probe).display === 'none'; } catch (e) {}
    if (probe.parentNode) probe.parentNode.removeChild(probe);
    return ok;
  }
  function cssLinks() {
    var out = [];
    var links = document.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      if ((links[i].href || '').indexOf('/assets/') !== -1) out.push(links[i]);
    }
    return out;
  }
  function cssBroken() {
    if (cssErrored) return true;
    var links = cssLinks();
    for (var i = 0; i < links.length; i++) {
      var sheet = links[i].sheet;
      if (!sheet) continue;
      try {
        if (!sheet.cssRules || sheet.cssRules.length === 0) return true;
      } catch (e) {
        return true;
      }
    }
    return !probeOk();
  }
  function refetchCss() {
    if (cssFixTried) { reloadOnce('css'); return; }
    cssFixTried = true;
    var links = cssLinks();
    if (!links.length) { reloadOnce('css'); return; }
    for (var i = 0; i < links.length; i++) {
      (function (link) {
        var nl = document.createElement('link');
        nl.rel = 'stylesheet';
        nl.href = link.href + (link.href.indexOf('?') >= 0 ? '&' : '?') + 'tcb=' + Date.now();
        nl.onload = function () {
          if (probeOk()) {
            if (link.parentNode) link.parentNode.removeChild(link);
          } else {
            reloadOnce('css');
          }
        };
        nl.onerror = function () { reloadOnce('css'); };
        if (link.parentNode) link.parentNode.insertBefore(nl, link.nextSibling);
      })(links[i]);
    }
  }
  window.__titoShowBootFallback = showFallback;
  window.__titoCssBroken = cssBroken;
  window.addEventListener('error', function (e) {
    var el = e && e.target;
    if (!el || !el.tagName) return;
    if (el.tagName === 'SCRIPT' && el.src && el.src.indexOf('/assets/') !== -1) {
      if (window.__titoBooted) { reloadOnce('js'); } else { showFallback('تحميل الموقع وقف في النص'); }
    } else if (el.tagName === 'LINK' && el.rel === 'stylesheet') {
      cssErrored = true;
      refetchCss();
    }
  }, true);
  setTimeout(function () {
    if (!window.__titoBooted) { showFallback(); return; }
    if (cssBroken()) refetchCss();
  }, 6000);
  setTimeout(function () {
    if (!window.__titoBooted) { showFallback(); return; }
    if (cssBroken()) { if (cssFixTried) reloadOnce('css'); else refetchCss(); }
  }, 15000);
})();
