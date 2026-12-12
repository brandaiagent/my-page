// 네이버 서치어드바이저 소유확인 파일(2026-12-12): Cloudflare 가 .html 주소를 308로 돌려서 확인이 실패할 수 있어
// 저장소에 있는 확인 파일 이름만 200으로 바로 응답(다른 이름은 그대로 통과 — 남이 소유확인 못 하게)
const NAVER_FILES = ['naver1e46011537b7264e91e5b5408de78d63.html','naver914678d85d40b4f9a200dbb5bf81ded5.html','naverc97031ba72167d0aaed8b7c8dd1b8719.html'];
// 옛 주소로 들어오면 새 주소로 영구 이동(301) — 검색엔진이 주소 이전을 알아채게 함
// 미리보기 주소(<해시>.my-page-eyb.pages.dev)는 그대로 둠
const OLD_HOSTS = ["my-page-eyb.pages.dev", "www.brandaihub.com"];
const TARGET = 'brandaihub.com';
export async function onRequest(context) {
  const url = new URL(context.request.url);
  const nv = url.pathname.slice(1);
  if (NAVER_FILES.includes(nv)) {
    return new Response('naver-site-verification: ' + nv, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
  }
  if (OLD_HOSTS.includes(url.hostname)) {
    url.hostname = TARGET;
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
