// BRANDAI HUB 2.0 — 상품 데이터(data/)로 새 경로 페이지를 만듭니다. 기존 글·주소는 건드리지 않습니다.
// 새 주소: /products/  /products/<상품>/  /compare/<분류>/  /tools/  /tools/humidifier-electricity/
// build.js 가 마지막에 불러 쓰고, 돌려준 주소를 sitemap 에 더합니다.
const fs = require('fs');
const path = require('path');

const won = n => (n == null || n === '' ? '' : Number(n).toLocaleString('ko-KR') + '원');
const num = v => { const m = String(v == null ? '' : v).match(/[\d.]+/); return m ? Number(m[0]) : null; };
const STATUS = { verified: '검증됨', partially_verified: '일부 검증', unverified: '미확인', expired: '기간 지남' };
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

module.exports = function buildPlatform({ OUT, SITE_URL, SITE_NAME, esc, trustPage, posts }) {
  if (!fs.existsSync('data/categories.json')) return [];
  const cats = JSON.parse(fs.readFileSync('data/categories.json', 'utf8'));
  const prods = fs.readdirSync('data/products').filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(fs.readFileSync(path.join('data/products', f), 'utf8')));
  const postBy = new Map(posts.map(p => [p.slug, p]));
  const postLink = s => postBy.has(s) ? `<a href="/p/${s}/">${esc(postBy.get(s).title)}</a>` : '';
  const urls = [];
  const write = (rel, html) => {
    fs.mkdirSync(path.join(OUT, rel), { recursive: true });
    fs.writeFileSync(path.join(OUT, rel, 'index.html'), html);
    urls.push(`${SITE_URL}/${rel}/`);
  };
  const crumbs = list => ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: list.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE_URL + u })) });
  const CSS = `<style>.pf-note{font-size:.85rem;color:var(--ink-muted);line-height:1.6}.pf-badge{display:inline-block;font-size:.75rem;padding:2px 8px;border-radius:99px;background:#e8f1ea;color:#1d5b33;margin-left:6px;vertical-align:middle}.pf-badge.x{background:#f3eee4;color:#7a5a12}.pf-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin:16px 0}.pf-card{border:1px solid var(--line);border-radius:14px;padding:14px;background:#fff}.pf-card h3{font-size:1rem;margin:0 0 6px}.pf-card h3 a{color:var(--ink);text-decoration:none}.pf-card dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:.88rem;margin:8px 0 0}.pf-card dt{color:var(--ink-muted)}.pf-card dd{margin:0;text-align:right;font-variant-numeric:tabular-nums}.pf-tag{font-size:.75rem;color:var(--ink-muted)}.pf-pick{display:flex;gap:8px;align-items:center;font-size:.85rem;margin-top:10px}.pf-bar{position:sticky;bottom:0;background:#101d30;color:#fff;padding:10px 14px;border-radius:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;z-index:5}.pf-bar button{background:#fff;color:#101d30;border:0;border-radius:8px;padding:8px 14px;font-weight:700}.pf-bar button[disabled]{opacity:.5}.pf-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}.pf-ctl select,.pf-form input,.pf-form select{font-size:1rem;padding:8px;border:1px solid var(--line);border-radius:8px}.pf-cmp{display:grid;gap:10px;margin-top:14px}.pf-row{border:1px solid var(--line);border-radius:12px;padding:10px 12px}.pf-row b{display:block;font-size:.85rem;color:var(--ink-muted);margin-bottom:6px}.pf-row ul{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px}.pf-row li{font-size:.9rem}.pf-row li span{display:block;font-size:.75rem;color:var(--ink-muted)}.pf-row li.best{font-weight:700;color:#1d5b33}.pf-form{display:grid;gap:12px;max-width:520px}.pf-form label{display:grid;gap:4px;font-size:.9rem}.pf-out{border:2px solid #101d30;border-radius:14px;padding:14px;margin-top:14px;font-size:1.05rem}.pf-out strong{font-size:1.4rem}.pf-hero{background:#101d30;color:#fff;border-radius:16px;padding:18px;margin:0 0 18px}.pf-hero,.pf-hero strong,.pf-hero a{color:#fff!important}</style>`;
  const page = (rel, title, desc, body) => write(rel, trustPage({ slug: rel, title, desc, body: CSS + body }));

  for (const c of cats) {
    const list = prods.filter(p => p.category_id === c.id);
    if (!list.length) continue;
    const F = c.fields;
    const fieldVal = (p, k) => {
      const v = p.specifications[k];
      if (v == null || v === '' || v === 0 && k === 'annual_filter_krw') return k === 'annual_filter_krw' ? '없음' : '';
      const unit = (F.find(f => f[0] === k) || [])[2] || '';
      return unit === '원' ? won(v) : `${v}${unit}`;
    };
    const price = p => (p.offers && p.offers[0]) || {};
    const yearCost = p => (p.specifications.annual_electricity_krw || 0) + (p.specifications.annual_filter_krw || 0);
    // 지표별 순위(값이 같은 제품은 같은 순위)
    const METRICS = [
      ['hum', '1시간 가습량', p => num(p.specifications.humidification_ml_h), 'high', v => `${v}ml`],
      ['noise', '소음', p => p.specifications.noise_db, 'low', v => `${v}dB`],
      ['elec', '연간 전기요금', p => p.specifications.annual_electricity_krw, 'low', won],
      ['price', '시험 당시 가격', p => price(p).price, 'low', won],
    ];
    const rankOf = (p, m) => { const v = m[2](p); return 1 + list.filter(x => (m[3] === 'high' ? m[2](x) > v : m[2](x) < v)).length; };
    const N = list.length;

    const prosCons = p => {
      const pros = [], cons = [], good = [], bad = [];
      for (const m of METRICS) {
        const r = rankOf(p, m), v = m[2](p); if (v == null) continue;
        const raw = m[0] === 'hum' ? p.specifications.humidification_ml_h + 'ml' : m[4](v);
        const word = { hum: ['많은', '적은'], noise: ['조용한', '시끄러운'], elec: ['적게 드는', '많이 드는'], price: ['낮은', '높은'] }[m[0]];
        if (r <= 3) pros.push(`${m[1]} ${raw} — ${N}개 중 ${r === 1 ? '가장' : r + '번째로'} ${word[0]} 편`);
        const rr = 1 + list.filter(x => (m[3] === 'high' ? m[2](x) < v : m[2](x) > v)).length;
        if (rr <= 3) cons.push(`${m[1]} ${raw} — ${N}개 중 ${rr === 1 ? '가장' : rr + '번째로'} ${word[1]} 편`);
      }
      const s = p.specifications;
      if (s.annual_filter_krw > 0) cons.push(`필터비가 1년에 ${won(s.annual_filter_krw)} 따로 듭니다`);
      if (s.noise_peak_db) cons.push(`물을 끓이는 처음 몇 분은 최대 ${s.noise_peak_db}dB까지 커집니다`);
      if (s.annual_filter_krw === 0 || s.annual_filter_krw == null) pros.push('시험 기준 1년 필터비가 들지 않습니다');
      const hr = rankOf(p, METRICS[0]), nz = s.noise_db;
      if (hr <= 4) good.push('거실처럼 넓은 공간, 빠르게 습도를 올려야 할 때'); if (hr > N - 4) good.push('원룸·작은 침실'), bad.push('넓은 거실 한 대로 가습');
      if (nz <= 39) good.push('잘 때 켜 두는 침실'); if (nz >= 46) bad.push('소음에 민감한 침실');
      if (s.air_purifier_combo) good.push('공기청정기를 따로 두지 않는 집'), bad.push('가습만 필요한 집(가격·필터비 부담)');
      if (s.annual_electricity_krw >= 70000) bad.push('전기요금을 아껴야 하는 집');
      if (s.annual_electricity_krw <= 6000) good.push('전기요금을 아끼고 싶은 집');
      return { pros, cons, good, bad };
    };

    // ----- 상품 상세 -----
    for (const p of list) {
      const o = price(p), pc = prosCons(p);
      const rows = F.map(([k, label]) => { const v = fieldVal(p, k); return v ? `<tr><th>${esc(label)}</th><td>${esc(v)}</td></tr>` : ''; }).join('');
      const others = list.filter(x => x !== p && x.specifications.humidifier_type === p.specifications.humidifier_type);
      const ul = a => a.length ? '<ul>' + a.map(t => `<li>${esc(t)}</li>`).join('') + '</ul>' : '<p class="pf-note">해당 없음</p>';
      const body = `<p>${esc(p.description)} <span class="pf-badge${p.verification_status === 'verified' ? '' : ' x'}">${STATUS[p.verification_status] || '미확인'}</span></p>
<div class="pf-hero"><strong>${esc(p.name)}</strong><br>1년 유지비(전기요금+필터비) <strong>${won(yearCost(p))}</strong> · ${esc(p.specifications.humidifier_type)}<br><span class="pf-note" style="color:#cbd5e1">시험 당시 가격 ${won(o.price)} (${esc(o.last_checked_at)} 소비자원 구입가) · 현재 판매가는 확인하지 않았습니다</span></div>
<h2>주요 사양과 시험 결과</h2><table><tbody><tr><th>브랜드·모델</th><td>${esc(p.brand)} ${esc(p.model)}</td></tr>${rows}<tr><th>안전성</th><td>${p.specifications.safety_pass ? '소비자원 안전성 기준 적합' : '확인 안 됨'}</td></tr></tbody></table>
${(p.notes || []).map(n => `<p class="pf-note">※ ${esc(n)}</p>`).join('')}<p class="pf-note">${esc(c.assumption)}</p>
<h2>장점</h2>${ul(pc.pros)}<h2>단점</h2>${ul(pc.cons)}
<h2>이런 곳에 맞습니다</h2>${ul(pc.good)}<h2>이런 곳엔 맞지 않을 수 있습니다</h2>${ul(pc.bad)}
<p class="pf-note">장단점은 소비자원 측정값을 같은 시험의 ${N}개 제품과 비교해 자동으로 정리한 것입니다. 직접 써 본 후기가 아닙니다.</p>
<h2>비교·계산</h2><ul><li><a href="/compare/${c.slug}/">${esc(c.name)} ${N}개 한 번에 비교하기</a></li><li><a href="/tools/humidifier-electricity/?p=${esc(p.slug)}">이 제품 전기요금 내 사용 시간으로 계산하기</a></li>${others.length ? `<li>같은 ${esc(p.specifications.humidifier_type)}: ${others.map(x => `<a href="/products/${x.slug}/">${esc(x.name)}</a>`).join(', ')}</li>` : ''}</ul>
<h2>관련 글</h2><ul>${(p.related_posts || []).map(s => postLink(s)).filter(Boolean).map(a => `<li>${a}</li>`).join('')}</ul>
<h2>데이터 출처</h2><ul>${p.sources.map(s => `<li><a href="${esc(s.source_url)}" rel="nofollow noopener" target="_blank">${esc(s.title)}</a>${s.published ? ` (${esc(s.published)})` : ''} — 확인일 ${esc(s.checked_at)}</li>`).join('')}</ul>
<p class="pf-note">구매 링크: 아직 연결하지 않았습니다. 제휴 링크를 연결하면 이 자리에 '제휴 링크' 표시와 함께 넣습니다. 정보 기준일: ${esc(p.updated_at)}</p>
${crumbs([['홈', '/'], ['상품 비교', '/products/'], [c.name, `/compare/${c.slug}/`], [p.name, `/products/${p.slug}/`]])}`;
      page(`products/${p.slug}`, `${p.name} 가습기 시험 결과·유지비·장단점`,
        `${p.name}(${p.specifications.humidifier_type}) 소비자원 시험 결과: 가습량 ${p.specifications.humidification_ml_h}ml/h, 소음 ${p.specifications.noise_db}dB, 1년 유지비 ${won(yearCost(p))}. 장단점과 맞는 공간을 정리했습니다.`, body);
    }

    // ----- 분류 비교 (/compare/<분류>/) -----
    const data = list.map(p => ({ s: p.slug, n: p.name, t: p.specifications.humidifier_type, h: p.specifications.humidification_ml_h, hn: num(p.specifications.humidification_ml_h), z: p.specifications.noise_db, zp: p.specifications.noise_peak_db || null, e: p.specifications.annual_electricity_krw, f: p.specifications.annual_filter_krw || 0, y: yearCost(p), pr: price(p).price }));
    const cards = list.map(p => `<div class="pf-card" data-s="${esc(p.slug)}"><span class="pf-tag">${esc(p.specifications.humidifier_type)}${p.specifications.air_purifier_combo ? ' · 공기청정 겸용' : ''}</span><h3><a href="/products/${p.slug}/">${esc(p.name)}</a></h3><dl><dt>가습량</dt><dd>${esc(p.specifications.humidification_ml_h)}ml</dd><dt>소음</dt><dd>${p.specifications.noise_db}dB${p.specifications.noise_peak_db ? ` (${p.specifications.noise_peak_db})` : ''}</dd><dt>전기요금/년</dt><dd>${won(p.specifications.annual_electricity_krw)}</dd><dt>필터비/년</dt><dd>${p.specifications.annual_filter_krw ? won(p.specifications.annual_filter_krw) : '없음'}</dd><dt>1년 유지비</dt><dd><b>${won(yearCost(p))}</b></dd><dt>시험 당시 가격</dt><dd>${won(price(p).price)}</dd></dl><label class="pf-pick"><input type="checkbox" value="${esc(p.slug)}"> 비교에 담기</label></div>`).join('');
    const cmpBody = `<p>${esc(c.intro)}</p>
<div class="pf-ctl"><label>정렬 <select id="pf-sort"><option value="y">1년 유지비 적은 순</option><option value="e">전기요금 적은 순</option><option value="z">조용한 순</option><option value="h">가습량 많은 순</option><option value="pr">시험 당시 가격 낮은 순</option></select></label><label>방식 <select id="pf-type"><option value="">전체</option>${[...new Set(list.map(p => p.specifications.humidifier_type))].map(t => `<option>${esc(t)}</option>`).join('')}</select></label></div>
<div class="pf-cards" id="pf-cards">${cards}</div>
<div class="pf-bar"><span id="pf-cnt">2~5개를 골라 비교하세요</span><button id="pf-go" disabled>비교하기</button></div>
<div id="pf-cmp" class="pf-cmp" hidden></div>
<p class="pf-note">${esc(c.assumption)} 가격은 2025년 4월 소비자원 구입가이며 지금 판매가와 다를 수 있습니다. 13개 제품 모두 안전성 기준에 맞았습니다.</p>
<h2>먼저 읽어 보면 좋은 글</h2><ul>${c.guides.map(postLink).filter(Boolean).map(a => `<li>${a}</li>`).join('')}<li><a href="/tools/humidifier-electricity/">가습기 전기요금 계산기</a></li></ul>
<h2>데이터 출처</h2><p class="pf-note"><a href="${esc(list[0].sources[0].source_url)}" rel="nofollow noopener" target="_blank">${esc(list[0].sources[0].title)}</a> (${esc(list[0].sources[0].published)}), 일부 사양은 제조사 공식 페이지. 확인일 ${esc(list[0].sources[0].checked_at)}</p>
<script>(function(){var D=${JSON.stringify(data).replace(/</g, '\\u003c')},K='bah-pref-sort',W=function(n){return Number(n).toLocaleString('ko-KR')+'원'};var g=document.getElementById('pf-cards'),so=document.getElementById('pf-sort'),ty=document.getElementById('pf-type'),go=document.getElementById('pf-go'),cnt=document.getElementById('pf-cnt'),out=document.getElementById('pf-cmp');try{var sv=localStorage.getItem(K);if(sv)so.value=sv}catch(e){}
function by(s){for(var i=0;i<D.length;i++)if(D[i].s===s)return D[i]}
function draw(){var k=so.value,hi=k==='h'||k==='hn';var key=k==='h'?'hn':k;var cs=[].slice.call(g.children);cs.sort(function(a,b){var x=by(a.dataset.s)[key],y=by(b.dataset.s)[key];return hi?y-x:x-y});cs.forEach(function(c){c.hidden=!!ty.value&&by(c.dataset.s).t!==ty.value;g.appendChild(c)});try{localStorage.setItem(K,so.value)}catch(e){}}
function sel(){return [].slice.call(g.querySelectorAll('input:checked')).map(function(i){return i.value})}
g.addEventListener('change',function(e){var s=sel();if(s.length>5){e.target.checked=false;s=sel();cnt.textContent='최대 5개까지 고를 수 있어요'}else cnt.textContent=s.length+'개 선택됨'+(s.length<2?' (2개 이상)':'');go.disabled=s.length<2});
go.addEventListener('click',function(){var L=sel().map(by),R=[['방식','t'],['1시간 가습량','hn',1,function(p){return p.h+'ml'}],['소음','z',0,function(p){return p.z+'dB'+(p.zp?' (최대 '+p.zp+')':'')}],['연간 전기요금','e',0,function(p){return W(p.e)}],['연간 필터비','f',0,function(p){return p.f?W(p.f):'없음'}],['1년 유지비','y',0,function(p){return W(p.y)}],['시험 당시 가격','pr',0,function(p){return W(p.pr)}]];
out.innerHTML=R.map(function(r){var vals=L.map(function(p){return p[r[1]]}),best=r.length>2?(r[2]?Math.max.apply(0,vals):Math.min.apply(0,vals)):null;return '<div class="pf-row"><b>'+r[0]+'</b><ul>'+L.map(function(p){var v=r[3]?r[3](p):p[r[1]];return '<li'+(best!==null&&p[r[1]]===best?' class="best"':'')+'><span>'+p.n.replace(/[<>&]/g,'')+'</span>'+v+'</li>'}).join('')+'</ul></div>'}).join('')+'<p class="pf-note">굵은 초록 글씨가 고른 제품 중 가장 유리한 값입니다.</p>';out.hidden=false;out.scrollIntoView({behavior:'smooth'})});
so.addEventListener('change',draw);ty.addEventListener('change',draw);draw()})();</script>
${ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: `${c.name} 비교`, itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/products/${p.slug}/`, name: p.name })) })}
${crumbs([['홈', '/'], ['상품 비교', '/products/'], [c.name, `/compare/${c.slug}/`]])}`;
    page(`compare/${c.slug}`, `${c.name} ${N}개 비교 — 가습량·소음·1년 유지비`, `소비자원이 시험한 ${c.name} ${N}개를 가습량, 소음, 전기요금, 필터비, 1년 유지비로 비교하고 2~5개를 골라 나란히 볼 수 있습니다.`, cmpBody);

    // ----- 가습기 전기요금 계산기 -----
    if (c.id === 'humidifier') {
      const opts = data.map(d => `<option value="${esc(d.s)}" data-e="${d.e}">${esc(d.n)} (${esc(d.t)}, 연 ${won(d.e)})</option>`).join('');
      const calc = `<p>소비자원 시험값을 바탕으로, 내 사용 시간과 요금 단가에 맞춰 가습기 전기요금을 다시 계산합니다. 제품을 고르지 않으면 소비전력(W)으로 직접 계산할 수 있습니다.</p>
