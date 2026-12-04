// 애드픽 쇼핑메이트 핫딜 공개 피드를 서버에서 받아 1시간 캐시해 돌려줍니다.
// 애드픽 안내: 방문자마다 호출하지 말고 서버에서 모아 재사용, 1분에 1회 이하. → Cloudflare 캐시에 저장해 1시간에 최대 1번만 원본을 부릅니다.
// 원본 실패·빈 응답이면 마지막 정상 자료(최대 3일)를 돌려줍니다. 키가 필요 없는 공개 피드라 비밀값은 쓰지 않습니다.
const FEED = 'https://adpick.co.kr/apis/sdk_shopping_hotdeal.php?affid=d41325&viewlist=30';
const KEY = 'https://brandaihub.com/__cache/hotdeals-v1';
const FRESH_MS = 60 * 60 * 1000;
const okUrl = u => typeof u === 'string' && /^https?:\/\//.test(u);
const num = v => { const n = Number(String(v ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) ? n : 0; };

function pick(raw) {
  const themes = Array.isArray(raw) ? raw : (raw && typeof raw === 'object' ? [raw] : []);
  const out = [];
  for (const t of themes) for (const p of (t && Array.isArray(t.list) ? t.list : [])) {
    if (!okUrl(p.buyurl)) continue;
    out.push({ name: String(p.product_name || '').slice(0, 120), photo: okUrl(p.photo) ? p.photo : '', mall: String(p.mall_name || p.mall || '').slice(0, 40),
      sale: num(p.price_sale), org: num(p.price_org), buyurl: p.buyurl });
  }
  return out.filter(p => p.name).slice(0, 30);
}

export async function onRequestGet() {
  const cache = caches.default;
  const hit = await cache.match(KEY);
  const age = hit ? Date.now() - Number(hit.headers.get('x-fetched') || 0) : Infinity;
  const send = (body, fetched) => new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=600', 'x-fetched': String(fetched) } });
  if (hit && age < FRESH_MS) return send(await hit.text(), hit.headers.get('x-fetched'));
  try {
    const r = await fetch(FEED, { headers: { 'user-agent': 'brandaihub-hotdeal-cache/1.0' }, cf: { cacheTtl: 0 } });
    if (r.ok) {
      const items = pick(await r.json());
      if (items.length) {
        const body = JSON.stringify({ items, fetched: new Date().toISOString() }), now = Date.now();
        await cache.put(KEY, new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=259200', 'x-fetched': String(now) } }));
        return send(body, now);
      }
    }
  } catch (e) { /* 아래에서 마지막 자료로 복구 */ }
  if (hit) return send(await hit.text(), hit.headers.get('x-fetched'));
  return new Response(JSON.stringify({ items: [] }), { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
