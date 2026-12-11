// 애드픽 쇼핑메이트 핫딜 공개 피드를 서버에서 받아 1시간 캐시해 돌려줍니다.
// 애드픽 안내: 방문자마다 호출하지 말고 서버에서 모아 재사용, 1분에 1회 이하. → Cloudflare 캐시에 저장해 1시간에 최대 1번만 원본을 부릅니다.
// 원본 실패·빈 응답이면 마지막 정상 자료(최대 3일)를 돌려줍니다. 키가 필요 없는 공개 피드라 비밀값은 쓰지 않습니다.
// 핫딜 피드 + 추천상품 피드 두 가지를 합칩니다(둘 다 애드픽 공개 피드, 링크는 회원 코드 귀속 구매 추적 링크).
const FEEDS = ['https://adpick.co.kr/apis/sdk_shopping_hotdeal.php?affid=d41325&viewlist=30', 'https://adpick.co.kr/apis/sdk_shopping.php?affid=d41325&viewlist=30'];
const KEY = 'https://brandaihub.com/__cache/hotdeals-v4';
const FRESH_MS = 60 * 60 * 1000;
// 피드는 부를 때마다 약 30개씩 돌아가며 보여 줘서, 받은 상품을 12시간 동안 모아 둡니다(가격은 받은 시점 기준).
const KEEP_MS = 12 * 60 * 60 * 1000;
const okUrl = u => typeof u === 'string' && /^https?:\/\//.test(u);
const num = v => { const n = Number(String(v ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) ? n : 0; };

function pick(raw) {
  const themes = Array.isArray(raw) ? raw : (raw && typeof raw === 'object' ? [raw] : []);
  const out = [];
  for (const t of themes) for (const p of (t && Array.isArray(t.list) ? t.list : [])) {
    if (!okUrl(p.buyurl)) continue;
    // 크몽(투자·부업 강의 등 재능 상품)은 사이트 성격과 맞지 않아 뺍니다.
    if (/크몽|kmong|이유몰|eyoumall/i.test(String(p.mall_name || p.mall || '') + ' ' + String(p.url || p.buyurl || p.photo || ''))) continue;
    // 수수료가 0이거나 표시되지 않은 상품은 넣지 않습니다.
    if (!(num(p.commission) > 0)) continue;
    // 11번가는 가전·디지털·컴퓨터·렌탈·상품권이 수수료 제외라 뺍니다.
    if (/11번가/.test(String(p.mall_name || '')) && /가전|디지털|노트북|태블릿|모니터|컴퓨터|PC|TV|냉장고|세탁기|청소기|이어폰|헤드폰|스마트폰|갤럭시|아이폰|렌탈|상품권|기프트/i.test(String(p.product_name || ''))) continue;
    out.push({ name: String(p.product_name || '').slice(0, 120), photo: okUrl(p.photo) ? p.photo : '', mall: String(p.mall_name || p.mall || '').slice(0, 40),
      sale: num(p.price_sale), org: num(p.price_org), buyurl: p.buyurl });
  }
  return out.filter(p => p.name);
}

export async function onRequestGet() {
  const cache = caches.default;
  const hit = await cache.match(KEY);
  const age = hit ? Date.now() - Number(hit.headers.get('x-fetched') || 0) : Infinity;
  const send = (body, fetched) => new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=600', 'x-fetched': String(fetched), 'x-robots-tag': 'noindex' } });
  if (hit && age < FRESH_MS) { // 저장본에서도 제외 판매처(이유몰 등)를 거릅니다.
    let body = await hit.text();
    try { const j = JSON.parse(body); j.items = (j.items || []).filter(p => !/크몽|kmong|이유몰|eyoumall/i.test((p.mall || '') + ' ' + (p.buyurl || '') + ' ' + (p.photo || ''))); body = JSON.stringify(j); } catch (e) {}
    return send(body, hit.headers.get('x-fetched'));
  }
  try {
    const res = await Promise.all(FEEDS.map(u => fetch(u, { headers: { 'user-agent': 'brandaihub-hotdeal-cache/1.0' }, cf: { cacheTtl: 0 } }).then(r => r.ok ? r.json() : null).catch(() => null)));
    const seen = new Set(), items = [], now0 = Date.now();
    const add = p => { if (seen.has(p.buyurl) || seen.has(p.name)) return; seen.add(p.buyurl); seen.add(p.name); items.push(p); };
    for (const raw of res) for (const p of pick(raw)) add({ ...p, t: now0 });
    let fresh = items.length;
    if (fresh && hit) { try { for (const p of (JSON.parse(await hit.clone().text()).items || [])) if (now0 - Number(p.t || 0) < KEEP_MS && okUrl(p.buyurl) && !/크몽|kmong|이유몰|eyoumall/i.test((p.mall || '') + ' ' + (p.buyurl || '') + ' ' + (p.photo || ''))) add(p); } catch (e) {} }
    if (!fresh) items.length = 0;
    if (items.length) {
      const body = JSON.stringify({ items: items.slice(0, 200), fetched: new Date().toISOString() }), now = Date.now();
      await cache.put(KEY, new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=259200', 'x-fetched': String(now) } }));
      return send(body, now);
    }
  } catch (e) { /* 아래에서 마지막 자료로 복구 */ }
  if (hit) return send(await hit.text(), hit.headers.get('x-fetched'));
  return new Response(JSON.stringify({ items: [] }), { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
