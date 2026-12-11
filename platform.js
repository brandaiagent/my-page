// BRANDAI HUB 2.0 — 상품 데이터(data/)로 새 경로 페이지를 만듭니다. 기존 글·주소는 건드리지 않습니다.
// 새 주소: /products/  /products/<상품>/  /compare/<분류>/  /tools/  /tools/humidifier-electricity/
// 분류마다 비교 항목은 data/categories.json 의 fields 로 정합니다.
//   k=사양 키, l=이름, u=단위, dir=high|low(순위 매길 방향), w=[좋은 쪽 말, 나쁜 쪽 말], grade=우수/양호/보통 등급, card=카드에 표시, hero=대표 지표, zero=0일 때 표시, bool=[참,거짓]
// build.js 가 마지막에 불러 쓰고, 돌려준 주소를 sitemap 에 더합니다.
const fs = require('fs');
const path = require('path');

const won = n => (n == null || n === '' ? '' : Number(n).toLocaleString('ko-KR') + '원');
const num = v => { const m = String(v == null ? '' : v).match(/[\d.]+/); return m ? Number(m[0]) : null; };
const GRADE = { '상대적 우수': 3, '우수': 3, '양호': 2, '보통': 1, '미흡': 0, '기준 충족': 1, '기준 미달': 0 };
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
  const CSS = `<style>.pf-note{font-size:.85rem;color:var(--ink-muted);line-height:1.6}.pf-badge{display:inline-block;font-size:.75rem;padding:2px 8px;border-radius:3px;background:#efe7d8;color:#8f693b;margin-left:6px;vertical-align:middle}.pf-badge.x{background:#f3eee4;color:#7a5a12}.pf-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin:16px 0}.pf-card{border:1px solid #e2d6bf;border-radius:4px;padding:14px;background:#fff}#content-area .pf-card h3{font-size:1.02rem;margin:4px 0 6px!important;padding:0!important;border:0!important;line-height:1.4}#content-area .pf-card h3 a{color:#1c1a17!important;text-decoration:none}#content-area .pf-card h3 a:hover{color:#8f693b!important}.pf-card input,.pf-pick input{accent-color:#b58b55;width:18px;height:18px}.pf-cat b{color:#1c1a17}.pf-disc{font-size:.78rem;line-height:1.55;color:#6b6358;background:#fbf8f2;border:1px solid #e2d6bf;border-radius:4px;padding:8px 10px;margin:0 0 14px}.pf-buy{display:block;text-align:center;background:#b58b55;color:#fff!important;text-decoration:none!important;font-weight:700;border-radius:4px;padding:12px;margin:12px 0 0}.pf-buy-s{display:inline-block;margin-top:8px;font-size:.8rem;color:#8f693b!important;text-decoration:none!important;font-weight:700}.pf-img{display:block;width:100%;max-width:360px;aspect-ratio:1/1;object-fit:contain;background:#fff;border:1px solid #e2d6bf;border-radius:4px;margin:0 auto 16px}.pf-thumb{float:right;width:64px;height:64px;object-fit:contain;margin:0 0 6px 8px;border:1px solid #efe7d8;border-radius:3px;background:#fff}.pf-memo{border-left:3px solid #b58b55;padding:4px 0 4px 12px;margin:8px 0}.pf-memo p{margin:4px 0}.pf-hero .pf-note{color:#6b6358}.pf-card dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:.88rem;margin:8px 0 0}.pf-card dt{color:var(--ink-muted)}.pf-card dd{margin:0;text-align:right;font-variant-numeric:tabular-nums}.pf-tag{font-size:.75rem;color:var(--ink-muted)}.pf-pick{display:flex;gap:8px;align-items:center;font-size:.85rem;margin-top:10px}.pf-bar{position:sticky;bottom:0;background:#1c1a17;color:#fff;padding:10px 14px;border-radius:4px;display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;z-index:5}.pf-bar button{background:#b58b55;color:#fff;border:0;border-radius:3px;padding:8px 14px;font-weight:700}.pf-bar button[disabled]{opacity:.5}.pf-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}.pf-ctl select,.pf-form input,.pf-form select{font-size:1rem;padding:8px;border:1px solid #d9ccb3;border-radius:3px;background:#fff}.pf-cmp{display:grid;gap:10px;margin-top:14px}.pf-row{border:1px solid #e2d6bf;border-radius:4px;background:#fff;padding:10px 12px}.pf-row b{display:block;font-size:.85rem;color:var(--ink-muted);margin-bottom:6px}.pf-row ul{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px}.pf-row li{font-size:.9rem}.pf-row li span{display:block;font-size:.75rem;color:var(--ink-muted)}.pf-row li.best{font-weight:700;color:#8f693b}.pf-form{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;max-width:520px}.pf-form input,.pf-form select{width:100%;max-width:100%;min-width:0;box-sizing:border-box}.pf-form label{display:grid;gap:4px;font-size:.9rem}.pf-out{border:1px solid #d9ccb3;background:#fbf8f2;border-radius:4px;padding:14px;margin-top:14px;font-size:1.05rem}.pf-out strong{font-size:1.4rem}.pf-hero{background:#f5efe4;border:1px solid #e2d6bf;border-left:3px solid #b58b55;border-radius:4px;padding:16px 18px;margin:0 0 18px;color:#1c1a17}.pf-hero strong{color:#1c1a17}.pf-hero strong+br+*{}.pf-cat{display:block;border:1px solid #e2d6bf;background:#fbf8f2;border-radius:4px;padding:14px 16px;margin:10px 0;text-decoration:none;color:var(--ink)}.pf-cat b{font-size:1.05rem}.pf-cat span{display:block;font-size:.85rem;color:var(--ink-muted);margin-top:4px}.pf-hd{display:flex;gap:12px;align-items:center}.pf-hd>div{min-width:0}.pf-thumb{float:none;flex:none;width:72px;height:72px;margin:0;border-radius:6px}#content-area .pf-card h3{font-size:1.06rem;margin:2px 0 0!important}.pf-card{border-radius:10px;padding:16px}.pf-card.on{border-color:#b58b55;box-shadow:0 0 0 2px #b58b5533}.pf-card dl{grid-template-columns:1fr auto;gap:0;font-size:.95rem;margin:12px 0 0;border-top:1px solid #efe7d8}.pf-card dt,.pf-card dd{padding:8px 0;border-bottom:1px solid #f3ede2;line-height:1.35}.pf-card dt{color:#6b6358}.pf-card dd{color:#1c1a17;padding-left:12px}.pf-card dt.h,.pf-card dd.h{background:#fbf6ec}.pf-card dt.h{padding-left:8px;color:#8f693b;font-weight:700}.pf-card dd.h{padding-right:8px;font-size:1.05rem}.pf-act{display:flex;gap:8px;margin-top:12px}.pf-act>*{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;margin:0!important;border-radius:8px;font-size:.9rem}.pf-pick{border:1px solid #d9ccb3;background:#fff;cursor:pointer}.pf-buy-s{background:#b58b55;color:#fff!important}.pf-tag{display:inline-block;font-size:.72rem;background:#f3eee4;color:#7a5a12;border-radius:999px;padding:2px 8px}.pf-bar{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));max-width:720px;margin:0 auto;border-radius:12px;padding:10px 12px 10px 16px;box-shadow:0 8px 24px rgba(0,0,0,.2);font-size:.92rem}.pf-bar[hidden]{display:none}.pf-bar button{min-height:40px;border-radius:8px}.pf-cards{grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}.pf-ctl label{display:flex;align-items:center;gap:6px;font-size:.9rem}.pf-ctl select{min-height:44px;border-radius:8px}.pf-form input,.pf-form select{min-height:48px;border-radius:8px;font-size:1rem}.pf-form label{font-weight:600;color:#3a352e}.pf-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.pf-3 label{font-size:.82rem}.pf-out{border-radius:12px;padding:16px;text-align:center;background:#1c1a17;color:#fff;border:0;max-width:520px;box-sizing:border-box}.pf-out .pf-out-l{display:block;font-size:.85rem;opacity:.8}.pf-out strong{display:block;font-size:2rem;margin:2px 0 4px;color:#f0d9b5}.pf-out .pf-note{color:#d9d2c6;font-size:.85rem}.pf-cmp{margin-bottom:80px}.pf-row li{font-size:.95rem}.pf-cat{border-radius:10px;padding:16px}#content-area .pf-fig{margin:0 0 16px!important;text-align:center}#content-area .pf-fig .pf-img{margin:0 auto 4px}.pf-fig figcaption{font-size:.78rem;color:var(--ink-muted)}#content-area .pf-hd .pf-thumb{margin:0!important;box-shadow:none!important}.pf-hd>div{flex:1;text-align:left}#content-area .pf-out strong{color:#f0d9b5!important;opacity:1}#content-area .pf-cat span{color:#4a443b!important;font-size:.9rem;line-height:1.6}#content-area .pf-cat b{color:#1c1a17!important;font-size:1.08rem}#content-area .pf-card dd b{color:#1c1a17}@media(max-width:480px){.pf-cards{grid-template-columns:1fr}.pf-disc{font-size:.8rem}}</style>`;
  const affHref = a => a.go ? `/go/${a.go}/` : a.url;
  const affBtn = (p, cls) => p.affiliate ? `<a class="${cls}" href="${esc(affHref(p.affiliate))}" rel="sponsored nofollow noopener" target="_blank">${esc(p.affiliate.merchant || '판매처')}에서 가격 보기 →</a>` : '';
  const notices = l => [...new Set(l.filter(p => p.affiliate && p.affiliate.notice).map(p => p.affiliate.notice))];
  const noticeBox = l => { const n = notices(l); return n.length ? `<p class="pf-disc">이 페이지에는 제휴 링크가 있습니다. ${n.map(esc).join(' ')} 제휴 여부는 순서와 장단점에 반영하지 않습니다.</p>` : ''; };
  const page = (rel, title, desc, body) => write(rel, trustPage({ slug: rel, title, desc, body: CSS + body }));
  // 분류 카드 사진: 관련 글 본문 사진(-p1 등) 중 첫 번째. 썸네일(제목 글자 박힌 것)은 쓰지 않습니다. (2026-12-11)
  const IMGS = fs.existsSync('images') ? fs.readdirSync('images').sort() : [];
  const catImg = c => { for (const g of [].concat(c.guides || [])) { const s = typeof g === 'string' ? g : g && g.slug; if (!s) continue; const m = IMGS.filter(i => i.startsWith(s + '-p') && /^-p\d/.test(i.slice(s.length)) && !/tools/.test(i)); if (m.length) return '/images/' + m[0]; } return ''; };
  const catPic = c => { const u = catImg(c); return u ? `<img src="${u}" alt="" loading="lazy" decoding="async" width="96" height="96">` : ''; };
  const catList = [];
  const labData = []; // PRODUCT LAB(/lab/)용: 분류별 정렬 기준과 제품 값 (2026-12-11)

  for (const c of cats) {
    const list = prods.filter(p => p.category_id === c.id);
    if (!list.length) continue;
    catList.push([c, list]);
    const F = c.fields, N = list.length;
    // 파생 값(예: 1년 유지비 = 전기요금 + 필터비)
    for (const p of list) for (const [k, parts] of Object.entries(c.derived || {})) p.specifications[k] = parts.reduce((s, x) => s + (Number(p.specifications[x]) || 0), 0);
    const price = p => (p.offers && p.offers[0]) || {};
    const raw = (p, f) => f.k === '__price' ? price(p).price : p.specifications[f.k];
    const score = (p, f) => { const v = raw(p, f); return v == null || v === '' ? null : f.grade ? (GRADE[v] ?? null) : num(v); };
    const show = (p, f) => {
      const v = raw(p, f);
      if (f.bool) return v == null ? '' : v ? f.bool[0] : f.bool[1];
      if (v == null || v === '') return '';
      if (f.zero && Number(v) === 0) return f.zero;
      if (f.u === '원') return won(v);
      if (f.u === '점') return `${Number(v).toFixed(1)}점`;
      return `${v}${f.u ? (f.u.startsWith('dB 이하') ? 'dB 이하' : f.u) : ''}`;
    };
    const ranked = F.filter(f => f.dir).concat(list.some(p => price(p).price) ? [{ k: '__price', l: '시험 당시 가격', u: '원', dir: 'low', w: ['낮은', '높은'] }] : []);
    const hero = F.find(f => f.hero) || ranked[0];
    const typeKey = c.type_key;

    // 순위로 장단점 정리: 같은 값이 여러 개면 '공동'으로, 묶음이 3개를 넘으면 장단점에 넣지 않음
    const prosCons = p => {
      const pros = [], cons = [];
      const grp = c.rank_within_type ? list.filter(x => x.specifications[typeKey] === p.specifications[typeKey]) : list, G = grp.length, gname = c.rank_within_type ? `${p.specifications[typeKey]}용 ${G}개` : `${N}개`;
      for (const f of ranked) {
        const v = score(p, f); if (v == null) continue;
        const vals = grp.map(x => score(x, f)).filter(x => x != null);
        if (new Set(vals).size < 2 && !f.bin) continue;
        const better = vals.filter(x => (f.dir === 'high' ? x > v : x < v)).length;
        const worse = vals.filter(x => (f.dir === 'high' ? x < v : x > v)).length;
        const tie = vals.filter(x => x === v).length;
        const lim = G <= 5 ? 1 : 3;
        const say = (n, word) => n === 0 ? (tie > 1 ? `${tie}개가 공동으로 가장 ${word}` : `가장 ${word}`) : `${n + 1}번째로 ${word}`;
        if (f.bin) { if (v === 1 && tie < G) pros.push(`${f.l} ${show(p, f)} — ${gname} 중 ${tie === 1 ? '유일하게' : tie + '개만'} 충족`); else if (v === 0) cons.push(`${f.l} ${show(p, f)} — ${tie === G ? `${gname} 모두 미달` : `${gname} 중 ${G - tie}개는 충족`}`); else if (v === 1) pros.push(`${f.l} ${show(p, f)} — ${gname} 모두 충족`); continue; }
        if (better + tie <= lim && tie < G) pros.push(`${f.l} ${show(p, f)} — ${gname} 중 ${say(better, f.w[0])} 편`);
        else if (worse + tie <= lim && tie < G) cons.push(`${f.l} ${show(p, f)} — ${gname} 중 ${say(worse, f.w[1])} 편`);
      }
      const good = [], bad = [];
      const s = p.specifications;
      if (c.id === 'humidifier') {
        if (s.annual_filter_krw > 0) cons.push(`필터비가 1년에 ${won(s.annual_filter_krw)} 따로 듭니다`); else pros.push('시험 기준 1년 필터비가 들지 않습니다');
        if (s.noise_peak_db) cons.push(`물을 끓이는 처음 몇 분은 최대 ${s.noise_peak_db}dB까지 커집니다`);
        const hv = num(s.humidification_ml_h), hs = list.map(x => num(x.specifications.humidification_ml_h)).sort((a, b) => b - a);
        if (hv >= hs[3]) good.push('거실처럼 넓은 공간, 빠르게 습도를 올려야 할 때'); if (hv <= hs[N - 4]) good.push('원룸·작은 침실'), bad.push('넓은 거실 한 대로 가습');
        if (s.noise_db <= 39) good.push('잘 때 켜 두는 침실'); if (s.noise_db >= 46) bad.push('소음에 민감한 침실');
        if (s.air_purifier_combo) good.push('공기청정기를 따로 두지 않는 집'), bad.push('가습만 필요한 집(가격·필터비 부담)');
        if (s.annual_electricity_krw >= 70000) bad.push('전기요금을 아껴야 하는 집'); if (s.annual_electricity_krw <= 6000) good.push('전기요금을 아끼고 싶은 집');
      }
      if (s.mit_detected) cons.unshift('사용 금지 성분 MIT가 검출된 제품입니다');
      if (c.id === 'carbon_mat' && s.no_head_heater) cons.push('머리 쪽에 열선이 없어 머리 부분은 따뜻하지 않습니다');
      return { pros, cons, good, bad };
    };
    const ul = a => a.length ? '<ul>' + a.map(t => `<li>${esc(t)}</li>`).join('') + '</ul>' : '<p class="pf-note">같은 시험의 다른 제품과 비교해 두드러지는 점이 없습니다.</p>';

    // ----- 상품 상세 -----
    for (const p of list) {
      const o = price(p), pc = prosCons(p);
      const rows = F.map(f => { const v = show(p, f); return v ? `<tr><th>${esc(f.l)}</th><td>${esc(v)}</td></tr>` : ''; }).join('');
      const others = list.filter(x => x !== p && (!typeKey || x.specifications[typeKey] === p.specifications[typeKey]));
      const priceLine = o.price ? `시험 당시 가격 ${won(o.price)} (${esc(o.last_checked_at)} ${esc(o.merchant)}) · 현재 판매가는 확인하지 않았습니다` : '제품 가격은 확인하지 않았습니다(단위 가격은 표 참고)';
      const memo = p.fit || p.con ? `<h2>추천 글에서 정리한 한 줄</h2><div class="pf-memo">${p.fit ? `<p><b>이런 분께</b> ${esc(p.fit)}</p>` : ''}${p.con ? `<p><b>아쉬운 점</b> ${esc(p.con)}</p>` : ''}</div>` : '';
      const body = `${noticeBox([p])}${p.image_url ? `<figure class="pf-fig"><img class="pf-img" src="${esc(p.image_url)}" alt="${esc(p.name)} 제품 사진" loading="lazy">${p.image_credit ? `<figcaption>${esc(p.image_credit)}</figcaption>` : ''}</figure>` : ''}<p>${esc(p.description)} <span class="pf-badge${p.verification_status === 'verified' ? '' : ' x'}">${STATUS[p.verification_status] || '미확인'}</span></p>
<div class="pf-hero"><strong>${esc(p.name)}</strong><br>${esc(hero.l)} <strong>${esc(show(p, hero))}</strong>${typeKey ? ' · ' + esc(p.specifications[typeKey]) : ''}<br><span class="pf-note">${priceLine}</span>${(() => { const o = (p.offers || []).filter(x => x.source_type === 'affiliate_feed' && x.price).pop(); return o ? `<br><span class="pf-note">최근 확인: ${esc(o.merchant)} ${won(o.price)} (${esc(o.last_checked_at)} 기준, 가격은 바뀔 수 있어요)</span>` : ''; })()}${affBtn(p, 'pf-buy')}</div>${memo}
<h2>주요 사양과 시험 결과</h2><table><tbody><tr><th>제품</th><td>${esc(p.name)}</td></tr>${rows}<tr><th>안전성</th><td>${p.specifications.mit_detected ? '사용 금지 성분 MIT 검출' : p.specifications.safety_pass ? '소비자원 안전성 기준 적합' : '확인 안 됨'}</td></tr></tbody></table>
${(p.notes || []).map(n => `<p class="pf-note">※ ${esc(n)}</p>`).join('')}<p class="pf-note">${esc(c.assumption)}</p>
<h2>장점</h2>${ul(pc.pros)}<h2>단점</h2>${ul(pc.cons)}
${pc.good.length ? `<h2>이런 곳에 맞습니다</h2>${ul(pc.good)}` : ''}${pc.bad.length ? `<h2>이런 곳엔 맞지 않을 수 있습니다</h2>${ul(pc.bad)}` : ''}
<p class="pf-note">장단점은 소비자원 측정값을 ${c.rank_within_type ? `같은 ${esc(c.type_label || '종류')}용 제품끼리` : `같은 시험의 ${N}개 제품과`} 비교해 자동으로 정리한 것입니다. 직접 써 본 후기가 아닙니다.</p>
<h2>비교·계산</h2><ul><li><a href="/compare/${c.slug}/">${esc(c.name)} ${N}개 한 번에 비교하기</a></li>${c.tool ? `<li><a href="${c.tool}?p=${esc(p.slug)}">이 제품 전기요금 내 사용 시간으로 계산하기</a></li>` : ''}${others.length && typeKey ? `<li>같은 ${esc(p.specifications[typeKey])}: ${others.map(x => `<a href="/products/${x.slug}/">${esc(x.name)}</a>`).join(', ')}</li>` : ''}</ul>
<h2>관련 글</h2><ul>${(p.related_posts || []).map(postLink).filter(Boolean).map(a => `<li>${a}</li>`).join('')}</ul>
<h2>데이터 출처</h2><ul>${p.sources.map(s => `<li><a href="${esc(s.source_url)}" rel="nofollow noopener" target="_blank">${esc(s.title)}</a>${s.published ? ` (${esc(s.published)})` : ''} — 확인일 ${esc(s.checked_at)}</li>`).join('')}</ul>
${p.affiliate ? `<p class="pf-note">구매 링크(제휴): ${esc(p.affiliate.label)} — 시험한 제품과 용량·구성이 다를 수 있으니 판매 페이지에서 모델명을 확인하세요. 정보 기준일: ${esc(p.updated_at)}</p>` : `<p class="pf-note">구매 링크: 아직 연결하지 않았습니다. 정보 기준일: ${esc(p.updated_at)}</p>`}
${crumbs([['홈', '/'], ['상품 비교', '/products/'], [c.name, `/compare/${c.slug}/`], [p.name, `/products/${p.slug}/`]])}`;
      const sum = F.filter(f => f.card && f.dir).slice(0, 3).map(f => `${f.l} ${show(p, f)}`).join(', ');
      page(`products/${p.slug}`, `${p.name} ${c.unit_word} 시험 결과·장단점`,
        `${p.name} 한국소비자원 시험 결과: ${sum}. 같은 시험 ${N}개 제품과 비교한 장단점과 출처를 정리했습니다.`, body);
    }

    // ----- 분류 비교 (/compare/<분류>/) -----
    const cardF = F.filter(f => f.card);
    const cmpF = F.filter(f => f.card || f.dir);
    const hasPrice = list.some(p => price(p).price);
    const data = list.map(p => {
      const d = { s: p.slug, n: p.name, t: typeKey ? p.specifications[typeKey] : '', v: {}, x: {} };
      for (const f of cmpF) { d.v[f.k] = show(p, f); d.x[f.k] = score(p, f); }
      if (hasPrice) { d.v.__price = won(price(p).price) || '확인 불가'; d.x.__price = price(p).price || null; }
      return d;
    });
    const rowsDef = cmpF.map(f => ({ k: f.k, l: f.l, dir: f.dir || '' })).concat(hasPrice ? [{ k: '__price', l: '시험 당시 가격', dir: 'low' }] : []);
    const cards = list.map(p => `<div class="pf-card" data-s="${esc(p.slug)}"><div class="pf-hd">${p.image_url ? `<img class="pf-thumb" src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">` : ''}<div>${typeKey ? `<span class="pf-tag">${esc(p.specifications[typeKey])}${p.specifications.air_purifier_combo ? ' · 공기청정 겸용' : ''}</span>` : ''}<h3><a href="/products/${p.slug}/">${esc(p.name)}</a></h3></div></div><dl>${cardF.filter(f => f.k !== typeKey).map(f => `<dt${f.hero ? ' class="h"' : ''}>${esc(f.l)}</dt><dd${f.hero ? ' class="h"' : ''}>${f.hero ? '<b>' : ''}${esc(show(p, f) || '-')}${f.hero ? '</b>' : ''}</dd>`).join('')}${hasPrice ? `<dt>시험 당시 가격</dt><dd>${won(price(p).price) || '-'}</dd>` : ''}</dl><div class="pf-act"><label class="pf-pick"><input type="checkbox" value="${esc(p.slug)}"> 비교에 담기</label>${affBtn(p, 'pf-buy-s')}</div></div>`).join('');
    const sortOpts = rowsDef.filter(r => r.dir).map(r => `<option value="${r.k}">${esc(r.l)} ${r.dir === 'high' ? '높은(많은) 순' : '낮은(적은) 순'}</option>`);
    const heroIdx = rowsDef.findIndex(r => r.k === hero.k);
    if (heroIdx > 0) { const hr = rowsDef.filter(r => r.dir); const hi = hr.findIndex(r => r.k === hero.k); if (hi > 0) sortOpts.unshift(sortOpts.splice(hi, 1)[0]); }
    const types = typeKey ? [...new Set(list.map(p => p.specifications[typeKey]))] : [];
    const src0 = list[0].sources[0];
    {
      const rk = rowsDef.filter(r => r.dir);
      let top = '';
      if (rk.length) { const r0 = rk.find(r => r.k === hero.k) || rk[0]; const xs = data.filter(d => d.x[r0.k] != null).sort((a, b) => r0.dir === 'high' ? b.x[r0.k] - a.x[r0.k] : a.x[r0.k] - b.x[r0.k]); if (xs.length > 1 && xs[0].x[r0.k] !== xs[1].x[r0.k]) top = `${r0.l} 1위: ${xs[0].n} (${xs[0].v[r0.k]})`; }
      labData.push({ slug: c.slug, name: c.name, N, pic: catPic(c), src: `${src0.title}${String(src0.title).includes(src0.published) ? '' : ` (${src0.published})`}`, url: src0.source_url, intro: c.intro, tl: c.type_label || '방식', rows: rk.map(r => ({ k: r.k, l: r.l, dir: r.dir })), data: data.map(d => ({ s: d.s, n: d.n, t: d.t, v: d.v, x: d.x })), top, assumption: c.assumption || '' });
    }
    // 핵심 수치(2026-12-11 GEO): 'OO 시험에서 항목별 1위 제품과 값'을 인용하기 좋은 한 줄씩으로 + Dataset 구조화 데이터
    const keyF = cmpF.filter(f => f.dir).slice(0, 4);
    const keyFacts = keyF.map(f => { const xs = list.map(p => ({ p, v: score(p, f) })).filter(o => o.v != null); if (xs.length < 2) return ''; xs.sort((a, b) => f.dir === 'high' ? b.v - a.v : a.v - b.v); const b = xs[0], tie = xs.filter(o => o.v === b.v).length, w = f.dir === 'high' ? '높음' : '낮음'; if (tie > 3) return ''; return tie > 1 ? `<li><b>${esc(f.l)}</b>: ${esc(show(b.p, f))} — ${xs.filter(o => o.v === b.v).map(o => esc(o.p.name)).join(', ')} (${xs.length}개 중 공동으로 가장 ${w})</li>` : `<li><b>${esc(f.l)}</b>: ${esc(b.p.name)} ${esc(show(b.p, f))} — ${xs.length}개 중 가장 ${w}</li>`; }).filter(Boolean);
    const keyBox = keyFacts.length ? `<h2>핵심 수치</h2><p class="pf-note">${esc(src0.title)}${String(src0.title).includes(src0.published) ? '' : `(${esc(src0.published)})`} 기준, 항목별 최고·최저 값입니다.</p><ul>${keyFacts.join('')}</ul>` : '';
    const dsLd = ld({ '@context': 'https://schema.org', '@type': 'Dataset', name: `${c.name} ${list.length}개 시험 결과 비교`, description: `한국소비자원이 시험한 ${c.name} ${list.length}개의 ${cmpF.map(f => f.l).join(', ')} 수치를 제품별로 정리한 표`, url: `${SITE_URL}/compare/${c.slug}/`, inLanguage: 'ko', isBasedOn: src0.source_url, citation: src0.source_url, creator: { '@id': SITE_URL + '/#organization' }, variableMeasured: cmpF.map(f => f.l), isAccessibleForFree: true });
    const cmpBody = `${noticeBox(list)}<p>${esc(c.intro)}</p>${keyBox}${dsLd}
<div class="pf-ctl"><label>정렬 <select id="pf-sort">${sortOpts.join('')}</select></label>${types.length > 1 ? `<label>${esc(c.type_label || '방식')} <select id="pf-type"><option value="">전체</option>${types.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>` : ''}</div>
<div class="pf-cards" id="pf-cards">${cards}</div>
<div class="pf-bar" id="pf-bar" hidden><span id="pf-cnt">2~${Math.min(5, N)}개를 골라 비교하세요</span><button id="pf-go" disabled>비교하기</button></div>
<div id="pf-cmp" class="pf-cmp" hidden></div>
<p class="pf-note">${esc(c.assumption)}${hasPrice ? ' 가격은 시험 당시 구입가이며 지금 판매가와 다를 수 있습니다.' : ''}</p>
<h2>먼저 읽어 보면 좋은 글</h2><ul>${(c.guides || []).map(postLink).filter(Boolean).map(a => `<li>${a}</li>`).join('')}${c.tool ? `<li><a href="${c.tool}">${esc(c.name)} 전기요금 계산기</a></li>` : ''}<li><a href="/products/">다른 분류 비교 보기</a></li></ul>
<h2>데이터 출처</h2><p class="pf-note"><a href="${esc(src0.source_url)}" rel="nofollow noopener" target="_blank">${esc(src0.title)}</a> (${esc(src0.published)})${list.some(p => p.sources.length > 1) ? ', 일부 사양은 제조사 공식 페이지' : ''}. 확인일 ${esc(src0.checked_at)}</p>
<script>(function(){var D=${JSON.stringify(data).replace(/</g, '\\u003c')},R=${JSON.stringify(rowsDef).replace(/</g, '\\u003c')},K='bah-sort-${c.id}';var $=function(i){return document.getElementById(i)},g=$('pf-cards'),so=$('pf-sort'),ty=$('pf-type'),go=$('pf-go'),cnt=$('pf-cnt'),out=$('pf-cmp');try{var sv=localStorage.getItem(K);if(sv&&so.querySelector('option[value="'+sv+'"]'))so.value=sv}catch(e){}
function by(s){for(var i=0;i<D.length;i++)if(D[i].s===s)return D[i]}function dirOf(k){for(var i=0;i<R.length;i++)if(R[i].k===k)return R[i].dir}
function draw(){var k=so.value,hi=dirOf(k)==='high';var cs=[].slice.call(g.children);cs.sort(function(a,b){var x=by(a.dataset.s).x[k],y=by(b.dataset.s).x[k];if(x==null)return 1;if(y==null)return -1;return hi?y-x:x-y});cs.forEach(function(c){c.hidden=!!(ty&&ty.value)&&by(c.dataset.s).t!==ty.value;g.appendChild(c)});try{localStorage.setItem(K,k)}catch(e){}}
function sel(){return [].slice.call(g.querySelectorAll('input:checked')).map(function(i){return i.value})}
g.addEventListener('change',function(e){var s=sel();if(s.length>5){e.target.checked=false;s=sel();cnt.textContent='최대 5개까지 고를 수 있어요'}else cnt.textContent=s.length+'개 선택됨'+(s.length<2?' · 1개 더 고르세요':'');go.disabled=s.length<2;$('pf-bar').hidden=!s.length;e.target.closest('.pf-card').classList.toggle('on',e.target.checked)});
function t(s){return String(s).replace(/[<>&]/g,'')}
go.addEventListener('click',function(){var L=sel().map(by);out.innerHTML=R.map(function(r){var xs=L.map(function(p){return p.x[r.k]}).filter(function(v){return v!=null}),best=r.dir&&xs.length?(r.dir==='high'?Math.max.apply(0,xs):Math.min.apply(0,xs)):null,uniq=xs.filter(function(v){return v===best}).length<L.length;return '<div class="pf-row"><b>'+t(r.l)+'</b><ul>'+L.map(function(p){return '<li'+(best!==null&&uniq&&p.x[r.k]===best?' class="best"':'')+'><span>'+t(p.n)+'</span>'+t(p.v[r.k]||'-')+'</li>'}).join('')+'</ul></div>'}).join('')+'<p class="pf-note">굵은 금색 글씨가 고른 제품 중 가장 유리한 값입니다.</p>';out.hidden=false;out.scrollIntoView({behavior:'smooth'})});
so.addEventListener('change',draw);if(ty)ty.addEventListener('change',draw);draw()})();</script>
${ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: `${c.name} 비교`, itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/products/${p.slug}/`, name: p.name })) })}
${crumbs([['홈', '/'], ['상품 비교', '/products/'], [c.name, `/compare/${c.slug}/`]])}`;
    const metr = ranked.filter(f => f.card).slice(0, 3).map(f => f.l).join('·');
    page(`compare/${c.slug}`, `${c.name} ${N}개 비교 — ${metr}`, `한국소비자원이 시험한 ${c.name} ${N}개를 ${ranked.map(f => f.l).join(', ')} 기준으로 비교하고 2~5개를 골라 나란히 볼 수 있습니다.`, cmpBody);

    // ----- 가습기 전기요금 계산기 -----
    if (c.id === 'humidifier') {
      const opts = list.map(p => `<option value="${esc(p.slug)}" data-e="${p.specifications.annual_electricity_krw}">${esc(p.name)} (${esc(p.specifications.humidifier_type)}, 연 ${won(p.specifications.annual_electricity_krw)})</option>`).join('');
      const calc = `<p>소비자원 시험값을 바탕으로, 내 사용 시간과 요금 단가에 맞춰 가습기 전기요금을 다시 계산합니다. 제품을 고르지 않으면 소비전력(W)으로 직접 계산할 수 있습니다.</p>
