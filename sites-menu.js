(function () {
  // 4개 사이트 공통 메뉴 (2026-12-02 사장님 확정: 로고 아래 사이트 탭 + '전체'를 누르면 판)
  // 디자인: 사이트 본문과 같은 톤(아이보리·남색·금색), 장식 최소화. 탭은 헤더(.gnb) 안에 넣어 함께 고정된다
  var I = {
    shop: '<path d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.8L19.5 8H6.2"/><circle cx="9.5" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/>',
    edu: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.2c0 1.3 2.5 2.8 5.5 2.8s5.5-1.5 5.5-2.8V11"/><path d="M21.5 9v5"/>',
    sports: '<circle cx="12" cy="12" r="8.5"/><path d="M7.2 5.2c1.8 2 2.8 4.3 2.8 6.8s-1 4.8-2.8 6.8M16.8 5.2c-1.8 2-2.8 4.3-2.8 6.8s1 4.8 2.8 6.8"/>',
    digital: '<rect x="3.5" y="5" width="17" height="11.5" rx="1.8"/><path d="M8.5 20h7M12 16.5V20"/><path d="M9 10.8l1.8 1.7L15 8.6"/>',
    city: '<path d="M3.5 20.5h17M5.5 20.5V9.5l5-3v14M10.5 20.5V4h8v16.5"/><path d="M13.5 8h2M13.5 11.5h2M13.5 15h2M7.5 12h1M7.5 15.5h1"/>'
  };
  var sites = [
    { k: 'shop', n: '쇼핑', d: '생활·가전·식품까지, 사기 전에 알면 좋은 모든 정보', u: 'https://brandaihub.com/', tab: true },
    { k: 'edu', n: '교육', d: '초등부터 입시·장학금·자격증까지, 배움에 필요한 정보', u: 'https://edu.brandaihub.com/', tab: true },
    { k: 'sports', n: '스포츠', d: '야구·축구부터 운동 입문까지, 스포츠를 더 재밌게', u: 'https://sports.brandaihub.com/', tab: true },
    { k: 'digital', n: '디지털', d: 'AI·앱·구독 서비스까지, 디지털 생활 가이드', u: 'https://digital.brandaihub.com/', tab: true },
    { k: 'city', n: '짓는도시', d: '브라우저에서 직접 짓는 3D 도시 게임', u: 'https://brandaihub.com/city/', tab: false }
  ];
  if (location.pathname.indexOf('/admin') === 0) return;
  var svg = function (k, s) { return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg>'; };

  var F = '"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  var css = [
    '.bx-tabs{font-family:' + F + ';border-top:1px solid rgba(17,27,43,.06)}',
    '.bx-row{display:flex;align-items:center;max-width:1280px;margin:0 auto;padding:0 44px}',
    '@media (max-width:900px){.bx-row{padding:0 28px}}@media (max-width:600px){.bx-row{padding:0 20px}}',
    '.bx-list{display:flex;gap:26px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;flex:1;min-width:0}',
    '.bx-list::-webkit-scrollbar{display:none}',
    '.bx-tabs a.bx-t{position:relative;flex:none;display:block;padding:12px 0 13px;font-size:15px;font-weight:600;letter-spacing:-.2px;line-height:1.2;color:#8993a0 !important;text-decoration:none !important;border:0 !important;background:none !important;transition:color .15s}',
    '.bx-tabs a.bx-t:hover{color:#111b2b !important}',
    '.bx-tabs a.bx-t.on{color:#111b2b !important;font-weight:800}',
    '.bx-tabs a.bx-t.on:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background:#b58b55}',
    '.bx-all{flex:none;margin-left:16px;display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 11px 0 10px;border:1px solid rgba(17,27,43,.16);border-radius:999px;background:transparent;color:#111b2b;font:inherit;font-size:13px;font-weight:700;cursor:pointer;transition:background .15s,border-color .15s}',
    '.bx-all:hover{background:#fff;border-color:rgba(17,27,43,.4)}',
    '.bx-all i{display:grid;grid-template-columns:repeat(2,4.5px);gap:2px}',
    '.bx-all i b{width:4.5px;height:4.5px;border-radius:1.2px;background:#111b2b}',
    '.bx-all i b:first-child{background:#b58b55}',
    '.bx-dim{position:fixed;inset:0;z-index:9998;background:rgba(16,29,48,.32);opacity:0;pointer-events:none;transition:opacity .25s}',
    '.bx-sheet{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#fff;border-radius:20px 20px 0 0;padding:8px 20px calc(18px + env(safe-area-inset-bottom));transform:translateY(105%);transition:transform .34s cubic-bezier(.2,.7,.2,1);max-height:86vh;overflow:auto;font-family:' + F + ';color:#111b2b;box-shadow:0 -12px 40px rgba(16,29,48,.16)}',
    'html.bx-open .bx-dim{opacity:1;pointer-events:auto}',
    'html.bx-open .bx-sheet{transform:none}',
    '.bx-grab{width:36px;height:4px;border-radius:4px;background:#dfe3e6;margin:0 auto 14px}',
    '.bx-hd{display:flex;align-items:flex-start;justify-content:space-between;padding:2px 0 14px}',
    '.bx-hd strong{display:block;font-family:"Noto Serif KR","Nanum Myeongjo",serif;font-size:21px;font-weight:600;letter-spacing:-.5px;line-height:1.25}',
    '.bx-hd em{display:block;margin-top:3px;font-style:normal;font-size:13px;color:#8993a0}',
    '.bx-x{flex:none;width:34px;height:34px;margin:-2px -6px 0 0;border:0;border-radius:50%;background:transparent;color:#526071;font-size:22px;line-height:1;cursor:pointer}',
    '.bx-x:hover{background:#f0f1ef}',
    '.bx-sheet a.bx-r{position:relative;display:flex;align-items:center;gap:14px;padding:13px 12px;margin:0 -12px;border-radius:14px;color:#111b2b !important;text-decoration:none !important;border:0 !important;background:none !important;transition:background .15s}',
    '.bx-sheet a.bx-r:hover{background:#f7f7f5 !important}',
    '.bx-sheet a.bx-r.on{background:#faf6ef !important}',
    '.bx-ic{flex:none;width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:#f0f1ef;color:#111b2b}',
    '.bx-r.on .bx-ic{background:#111b2b;color:#f2d9ae}',
    '.bx-tx{flex:1;min-width:0}',
    '.bx-tx b{display:block;font-size:16px;font-weight:800;letter-spacing:-.3px;line-height:1.3}',
    '.bx-tx small{display:block;margin-top:2px;font-size:13px;color:#526071;line-height:1.4}',
    '.bx-ar{flex:none;color:#b7bec6;transition:transform .15s,color .15s}',
    '.bx-r:hover .bx-ar{color:#111b2b;transform:translateX(2px)}',
    '.bx-now{flex:none;font-size:11px;font-weight:700;color:#8f693b;letter-spacing:-.1px}',
    '.bx-sep{height:1px;background:#e9ecee;margin:8px 0}',
    '@media (min-width:760px){.bx-sheet{left:auto;right:max(24px,calc((100vw - 1280px)/2 + 44px));bottom:auto;top:var(--bx-top,128px);width:380px;border-radius:16px;padding:16px 18px 12px;transform:translateY(-6px);opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;box-shadow:0 20px 50px rgba(16,29,48,.18),0 0 0 1px rgba(17,27,43,.06)}html.bx-open .bx-sheet{opacity:1;pointer-events:auto;transform:none}.bx-grab{display:none}.bx-dim{background:transparent}}',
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

  var nav = document.createElement('nav');
  nav.className = 'bx-tabs';
  nav.setAttribute('aria-label', 'Brand AI 사이트');
  var row = '<div class="bx-row"><div class="bx-list">';
  sites.forEach(function (s) {
    if (!s.tab) return;
    row += '<a class="bx-t' + (s === here ? ' on" aria-current="page' : '') + '" href="' + s.u + '">' + s.n + '</a>';
  });
  row += '</div><button type="button" class="bx-all" aria-haspopup="dialog" aria-expanded="false"><i><b></b><b></b><b></b><b></b></i>전체</button></div>';
  nav.innerHTML = row;

  var box = document.createElement('div');
  var list = '';
  sites.forEach(function (s, i) {
    if (i === 4) list += '<div class="bx-sep"></div>';
    var on = s === here;
    list += '<a class="bx-r' + (on ? ' on' : '') + '" href="' + s.u + '"' + (on ? ' aria-current="page"' : '') + '>' +
      '<span class="bx-ic">' + svg(s.k, 22) + '</span>' +
      '<span class="bx-tx"><b>' + s.n + '</b><small>' + s.d + '</small></span>' +
      (on ? '<span class="bx-now">지금 보는 곳</span>' : '<svg class="bx-ar" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>') +
      '</a>';
  });
  box.innerHTML = '<div class="bx-dim"></div><div class="bx-sheet" role="dialog" aria-modal="true" aria-label="Brand AI 전체 사이트"><div class="bx-grab"></div>' +
    '<div class="bx-hd"><div><strong>Brand AI</strong><em>주제별로 나눈 사이트 4곳</em></div><button type="button" class="bx-x" aria-label="닫기">×</button></div>' +
    list + '</div>';

  var btn = nav.querySelector('.bx-all');
  function setOpen(o) {
    if (o) { var r = nav.getBoundingClientRect(); document.documentElement.style.setProperty('--bx-top', Math.round(r.bottom + 8) + 'px'); }
    document.documentElement.classList.toggle('bx-open', o);
    btn.setAttribute('aria-expanded', o ? 'true' : 'false');
  }
  btn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!document.documentElement.classList.contains('bx-open')); });
  box.querySelector('.bx-dim').addEventListener('click', function () { setOpen(false); });
  box.querySelector('.bx-x').addEventListener('click', function () { setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  window.addEventListener('resize', function () { setOpen(false); });

  function mount() {
    var head = document.querySelector('header.gnb');
    if (head) head.appendChild(nav);
    else {
      nav.style.cssText = 'position:sticky;top:0;z-index:900;background:rgba(247,247,245,.96);border-bottom:1px solid #e2e6e8';
      document.body.insertBefore(nav, document.body.firstChild);
    }
    document.body.appendChild(box);
    var on = nav.querySelector('.on');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
