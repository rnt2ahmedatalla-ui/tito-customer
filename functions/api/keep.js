/**
 * نسخة احتياطية من جلسة العميل في كوكي بيكتبه السيرفر (HttpOnly).
 * Safari بيمسح localStorage وأي كوكي مكتوب بالجافاسكربت بعد ٧ أيام من غير زيارة،
 * لكن الكوكي اللي جاي من السيرفر بيفضل. من غيره عميل الآيفون بيلاقي نفسه خارج كل أسبوعين.
 * الهيدر x-tito إجباري: صفحة من موقع تاني ماتقدرش تبعته.
 */
const NAME = 'tito_keep';
const ATTRS = 'Path=/api/keep; HttpOnly; Secure; SameSite=Strict';
const json = (body, status = 200, cookie) => {
  const headers = { 'content-type': 'application/json', 'cache-control': 'no-store' };
  if (cookie) headers['set-cookie'] = cookie;
  return new Response(JSON.stringify(body), { status, headers });
};

export async function onRequest({ request }) {
  if (request.headers.get('x-tito') !== '1') return json({ error: 'forbidden' }, 403);
  if (request.method === 'GET') {
    const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)tito_keep=([^;]*)/);
    return json({ rt: m && m[1] ? decodeURIComponent(m[1]) : null });
  }
  if (request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const rt = body && typeof body.rt === 'string' ? body.rt : '';
    if (!/^[\w.-]{6,512}$/.test(rt)) return json({ error: 'invalid' }, 400);
    return json({ ok: true }, 200, `${NAME}=${encodeURIComponent(rt)}; Max-Age=34560000; ${ATTRS}`);
  }
  if (request.method === 'DELETE') return json({ ok: true }, 200, `${NAME}=; Max-Age=0; ${ATTRS}`);
  return json({ error: 'method' }, 405);
}