<form class="pf-form" onsubmit="return false"><label>제품 <select id="c-p"><option value="">직접 입력(소비전력)</option>${opts}</select></label>
<label id="c-wl">소비전력(W) <input id="c-w" type="number" inputmode="decimal" value="30" min="1"></label>
<div class="pf-3"><label>하루 시간 <input id="c-h" type="number" inputmode="decimal" value="8" min="0" max="24" step="0.5"></label>
<label>개월 수 <input id="c-m" type="number" inputmode="decimal" value="6" min="0" max="12" step="1"></label>
<label>kWh당 원 <input id="c-r" type="number" inputmode="decimal" value="160" min="1"></label></div></form>
<div class="pf-out" id="c-out" aria-live="polite"></div>
<h2>계산 방법과 가정</h2><ul><li><b>제품을 고르면:</b> 소비자원 연간 전기요금(하루 8시간·6개월·1kWh 160원 기준)에 (내 사용 시간 ÷ 8) × (내 개월 수 ÷ 6) × (내 단가 ÷ 160)을 곱합니다.</li><li><b>직접 입력하면:</b> 소비전력(W) × 하루 시간 × (개월 수 × 30일) ÷ 1000 = 사용 전력량(kWh), 여기에 단가를 곱합니다.</li><li>가열식은 물을 끓일 때 전력을 많이 써서 실제 평균 소비전력이 정격 전력과 다를 수 있습니다. 제품을 골라 계산하는 편이 시험값에 가깝습니다.</li><li>주택용 전기는 누진제라 집 전체 사용량에 따라 1kWh 단가가 달라집니다. 실제 요금은 한전 고지서 기준으로 확인하세요.</li></ul>
<h2>함께 보면 좋은 글</h2><ul><li><a href="/compare/humidifier/">가습기 ${N}개 비교</a></li>${['humidifier-type-comparison-guide', 'heater-electricity-bill-calculation', 'winter-indoor-humidity-humidifier'].map(postLink).filter(Boolean).map(a => `<li>${a}</li>`).join('')}</ul>
<script>(function(){var $=function(i){return document.getElementById(i)},W=function(n){return Math.round(n).toLocaleString('ko-KR')+'원'};var q=new URLSearchParams(location.search).get('p');if(q&&$('c-p').querySelector('option[value="'+q.replace(/[^a-z0-9-]/g,'')+'"]'))$('c-p').value=q;
function run(){var o=$('c-p').selectedOptions[0],h=+$('c-h').value||0,m=+$('c-m').value||0,r=+$('c-r').value||0,v,kwh;$('c-wl').hidden=!!o.value;if(o.value){v=(+o.dataset.e)*(h/8)*(m/6)*(r/160);kwh=r?v/r:0}else{kwh=(+$('c-w').value||0)*h*m*30/1000;v=kwh*r}
$('c-out').innerHTML='<span class="pf-out-l">예상 전기요금</span><strong>'+W(v)+'</strong><span class="pf-note">한 달 약 '+W(m?v/m:0)+' · 사용 전력량 약 '+(Math.round(kwh*10)/10)+'kWh</span>'}
['c-p','c-w','c-h','c-m','c-r'].forEach(function(i){$(i).addEventListener('input',run)});run()})();</script>
${crumbs([['홈', '/'], ['계산기', '/tools/'], ['가습기 전기요금 계산기', '/tools/humidifier-electricity/']])}`;
      page('tools/humidifier-electricity', '가습기 전기요금 계산기 — 제품별·사용 시간별', `소비자원이 시험한 가습기 ${N}개 중 하나를 고르거나 소비전력을 넣으면 하루 사용 시간·개월 수·요금 단가에 맞춘 전기요금을 계산합니다. 계산식과 가정을 함께 보여 줍니다.`, calc);
    }
  }

  // ----- 목록 페이지 -----
  const total = catList.reduce((s, [, l]) => s + l.length, 0);
  page('products', `상품 비교 — ${catList.length}개 분류 ${total}개 제품, 공공 시험 데이터`, `${SITE_NAME}가 한국소비자원 시험과 제조사 공식 자료로 확인한 ${catList.map(([c]) => c.name).join('·')} ${total}개 제품을 같은 기준으로 비교합니다.`,
    `<p>공공기관 비교시험과 제조사 공식 페이지에서 확인한 수치만 씁니다. 확인하지 못한 값은 비워 두고, 가격은 확인한 날짜를 함께 적습니다.</p>