<form class="pf-form" onsubmit="return false"><label>제품 <select id="c-p"><option value="">직접 입력(소비전력)</option>${opts}</select></label>
<label id="c-wl">소비전력(W) <input id="c-w" type="number" inputmode="decimal" value="30" min="1"></label>
<label>하루 사용 시간 <input id="c-h" type="number" inputmode="decimal" value="8" min="0" max="24" step="0.5"></label>
<label>사용 개월 수 <input id="c-m" type="number" inputmode="decimal" value="6" min="0" max="12" step="1"></label>
<label>1kWh 요금(원) <input id="c-r" type="number" inputmode="decimal" value="160" min="1"></label></form>
<div class="pf-out" id="c-out"></div>
<h2>계산 방법과 가정</h2><ul><li><b>제품을 고르면:</b> 소비자원 연간 전기요금(하루 8시간·6개월·1kWh 160원 기준)에 (내 사용 시간 ÷ 8) × (내 개월 수 ÷ 6) × (내 단가 ÷ 160)을 곱합니다.</li><li><b>직접 입력하면:</b> 소비전력(W) × 하루 시간 × (개월 수 × 30일) ÷ 1000 = 사용 전력량(kWh), 여기에 단가를 곱합니다.</li><li>가열식은 물을 끓일 때 전력을 많이 써서 실제 평균 소비전력이 정격 전력과 다를 수 있습니다. 제품을 골라 계산하는 편이 시험값에 가깝습니다.</li><li>주택용 전기는 누진제라 집 전체 사용량에 따라 1kWh 단가가 달라집니다. 실제 요금은 한전 고지서 기준으로 확인하세요.</li></ul>
<h2>함께 보면 좋은 글</h2><ul><li><a href="/compare/humidifier/">가습기 13개 비교</a></li>${['humidifier-type-comparison-guide', 'heater-electricity-bill-calculation', 'winter-indoor-humidity-humidifier'].map(postLink).filter(Boolean).map(a => `<li>${a}</li>`).join('')}</ul>
<script>(function(){var $=function(i){return document.getElementById(i)},W=function(n){return Math.round(n).toLocaleString('ko-KR')+'원'};var q=new URLSearchParams(location.search).get('p');if(q)$('c-p').value=q;
function run(){var o=$('c-p').selectedOptions[0],h=+$('c-h').value||0,m=+$('c-m').value||0,r=+$('c-r').value||0,v,kwh;$('c-wl').hidden=!!o.value;if(o.value){v=(+o.dataset.e)*(h/8)*(m/6)*(r/160);kwh=v/r}else{kwh=(+$('c-w').value||0)*h*m*30/1000;v=kwh*r}
$('c-out').innerHTML='예상 전기요금 <strong>'+W(v)+'</strong><br><span class="pf-note">한 달 약 '+W(m?v/m:0)+' · 사용 전력량 약 '+(Math.round(kwh*10)/10)+'kWh</span>'}
['c-p','c-w','c-h','c-m','c-r'].forEach(function(i){$(i).addEventListener('input',run)});run()})();</script>
${crumbs([['홈', '/'], ['계산기', '/tools/'], ['가습기 전기요금 계산기', '/tools/humidifier-electricity/']])}`;
      page('tools/humidifier-electricity', '가습기 전기요금 계산기 — 제품별·사용 시간별', '소비자원이 시험한 가습기 13개 중 하나를 고르거나 소비전력을 넣으면 하루 사용 시간·개월 수·요금 단가에 맞춘 전기요금을 계산합니다. 계산식과 가정을 함께 보여 줍니다.', calc);
    }
  }

  // ----- 목록 페이지 -----
  const catList = cats.filter(c => prods.some(p => p.category_id === c.id));
  page('products', '상품 비교 — 공공 시험 데이터로 보는 제품 비교', `${SITE_NAME}가 공공기관 시험과 제조사 공식 자료로 확인한 제품을 같은 기준으로 비교합니다.`,
    `<p>공공기관 비교시험과 제조사 공식 페이지에서 확인한 수치만 씁니다. 확인하지 못한 값은 비워 두고, 가격은 확인한 날짜를 함께 적습니다.</p>${catList.map(c => { const l = prods.filter(p => p.category_id === c.id); return `<h2><a href="/compare/${c.slug}/">${esc(c.name)} ${l.length}개 비교</a></h2><p>${esc(c.intro)}</p><ul>${l.map(p => `<li><a href="/products/${p.slug}/">${esc(p.name)}</a> <span class="pf-tag">${esc(p.specifications.humidifier_type || '')}</span></li>`).join('')}</ul>`; }).join('')}
