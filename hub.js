// Brand Ai Hub 공통 모듈 (2026-12-11) — 4개 사이트(쇼핑·교육·스포츠·디지털) build.js 가 함께 씁니다.
// 이 파일은 4개 저장소에 똑같이 복사합니다. 고칠 때는 my-page/hub.js 를 고치고 나머지 3곳에 복사하세요.
// 원칙: 화면에 나오는 숫자는 모두 실제 글 파일에서 센 값입니다. 조회수·사용자 수 같은 확인할 수 없는 통계는 만들지 않습니다.
//
// 하는 일
//  1) 홈: 검색창+추천 검색어, 4개 분야, TODAY'S INSIGHT(4개 분야 최신 글), PRODUCT LAB 미리보기, TRUST DATA 요약, 브랜드 소개
//  2) /trust/ 신뢰 데이터 센터: 글마다 근거 종류·원문 출처 수·기준일·제휴 여부 표
//  3) /search/ 통합 검색: 4개 사이트의 search.json 을 브라우저에서 함께 찾음
//  4) hub-summary.json: 다른 사이트 홈이 가져다 쓰는 요약(글 수·최신 글)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const MARK = { shop: 'B', edu: 'E', sports: 'S', digital: 'D' }; // 사이트별 로고 글자(파비콘과 같음)
const SITES = [
  { key: 'shop', en: 'SHOPPING', name: '쇼핑·생활', brand: 'Brand Ai Hub', url: 'https://brandaihub.com', dir: 'my-page', desc: '생활가전·식품·생활 안전을 공식 시험 자료로 비교' },
  { key: 'edu', en: 'EDUCATION', name: '교육', brand: 'Brand Ai Edu', url: 'https://edu.brandaihub.com', dir: 'brand-ai-edu', desc: '입시·자격증·장학금 일정과 제도 정리' },
  { key: 'sports', en: 'SPORTS', name: '스포츠', brand: 'Brand Ai Sports', url: 'https://sports.brandaihub.com', dir: 'brand-ai-sports', desc: '경기 결과·기록·규정·일정 정리' },
  { key: 'digital', en: 'DIGITAL', name: '디지털', brand: 'Brand Ai Digital', url: 'https://digital.brandaihub.com', dir: 'brand-ai-digital', desc: 'AI 도구·앱 요금제·보안 사고 대응' }
];
const CACHE = '.hub-cache.json';

// 글 성격(근거 종류) — basis 문구로 공식자료 / 공식자료+보도 / 보도 위주를 나눔 (쇼핑 build.js 의 sourceKind 와 같은 기준)
const OFFICIAL_RX = /소비자원|식품의약품안전처|식약처|공정거래위원회|국가기술표준원|한국전력|아리수|상수도|정책브리핑|보도자료|보도참고자료|고객지원|학회|University|Extension|Vaisala|농촌진흥청|질병관리청|해양수산부|지식재산처|관세청|생활법령|뉴스룸|소방청|소방안전본부|소방서|보건환경연구원|농업기술원|농촌경제연구원|서울특별시|서울시|부산광역시|공식|교육부|교육청|평가원|대교협|큐넷|산업인력공단|국가법령|KBO|KBL|WKBL|K리그|한국프로축구연맹|대한축구협회|BWF|FIFA|MLB|구단|금융감독원|개인정보보호위원회|과학기술정보통신부|방송통신위원회|KISA|한국인터넷진흥원|OpenAI|Google|Anthropic|애플|삼성전자|도움말|고객센터/;
const MEDIA_RX = /일보|신문|뉴스(?!룸)|경제(?!교육)|방송|위키트리|코메디닷컴|블로터|지디넷|타임스|매일|YTN|SBS|KBS|MBC|GQ|미디어|포스트|프라임|육아크루|직썰|케이벤치|이투데이|노컷|이데일리|모닝|코스인|머니투데이|칼럼|뷰어스|뉴시스|연합|시사저널|데일리시큐|저널|스포티비|베스트일레븐|Goal|ESPN|Sports Illustrated|beIN|OneFootball|디지털데일리|보안뉴스/;
const KIND = {
  pick: ['추천·비교', '공개된 시험 수치를 같은 기준으로 비교해 고른 글'],
  official: ['공식자료 정리', '공공기관·제조사·주최 기관 자료를 직접 확인해 정리한 글'],
  mixed: ['공식자료·보도 종합', '공식 발표와 이를 전한 언론 보도를 대조해 정리한 글'],
  media: ['보도 종합', '여러 언론 보도를 대조해 정리한 글(공식 원문을 찾지 못한 내용은 보도 기준)']
};
function kindOf(p) {
  if (p.type === '추천') return 'pick';
  const b = String(p.basis || '').replace(/KDI 경제교육·정보센터/g, '').replace(/하이서울뉴스|내 손안에 서울/g, '서울시');
  const off = OFFICIAL_RX.test(b), med = MEDIA_RX.test(b);
  if (off && !med) return 'official';
  if (off && med) return 'mixed';
  return med ? 'media' : 'official';
}
function refCount(p, siteUrl) {
  const html = p.html || '';
  const i = html.search(/<h2[^>]*>\s*(참고한 자료|참고 자료|출처|참고)/);
  if (i < 0) return 0;
  const seen = new Set();
  for (const m of html.slice(i).matchAll(/<a href="(https?:\/\/[^"]+)"/g)) { const u = m[1].replace(/&amp;/g, '&'); if (!u.startsWith(siteUrl)) seen.add(u); }
  return seen.size;
}
function dataDate(p, fmt) {
  const dm = String(p.text || '').match(/정보 기준일[:：]\s*(\d{4})(?:-|년\s*)(\d{1,2})(?:-|월\s*)(\d{1,2})/);
  return dm ? `${dm[1]}.${dm[2].padStart(2, '0')}.${dm[3].padStart(2, '0')}` : fmt(p.updated || p.date);
}

