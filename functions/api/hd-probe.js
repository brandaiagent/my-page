// 임시 확인용: 애드픽 피드가 페이지·카테고리 옵션을 받는지 시험합니다. 확인 후 바로 삭제합니다.
const B = ['https://adpick.co.kr/apis/sdk_shopping_hotdeal.php?affid=d41325&viewlist=30', 'https://adpick.co.kr/apis/sdk_shopping.php?affid=d41325&viewlist=30'];
const X = ['', '&page=2', '&p=2', '&start=30', '&offset=30', '&pg=2', '&cate=1', '&category=1', '&viewlist=60&page=1'];
export async function onRequestGet() {
  const out = {};
  for (const b of B) for (const x of X) {
    try {
      const r = await fetch(b + x, { cf: { cacheTtl: 0 } }); const j = await r.json();
      const names = []; const themes = Array.isArray(j) ? j : [j];
      for (const t of themes) for (const p of (t && t.list) || []) names.push(p.product_name);
      out[b.split('/').pop().split('?')[0] + x] = { n: names.length, themes: themes.map(t => t && t.title || t && t.theme || '').slice(0, 5), head: names.slice(0, 3), keys: themes[0] ? Object.keys(themes[0]).slice(0, 12) : [] };
    } catch (e) { out[b + x] = String(e); }
  }
  return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
