(function () {
  // 4개 사이트 공통 메뉴 (2026-12-02 사장님 확정: 로고 아래 사이트 탭 + '전체'를 누르면 아래에서 올라오는 판)
  // 디자인은 사이트 본문과 같은 톤(아이보리 배경·남색 글자·금색 포인트)으로 절제해서 만든다
  var sites = [
    { k: 'shop', n: '쇼핑', d: '생활가전·식품·살림 고르는 기준', u: 'https://brandaihub.com/', tab: true },
    { k: 'edu', n: '교육', d: '입시 일정·장학금·학부모 정보', u: 'https://edu.brandaihub.com/', tab: true },
    { k: 'sports', n: '스포츠', d: '야구·축구 기록과 규칙 읽는 법', u: 'https://sports.brandaihub.com/', tab: true },
    { k: 'digital', n: '디지털', d: 'AI 도구 사용법과 요금제 비교', u: 'https://digital.brandaihub.com/', tab: true },
    { k: 'city', n: '짓는도시', d: '브라우저에서 만드는 3D 도시', u: 'https://brandaihub.com/city/', tab: false }
  ];
  if (location.pathname.indexOf('/admin') === 0) return;

  var css = [
    '.bx-tabs{position:sticky;top:0;z-index:900;background:rgba(247,247,245,.96);-webkit-backdrop-filter:saturate(1.4) blur(8px);backdrop-filter:saturate(1.4) blur(8px);border-bottom:1px solid #e2e6e8;font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}',
    '.bx-row{display:flex;align-items:stretch;max-width:1280px;margin:0 auto;padding:0 16px}',
    '.bx-list{display:flex;gap:22px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;flex:1;min-width:0}',
    '.bx-list::-webkit-scrollbar{display:none}',
    '.bx-tabs a.bx-t{position:relative;flex:none;padding:13px 0 12px;font-size:15px;font-weight:600;letter-spacing:-.2px;color:#8993a0 !important;text-decoration:none !important;border:0 !important;background:none !important}',
    '.bx-tabs a.bx-t:hover{color:#111b2b !important}',
    '.bx-tabs a.bx-t.on{color:#111b2b !important;font-weight:800}',
    '.bx-tabs a.bx-t.on:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background:#b58b55;border-radius:2px}',
    '.bx-all{flex:none;align-self:center;margin-left:14px;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border:1px solid #cfd5da;border-radius:8px;background:#fff;color:#111b2b;font:inherit;font-size:13px;font-weight:700;cursor:pointer}',
    '.bx-all:hover{border-color:#111b2b}',
    '.bx-all i{display:grid;grid-template-columns:repeat(2,4px);gap:2px}',
    '.bx-all i b{width:4px;height:4px;background:#111b2b;border-radius:1px}',
    '.bx-dim{position:fixed;inset:0;z-index:9998;background:rgba(16,29,48,.38);opacity:0;pointer-events:none;transition:opacity .25s}',
    '.bx-sheet{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#fff;border-radius:18px 18px 0 0;padding:10px 20px calc(22px + env(safe-area-inset-bottom));transform:translateY(105%);transition:transform .32s cubic-bezier(.2,.7,.2,1);max-height:85vh;overflow:auto;font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#111b2b}',
    '.bx-open .bx-dim{opacity:1;pointer-events:auto}',
    '.bx-open .bx-sheet{transform:none}',
    '.bx-grab{width:40px;height:4px;border-radius:4px;background:#d6dade;margin:0 auto 16px}',
    '.bx-hd{display:flex;align-items:baseline;justify-content:space-between;padding:0 2px 12px;border-bottom:1px solid #111b2b}',
    '.bx-hd strong{font-family:"Noto Serif KR","Nanum Myeongjo",serif;font-size:20px;font-weight:600;letter-spacing:-.4px}',
    '.bx-hd span{font-size:12px;color:#8993a0;letter-spacing:.08em}',
    '.bx-sheet a.bx-r{display:flex;align-items:center;gap:14px;padding:15px 2px;border-bottom:1px solid #e2e6e8 !important;color:#111b2b !important;text-decoration:none !important;background:none !important}',
    '.bx-r .no{flex:none;width:22px;font-family:"Noto Serif KR",serif;font-size:13px;color:#b58b55}',
    '.bx-r .tx{flex:1;min-width:0}',
    '.bx-r .tx b{display:block;font-size:16px;font-weight:800;letter-spacing:-.3px}',
    '.bx-r .tx small{display:block;margin-top:3px;font-size:13px;color:#526071}',
    '.bx-r .ar{flex:none;color:#8993a0;font-size:16px}',
    '.bx-r .now{flex:none;font-size:11px;font-weight:700;color:#8f693b;border:1px solid #e3cfb0;background:#fbf6ee;border-radius:999px;padding:3px 8px}',
    '.bx-x{display:block;width:100%;margin-top:14px;height:44px;border:1px solid #e2e6e8;border-radius:10px;background:#f7f7f5;color:#526071;font:inherit;font-size:14px;font-weight:600;cursor:pointer}',
    '@media (min-width:760px){.bx-sheet{left:auto;right:24px;top:auto;bottom:24px;width:400px;border-radius:16px;box-shadow:0 18px 50px rgba(16,29,48,.22)}.bx-grab{display:none}}',
    '.bx-wrap{display:none !important}'
  ].join('');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var here = null;
  sites.forEach(function (s) {
    var t = new URL(s.u);
    if (t.hostname === location.hostname && location.pathname.indexOf(t.pathname) === 0 &&
        (!here || t.pathname.length > new URL(here.u).pathname.length)) here = s;
  });

  // 탭 줄
  var nav = document.createElement('nav');
  nav.className = 'bx-tabs';
  nav.setAttribute('aria-label', 'Brand AI 사이트');
  var row = '<div class="bx-row"><div class="bx-list">';
  sites.forEach(function (s) {
    if (!s.tab) return;
    row += '<a class="bx-t' + (s === here ? ' on" aria-current="page' : '') + '" href="' + s.u + '">' + s.n + '</a>';
  });
  row += '</div><button type="button" class="bx-all" aria-haspopup="dialog"><i><b></b><b></b><b></b><b></b></i>전체</button></div>';
  nav.innerHTML = row;

  // 전체 판
  var box = document.createElement('div');
  var list = '';
  sites.forEach(function (s, i) {
    list += '<a class="bx-r" href="' + s.u + '"><span class="no">0' + (i + 1) + '</span><span class="tx"><b>' + s.n + '</b><small>' + s.d + '</small></span>' +
      (s === here ? '<span class="now">지금 보는 곳</span>' : '<span class="ar">→</span>') + '</a>';
  });
  box.innerHTML = '<div class="bx-dim"></div><div class="bx-sheet" role="dialog" aria-label="Brand AI 전체 사이트"><div class="bx-grab"></div>' +
    '<div class="bx-hd"><strong>Brand AI</strong><span>ALL SITES</span></div>' + list +
    '<button type="button" class="bx-x">닫기</button></div>';

  function setOpen(o) { document.documentElement.classList.toggle('bx-open', o); }
  nav.querySelector('.bx-all').addEventListener('click', function () { setOpen(true); });
  box.querySelector('.bx-dim').addEventListener('click', function () { setOpen(false); });
  box.querySelector('.bx-x').addEventListener('click', function () { setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });

  function mount() {
    var head = document.querySelector('header.gnb') || document.querySelector('header');
    if (head && head.parentNode) head.parentNode.insertBefore(nav, head.nextSibling);
    else document.body.insertBefore(nav, document.body.firstChild);
    document.body.appendChild(box);
    var on = nav.querySelector('.on');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
