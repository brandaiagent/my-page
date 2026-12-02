(function () {
  // 4개 사이트 공통 메뉴: 페이지 맨 위에 모든 사이트를 탭으로 항상 보여 준다 (2026-12-02 사장님 지시: 다른 사이트 메뉴가 확실히 보이게)
  var sites = [
    { n: '쇼핑', d: 'Brand AI Agent', u: 'https://brandaihub.com/' },
    { n: '교육', d: 'Brand AI Edu', u: 'https://edu.brandaihub.com/' },
    { n: '스포츠', d: 'Brand AI Sports', u: 'https://sports.brandaihub.com/' },
    { n: '디지털', d: 'Brand AI Digital', u: 'https://digital.brandaihub.com/' },
    { n: '짓는도시', d: '3D 도시', u: 'https://brandaihub.com/city/' }
  ];
  if (location.pathname.indexOf('/admin') === 0) return;

  var css =
    '.bx-bar{position:sticky;top:0;z-index:9999;background:#14213d;color:#fff;' +
    'font-family:inherit;box-shadow:0 2px 8px rgba(0,0,0,.15)}' +
    '.bx-in{display:flex;align-items:center;gap:6px;max-width:1100px;margin:0 auto;padding:8px 12px;' +
    'overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}' +
    '.bx-in::-webkit-scrollbar{display:none}' +
    '.bx-lab{flex:none;font-size:12px;font-weight:700;opacity:.75;margin-right:4px;white-space:nowrap}' +
    '.bx-bar a{flex:none;display:inline-block;padding:7px 14px;border-radius:999px;font-size:14px;font-weight:700;' +
    'color:#fff !important;text-decoration:none !important;background:rgba(255,255,255,.12);white-space:nowrap;' +
    'border:0 !important;background-image:none !important}' +
    '.bx-bar a:hover{background:rgba(255,255,255,.24)}' +
    '.bx-bar a.bx-on{background:#ffcf4a !important;color:#14213d !important}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  // 지금 보고 있는 사이트: 같은 도메인 안에서는 주소 앞부분이 가장 길게 맞는 항목 (예: /city/ 는 짓는도시)
  var here = null;
  sites.forEach(function (s) {
    var t = new URL(s.u);
    if (t.hostname === location.hostname && location.pathname.indexOf(t.pathname) === 0 &&
        (!here || t.pathname.length > new URL(here.u).pathname.length)) here = s;
  });

  var bar = document.createElement('nav');
  bar.className = 'bx-bar';
  bar.setAttribute('aria-label', 'Brand AI 사이트 바로가기');
  var inner = document.createElement('div');
  inner.className = 'bx-in';
  var lab = document.createElement('span');
  lab.className = 'bx-lab';
  lab.textContent = 'Brand AI';
  inner.appendChild(lab);
  sites.forEach(function (s) {
    var a = document.createElement('a');
    a.href = s.u;
    a.title = s.d;
    a.textContent = s.n;
    if (s === here) { a.className = 'bx-on'; a.setAttribute('aria-current', 'page'); }
    inner.appendChild(a);
  });
  bar.appendChild(inner);

  function mount() {
    document.body.insertBefore(bar, document.body.firstChild);
    var on = inner.querySelector('.bx-on');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