<h2>계산기</h2><ul><li><a href="/tools/humidifier-electricity/">가습기 전기요금 계산기</a></li></ul>${crumbs([['홈', '/'], ['상품 비교', '/products/']])}`);
  page('tools', '생활비 계산기', '가전제품 전기요금과 유지비를 내 사용 조건으로 계산하는 도구 모음입니다.',
    `<p>입력값을 바꿔 가며 계산할 수 있고, 계산식과 가정을 함께 보여 줍니다.</p><ul><li><a href="/tools/humidifier-electricity/">가습기 전기요금 계산기</a> — 소비자원 시험 13개 제품 또는 소비전력으로 계산</li></ul><p>공기청정기 연간 유지비, 정수기 구매·렌탈 비교 계산기는 준비 중입니다.</p>${crumbs([['홈', '/'], ['계산기', '/tools/']])}`);

  // 비교 엔진·추천 엔진이 쓸 데이터 (공개 사양만, 제휴 URL 없음)
  fs.writeFileSync(path.join(OUT, 'products.json'), JSON.stringify(prods.map(p => ({ slug: p.slug, name: p.name, brand: p.brand, model: p.model, category: p.category_id, spec: p.specifications, price: (p.offers[0] || {}).price || null, price_at: (p.offers[0] || {}).last_checked_at || '', status: p.verification_status }))));
  return urls;
};
