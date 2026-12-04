// 임시 확인용: 페이지별 고유 상품 수와 몰·수수료 분포. 확인 후 바로 삭제합니다.
const B = ['https://adpick.co.kr/apis/sdk_shopping_hotdeal.php?affid=d41325&viewlist=30', 'https://adpick.co.kr/apis/sdk_shopping.php?affid=d41325&viewlist=30'];
export async function onRequestGet() {
  const out = {};
  for (const b of B) {
    const seen = new Set(), malls = {}, per = [];
    for (let pg = 1; pg <= 6; pg++) {
      const j = await (await fetch(b + '&page=' + pg, { cf: { cacheTtl: 0 } })).json();
      let n = 0, fresh = 0;
      for (const t of (Array.isArray(j) ? j : [j])) for (const p of (t && t.list) || []) {
        n++; if (seen.has(p.product_name)) continue; seen.add(p.product_name); fresh++;
        const k = (p.mall_name || '?') + ' c=' + (Number(String(p.commission || '').replace(/[^0-9.]/g, '')) > 0 ? '+' : '0:' + JSON.stringify(p.commission));
        malls[k] = (malls[k] || 0) + 1;
      }
      per.push([pg, n, fresh]);
    }
    out[b.split('/').pop().split('?')[0]] = { per, unique: seen.size, malls };
  }
  return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
