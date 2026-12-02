(function () {
  // 4개 사이트 공통 메뉴 버튼 (2026-12-02 사장님 지시: 오른쪽 위 버튼이 버튼인지 잘 보이게)
  var sites = [
    { n: '쇼핑', d: 'Brand AI Agent · 생활·가전·식품', u: 'https://brandaihub.com/' },
    { n: '교육', d: 'Brand AI Edu · 입시·장학금·학부모', u: 'https://edu.brandaihub.com/' },
    { n: '스포츠', d: 'Brand AI Sports · 야구·축구', u: 'https://sports.brandaihub.com/' },
    { n: '디지털', d: 'Brand AI Digital · AI 사용법·요금제', u: 'https://digital.brandaihub.com/' },
    { n: '짓는도시', d: '3D 도시', u: 'https://brandaihub.com/city/' }
  ];
  if (location.pathname.indexOf('/admin') === 0) return;

  var css =
    '.bx-wrap{position:relative;display:inline-block;margin:0 12px 0 0;vertical-align:middle;font:inherit}' +
    '.bx-fixed{position:fixed;top:12px;right:12px;z-index:9999;margin:0}' +
    '.bx-btn{display:inline-flex;align-items:center;gap:7px;background:#14213d;color:#fff;font:inherit;' +
    'font-size:14px;font-weight:800;cursor:pointer;border:0;border-radius:999px;padding:9px 16px;' +
    'box-shadow:0 4px 12px rgba(20,33,61,.28);animation:bx-pulse 2.4s ease-out 1}' +
    '.bx-btn:hover{background:#22325a}' +
    '.bx-ico{display:inline-block;width:16px;height:12px;position:relative}' +
    '.bx-ico,.bx-ico:before,.bx-ico:after{border-top:2px solid #ffcf4a}' +
    '.bx-ico:before,.bx-ico:after{content:"";position:absolute;left:0;right:0}' +
    '.bx-ico:before{top:3px}.bx-ico:after{top:8px}' +
    '@keyframes bx-pulse{0%{box-shadow:0 0 0 0 rgba(255,207,74,.9)}70%{box-shadow:0 0 0 12px rgba(255,207,74,0)}100%{box-shadow:0 4px 12px rgba(20,33,61,.28)}}' +
    '.bx-menu{display:none;position:absolute;right:0;top:calc(100% + 8px);min-width:250px;max-width:calc(100vw - 24px);' +
    'background:#fff;color:#14213d;border:1px solid rgba(20,33,61,.15);' +
    'border-radius:14px;padding:6px;box-shadow:0 12px 32px rgba(0,0,0,.18);z-index:9999}' +
    '.bx-open .bx-menu{display:block}' +
    '.bx-head{padding:8px 12px 6px;font-size:12px;font-weight:700;color:#6b7280}' +
    '.bx-menu a{display:block;padding:11px 12px;border-radius:10px;color:#14213d !important;' +
    'text-decoration:none !important;font-size:15px;font-weight:800;border:0 !important;background-image:none !important}' +
    '.bx-menu a:hover{background:#f1f3f8}' +
    '.bx-menu a.bx-on{background:#fff6da}' +
    '.bx-menu a.bx-on:after{content:" · 지금 보는 사이트";font-size:12px;font-weight:600;color:#9a7a1c}' +
    '.bx-menu small{display:block;color:#6b7280;font-size:12px;font-weight:500;margin-top:2px}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var wrap = document.createElement('div');
  wrap.className = 'bx-wrap';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'bx-btn';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', '다른 사이트 메뉴 열기');
  btn.innerHTML = '<span class="bx-ico"></span>다른 사이트';
  var menu = document.createElement('div');
  menu.className = 'bx-menu';
  menu.innerHTML = '<div class="bx-head">Brand AI 사이트 바로가기</div>';

  // 지금 보고 있는 사이트: 같은 도메인 안에서는 주소 앞부분이 가장 길게 맞는 항목 (예: /city/ 는 짓는도시)
  var here = null;
  sites.forEach(function (s) {
    var t = new URL(s.u);
    if (t.hostname === location.hostname && location.pathname.indexOf(t.pathname) === 0 &&
        (!here || t.pathname.length > new URL(here.u).pathname.length)) here = s;
  });
  sites.forEach(function (s) {
    var a = document.createElement('a');
    a.href = s.u;
    if (s === here) { a.className = 'bx-on'; a.setAttribute('aria-current', 'page'); }
    a.innerHTML = s.n + '<small>' + s.d + '</small>';
    menu.appendChild(a);
  });

  function setOpen(o) {
    wrap.classList.toggle('bx-open', o);
    btn.setAttribute('aria-expanded', o ? 'true' : 'false');
  }
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    setOpen(!wrap.classList.contains('bx-open'));
  });
  document.addEventListener('click', function () { setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });

  wrap.appendChild(btn);
  wrap.appendChild(menu);

  function mount() {
    var admin = document.querySelector('a[href="/admin"], a[href="/admin/"]');
    var bar = document.querySelector('.gnb-top');
    if (admin && admin.parentNode) { admin.parentNode.insertBefore(wrap, admin); }
    else if (bar) { wrap.style.margin = '0'; bar.appendChild(wrap); }
    else { wrap.classList.add('bx-fixed'); document.body.appendChild(wrap); }
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