// ---- 다른 사이트 요약 읽기: ① 같은 컴퓨터의 저장소 폴더 → ② 배포된 hub-summary.json → ③ 지난번 저장본 ----
const fm = (text, key) => { const m = text.match(new RegExp('^' + key + ':\\s*["\']?(.*?)["\']?\\s*$', 'm')); return m ? m[1] : ''; };
const slugOf = name => { const b = name.replace(/\.md$/, '').normalize('NFC'); return /^[a-z0-9][a-z0-9_-]*$/i.test(b) ? b.toLowerCase() : 'post-' + crypto.createHash('sha1').update(b).digest('hex').slice(0, 8); };
function summaryFromDir(dir) {
  const files = [];
  for (const d of [dir, path.join(dir, 'posts')]) {
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) if (f.endsWith('.md') && f !== 'README.md') files.push(path.join(d, f));
  }
  if (!files.length) return null;
  const list = [];
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    if (!/^---\s*\n/.test(t) || fm(t, 'noindex') === 'true' || fm(t, 'draft') === 'true') continue;
    const title = fm(t, 'title'); if (!title) continue;
    list.push({ t: title, u: `/p/${slugOf(path.basename(f))}/`, d: fm(t, 'date'), c: fm(t, 'category') });
  }
  list.sort((a, b) => String(b.d).localeCompare(String(a.d)));
  return { count: list.length, latest: list.slice(0, 10) };
}
function summaryFromWeb(url) {
  try {
    const out = cp.execFileSync('curl', ['-sf', '--max-time', '8', url + '/hub-summary.json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const j = JSON.parse(out);
    return j && typeof j.count === 'number' ? j : null;
  } catch (e) { return null; }
}

module.exports = function hub(ctx) {
  const { OUT, SITE_URL, posts, esc, formatDate, getField } = ctx;
  const me = SITES.find(s => s.url === SITE_URL) || SITES[0];
  const live = posts.filter(p => !p.noindex);
  const mySummary = {
    count: live.length,
    latest: live.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 10).map(p => ({ t: p.title, u: `/p/${p.slug}/`, d: p.date, c: p.category }))
  };
  fs.writeFileSync(path.join(OUT, 'hub-summary.json'), JSON.stringify(Object.assign({ site: me.key, built: new Date().toISOString() }, mySummary)));

  let cache = {};
  try { cache = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch (e) {}
  const data = {};
  for (const s of SITES) {
    if (s === me) { data[s.key] = mySummary; continue; }
    const got = summaryFromDir(path.join(__dirname, '..', s.dir)) || summaryFromWeb(s.url) || cache[s.key] || null;
    data[s.key] = got;
    if (got) cache[s.key] = got;
  }
  try { fs.writeFileSync(CACHE, JSON.stringify(cache)); } catch (e) {}

  // ---- 홈 조각 ----
  const kw = (() => {
    const out = [];
    const src = live.slice().sort((a, b) => (b.type === '추천') - (a.type === '추천') || String(b.date).localeCompare(String(a.date)));
    for (const p of src) { const k = (getField(p.text, 'keyword') || '').trim(); if (k && k.length <= 16 && !out.includes(k)) out.push(k); if (out.length >= 3) break; }
    return out;
  })();
  const heroExtra = `<form class="hero-search" action="/search/" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input name="q" type="search" placeholder="쇼핑·교육·스포츠·디지털 글을 한 번에 검색" aria-label="4개 분야 통합 검색"><button type="submit">검색</button></form>
${kw.length ? `<p class="hero-kw" aria-label="추천 검색어">${kw.map(k => `<a href="/search/?q=${encodeURIComponent(k)}">${esc(k)}</a>`).join('')}</p>` : ''}`;

  // 첫 화면 C안(2026-12-11): 오늘의 커버 글 + 검색 + 추천 검색어 3개. x = { u, t, d, i, c }
  // 첫 화면 D안(2026-12-12 사장님 확인): 왼쪽 작은 썸네일 + 제목, 1위 제품·점수 박스, 점수표 버튼 → 추천 검색어 → 오늘 새 글
  const coverCard = (x, label) => {
    const slug = String(x.u).replace(/^\/p\/|\/$/g, ''), p = live.find(q => q.slug === slug), pk = p && fs.existsSync(path.join('.picks', slug + '.json')) ? pickInfo(p) : null;
    const t = String(x.t), cut = t.indexOf(','), head = cut > 0 ? t.slice(0, cut) : t, sub = cut > 0 ? t.slice(cut + 1).trim() : '';
    return `<div class="hc-card" id="rd-pick"><a class="hc-top2" href="${esc(x.u)}">${x.i ? `<img src="${esc(x.i)}" alt="${esc(t)} 대표 이미지" fetchpriority="high" decoding="async" width="112" height="140">` : ''}<span class="tx"><span class="tg">${esc(label)}${x.c ? ' · ' + esc(x.c) : ''}</span><strong>${esc(head)}</strong><span class="hc-row${pk ? ' stack' : ''}">${sub ? `<span class="ds">${esc(sub)}</span>` : ''}<span class="hc-cta in"><span>${pk ? '점수표 전체 보기' : '글 읽기'}</span><span aria-hidden="true">→</span></span></span></span></a>`
      + (pk ? `<a class="hc-win" href="${esc(x.u)}"><span class="no">01</span>${pk.timg ? `<img src="${esc(pk.timg)}" alt="" loading="lazy" width="52" height="52">` : ''}<span class="w"><i>BEST SCORE · 1위</i><b>${esc(pk.top)}</b></span><span class="s"><b>${pk.sc}</b><small>/ 100</small><em><u style="width:${Math.round(pk.sc)}%"></u></em></span></a>` : '')
      + `</div>`;
  };
  const newList = (() => {
    const L = live.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 3);
    if (!L.length) return '';
    return `<div class="hc-new"><div class="hc-sh"><div><small>LATEST</small><h2>오늘 새 글</h2></div><a href="#app">오늘 새 글 전체 보기 →</a></div>${L.map((p, k) => `<a href="/p/${esc(p.slug)}/"><span class="n">${k + 1}</span>${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy" width="76" height="76">` : ''}<span><b>${esc(p.title)}</b><small><em>${esc(p.category || '')}</em>${esc(formatDate(p.date))}</small></span></a>`).join('')}</div>`;
  })();
  const cover = (title, card) => `<section class="hub-cover" id="promo-section"><p class="hc-kick">${esc(me.desc)}</p><div class="hc-top"><h1><span class="sr-only">${esc(me.brand)} — </span>${esc(title)}</h1><time id="hc-date"></time></div>
${card}
${kw.length ? '<div class="hc-sh"><div><small>KEYWORDS</small><h2>추천 검색어</h2></div></div>' : ''}${heroExtra}
${newList}</section>
<script>(function(){function f(){document.querySelectorAll('#app .post-grid').forEach(function(g){if(g.dataset.more)return;var c=g.querySelectorAll('.post-card');if(c.length<=6)return;g.dataset.more=1;g.classList.add('clip');var b=document.createElement('button');b.type='button';b.className='more-btn';b.innerHTML='전체 '+c.length+'편 보기 <i>↓</i>';var n=c.length;b.onclick=function(){if(g.classList.toggle('clip')){b.innerHTML='전체 '+n+'편 보기 <i>↓</i>';var t=g.getBoundingClientRect().top+scrollY-120;if(scrollY>t)scrollTo({top:t,behavior:'smooth'})}else{b.innerHTML='접기 <i>↑</i>'}};g.parentNode.insertBefore(b,g.nextSibling)})}function go(){f();var a=document.getElementById('app');if(a&&window.MutationObserver)new MutationObserver(f).observe(a,{childList:true,subtree:true})}document.readyState==='loading'?document.addEventListener('DOMContentLoaded',go):go()})();</script>
<script>(function(){var t=document.getElementById('hc-date');if(!t)return;var d=new Date(Date.now()+324e5);t.textContent=d.getUTCFullYear()+'.'+String(d.getUTCMonth()+1).padStart(2,'0')+'.'+String(d.getUTCDate()).padStart(2,'0')})();</script>`;

  // 하단 '오늘의 추천 글' 제목 목록(2026-12-11). 조회수 자료가 없어 '인기'라고 쓰지 않습니다.
  // 최근 글 30개 중 5개를 날짜(한국시간)마다 돌려 가며 보여 줍니다.
  const todayList = (() => {
    const pool = live.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 30).map(p => ({ u: `/p/${p.slug}/`, t: p.title, c: p.category }));
    if (pool.length < 3) return '';
    const n = Math.min(5, pool.length), day = Math.floor((Date.now() + 324e5) / 864e5);
    const pick = d => Array.from({ length: n }, (_, i) => pool[(d * n + i) % pool.length]);
    const li = x => `<li><a href="${esc(x.u)}"><strong>${esc(x.t)}</strong><span>${esc(x.c || '')}</span></a></li>`;
    return `<section class="hub-sec hub-today" aria-labelledby="hub-td-h"><div class="hub-h"><div><small>TODAY</small><h2 id="hub-td-h">오늘의 추천 글</h2><p>최근 글 가운데 날마다 5개씩 골라 보여 드립니다.</p></div></div>
<ol class="hub-td" id="hub-td">${pick(day).map(li).join('')}</ol></section>
<script>(function(){var P=${JSON.stringify(pool).replace(/</g, '\\u003c')},n=${n},o=document.getElementById('hub-td');if(!o)return;var d=Math.floor((Date.now()+324e5)/864e5);function e(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}var h='';for(var i=0;i<n;i++){var x=P[(d*n+i)%P.length];h+='<li><a href="'+e(x.u)+'"><strong>'+e(x.t)+'</strong><span>'+e(x.c)+'</span></a></li>'}o.innerHTML=h})();</script>`;
  })();

  // 헤더 검색창(2026-12-11): 모든 페이지 상단 로고 옆에 통합 검색 입력칸. 빌드 마지막에 dist의 HTML을 한 번 훑어 넣습니다.
  const GNB_Q = `<form class="gnb-q" action="/search/" role="search"><input name="q" type="search" placeholder="검색어를 입력하세요" aria-label="쇼핑·교육·스포츠·디지털 통합 검색" enterkeyhint="search"><button type="submit" aria-label="검색"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button></form>`;
  const headerSearch = () => {
    const rx = /(<div class="gnb-top">\s*<a class="logo"[^>]*>[^<]*<\/a>)(\s*<a class="gnb-search"[\s\S]*?<\/a>)?/;
    let n = 0;
    const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, f.name); if (f.isDirectory()) walk(q); else if (f.name.endsWith('.html')) { const h = fs.readFileSync(q, 'utf8'); if (h.includes('class="gnb-q"') || !rx.test(h)) continue; fs.writeFileSync(q, h.replace(rx, (m, a) => a + GNB_Q)); n++; } } };
    walk(OUT); headerMark(); return n;
  };

  // 헤더 로고 글자(2026-12-12): 사이트별 B·E·S·D. hub.css 의 .logo[data-mark]::before 가 이 글자를 씀
  const headerMark = () => {
    const m = MARK[me.key] || 'B';
    const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, f.name); if (f.isDirectory()) walk(q); else if (f.name.endsWith('.html')) { const h = fs.readFileSync(q, 'utf8'); const t = h.replace(/<a class="logo"(?! data-mark)/g, `<a class="logo" data-mark="${m}"`); if (t !== h) fs.writeFileSync(q, t); } } };
    walk(OUT);
  };

  const services = `<section class="hub-sec" aria-labelledby="hub-svc-h"><div class="hub-h"><div><small>4 SITES</small><h2 id="hub-svc-h">분야별로 찾기</h2></div></div>
<nav class="hub-svc">${SITES.map(s => { const d = data[s.key]; return `<a href="${s === me ? '/' : s.url + '/'}"${s === me ? ' class="on" aria-current="page"' : ''}><b><span class="svc-mk" aria-hidden="true">${MARK[s.key]}</span>${esc(s.name)}</b><span>${esc(s.desc)}</span><i>보러 가기 →</i></a>`; }).join('')}</nav></section>`;

  const insight = (() => {
    const pool = [];
    for (const s of SITES) { const d = data[s.key]; if (!d) continue; for (const x of d.latest.slice(0, 3)) pool.push(Object.assign({ s }, x)); }
    // 분야마다 최신 2개씩 먼저 고른 뒤 날짜순 → 한 분야가 목록을 다 차지하지 않게
    const pick = [];
    for (const s of SITES) pick.push(...pool.filter(x => x.s === s).slice(0, 2));
    pick.sort((a, b) => String(b.d).localeCompare(String(a.d)));
    if (!pick.length) return '';
    return `<section class="hub-sec" aria-labelledby="hub-ins-h"><div class="hub-h"><div><small>TODAY'S INSIGHT</small><h2 id="hub-ins-h">4개 분야 새 글</h2><p>분야마다 가장 최근에 올라온 글 2개씩입니다.</p></div></div>
<ul class="hub-ins">${pick.slice(0, 8).map(x => `<li><a href="${x.s === me ? '' : x.s.url}${esc(x.u)}"><span class="tg">${esc(x.s.name)}<i>${esc(x.c || '')} · ${esc(formatDate(x.d))}</i></span><strong>${esc(x.t)}</strong></a></li>`).join('')}</ul></section>`;
  })();

  // 홈 PRODUCT LAB (2026-12-12 사장님 지시: 가독성 + 비교글 발행 때마다 자동 추가)
  // .picks/<글주소>.json 이 있는 공개 글을 최근 수정순으로 카드화 — 비교글을 올리면 자동으로 맨 앞에 붙습니다.
  const pickInfo = p => {
    let d; try { d = JSON.parse(fs.readFileSync(path.join('.picks', p.slug + '.json'), 'utf8')); } catch (e) { return null; }
    const crit = d.criteria || [], ws = crit.reduce((a, c) => a + c.weight, 0) || 1, items = (d.items || []).filter(i => !i.discontinued);
    if (!items.length) return null;
    const rg = Object.fromEntries(crit.map(c => { const v = items.map(i => i[c.key]); return [c.key, [Math.min(...v), Math.max(...v)]]; }));
    const sc = (i, c) => { const [lo, hi] = rg[c.key]; if (hi === lo) return 100; return 50 + 50 * (c.better === 'low' ? (hi - i[c.key]) / (hi - lo) : (i[c.key] - lo) / (hi - lo)); };
    const top = items.map(i => ({ i, t: crit.reduce((a, c) => a + sc(i, c) * c.weight, 0) / ws })).sort((a, b) => b.t - a.t)[0];
    const name = d.homeName || String(p.title).split(',')[0].replace(/\s*\(\d{4}년\)|\s*TOP\s*\d+|\s*20\d\d|\s*(추천|비교|순위)/g, '').trim();
    return { u: `/p/${p.slug}/`, name, n: items.length, img: top.i.image || p.thumb || '', timg: top.i.image || '', top: `${top.i.brand} ${top.i.model}`, sc: top.t.toFixed(1), d: String(p.updated || p.date) };
  };
  const pickCards = () => live.filter(p => fs.existsSync(path.join('.picks', p.slug + '.json'))).map(pickInfo).filter(Boolean).sort((a, b) => b.d.localeCompare(a.d));

  const labTeaser = lab => {
    const cards = pickCards();
    const nP = cards.reduce((a, c) => a + c.n, 0);
    const head = `<div class="hub-h"><div><small>PRODUCT LAB</small><h2 id="hub-lab-h">${cards.length ? '시험 점수로 고른 1위' : '공식 시험 데이터로 제품 비교'}</h2><p>${cards.length ? `비교글 ${cards.length}개 · 제품 ${nP}개 · 공식 시험값으로 계산` : '한국소비자원 시험값으로 같은 기준 비교'}</p></div><a class="hub-more" href="${cards.length ? '/lab/' : SITES[0].url + '/lab/'}">PRODUCT LAB 전체 보기</a></div>`;
    if (!cards.length) return `<section class="hub-sec" aria-labelledby="hub-lab-h">${head}</section>`;
    return `<section class="hub-sec" aria-labelledby="hub-lab-h">${head}
<div class="hub-lab">${cards.slice(0, 6).map(c => `<a href="${esc(c.u)}">${c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy" width="96" height="96">` : ''}<div><b>${esc(c.name)} <em>${c.n}개 비교</em></b><span class="k"><i>1위</i>${esc(c.top)}</span><span class="s">${c.sc}<small>점</small></span></div></a>`).join('')}</div></section>`;
  };

  // ---- 신뢰 데이터 ----
  const rows = live.map(p => ({ p, kind: kindOf(p), n: refCount(p, SITE_URL), dd: dataDate(p, formatDate), up: formatDate(p.updated || p.date) }));
  const cnt = k => rows.filter(r => r.kind === k).length;
  const totalRefs = rows.reduce((s, r) => s + r.n, 0);
  const lastUp = rows.map(r => String(r.p.updated || r.p.date)).sort().pop();
  const affN = rows.filter(r => r.p.affiliate).length;
  const trustStats = `<div class="hub-trust"><div><b>${rows.length}</b><span>공개한 글</span></div><div><b>${totalRefs}</b><span>글 끝에 단 원문 출처 링크</span></div><div><b>${cnt('official') + cnt('pick')}</b><span>공식자료 정리·시험 수치 비교 글</span></div><div><b>${esc(formatDate(lastUp))}</b><span>마지막 수정일</span></div></div>`;
  const trustHome = `<section class="hub-sec" aria-labelledby="hub-tr-h"><div class="hub-h"><div><small>TRUST DATA</small><h2 id="hub-tr-h">이 사이트의 근거 현황</h2></div><a class="hub-more" href="/trust/">글별로 보기</a></div>${trustStats}
<p class="hub-trust-note">숫자는 글 파일에서 자동으로 센 값입니다. 공식자료·보도 종합 ${cnt('mixed')}편, 보도 종합 ${cnt('media')}편${affN ? `, 제휴 링크가 있는 글 ${affN}편` : ', 제휴 링크 없음'}. 직접 시험한 글은 없습니다.</p></section>`;

  const about = (title, text, links) => `<section class="hub-sec"><div class="hub-about"><div><h2>${esc(title)}</h2><p>${esc(text)}</p></div><nav aria-label="운영 정보">${links.map(([u, t]) => `<a href="${u}">${esc(t)}</a>`).join('')}</nav></div></section>`;

  // ---- /trust/ 페이지 본문 ----
  const trustBody = (others) => {
    const sorted = rows.slice().sort((a, b) => String(b.p.updated || b.p.date).localeCompare(String(a.p.updated || a.p.date)));
    return `<p>이 페이지는 ${esc(me.brand)}에 공개한 글 ${rows.length}편의 <b>근거 종류, 원문 출처 수, 정보 기준일, 제휴 여부</b>를 글 파일에서 자동으로 모은 표입니다. 글을 고치면 다음 배포 때 함께 바뀝니다. (집계 ${esc(formatDate(new Date().toISOString()))})</p>
${trustStats}
<h2>글 성격은 이렇게 나눕니다</h2>
<ul>${Object.entries(KIND).map(([k, [l, d]]) => `<li><span class="kind kind-${k === 'pick' ? 'official' : k}">${l}</span> ${esc(d)} — ${cnt(k)}편</li>`).join('')}</ul>
<p>판단은 글 머리의 「검증 정보」 근거 항목을 기준으로 합니다. 공공기관·제조사·주최 기관 자료만 있으면 공식자료 정리, 언론 보도가 섞이면 종합으로 표시합니다. 이 사이트는 제품이나 서비스를 직접 시험하지 않습니다.</p>
<h2>글별 근거 표</h2>
<div class="hub-table-wrap"><table class="hub-table"><thead><tr><th>글</th><th>분류</th><th>글 성격</th><th>원문 출처</th><th>정보 기준일</th><th>마지막 수정</th><th>제휴</th></tr></thead><tbody>
${sorted.map(r => `<tr><td><a href="/p/${esc(r.p.slug)}/">${esc(r.p.title)}</a></td><td>${esc(r.p.category)}</td><td><span class="kind kind-${r.kind === 'pick' ? 'official' : r.kind}">${KIND[r.kind][0]}</span></td><td class="n">${r.n}곳</td><td class="n">${esc(r.dd)}</td><td class="n">${esc(r.up)}</td><td>${r.p.affiliate ? '있음' : '없음'}</td></tr>`).join('')}
</tbody></table></div>
<h2>광고·제휴 투명성</h2>
<p>${affN ? `제휴 링크가 있는 글은 ${affN}편이며, 글 머리와 링크 옆에 표시합니다. 구매하면 수수료를 받지만 선정과 순위에는 영향을 주지 않습니다. 제품 협찬은 받지 않습니다.` : '이 사이트의 글에는 제휴 링크와 협찬이 없습니다.'} 자세한 기준은 ${others.map(([u, t]) => `<a href="${u}">${esc(t)}</a>`).join(' · ')}에 있습니다.</p>
<h2>다른 분야의 신뢰 데이터</h2>
<ul>${SITES.filter(s => s !== me).map(s => `<li><a href="${s.url}/trust/">${esc(s.brand)} (${esc(s.name)})</a></li>`).join('')}</ul>`;
  };

  // ---- /search/ 통합 검색 ----
  const searchBody = (hotdeal) => {
    const eg = kw.slice(0, 5);
    return `<form class="sr-form" role="search" onsubmit="return false"><input id="sr-q" type="search" placeholder="쇼핑·교육·스포츠·디지털 글을 한 번에 검색" aria-label="4개 분야 통합 검색" autocomplete="off"></form>
<p class="sr-eg">${eg.length ? '예: ' + eg.map(e => `<button type="button" class="sr-chip">${esc(e)}</button>`).join('') : ''}</p>
<p class="sr-scope" id="sr-scope"></p>
<p class="sr-info" id="sr-info" aria-live="polite"></p><ul class="sr-list" id="sr-list"></ul>
${hotdeal ? '<p class="sr-deal" id="sr-deal" hidden></p>' : ''}
<p class="pf-note">제목·설명·주제어에서 글자를 찾는 검색입니다. 질문을 이해해 답을 만들어 주는 AI 검색은 아닙니다.</p>
<style>.sr-form input{width:100%;font:inherit;font-size:1.05rem;padding:14px 16px;border:1px solid var(--line);border-bottom:2px solid var(--charcoal);border-radius:2px;background:var(--surface)}.sr-eg{margin:12px 0 4px;font-size:.85rem;color:var(--ink-muted)}.sr-chip{font:inherit;font-size:.82rem;margin:4px 6px 0 0;padding:6px 11px;border:1px solid var(--line);background:var(--surface);border-radius:2px;cursor:pointer;color:var(--ink-sub)}.sr-scope{font-size:.78rem;color:var(--ink-muted)}.sr-info{font-size:.88rem;color:var(--ink-muted)}.sr-list{list-style:none;padding:0!important}.sr-list li{padding:14px 0;border-bottom:1px solid var(--line);margin:0!important}.sr-list a{font-weight:700;text-decoration:none;color:var(--ink)}.sr-list small{display:block;color:var(--ink-muted);margin-top:4px;line-height:1.5}.sr-list em{font-style:normal;font-size:.72rem;font-weight:700;color:var(--gold-ink);margin-right:6px}.sr-list .st{display:inline-block;font-size:.7rem;font-weight:700;padding:0 6px;margin-right:6px;border:1px solid var(--line);color:var(--ink-sub)}</style>
<script>(function(){var S=${JSON.stringify(SITES.map(s => ({ k: s.key, n: s.name, u: s.url, me: s === me })))};var I=[],ok=[],q=document.getElementById('sr-q'),L=document.getElementById('sr-list'),N=document.getElementById('sr-info'),C=document.getElementById('sr-scope'),H=document.getElementById('sr-deal');
function e(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function run(){var v=q.value.trim().toLowerCase();try{history.replaceState(null,'',v?'?q='+encodeURIComponent(q.value.trim()):location.pathname)}catch(x){}
C.textContent=ok.length?'검색 범위: '+ok.join(' · ')+' (글 '+I.length+'편)':'';
if(!v){L.innerHTML='';N.textContent='';if(H)H.hidden=true;return}
var ws=v.split(/\\s+/),r=I.map(function(p){var t=p.t.toLowerCase(),all=(p.t+' '+p.d+' '+p.c+' '+p.k).toLowerCase(),sc=0;for(var i=0;i<ws.length;i++){var w=ws[i];if(all.indexOf(w)<0)return null;sc+=t.indexOf(w)>-1?3:1}return{p:p,s:sc+(p.y||0)+(p.me?.5:0)}}).filter(Boolean).sort(function(a,b){return b.s-a.s});
N.textContent=r.length?'“'+q.value.trim()+'” 관련 글 '+r.length+'편':'“'+q.value.trim()+'”에 맞는 글이 아직 없습니다. 단어를 줄이거나 다른 말로 찾아보세요.';
L.innerHTML=r.slice(0,60).map(function(o){var p=o.p;return '<li><span class="st">'+e(p.sn)+'</span>'+(p.y?'<em>비교·추천</em>':'')+'<a href="'+e(p.href)+'">'+e(p.t)+'</a><small>'+e(p.c)+(p.m?' · 수정 '+e(p.m):'')+' — '+e(p.d)+'</small></li>'}).join('');
if(H){H.hidden=false;H.innerHTML='<a href="/hotdeals/?q='+encodeURIComponent(q.value.trim())+'">“'+e(q.value.trim())+'” 할인 상품은 오늘의 핫딜에서 찾기 &rarr;</a> <small>(제휴 링크)</small>'}}
q.addEventListener('input',run);[].forEach.call(document.querySelectorAll('.sr-chip'),function(b){b.onclick=function(){q.value=b.textContent;run()}});
try{var q0=new URLSearchParams(location.search).get('q');if(q0)q.value=q0}catch(x){}
var left=S.length;S.forEach(function(s){fetch((s.me?'':s.u)+'/search.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){d.forEach(function(p){p.sn=s.n;p.me=s.me;p.href=/^https?:/.test(p.u)?p.u:(s.me?'':s.u)+p.u;I.push(p)});ok.push(s.n)}).catch(function(){}).then(function(){if(--left===0&&!I.length)N.textContent='검색 목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.';run()})})})();</script>`;
  };
  const searchIndex = extra => live.map(p => ({ u: `/p/${p.slug}/`, t: p.title, d: p.desc, c: p.category, y: p.type === '추천' ? 1 : 0, m: formatDate(p.updated || p.date),
    k: [getField(p.text, 'keyword'), getField(p.text, 'related')].join(' ') })).concat(extra || []);

  return { SITES, me, data, heroExtra, coverCard, cover, todayList, headerSearch, services, insight, labTeaser, trustHome, about, trustBody, searchBody, searchIndex, kindOf };
};
module.exports.SITES = SITES;
