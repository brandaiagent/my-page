// 키네틱 자막 오버레이 (스펙 JSON 버전)
// 사용법: node kinetic.js spec.json 프레임폴더
// spec.style: classic(기본) | box(색 상자) | serif(아래쪽 명조) | pop(굵은 글씨·색 테두리) — 같은 틀 반복을 피하려고 편마다 바꿔 쓴다
// spec.caps: [{s,e,txt,scene}] 나레이션 전체 자막(fast.py 가 만듦), 위치 spec.capTop / scenes[i].capTop
// spec: {total, tag, tagEnd, scenes:[{s,e,items:[{txt,top,size,at,shake}],rows:[{k,v,top,at}],small:{txt,top,at},arrow:{at}}]}
const { chromium } = require('playwright');
const FPS = 30;
const SPEC = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const OUT = process.argv[3]; require('fs').mkdirSync(OUT, { recursive: true });
const TOTAL = SPEC.total;
const STYLE = SPEC.style || 'classic';
const SHIFT = { serif: 430 }[STYLE] || 0;  // 자막 세로 위치 이동(px)
const THEMES = {
  classic: '',
  box: `.l,.row,.small,.tag{-webkit-text-stroke:0;text-shadow:none;letter-spacing:-2px}
.l{font-family:'Black Han Sans';font-weight:400;color:#111;line-height:1.5}
.l>*,.l{ }
.bx{display:inline-block;background:#fff;padding:4px 30px 10px;border-radius:18px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.y{background:#ffd83d;color:#111}.r{background:#ff4b3e;color:#fff}
.l>.y,.l>.r{display:inline-block;padding:4px 30px 10px;border-radius:18px}
.bx .y,.bx .r{padding:0 10px;border-radius:10px}
.row .k,.row .a{color:#fff}.row{text-shadow:0 4px 14px rgba(0,0,0,.6)}
.small{color:#fff;background:rgba(0,0,0,.55);display:block;margin:0 auto;width:fit-content;padding:8px 22px;border-radius:12px;font-size:40px}
.tag{color:#111;background:#ffd83d;width:fit-content;margin:0 auto;padding:6px 28px;border-radius:40px;font-size:58px;font-family:'Black Han Sans';font-weight:400}`,
  serif: `.l{font-family:'Noto Serif KR';font-weight:900;-webkit-text-stroke:0;letter-spacing:-3px;text-shadow:0 4px 18px rgba(0,0,0,.85),0 0 40px rgba(0,0,0,.5)}
.y{color:#ffd9a0}.r{color:#ff8f7a}
.row{-webkit-text-stroke:0;font-family:'Noto Serif KR';text-shadow:0 4px 18px rgba(0,0,0,.85)}.row .v{color:#ffd9a0}
.small{-webkit-text-stroke:0;text-shadow:0 2px 10px rgba(0,0,0,.9);font-size:40px;color:#eee}
.dim{background:linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,0) 22%,rgba(0,0,0,0) 40%,rgba(0,0,0,.72) 78%,rgba(0,0,0,.8))}
.tag{font-family:'Noto Serif KR';-webkit-text-stroke:0;color:#fff;font-size:54px;letter-spacing:6px;text-shadow:0 2px 12px rgba(0,0,0,.8)}`,
  pop: `.l{font-family:'Black Han Sans';font-weight:400;letter-spacing:-1px;-webkit-text-stroke:18px #1d2b6b;text-shadow:0 12px 0 #1d2b6b}
.y{color:#7dffcf}.r{color:#ff73a8}
.row{font-family:'Black Han Sans';font-weight:400;-webkit-text-stroke:16px #1d2b6b}.row .v{color:#7dffcf}
.small{-webkit-text-stroke:8px #1d2b6b}
.tag{font-family:'Black Han Sans';font-weight:400;color:#7dffcf;-webkit-text-stroke:12px #1d2b6b}`
};
const html = `<html><head><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700;900&family=Black+Han+Sans&family=Noto+Serif+KR:wght@900&display=block" rel="stylesheet"><style>
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:transparent;font-family:'Noto Sans KR';overflow:hidden;position:relative}
.dim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35),rgba(0,0,0,0) 25%,rgba(0,0,0,0) 70%,rgba(0,0,0,.45))}
.flash{position:absolute;inset:0;background:#fff;opacity:0}
.l{position:absolute;left:0;right:0;text-align:center;color:#fff;font-weight:900;letter-spacing:-4px;opacity:0;transform-origin:50% 50%;-webkit-text-stroke:16px #000;paint-order:stroke fill;text-shadow:0 10px 26px rgba(0,0,0,.55);line-height:1.15}
.y{color:#ffe033}.r{color:#ff5a4d}
.pill{color:#ffe033}
.row{position:absolute;left:0;right:0;text-align:center;opacity:0;font-weight:900;letter-spacing:-3px;-webkit-text-stroke:14px #000;paint-order:stroke fill;text-shadow:0 8px 22px rgba(0,0,0,.55)}
.row .k{color:#fff;font-size:92px}.row .a{color:#fff;font-size:80px;margin:0 18px}.row .v{color:#ffe033;font-size:110px}
.small{position:absolute;left:0;right:0;text-align:center;color:#fff;font-weight:700;font-size:44px;opacity:0;-webkit-text-stroke:8px #000;paint-order:stroke fill}
.cap{position:absolute;left:40px;right:40px;text-align:center;color:#fff;font-weight:900;font-size:84px;letter-spacing:-3px;line-height:1.2;-webkit-text-stroke:14px #000;paint-order:stroke fill;text-shadow:0 6px 18px rgba(0,0,0,.6);word-break:keep-all}
.cap b{color:#ffe033}
.tag{position:absolute;top:170px;left:0;right:0;text-align:center;color:#ff5a4d;font-weight:900;font-size:70px;opacity:0;-webkit-text-stroke:12px #000;paint-order:stroke fill;letter-spacing:-2px}
${THEMES[STYLE]||''}
</style></head><body><div class="dim" id="dim"></div><div class="flash" id="flash"></div><div class="tag" id="tag"></div><div id="stage"></div></body></html>`;
// 장면 정의: [시작, 끝, 요소들]
const pop = (t, s) => { const x = Math.max(0, Math.min(1, (t - s) / 0.22)); const sc = x < 1 ? 0.6 + 0.55 * x - 0.15 * Math.sin(x * Math.PI) : 1; return { o: x > 0 ? 1 : 0, sc: x <= 0 ? 0.6 : (x < 1 ? 0.6 + 0.4 * (1 - Math.pow(1 - x, 3)) * 1.08 : 1) }; };
const shake = (t, s, d) => (t >= s && t < s + d) ? (Math.sin(t * 90) * 14) : 0;
const SCENES = SPEC.scenes;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(t => { document.getElementById('tag').textContent = t; }, SPEC.tag || '');
  const n = process.env.ONLY ? 0 : Math.round(TOTAL * FPS);
  for (let f = 0; f < n; f++) {
    const t = f / FPS;
    const sc = SCENES.find(s => t >= s.s && t < s.e) || SCENES[SCENES.length - 1];
    let h = '';
    (sc.items || []).forEach(it => { const a = (SPEC.instantHook !== false && sc === SCENES[0]) ? { o: 1, sc: 1 + 0.03 * Math.sin(t * 7) } : pop(t, it.at); const dx = it.shake ? shake(t, it.at + 0.15, 0.45) : 0;
      const rot = STYLE === 'pop' ? ((SCENES.indexOf(sc) + (sc.items || []).indexOf(it)) % 2 ? 2.5 : -2.5) : 0;
      const body = STYLE === 'box' && !/^<span class="[yr]">[^<]*<\/span>$/.test(it.txt) ? `<span class="bx">${it.txt}</span>` : it.txt;
      h += `<div class="l" style="top:${it.top + SHIFT}px;font-size:${it.size}px;opacity:${a.o};transform:translateX(${dx}px) scale(${a.sc}) rotate(${rot}deg)">${body}</div>`; });
    (sc.rows || []).forEach(r => { const x = Math.max(0, Math.min(1, (t - r.at) / 0.25)); const e = 1 - Math.pow(1 - x, 3);
      h += `<div class="row" style="top:${r.top + SHIFT}px;opacity:${x > 0 ? 1 : 0};transform:translateX(${(1 - e) * 700}px)"><span class="k">${r.k}</span><span class="a">→</span><span class="v">${r.v}</span></div>`; });
    if (sc.arrow && t >= sc.arrow.at) { const k = Math.min(1, (t - sc.arrow.at) / 0.25); const bob = Math.abs(Math.sin((t - sc.arrow.at) * 7)) * 45;
      h += `<div style="position:absolute;left:150px;top:${1250 + bob}px;opacity:${k};font-size:230px;font-weight:900;color:#ffe033;-webkit-text-stroke:14px #000;paint-order:stroke fill;transform:rotate(25deg);line-height:1">↓</div>`;
      h += `<div style="position:absolute;left:330px;top:${1330}px;opacity:${k};font-size:58px;font-weight:900;color:#fff;-webkit-text-stroke:10px #000;paint-order:stroke fill;letter-spacing:-2px">여기 눌러보세요</div>`; }
    if (sc.small) { const x = Math.max(0, Math.min(1, (t - sc.small.at) / 0.3)); h += `<div class="small" style="top:${sc.small.top + SHIFT}px;opacity:${x}">${sc.small.txt}</div>`; }
    (SPEC.caps || []).filter(c => t >= c.s && t < c.e).forEach(c => { const x = Math.min(1, (t - c.s) / 0.07); const top = (SCENES[c.scene] || {}).capTop ?? SPEC.capTop ?? 1200;
      h += `<div class="cap" style="top:${top}px;transform:scale(${0.86 + 0.14 * x})">${c.txt}</div>`; });
    const fl = SCENES.some(s => t >= s.s && t < s.s + 0.07) ? 0.55 : 0;  // 장면 전환 순간 짧은 플래시
    const tagO = t < (SPEC.tagEnd || SCENES[0].e) ? 1 : 0;
    await p.evaluate(([h, fl, tagO]) => { document.getElementById('stage').innerHTML = h; document.getElementById('flash').style.opacity = fl; document.getElementById('tag').style.opacity = tagO; }, [h, fl, tagO]);
    await p.screenshot({ path: `${OUT}/f${String(f).padStart(4, '0')}.png`, omitBackground: true });
  }
  await b.close(); console.log('frames', n);
})();