${catList.map(([c, l]) => `<a class="pf-cat lab-cat" href="/compare/${c.slug}/">${catPic(c)}<span class="tx"><b>${esc(c.name)} ${l.length}개 비교 →</b><span>${esc(c.intro)}</span></span></a>`).join('')}
${catList.map(([c, l]) => `<h2>${esc(c.name)}</h2><ul>${l.map(p => `<li><a href="/products/${p.slug}/">${esc(p.name)}</a>${c.type_key ? ` <span class="pf-tag">${esc(p.specifications[c.type_key])}</span>` : ''}</li>`).join('')}</ul>`).join('')}
<h2>계산기</h2><ul><li><a href="/tools/humidifier-electricity/">가습기 전기요금 계산기</a></li></ul>${crumbs([['홈', '/'], ['상품 비교', '/products/']])}`);
  page('tools', '생활비 계산기', '가전제품 전기요금과 유지비를 내 사용 조건으로 계산하는 도구 모음입니다.',
    `<p>입력값을 바꿔 가며 계산할 수 있고, 계산식과 가정을 함께 보여 줍니다.</p><ul><li><a href="/tools/humidifier-electricity/">가습기 전기요금 계산기</a> — 소비자원 시험 제품 또는 소비전력으로 계산</li></ul><p>공기청정기 연간 유지비, 정수기 구매·렌탈 비교 계산기는 준비 중입니다.</p><p><a href="/products/">상품 비교 전체 보기</a></p>${crumbs([['홈', '/'], ['계산기', '/tools/']])}`);

  // ----- PRODUCT LAB (/lab/) — 2026-12-11: 조건을 고르면 공개 시험값으로 정렬한 상위 제품을 보여 줌 -----
  {
    const total = labData.reduce((s, c) => s + c.N, 0);
    const J = JSON.stringify(labData.map(c => ({ s: c.slug, n: c.name, tl: c.tl, src: c.src, a: c.assumption, r: c.rows, d: c.data }))).replace(/</g, '\\u003c');
    page('lab', `PRODUCT LAB — 공식 시험 데이터로 고르는 제품 비교 (${labData.length}개 분류 ${total}개 제품)`,
      `한국소비자원 비교시험 등 공개된 시험값으로 ${labData.map(c => c.name).join('·')} ${total}개 제품을 조건별로 정렬해 보여 줍니다. 직접 시험이 아닌 공개 수치 비교입니다.`,
      `<p>한국소비자원 비교시험 등 <b>공개된 시험값</b>만으로 제품을 정렬해 보여 주는 도구입니다. 직접 시험하거나 써 본 결과가 아니며, 같은 기준으로 잰 숫자를 나란히 놓고 비교합니다. 가격은 시험 당시 구입가라 지금 판매가와 다를 수 있습니다.</p>
${ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'PRODUCT LAB 분류별 시험 데이터 비교표', itemListElement: labData.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/compare/${c.slug}/`, name: `${c.name} ${c.N}개 비교 — ${c.src}` })) })}
<h2>조건으로 고르기</h2>
<div class="lab-pick"><label for="lb-c">1. 어떤 제품을 찾나요?</label><select id="lb-c">${labData.map(c => `<option value="${esc(c.slug)}">${esc(c.name)} (${c.N}개)</option>`).join('')}</select>
<label for="lb-k">2. 무엇이 가장 중요한가요?</label><select id="lb-k"></select>
<span id="lb-tw" hidden style="display:grid;gap:10px"><label for="lb-t">3. 종류</label><select id="lb-t"></select></span></div>
<ol class="lab-out" id="lb-out"></ol><p class="pf-note" id="lb-src"></p>
<noscript><p>조건 고르기는 자바스크립트가 필요합니다. 아래 분류별 비교표를 이용해 주세요.</p></noscript>
<h2>분류별 비교표</h2>
<div class="lab-cats">${labData.map(c => `<a class="lab-cat" href="/compare/${esc(c.slug)}/">${c.pic}<span class="tx"><b>${esc(c.name)} ${c.N}개 비교 →</b><span>${esc(c.src)}</span>${c.top ? `<span>${esc(c.top)}</span>` : ''}</span></a>`).join('')}</div>
<h2>계산기와 할인 정보</h2><ul><li><a href="/tools/">생활비 계산기</a> — 전기요금·유지비를 내 사용 조건으로 계산</li><li><a href="/hotdeals/">오늘의 핫딜</a> — 제휴몰 할인 상품 모음(제휴 링크, 성능 평가 아님)</li><li><a href="/products/">제품 전체 목록</a></li></ul>
<h2>이 도구를 읽는 법</h2><ul><li>순위는 한 가지 기준으로 정렬한 결과입니다. 다른 기준에서는 순서가 달라집니다.</li><li>같은 값이면 같은 순위로 보여 줍니다.</li><li>값이 확인되지 않은 제품은 그 기준의 순위에서 뺍니다.</li><li>데이터 출처와 확인일은 각 비교표와 제품 페이지 끝에 있습니다.</li></ul>
<script>(function(){var D=${J},$=function(i){return document.getElementById(i)};function e(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function cat(){for(var i=0;i<D.length;i++)if(D[i].s===$('lb-c').value)return D[i]}
function opts(){var c=cat();$('lb-k').innerHTML=c.r.map(function(r){return '<option value="'+r.k+'">'+e(r.l)+' — '+(r.dir==='high'?'높은(많은) 순':'낮은(적은) 순')+'</option>'}).join('');var ts=[];c.d.forEach(function(d){if(d.t&&ts.indexOf(d.t)<0)ts.push(d.t)});$('lb-tw').hidden=ts.length<2;$('lb-t').innerHTML='<option value="">전체</option>'+ts.map(function(t){return '<option>'+e(t)+'</option>'}).join('');$('lb-src').innerHTML='출처: '+e(c.src)+(c.a?' · '+e(c.a):'')+' · <a href="/compare/'+c.s+'/">전체 비교표 보기</a>';draw()}
function draw(){var c=cat(),k=$('lb-k').value,t=$('lb-t').value,r;for(var i=0;i<c.r.length;i++)if(c.r[i].k===k)r=c.r[i];if(!r){$('lb-out').innerHTML='';return}
var xs=c.d.filter(function(d){return d.x[k]!=null&&(!t||d.t===t)}).sort(function(a,b){return r.dir==='high'?b.x[k]-a.x[k]:a.x[k]-b.x[k]}),rank=0,prev=null;
$('lb-out').innerHTML=xs.slice(0,5).map(function(d,i){if(d.x[k]!==prev){rank=i+1;prev=d.x[k]}return '<li><b>'+rank+'</b><span><a href="/products/'+d.s+'/">'+e(d.n)+'</a>'+(d.t?'<small>'+e(d.t)+'</small>':'')+'</span><em>'+e(d.v[k])+'</em></li>'}).join('')||'<li><span>조건에 맞는 제품이 없습니다.</span></li>'}
$('lb-c').onchange=opts;$('lb-k').onchange=draw;$('lb-t').onchange=draw;opts()})();</script>${crumbs([['홈', '/'], ['PRODUCT LAB', '/lab/']])}`);
  }
  urls.lab = labData.map(c => ({ slug: c.slug, name: c.name, N: c.N, src: c.src, top: c.top }));

  // 비교·추천 엔진이 쓸 데이터 (공개 사양만, 제휴 URL 없음)
  fs.writeFileSync(path.join(OUT, 'products.json'), JSON.stringify(prods.map(p => ({ slug: p.slug, name: p.name, brand: p.brand, model: p.model, category: p.category_id, spec: p.specifications, price: (p.offers[0] || {}).price || null, price_at: (p.offers[0] || {}).last_checked_at || '', status: p.verification_status }))));
  // 사이트 검색(/search/)에 비교 페이지·제품도 나오게
  urls.search = catList.map(([c, l]) => ({ u: `/compare/${c.slug}/`, t: `${c.name} ${l.length}개 비교`, d: c.intro, c: '상품 비교', y: 1, m: '', k: [c.name, c.unit_word, ...l.map(p => p.brand)].join(' ') }))
    .concat(catList.flatMap(([c, l]) => l.map(p => ({ u: `/products/${p.slug}/`, t: `${p.name} (${c.name})`, d: p.fit || p.description, c: '상품 비교', y: 0, m: '', k: [p.brand, p.model, c.name, c.unit_word, typeof p.specifications[c.type_key] === 'string' ? p.specifications[c.type_key] : ''].join(' ') }))));
  return urls;
};
