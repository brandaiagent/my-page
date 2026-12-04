// 임시: 스레드 홍보용 고정 상품(햇반) 정보 찾기. 확인 후 바로 삭제.
export async function onRequestGet() {
  const out = [];
  for (const pg of [1, 2, 3]) {
    const j = await (await fetch('https://adpick.co.kr/apis/sdk_shopping_hotdeal.php?affid=d41325&viewlist=30&page=' + pg, { cf: { cacheTtl: 0 } })).json();
    for (const t of (Array.isArray(j) ? j : [j])) for (const p of (t && t.list) || []) if (/햇반/.test(p.product_name)) out.push({ pg, ...p });
  }
  return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
