// 배포(Cloudflare Pages) 때 자동 실행됩니다.
// 글마다 고유 주소의 HTML 페이지, sitemap.xml, robots.txt, posts.json을 dist 폴더에 만듭니다.
// 사이트마다 다른 값(이름, 설명, 고지문 등)은 같은 폴더의 site.config.json 에서 읽습니다.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { marked } = require('marked');

// ---------- 사이트 설정 (site.config.json) ----------
// 파일이 없거나 값이 빠져 있으면 아래 기본값(=기존 쇼핑 사이트 값)을 씁니다.
const DEFAULT_CONFIG = {
  siteUrl: 'https://my-page-eyb.pages.dev',
  name: 'Brand Ai Agent',
  description: '가격 대비 만족도 높은 제품만 골라 정리하는 쇼핑 큐레이션 블로그, Brand Ai Agent입니다.',
  // 제휴 링크가 있는 글 맨 위에 자동으로 들어가는 문구 (공정위 기준: 제목 또는 첫 부분, 명확한 표현)
  affiliateNotice: '이 글에는 제휴 링크가 포함되어 있으며, 링크를 통한 구매나 가입 등에 따라 Brand Ai Agent가 수수료를 받습니다.',
  defaultCategory: '큐레이션',
  footerTagline: '가격 대비 만족도 높은 제품 큐레이션',
  homeOgTitleSuffix: '쇼핑 큐레이션',
  // 홈 화면(index.html)에 들어가는 문구. heroTitleHtml 은 HTML 그대로 들어갑니다. (<br> 가능)
  heroTitleHtml: '오래 쓸 물건을,<br>합리적인 가격에.',
  heroDesc: 'Brand Ai Agent가 가격 대비 만족도가 높은 제품만 골라 정리합니다.',
  // 홈 화면이 posts.json 을 못 읽을 때만 쓰는 백업 경로입니다. 반드시 "이 사이트의" 저장소여야 합니다.
  githubRepo: 'brandaiagent/my-page'
};
function loadConfig() {
  const file = 'site.config.json';
  if (!fs.existsSync(file)) return { ...DEFAULT_CONFIG };
  let user;
  try { user = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { console.error('site.config.json 을 읽지 못했습니다: ' + e.message); process.exit(1); }
  return { ...DEFAULT_CONFIG, ...user };
}
const CONFIG = loadConfig();
// site.config.json 의 siteUrl 이 우선이고, 없을 때만 환경변수 SITE_URL 을 씁니다. (끝에 / 없이)
const SITE_URL = (CONFIG.siteUrl || process.env.SITE_URL || '').replace(/\/$/, '');
const SITE_NAME = CONFIG.name;
const SITE_DESC = CONFIG.description;
const AFFILIATE_NOTICE = CONFIG.affiliateNotice;
const DEFAULT_CATEGORY = CONFIG.defaultCategory;
const FOOTER_TAGLINE = CONFIG.footerTagline;
const HOME_OG_SUFFIX = CONFIG.homeOgTitleSuffix;
const HERO_TITLE_HTML = CONFIG.heroTitleHtml;
const HERO_DESC = CONFIG.heroDesc;
const GITHUB_REPO = CONFIG.githubRepo;
// 예전 주소(예: xxx.pages.dev)로 들어온 방문자와 검색엔진을 새 주소로 보냅니다. site.config.json 의 redirectHosts 에 적은 주소에서만 동작합니다.
// 새 주소 자신은 절대 목록에 넣지 않습니다. (자기 자신으로 계속 이동하는 사고 방지)
// 구글 애드센스: site.config.json 의 adsenseClient(ca-pub-...)가 있을 때만 모든 글·안내 페이지 head 에 넣고 ads.txt 를 만든다 (홈은 index.html 에 이미 있음)
// 글 끝 공유 버튼: 공유 창(카톡은 휴대폰 기본 공유, 네이버·밴드·라인·스레드·X·페이스북은 각 서비스 공유 주소, 메일, URL 복사). 외부 SDK·추적 없음
const SHARE_HTML = `<div class="share-box"><p>도움이 됐다면 필요한 사람에게 보내 주세요</p><div class="share-btns"><button type="button" class="share-go">공유하기</button><button type="button" class="share-copy">링크 복사</button></div>
<div class="sh-dim" hidden><div class="sh-sheet" role="dialog" aria-modal="true" aria-label="공유하기"><div class="sh-head"><b>공유하기</b><button type="button" class="sh-x" aria-label="닫기">✕</button></div><div class="sh-grid">
<button type="button" data-s="kakao"><i style="background:#3C1E1E"><svg viewBox="0 0 24 24" width="52" height="52"><path fill="#FEE500" d="M22.125 0H1.875C.8394 0 0 .8394 0 1.875v20.25C0 23.1606.8394 24 1.875 24h20.25C23.1606 24 24 23.1606 24 22.125V1.875C24 .8394 23.1606 0 22.125 0zM12 18.75c-.591 0-1.1697-.0413-1.7317-.1209-.5626.3965-3.813 2.6797-4.1198 2.7225 0 0-.1258.0489-.2328-.0141s-.0876-.2282-.0876-.2282c.0322-.2198.8426-3.0183.992-3.5333-2.7452-1.36-4.5701-3.7686-4.5701-6.5135C2.25 6.8168 6.6152 3.375 12 3.375s9.75 3.4418 9.75 7.6875c0 4.2457-4.3652 7.6875-9.75 7.6875zM8.0496 9.8672h-.8777v3.3417c0 .2963-.2523.5372-.5625.5372s-.5625-.2409-.5625-.5372V9.8672h-.8777c-.3044 0-.552-.2471-.552-.5508s.2477-.5508.552-.5508h2.8804c.3044 0 .552.2471.552.5508s-.2477.5508-.552.5508zm10.9879 2.9566a.558.558 0 0 1 .108.4167.5588.5588 0 0 1-.2183.371.5572.5572 0 0 1-.3383.1135.558.558 0 0 1-.4493-.2236l-1.3192-1.7479-.1952.1952v1.2273a.5635.5635 0 0 1-.5627.5628.563.563 0 0 1-.5625-.5625V9.3281c0-.3102.2523-.5625.5625-.5625s.5625.2523.5625.5625v1.209l1.5694-1.5694c.0807-.0807.1916-.1252.312-.1252.1404 0 .2814.0606.3871.1661.0985.0984.1573.2251.1654.3566.0082.1327-.036.2542-.1241.3425l-1.2818 1.2817 1.3845 1.8344zm-8.3502-3.5023c-.095-.2699-.3829-.5475-.7503-.5557-.3663.0083-.6542.2858-.749.5551l-1.3455 3.5415c-.1708.5305-.0217.7272.1333.7988a.8568.8568 0 0 0 .3576.0776c.2346 0 .4139-.0952.4678-.2481l.2787-.7297 1.7152.0001.2785.7292c.0541.1532.2335.2484.4681.2484a.8601.8601 0 0 0 .3576-.0775c.1551-.0713.3041-.2681.1329-.7999l-1.3449-3.5398zm-1.3116 2.4433l.5618-1.5961.5618 1.5961H9.3757zm5.9056 1.3836c0 .2843-.2418.5156-.5391.5156h-1.8047c-.2973 0-.5391-.2314-.5391-.5156V9.3281c0-.3102.2576-.5625.5742-.5625s.5742.2523.5742.5625v3.3047h1.1953c.2974 0 .5392.2314.5392.5156z"/></svg></i>카카오톡</button>
<button type="button" data-s="naver"><i style="background:#03C75A"><svg viewBox="0 0 24 24" width="22" height="22"><path fill="#fff" d="M16.273 12.845 7.376 0H0v24h7.726V11.156L16.624 24H24V0h-7.727v12.845Z"/></svg></i>블로그·카페</button>
<button type="button" data-s="band"><i style="background:#06C755;font-family:Arial,sans-serif;font-size:1.7rem;font-weight:900;color:#fff">b</i>밴드</button>
<button type="button" data-s="line"><i style="background:#06C755"><svg viewBox="0 0 24 24" width="34" height="34"><path fill="#fff" d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314"/></svg></i>라인</button>
<button type="button" data-s="threads"><i style="background:#000"><svg viewBox="0 0 24 24" width="26" height="26"><path fill="#fff" d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"/></svg></i>스레드</button>
<button type="button" data-s="x"><i style="background:#000"><svg viewBox="0 0 24 24" width="22" height="22"><path fill="#fff" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg></i>X</button>
<button type="button" data-s="fb"><i style="background:transparent"><svg viewBox="0 0 24 24" width="52" height="52"><path fill="#1877F2" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg></i>페이스북</button>
<button type="button" data-s="mail"><i style="background:#6b7684"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></i>메일</button>
</div><div class="sh-url"><input readonly aria-label="글 주소"><button type="button" class="sh-cp">URL복사</button></div><p class="sh-msg" aria-live="polite"></p></div></div>
<style>.share-box{margin:28px 0 8px;padding:16px;border:1px solid var(--line,#e5e8eb);border-radius:14px;text-align:center}.share-box>p{margin:0 0 10px!important;font-size:.92rem;color:var(--ink-sub,#4e5968)}.share-btns{display:flex;gap:8px}.share-btns button{flex:1;min-height:46px;border-radius:10px;font-size:.95rem;font-weight:700;cursor:pointer;border:1px solid var(--line,#d1d6db);background:#fff;color:var(--ink,#191f28)}.share-btns .share-go{background:var(--ink,#191f28);color:#fff;border-color:var(--ink,#191f28)}.sh-dim{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:1000;display:flex;align-items:flex-end;justify-content:center}.sh-dim[hidden]{display:none}.sh-sheet{background:#fff;width:100%;max-width:480px;border-radius:18px 18px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));text-align:left}@media(min-width:600px){.sh-dim{align-items:center}.sh-sheet{border-radius:18px}}.sh-head{display:flex;justify-content:center;position:relative;margin-bottom:14px}.sh-head b{font-size:1.1rem;color:#191f28}.sh-x{position:absolute;right:0;top:-4px;border:0;background:none;font-size:1.2rem;cursor:pointer;color:#4e5968;padding:4px 8px}.sh-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 6px}.sh-grid button{border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:.78rem;color:#333d4b;cursor:pointer;padding:0}.sh-grid svg{display:block}.sh-grid i{width:52px;height:52px;border-radius:16px;overflow:hidden;display:grid;place-items:center;color:#fff;font-style:normal;font-weight:800;font-size:1.25rem}.sh-url{display:flex;margin-top:18px;border:1px solid #d1d6db;border-radius:10px;overflow:hidden}.sh-url input{flex:1;min-width:0;border:0;padding:12px;font-size:.88rem;color:#3182f6;background:#fff}.sh-cp{border:0;border-left:1px solid #d1d6db;background:#f9fafb;padding:0 14px;font-size:.88rem;cursor:pointer;color:#333d4b}.sh-msg{margin:8px 0 0!important;font-size:.82rem;color:#3182f6;text-align:center;min-height:1em}</style>
<script>(function(){var b=document.currentScript.parentNode,u=location.origin+location.pathname,t=document.title.replace(/ [-|–] .*$/,''),E=encodeURIComponent,dim=b.querySelector('.sh-dim'),msg=b.querySelector('.sh-msg'),inp=b.querySelector('.sh-url input');inp.value=u;
function say(s){msg.textContent=s;clearTimeout(say.t);say.t=setTimeout(function(){msg.textContent=''},2500)}
function cp(done){var ok=function(){done&&done()};if(navigator.clipboard)navigator.clipboard.writeText(u).then(ok,function(){inp.select();document.execCommand('copy');ok()});else{inp.select();document.execCommand('copy');ok()}}
function open(x){window.open(x,'_blank','noopener,width=600,height=640')}
var L={naver:'https://share.naver.com/web/shareView?url='+E(u)+'&title='+E(t),band:'https://band.us/plugin/share?body='+E(t+'\\n'+u)+'&route='+E(location.hostname),line:'https://social-plugins.line.me/lineit/share?url='+E(u),threads:'https://www.threads.net/intent/post?text='+E(t+' '+u),x:'https://twitter.com/intent/tweet?text='+E(t)+'&url='+E(u),fb:'https://www.facebook.com/sharer/sharer.php?u='+E(u)};
b.querySelector('.share-go').onclick=function(){dim.hidden=false};b.querySelector('.sh-x').onclick=function(){dim.hidden=true};dim.onclick=function(e){if(e.target===dim)dim.hidden=true};
b.querySelector('.share-copy').onclick=function(){var c=this;cp(function(){c.textContent='복사됐어요';setTimeout(function(){c.textContent='링크 복사'},1500)})};
b.querySelector('.sh-cp').onclick=function(){cp(function(){say('링크를 복사했어요')})};
b.querySelector('.sh-grid').onclick=function(e){var k=e.target.closest('button');if(!k)return;var s=k.dataset.s;
if(s==='kakao'){if(navigator.share)navigator.share({title:t,url:u}).catch(function(){});else cp(function(){say('링크를 복사했어요. 카카오톡 대화창에 붙여 넣어 주세요')});return}
if(s==='mail'){location.href='mailto:?subject='+E(t)+'&body='+E(t+'\\n'+u);return}
open(L[s])}})()</script></div>`;
const ADSENSE_CLIENT = String(CONFIG.adsenseClient || '').trim();
const ADSENSE_HEAD = /^ca-pub-\d+$/.test(ADSENSE_CLIENT)
  ? `<meta name="google-adsense-account" content="${ADSENSE_CLIENT}">\n  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}" crossorigin="anonymous"></script>`
  : '';
// 광고를 띄우지 않을 페이지(핫딜·검색 등)에서 애드센스 스크립트만 빼고 계정 확인용 meta 는 남긴다
const noAds = h => h.replace(/\s*<script async src="https:\/\/pagead2\.googlesyndication\.com[^<]*<\/script>/g, '');
const SITE_HOST = SITE_URL.replace(/^https?:\/\//, '').split('/')[0].toLowerCase();
const REDIRECT_HOSTS = (CONFIG.redirectHosts || []).map(h => String(h).toLowerCase()).filter(h => h && h !== SITE_HOST);
const REDIRECT_JS = REDIRECT_HOSTS.length
  ? `<script>if(${JSON.stringify(REDIRECT_HOSTS)}.indexOf(location.hostname)>-1)location.replace(${JSON.stringify(SITE_URL)}+location.pathname+location.search+location.hash)</script>`
  : '';
const OUT = 'dist';
const SOURCE_DIRS = ['.', 'posts'];
const DEFAULT_OG = `${SITE_URL}/images/og-cover-v2.jpg`; // 대표 이미지가 없는 페이지의 공유 미리보기
const SKIP = new Set(['dist', 'node_modules', 'posts', 'build.js', 'hub.js', 'package.json', 'package-lock.json', 'vercel.json', 'site.config.json', 'functions', 'data', 'platform.js']);

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const decode = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

// ---------- 제휴 링크 /go/ 주소 + 추천 허브 점수표 ----------
// .affiliate-links.json 에 go 값이 있는 링크는 본문에서 /go/<값>/ 으로 바꾸고, robots.txt 로 검색엔진이 따라가지 않게 막습니다.
const AFF_LINKS = (() => { try { return JSON.parse(fs.readFileSync('.affiliate-links.json', 'utf8')).links.filter(l => l.go && l.url); } catch (e) { return []; } })();
const GO_OF = new Map(AFF_LINKS.map(l => [l.url, `/go/${l.go}/`]));
// .picks/<글주소>.json 이 있으면 공개 수치로 점수를 계산해 본문의 <!-- picks --> 자리에 표를 넣습니다.
// 점수: 항목마다 비교 대상 중 가장 좋은 값 100점, 가장 나쁜 값 50점으로 환산한 뒤 가중 평균. 단종 제품은 순위에서 뺍니다.
function buildPicks(slug) {
  const file = path.join('.picks', slug + '.json');
  if (!fs.existsSync(file)) return null;
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  const crit = d.criteria, wsum = crit.reduce((a, c) => a + c.weight, 0);
  const live = d.items.filter(i => !i.discontinued);
  const range = Object.fromEntries(crit.map(c => { const v = live.map(i => i[c.key]); return [c.key, [Math.min(...v), Math.max(...v)]]; }));
  const scoreOf = (i, c) => { const [lo, hi] = range[c.key]; if (hi === lo) return 100; const r = c.better === 'low' ? (hi - i[c.key]) / (hi - lo) : (i[c.key] - lo) / (hi - lo); return 50 + 50 * r; };
  const ranked = live.map(i => { const sub = crit.map(c => scoreOf(i, c)); return { ...i, sub, total: sub.reduce((a, s, k) => a + s * crit[k].weight, 0) / wsum }; })
    .sort((a, b) => b.total - a.total);
  const f1 = n => n.toFixed(1);
  const hasLink = ranked.some(i => i.link); // 링크 없는 비교 글(2026-12-17~)이면 판매처 칸 자체를 뺌
  const linkCell = i => i.link ? `<a href="${esc(GO_OF.get(i.link) || i.link)}">판매처 보기</a>` : '';
  const rows = ranked.map((i, k) => `<tr${k < (d.top || 5) ? ' class="pick-top"' : ''}><td>${k + 1}</td><td><strong>${esc(i.brand)}</strong><br>${esc(i.model)}${i.note ? `<br><small>${esc(i.note)}</small>` : ''}</td><td class="pick-total">${f1(i.total)}</td>${i.sub.map(s => `<td>${f1(s)}</td>`).join('')}${hasLink ? `<td>${linkCell(i)}</td>` : ''}</tr>`).join('');
  const bar = (label, s) => `<div class="pk-bar"><span>${esc(label)}</span><i><b style="width:${Math.round(s)}%"></b></i><em>${Math.round(s)}</em></div>`;
  const cards = ranked.slice(0, d.top || 5).map((i, k) => `<div class="pk-card${k === 0 ? ' pk-first' : ''}">
<div class="pk-head"><span class="pk-rank">${String(k + 1).padStart(2, '0')}</span>${i.image ? `<img src="${esc(i.image)}" alt="${esc(i.brand + ' ' + i.model)}" loading="lazy">` : ''}<div class="pk-name"><strong>${esc(i.brand)}</strong><span>${esc(i.model)}</span>${i.note ? `<small>${esc(i.note)}</small>` : ''}</div><div class="pk-score"><b>${f1(i.total)}</b><small>SCORE</small></div></div>
<div class="pk-bars">${crit.map((c, n) => bar(c.label, i.sub[n])).join('')}</div>
<div class="pk-facts">${(d.specs || []).filter(s => s.key !== 'price').map(s => `<span>${esc(s.short || s.label)} <b>${esc(typeof i[s.key] === "string" ? i[s.key] : s.digits != null ? Number(i[s.key]).toFixed(s.digits) : Number(i[s.key]).toLocaleString("ko-KR"))}${esc(s.unit || "")}</b></span>`).join('')}</div>
${i.fit || i.con ? `<div class="pk-fit">${i.fit ? `<p><b>이런 분께</b> ${esc(i.fit)}</p>` : ''}${i.con ? `<p><b>아쉬운 점</b> ${esc(i.con)}</p>` : ''}</div>` : ''}
${i.link ? `<a class="pk-cta" href="${esc(GO_OF.get(i.link) || i.link)}">판매처에서 가격 보기 &rarr;</a>` : ''}
</div>`).join('');
  const off = d.items.filter(i => i.discontinued).map(i => `${esc(i.brand)} ${esc(i.model)}`).join(', ');
  const html = `<div class="pk-cards" id="picks">${cards}</div>
<p class="pk-sub"><strong>전체 순위표</strong> (점수가 높을수록 좋아요)</p>
<div class="table-wrap picks"><table><thead><tr><th>순위</th><th>제품</th><th>종합</th>${crit.map(c => `<th>${esc(c.label)}<br><small>${Math.round(c.weight / wsum * 100)}%</small></th>`).join('')}${hasLink ? '<th>판매처</th>' : ''}</tr></thead><tbody>${rows}</tbody></table></div>
<p class="picks-formula"><strong>점수 계산법</strong> ${esc(d.formula)} 가중치: ${crit.map(c => `${esc(c.label)} ${Math.round(c.weight / wsum * 100)}%`).join(', ')}.${off ? ` 단종 제품(${off})은 순위에서 뺐습니다.` : ''}</p>`;
  const ld = { '@type': 'ItemList', name: d.listName, itemListOrder: 'https://schema.org/ItemListOrderDescending', numberOfItems: ranked.length,
    itemListElement: ranked.map((i, k) => ({ '@type': 'ListItem', position: k + 1, item: { '@type': 'Thing', name: `${i.brand} ${i.model}` } })) };
  // Product 로 두면 offers·review·aggregateRating 이 필수(서치콘솔 '제품 스니펫' 심각한 문제, 2026-12-05). 확인 안 된 가격·평점은 넣지 않으므로 Thing 으로 둠
  return { html, ld };
}

function getFrontmatter(text) {
  const m = text.match(/^---\s*\n([\s\S]*?)\n---/);
  return m ? m[1] : '';
}
function getField(text, key) {
  const lines = getFrontmatter(text).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(new RegExp('^' + key + ':\\s*(.*)$'));
    if (!m) continue;
    const v = m[1].trim();
    if (/^[|>][+-]?$/.test(v)) {
      const buf = [];
      for (let j = i + 1; j < lines.length && /^\s+/.test(lines[j]); j++) buf.push(lines[j].trim());
      return buf.join(' ').trim();
    }
    return v.replace(/^["']|["']$/g, '').replace(/\\"/g, '"').trim();
  }
  return '';
}
function getBody(text) {
  const m = text.match(/^---\s*\n[\s\S]*?\n---\s*\n?([\s\S]*)$/);
  return m ? m[1] : text;
}
// 영문/숫자 파일명은 그대로, 한글 등은 짧은 고정 코드로 (주소가 깨지지 않게)
function makeSlug(name) {
  const base = name.replace(/\.md$/, '').normalize('NFC');
  if (/^[a-z0-9][a-z0-9_-]*$/i.test(base)) return base.toLowerCase();
  return 'post-' + crypto.createHash('sha1').update(base).digest('hex').slice(0, 8);
}
function formatDate(d) {
  const dt = new Date(d);
  if (!d || isNaN(dt)) return '';
  return dt.getFullYear() + '.' + String(dt.getMonth() + 1).padStart(2, '0') + '.' + String(dt.getDate()).padStart(2, '0');
}
function absUrl(u) {
  if (!u) return '';
  if (/^https?:\/\//.test(u)) return u;
  return SITE_URL + '/' + u.replace(/^\.?\//, '');
}

// 본문에 'FAQ / 자주 묻는 질문' 제목(h2)이 있고 그 아래 질문+답변이 2개 이상일 때만 FAQ 정보를 뽑습니다.
// 질문 모양 두 가지를 모두 읽습니다: (1) 소제목(h3)이 질문 (2) **굵은 글씨 질문?** 한 줄 + 답변 (Studio 자동 글 형식)
function extractFaq(html) {
  const head = html.match(/<h2[^>]*>[^<]*(?:FAQ|자주 묻는 질문)[^<]*<\/h2>/i);
  if (!head) return [];
  let sec = html.slice(head.index + head[0].length);
  const next = sec.search(/<h2[ >]/);
  if (next >= 0) sec = sec.slice(0, next);
  const clean = h => decode(h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  const pairsBy = (marks, qOf) => marks.map((m, i) => {
    const from = m.index + m[0].length;
    const to = i + 1 < marks.length ? marks[i + 1].index : sec.length;
    return { q: clean(qOf(m)), a: clean(sec.slice(from, to)) };
  }).filter(x => x.q && x.a);
  let out = pairsBy([...sec.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)], m => m[1]);
  if (out.length < 2) {
    // 굵은 글씨로 시작하는 문단 중 물음표로 끝나거나 Q로 시작하는 것만 질문으로 봅니다.
    const marks = [...sec.matchAll(/<p>\s*<strong>([\s\S]*?)<\/strong>/g)].filter(m => /[?？]\s*$|^\s*Q[.:\s]/.test(clean(m[1])));
    out = pairsBy(marks, m => m[1]);
  }
  return out.length >= 2 ? out : [];
}

// ---------- 글 읽기 ----------
const posts = [];
for (const dir of SOURCE_DIRS) {
  if (!fs.existsSync(dir)) continue;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.md') || name === 'README.md' || name.startsWith('.')) continue; // 점(.)으로 시작하는 파일은 작업용 메모라 글로 올리지 않음
    const file = path.join(dir, name);
    if (!fs.statSync(file).isFile()) continue;
    const text = fs.readFileSync(file, 'utf8');
    const body = getBody(text);
    const affiliate = getField(text, 'affiliate') !== 'false'; // 칸이 없는 예전 글은 제휴 글로 처리
    const heading = body.match(/^#\s+(.*)$/m);
    const title = getField(text, 'title') || (heading ? heading[1] : name.replace('.md', ''));
    const fixed = body
      .replace(/src=(["'])\.?\/?images\//g, 'src=$1/images/')
      .replace(/\]\(\s*\.?\/?images\//g, '](/images/')
      // "182~606"처럼 범위를 뜻하는 물결표가 취소선으로 바뀌지 않게 막음 (~~두 개~~는 그대로 취소선)
      .replace(/([0-9A-Za-z가-힣%℃㎡.,)])~(?=[0-9A-Za-z가-힣(])/g, '$1\\~')
      // "**12월 11일(금)**에"처럼 괄호 뒤에 바로 한글이 붙으면 굵은 글씨가 안 먹어서 별표가 보이므로 직접 <strong>으로 바꿈
      .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
      // ==중요한 문장== 은 형광펜 표시
      .replace(/==([^=\n]+?)==/g, '<mark class="hl">$1</mark>');
    let imgN = 0; // 첫 이미지는 즉시 로드(LCP), 나머지는 지연 로드
    let html = marked.parse(fixed)
      .replace(/<table>/g, '<div class="table-wrap"><table>')
      .replace(/<\/table>/g, '</table></div>')
      .replace(/<img /g, () => (imgN++ === 0 ? '<img fetchpriority="high" decoding="async" ' : '<img loading="lazy" decoding="async" '));
    if (affiliate) {
      // 바깥 링크에 '광고성 링크' 표시 + 새 탭 열기 (내 사이트 링크는 제외)
      html = html.replace(/<a href="(https?:\/\/[^"]*)"/g, (m, url) => GO_OF.has(url) ? `<a href="${GO_OF.get(url)}"` : m);
      html = html.replace(/<a href="((?:https?:\/\/|\/go\/)[^"]*)"/g, (m, url) =>
        url.startsWith(SITE_URL) ? m : `<a href="${url}" rel="sponsored nofollow noopener" target="_blank"`);
      // 글 끝의 '추천 제품 확인하기 / 관련 링크 확인하기' 한 줄 링크는 눈에 띄는 버튼으로 바꿈 (제휴 표시 속성은 그대로 유지)
      html = html.replace(/<p>(<a href="[^"]*" rel="sponsored nofollow noopener" target="_blank")>([^<]*(?:확인하기|보러 ?가기))<\/a><\/p>/g,
        '<div class="cta-wrap">$1 class="cta-box"><span class="cta-txt"><em>PARTNER LINK</em><strong>$2</strong><small>제휴 링크로 구매 시 수수료를 받지만, 추천 내용과 순위에는 영향을 주지 않습니다.</small></span><span class="cta-btn">바로 가기 &rarr;</span></a></div>');
    }
    const picks = buildPicks(makeSlug(name));
    if (picks) html = html.replace(/(<p>)?<!--\s*picks\s*-->(<\/p>)?/, picks.html.replace(/<a (class="[^"]*" )?href="([^"]*)">/g, '<a $1href="$2" rel="sponsored nofollow noopener" target="_blank">'));
    const plain = decode(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    const date = getField(text, 'date');
    // 본문 이미지 목록 + 'AI 생성 이미지' 캡션이 달린 이미지 판별 (구조화 데이터용)
    const capOf = new Map([...html.matchAll(/<figure>[\s\S]*?<img[^>]*src="([^"]+)"[\s\S]*?<figcaption>([^<]*)<\/figcaption>/g)].map(m => [m[1], decode(m[2])]));
    const aiSrc = new Set([...capOf].filter(([, c]) => /AI\s?생성/.test(c)).map(([k]) => k));
    const creditOf = src => { const m = (capOf.get(src) || '').match(/\(?\s*사진\s*[:：]\s*([^)]+)\)?\s*$/); return m ? m[1].trim() : ''; };
    const images = [...html.matchAll(/<img [^>]*>/g)].map(m => {
      const tag = m[0], g = k => (tag.match(new RegExp(k + '="([^"]*)"')) || [])[1] || '';
      return { src: absUrl(g('src')), alt: decode(g('alt')), w: +g('width') || 0, h: +g('height') || 0, ai: aiSrc.has(g('src')), credit: creditOf(g('src')) };
    }).filter(i => i.src);
    posts.push({
      name, text, title, html, date, affiliate, images, faq: extractFaq(html), picksLd: picks ? picks.ld : null,
      type: getField(text, 'type'), basis: getField(text, 'basis'), noindex: getField(text, 'noindex') === 'true',
      notice: getField(text, 'ad_notice') || AFFILIATE_NOTICE,
      updated: getField(text, 'updated') || date,
      slug: makeSlug(name),
      category: getField(text, 'category') || DEFAULT_CATEGORY,
      desc: getField(text, 'description') || plain.slice(0, 110),
      thumb: getField(text, 'image') || getField(text, 'thumbnail') || getField(text, 'cover') || (images[0] ? images[0].src : '')
    });
  }
}
posts.sort((a, b) => (new Date(b.date) || 0) - (new Date(a.date) || 0));
// 2026-12-17 사장님 지시 "당분간 제휴링크 ㄴㄴ": site.config.json 의 affiliatePause 가 true 면
// 제휴 글(affiliate 칸이 false 가 아닌 글)을 빌드에서 빼고(.md 파일은 그대로 보관), 남은 페이지의 제휴 링크·핫딜도 지웁니다. 되돌리려면 false.
const AFF_PAUSE = CONFIG.affiliatePause === true;
const PAUSED = AFF_PAUSE ? posts.filter(p => p.affiliate).map(p => p.slug) : [];
if (AFF_PAUSE) for (let i = posts.length - 1; i >= 0; i--) if (posts[i].affiliate) posts.splice(i, 1);
// 카테고리 페이지는 글이 2개 이상인 카테고리만 만듭니다. (내용이 빈약한 페이지 방지)
const catSlug = c => 'cat-' + crypto.createHash('sha1').update(String(c).normalize('NFC')).digest('hex').slice(0, 8);
const catCount = new Map();
posts.forEach(p => catCount.set(p.category, (catCount.get(p.category) || 0) + 1));
const hasCatPage = c => (catCount.get(c) || 0) >= 2;
// 관련 글(2026-12-07 보강): 같은 카테고리 최신 3개 → 주제어(keyword·related·제목 단어)를 많이 겹치는 글 우선 4개.
// 추천(TOP 5) 허브와 정보 글이 서로 이어지게 해서 '정보 → 비교 → 구매' 동선과 주제 묶음을 만듭니다.
const STOP = new Set(['추천', '비교', '방법', '정리', '확인', '기준', '이유', '2026년', '2025년', 'top', '5', '소비자원', '시험', '점수표', '제품', '고르는', '가지', '주의']);
const topicWords = x => new Set((getField(x.text, 'keyword') + ' ' + getField(x.text, 'related') + ' ' + x.title)
  .toLowerCase().replace(/[^0-9a-z가-힣\s]/g, ' ').split(/\s+/).map(w => w.replace(/(으로|에서|하는|하기|이란|란|의|은|는|이|가|을|를|과|와|도)$/, ''))
  .filter(w => w.length >= 2 && !STOP.has(w)));
const relatedOf = p => {
  const mine = topicWords(p);
  return posts.filter(x => x !== p).map(x => {
    let sc = 0; for (const w of topicWords(x)) if (mine.has(w)) sc += 2;
    if (x.category === p.category) sc += 1;
    if (sc >= 2 && x.type === '추천' && p.type !== '추천') sc += 2;
    return { x, sc };
  }).filter(o => o.sc > 0).sort((a, b) => b.sc - a.sc || (new Date(b.x.updated) - new Date(a.x.updated))).slice(0, 4).map(o => o.x);
};
// 다른 사이트 연결 글(2026-12-10): .tools/crosslinks.py 가 만든 crosslinks.json (주제어 2개 이상 겹치는 글만, 최대 2개)
const CROSS = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'crosslinks.json'), 'utf8')); } catch (e) { return {}; } })();
const crossHtml = p => {
  const c = CROSS[p.slug] || [];
  if (!c.length) return '';
  return `<section class="related"><h2>다른 사이트에서 같이 보면 좋은 글</h2><ul>${c.map(x => `<li><a href="${esc(x.url)}">${esc(x.title)}</a> <small style="color:var(--ink-muted)">· ${esc(x.site)}</small></li>`).join('')}</ul></section>`;
};
const relatedHtml = p => {
  const rel = relatedOf(p);
  if (!rel.length) return '';
  return `<section class="related"><h2>이어서 보면 좋은 글</h2><ul>${rel.map(x => `<li>${x.type === '추천' ? '<span class="rel-tag">비교·추천</span>' : ''}<a href="/p/${x.slug}/">${esc(x.title)}</a></li>`).join('')}</ul></section>`;
};

// ---------- dist 준비 + 정적 파일 복사 ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const entry of fs.readdirSync('.')) {
  if (entry.startsWith('.') || SKIP.has(entry) || entry.endsWith('.md')) continue;
  fs.cpSync(entry, path.join(OUT, entry), { recursive: true });
}

// ---------- 글 페이지 ----------
// index.html 은 모든 사이트가 같은 모양을 쓰고, 사이트마다 다른 문구만 설정 값으로 바꿔 끼웁니다.
// 바꿀 문구를 못 찾으면 경고를 띄웁니다. (템플릿을 고쳤는데 여기를 안 고친 경우를 알아채기 위해)
function brandHome(src) {
  const jsStr = v => String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const swaps = [
    ['<title>Brand Ai Agent - 쇼핑 큐레이션</title>', `<title>${esc(SITE_NAME)} - ${esc(HOME_OG_SUFFIX)}</title>`],
    ['<a class="logo" onclick="goHome()">Brand Ai Agent</a>', `<a class="logo" href="/" onclick="goHome();return false">${esc(SITE_NAME)}</a>`],
    ['<h1>오래 쓸 물건을,<br>합리적인 가격에.</h1>', `<h1>${HERO_TITLE_HTML}</h1>`],
    ['<p>Brand Ai Agent가 가격 대비 만족도가 높은 제품만 골라 정리합니다.</p>', `<p>${esc(HERO_DESC)}</p>`],
    ['<span class="f-logo">Brand Ai Agent</span><span>가격 대비 만족도 높은 제품 큐레이션</span>', `<span class="f-logo">${esc(SITE_NAME)}</span><span>${esc(FOOTER_TAGLINE)}</span>`],
    ["getField(text, ['category', 'tag']) || '큐레이션',", `getField(text, ['category', 'tag']) || '${jsStr(DEFAULT_CATEGORY)}',`],
    ['api.github.com/repos/brandaiagent/my-page/contents/', `api.github.com/repos/${GITHUB_REPO}/contents/`, 2]
  ];
  for (const [from, to, times = 1] of swaps) {
    const n = src.split(from).length - 1;
    if (n !== times) console.warn(`경고: index.html 에서 바꿀 문구를 ${times}곳 예상했는데 ${n}곳 찾았습니다 → ${from.slice(0, 40)}`);
    src = src.split(from).join(to);
  }
  return src;
}
const indexSrc = brandHome(fs.readFileSync('index.html', 'utf8'));
const style = (indexSrc.match(/<style>[\s\S]*?<\/style>/) || [''])[0];
const fontLinks = (indexSrc.match(/<link rel="preconnect"[^>]*>|<link rel="preload" as="style"[^>]*><noscript>[\s\S]*?<\/noscript>|<link rel="stylesheet"[^>]*>/g) || []).join('\n  ');

// ---------- 신뢰 페이지 (소개·편집 원칙·광고 정책·개인정보·약관·문의) ----------
const CONTACT = (CONFIG.contactEmail || '').trim();
const POLICY_DATE = (CONFIG.policyDate || '').trim();
const HAS_AFFILIATE = CONFIG.hasAffiliate !== false;
const ANALYTICS = (CONFIG.analytics || '').trim(); // 예: "Microsoft Clarity" (쓰지 않으면 비워 둠)
const listHtml = arr => '<ul>' + (arr || []).map(t => `<li>${esc(t)}</li>`).join('') + '</ul>';
const paraHtml = arr => (arr || []).map(t => `<p>${esc(t)}</p>`).join('');
const mail = CONTACT ? `<!--email_off--><a href="mailto:${esc(CONTACT)}">${esc(CONTACT)}</a><!--/email_off-->` : '';
const dateLine = POLICY_DATE ? `<p>시행일: ${esc(POLICY_DATE)}</p>` : '';

const TRUST = [
  { slug: 'about', nav: '소개', title: '사이트 소개', desc: `${SITE_NAME}는 어떤 사이트인지 소개합니다.`,
    body: `<h2>어떤 곳인가요</h2>${paraHtml(CONFIG.aboutParagraphs && CONFIG.aboutParagraphs.length ? CONFIG.aboutParagraphs : [SITE_DESC])}
<h2>글은 어떻게 만드나요</h2><p>글 작성과 확인 방식은 <a href="/editorial/">편집 원칙</a>에 자세히 적어 두었습니다.</p>${HAS_AFFILIATE ? '<p>제휴 링크가 있는 글에는 맨 위에 수수료 안내가 표시됩니다. 자세한 내용은 <a href="/disclosure/">광고·제휴 정책</a>을 확인해 주세요.</p>' : ''}
${CONFIG.aboutTopics && CONFIG.aboutTopics.length ? `<h2>무엇을 다루나요</h2>${listHtml(CONFIG.aboutTopics)}` : ''}
${(CONFIG.aboutSections || []).map(sec => `<h2>${esc(sec.h)}</h2>${paraHtml(sec.p)}${sec.links ? '<ul>' + sec.links.map(([u, t, d]) => `<li><a href="${esc(u)}">${esc(t)}</a>${d ? ' — ' + esc(d) : ''}</li>`).join('') + '</ul>' : ''}`).join('\n')}
<h2>운영</h2>${CONFIG.operatorParagraphs && CONFIG.operatorParagraphs.length ? paraHtml(CONFIG.operatorParagraphs) : `<p>이 사이트의 운영 주체는 ${esc(SITE_NAME)}입니다.</p>`}${ADSENSE_HEAD || HAS_AFFILIATE ? `<p>사이트 운영비는 ${[ADSENSE_HEAD ? 'Google AdSense 광고' : '', HAS_AFFILIATE ? '일부 글의 제휴 링크' : ''].filter(Boolean).join('와 ')}로 충당합니다.</p>` : ''}${CONTACT ? '<p>문의는 <a href="/contact/">문의 페이지</a>를 이용해 주세요.</p>' : ''}` },
  { slug: 'editorial', nav: '편집 원칙', title: '편집 원칙', desc: `${SITE_NAME}가 글을 쓰고 확인하는 방식입니다.`,
    body: `<h2>글 작성 방식</h2><ul><li>AI 도구로 초안을 만들고, 공식 자료·기사 원문과 대조해 발행합니다. 운영자가 발행된 글을 점검하고, 틀린 내용은 확인 즉시 정정합니다.</li>${(CONFIG.editorialPoints || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
<h2>확인되지 않은 내용은 쓰지 않습니다</h2><p>출처를 확인하지 못한 가격, 수치, 일정, 순위, 후기는 글에 넣지 않습니다. 가격이나 재고처럼 자주 바뀌는 정보는 글을 쓴 시점의 내용이므로, 구매나 신청 전에 공식 안내에서 다시 확인해 주세요.</p>
<h2>글 성격 표시</h2><p>모든 글 머리의 「검증 정보」에 근거 종류를 적습니다. <b>공식자료 정리</b>는 공공기관·제조사·연구 자료를 직접 확인한 글, <b>공식자료·보도 종합</b>은 공식 발표와 이를 전한 보도를 대조한 글, <b>보도 종합</b>은 공식 원문을 찾지 못해 여러 언론 보도를 대조한 글입니다. <b>추천·비교</b>는 공개된 시험 수치를 공개한 계산식으로 점수화한 글입니다.</p>
<h2>사용 경험 표시</h2><p>운영자가 직접 써 보지 않은 것을 써 본 것처럼 쓰지 않습니다. 직접 사용한 경우에만 그렇게 밝힙니다.</p>
<h2>이미지</h2><p>AI로 만든 이미지에는 '${esc('AI 생성 이미지')}'라고 표시합니다.</p>
<h2>정정 요청</h2><p>잘못된 내용을 발견하셨다면 ${CONTACT ? mail + '로' : '문의 방법으로'} 알려 주세요. 확인 후 수정하고, 의미가 달라지는 수정은 글의 수정일에 반영합니다.</p>` },
  { slug: 'disclosure', nav: '광고·제휴', title: '광고·제휴 정책', desc: `${SITE_NAME}의 광고와 제휴 링크 표시 방식입니다.`,
    body: HAS_AFFILIATE
      ? `<h2>수수료 안내</h2><p>제휴 링크가 있는 글에는 맨 위에 다음과 같은 안내를 넣습니다.</p><blockquote>${esc(AFFILIATE_NOTICE)}</blockquote>
<h2>참여 중인 제휴 프로그램</h2><ul><li>쿠팡 파트너스 — 쿠팡 링크가 있는 글에는 「이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.」를 함께 표시합니다.</li><li>애드픽 — 다른 쇼핑몰 상품 링크는 애드픽 제휴 링크입니다.</li></ul><p>추천 글의 판매처 링크는 시험받은 모델과 같은 제품에만 겁니다. 해외직구판처럼 모델명이 조금이라도 다르면 제품 카드에 그 차이를 적습니다.</p>
<h2>표시 방법</h2><ul><li>안내 문구는 글 맨 위, 본문보다 먼저 보이게 넣습니다.</li><li>제휴 링크에는 광고성 링크임을 알리는 속성(sponsored, nofollow)을 붙입니다.</li></ul>
${ADSENSE_HEAD ? '<h2>디스플레이 광고</h2><p>이 사이트에는 Google AdSense 광고가 표시됩니다. 광고는 Google이 자동으로 고르며, 운영자가 특정 광고주를 고르거나 광고 내용을 보증하지 않습니다. 광고와 본문은 구분되도록 표시합니다.</p>' : ''}
<h2>평가의 독립성</h2><p>수수료가 있는지, 얼마인지에 따라 제품 평가나 순서를 바꾸지 않는 것을 원칙으로 합니다. 일반적으로 이용자가 제휴 링크로 구매해도 추가 비용은 없습니다.</p>
<h2>출처</h2><p>글에 쓴 정보의 출처는 본문에 표시하며, 출처를 확인하지 못한 내용은 쓰지 않습니다.</p>`
      : `<h2>광고·제휴 현황</h2>${ADSENSE_HEAD ? '<p>이 사이트는 Google AdSense 광고를 게재합니다. 광고는 Google이 자동으로 배치하며, 광고 내용은 글의 주제 선정이나 내용에 영향을 주지 않습니다.</p><p>이 사이트의 글에는 제휴(수수료) 링크를 넣지 않습니다. 앞으로 생기면 해당 글 맨 위에 명확히 표시하고 이 페이지를 갱신합니다.</p>' : '<p>현재 이 사이트에는 광고나 제휴 링크가 없습니다. 앞으로 생기면 해당 글 맨 위에 명확히 표시하고 이 페이지를 갱신합니다.</p>'}
<h2>출처</h2><p>글에 쓴 정보의 출처는 본문에 표시하며, 출처를 확인하지 못한 내용은 쓰지 않습니다.</p>` },
  { slug: 'privacy', nav: '개인정보처리방침', title: '개인정보처리방침', desc: `${SITE_NAME}의 개인정보 처리 방식입니다.`,
    body: `<h2>수집하는 정보</h2><p>이 사이트에는 회원가입, 댓글, 결제 기능이 없으며 이용자가 직접 입력하는 개인정보를 수집하지 않습니다.${CONTACT ? ' 이메일로 문의하시면 보내 주신 이메일 주소와 문의 내용이 운영자에게 전달됩니다.' : ''}</p>
<h2>자동으로 처리되는 정보</h2><p>사이트를 제공하는 호스팅 서비스(Cloudflare)가 접속 기록(IP 주소, 브라우저 정보, 접속 시각 등)을 서비스 운영과 보안을 위해 처리할 수 있습니다. 방문 통계에는 Cloudflare Web Analytics를 사용하며, 이 도구는 방문자를 식별하는 쿠키 없이 페이지 조회 수 같은 집계 정보만 제공합니다.</p>
<h2>이용 목적과 보관</h2><p>${CONTACT ? '문의 내용은 답변과 정정 처리에만 사용하며, 처리가 끝나면 지체 없이 파기합니다.' : '이 사이트는 이용자의 개인정보를 별도로 보관하지 않습니다.'}</p>
${ADSENSE_HEAD ? `<h2>광고(Google AdSense)와 쿠키</h2><ul><li>이 사이트는 Google이 제공하는 광고 서비스인 Google AdSense를 사용합니다.</li><li>Google을 비롯한 제3자 광고 공급업체는 쿠키를 사용하여 이용자가 이 사이트나 다른 웹사이트를 이전에 방문한 기록을 바탕으로 광고를 게재합니다.</li><li>Google은 광고 쿠키를 사용하여 이용자가 이 사이트와 인터넷의 다른 사이트를 방문한 기록을 바탕으로 Google과 파트너가 이용자에게 맞는 광고를 게재할 수 있도록 합니다.</li><li>이용자는 <a href="https://adssettings.google.com/" rel="nofollow noopener" target="_blank">Google 광고 설정</a>에서 맞춤 광고를 사용 중지할 수 있습니다. 제3자 공급업체의 맞춤 광고 쿠키는 <a href="https://www.aboutads.info/choices/" rel="nofollow noopener" target="_blank">www.aboutads.info</a>에서 사용 중지할 수 있습니다.</li><li>Google이 파트너 사이트에서 정보를 사용하는 방식은 <a href="https://policies.google.com/technologies/partner-sites?hl=ko" rel="nofollow noopener" target="_blank">Google 파트너 사이트 정보 사용 안내</a>에서 확인할 수 있습니다.</li></ul>
` : ''}<h2>그 밖의 외부 서비스와 쿠키</h2><ul><li>글꼴(Google Fonts)과 스타일·스크립트(jsDelivr)를 불러올 때 해당 서비스에 접속 정보(IP 주소 등)가 전달될 수 있습니다.</li>${HAS_AFFILIATE ? '<li>제휴 링크를 누르면 이동한 쇼핑몰·제휴 사이트가 자체 쿠키를 사용할 수 있습니다. 이는 해당 사이트의 방침을 따릅니다.</li>' : ''}${ANALYTICS ? `<li>방문 통계를 위해 ${esc(ANALYTICS)}를 사용할 수 있으며, 이 과정에서 쿠키와 접속 정보가 처리될 수 있습니다.</li>` : ''}<li>브라우저 설정에서 쿠키 저장을 거부하거나 저장된 쿠키를 삭제할 수 있습니다. 쿠키를 거부해도 사이트 이용에는 지장이 없으며, 광고가 덜 관련성 있게 표시될 수 있습니다.</li></ul>
<h2>제3자 제공</h2><p>법령에 따른 경우를 제외하고 이용자의 정보를 제3자에게 제공하지 않습니다. 위에 적은 외부 서비스가 직접 처리하는 정보는 각 서비스의 개인정보처리방침을 따릅니다.</p>
<h2>이용자의 권리</h2><p>${CONTACT ? `문의 내용의 열람, 정정, 삭제를 원하시면 ${mail}로 요청해 주세요.` : '개인정보 관련 요청은 사이트 운영자에게 문의해 주세요.'}</p>
<h2>방침의 변경</h2><p>내용이 바뀌면 이 페이지를 갱신하고 시행일을 고쳐 적습니다.</p>${dateLine}` },
  { slug: 'terms', nav: '이용약관', title: '이용약관', desc: `${SITE_NAME} 이용 조건입니다.`,
    body: `<h2>1. 목적</h2><p>이 약관은 ${esc(SITE_NAME)} 사이트의 이용 조건을 정합니다.</p>
<h2>2. 저작권</h2><p>사이트의 글과 이미지의 권리는 운영자에게 있습니다. 허락 없이 복제, 배포, 상업적으로 이용할 수 없으며, 인용할 때는 출처와 원문 링크를 표시해 주세요.</p>
<h2>3. 정보의 성격</h2><p>글은 일반적인 정보 제공을 위한 것입니다. 정확성을 위해 노력하지만 가격, 일정, 제도 등은 바뀔 수 있으므로 중요한 결정 전에는 공식 안내를 직접 확인해 주세요. 글을 참고해 내린 결정의 결과에 대해 운영자는 법령이 허용하는 범위에서 책임을 지지 않습니다.</p>
<h2>4. 외부 링크</h2><p>외부 사이트로 연결되는 링크가 있습니다. 외부 사이트의 내용과 운영에 대해서는 해당 사이트가 책임집니다.</p>
<h2>5. 약관의 변경</h2><p>내용이 바뀌면 이 페이지를 갱신합니다.</p>${dateLine}` }
];
if (CONTACT) {
  TRUST.push({ slug: 'contact', nav: '문의', title: '문의', desc: `${SITE_NAME}에 문의하는 방법입니다.`,
    body: `<p>정정 요청, 제안, 제휴·광고 문의는 아래 이메일로 보내 주세요. 확인 후 순차적으로 답변드립니다.</p><p>${mail}</p><p>주민등록번호, 비밀번호 같은 민감한 정보는 보내지 마세요. 문의 정보 처리는 <a href="/privacy/">개인정보처리방침</a>을 따릅니다.</p>` });
}
const TRUST_CSS = `.gnb-search{display:grid;place-items:center;width:44px;height:44px;color:var(--ink)}.gnb-search svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}.cat-intro{color:var(--ink-sub);line-height:1.7;margin-bottom:20px}.card-tag a{color:inherit;text-decoration:none}.related{margin-top:56px;padding-top:28px;border-top:1px solid var(--line)}.related h2{font-family:var(--serif);font-size:1.2rem;font-weight:500;margin-bottom:14px}.related ul{list-style:none}.related li+li{margin-top:8px}.related a{color:var(--ink-sub);text-decoration:none}.related a:hover{color:var(--accent)}.cat-list{list-style:none;padding:0}.cat-list li{padding:12px 0;border-bottom:1px solid var(--line)}.cat-list time{color:var(--ink-muted);font-size:.85rem;margin-left:10px}.trust-links{max-width:1180px;margin:0 auto;padding:0 32px 48px;display:flex;flex-wrap:wrap;gap:6px 18px;font-size:.82rem}.trust-links a{color:var(--ink-muted);text-decoration:none}.trust-links a:hover{color:var(--ink)}@media(max-width:600px){.trust-links{padding-left:20px;padding-right:20px}}`;
const trustNav = () => `<nav class="trust-links" aria-label="사이트 정보">${TRUST.map(t => `<a href="/${t.slug}/">${t.nav}</a>`).join('')}</nav>`;
// 글 끝 쿠팡 골드박스 카드(사장님 파트너스 링크, 2026-12-04). 파트너스 고지 문구를 카드 안에 함께 둡니다.
const COUPANG_POST_CARD = `<style>.cp-post{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid #f0c9c9;background:linear-gradient(135deg,#fff6f4,#fff);border-radius:14px;padding:12px 14px;margin:28px 0 8px;text-decoration:none!important;color:var(--ink)!important}.cp-post:hover{box-shadow:0 6px 16px rgba(208,2,27,.10)}.cp-post .cp-l{display:flex;flex-direction:column;gap:3px}.cp-post strong{font-size:1rem}.cp-post strong span{color:#d0021b}.cp-post small{font-size:.7rem;line-height:1.35;color:var(--ink-muted)}.cp-post .cp-arrow{flex:none;width:32px;height:32px;border-radius:50%;background:#d0021b;color:#fff;display:grid;place-items:center;font-weight:800}</style><a class="cp-post" href="https://link.coupang.com/a/jc71W0KuWW" rel="sponsored nofollow noopener" target="_blank"><span class="cp-l"><strong><span>쿠팡</span> 오늘의 골드박스 특가 보러 가기</strong><small>이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</small></span><span class="cp-arrow" aria-hidden="true">→</span></a>`;
function trustPage(t) {
  const url = `${SITE_URL}/${t.slug}/`;
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <link rel="icon" href="/favicon.ico" sizes="48x48" />
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/site.webmanifest" />
  <meta name="theme-color" content="#FAF9F6" />
  ${REDIRECT_JS}
  ${ADSENSE_HEAD}
  <script src="/sites-menu.js" defer></script>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(t.title)} | ${SITE_NAME}</title>
  <meta name="description" content="${esc(t.desc)}" />
  <link rel="canonical" href="${url}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${SITE_NAME}" />
  <meta property="og:title" content="${esc(t.title)}" />
  <meta property="og:description" content="${esc(t.desc)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:locale" content="ko_KR" />
  <meta property="og:image" content="${DEFAULT_OG}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(t.title)}" />
  <meta name="twitter:description" content="${esc(t.desc)}" />
  <meta name="color-scheme" content="only light" />
  ${fontLinks}
  ${style}
  <style>a.back-btn { text-decoration: none; } #content-area h2:first-child { margin-top: 0; } ${TRUST_CSS}</style>
</head>
<body>
  <header class="gnb">
    <div class="gnb-top">
      <a class="logo" href="/">${SITE_NAME}</a>
      <a class="gnb-search" href="/search/" aria-label="글 검색"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></a>
    </div>
  </header>
  <div class="container">
    <a class="back-btn" href="/">&larr; 홈으로</a>
    <article class="detail-container">
      <h1 class="detail-title">${esc(t.title)}</h1>
      <div id="content-area">${t.body}</div>
    </article>
  </div>
  <footer class="site-footer"><span class="f-logo">${SITE_NAME}</span><span>${esc(FOOTER_TAGLINE)}</span></footer>
  ${trustNav()}
</body>
</html>`;
}


// frontmatter 날짜는 한국시간으로 적혀 있으므로, 시간대 표기가 없으면 +09:00 으로 해석합니다.
function kstIso(v) {
  const t = String(v || '').trim();
  if (!t) return '';
  if (/(Z|[+-]\d\d:?\d\d)$/.test(t)) { const d = new Date(t); return isNaN(d) ? '' : d.toISOString(); }
  const m = t.match(/^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d)(:\d\d)?)?$/);
  if (!m) { const d = new Date(t); return isNaN(d) ? '' : d.toISOString(); }
  return `${m[1]}T${m[2] || '00:00'}${m[3] || ':00'}+09:00`;
}
const OPERATOR = CONFIG.operatorName || '';
const SAME_AS = Array.isArray(CONFIG.sameAs) ? CONFIG.sameAs.filter(Boolean) : [];
const ORG_ID = SITE_URL + '/#organization';

// 글 끝 「참고한 자료」의 외부 링크(주소·제목) — 검증 정보 카드 출처 수와 구조화 데이터 citation 에 씀 (2026-12-10)
function refLinks(p) {
  const i = p.html.search(/<h2[^>]*>\s*(참고한 자료|참고 자료|출처|참고)/);
  if (i < 0) return [];
  const seen = new Set(), out = [];
  for (const m of p.html.slice(i).matchAll(/<a href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const u = m[1].replace(/&amp;/g, '&');
    if (u.startsWith(SITE_URL) || seen.has(u)) continue;
    seen.add(u); out.push({ url: u, name: m[2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim() });
  }
  return out;
}
// 글 성격 라벨(2026-12-11 진단 반영): basis 를 보고 공식자료만 / 공식자료+보도 / 보도 위주를 구분해 '공식자료 정리' 라벨 남용을 막음
const OFFICIAL_RX = /소비자원|식품의약품안전처|식약처|공정거래위원회|국가기술표준원|한국전력|아리수|상수도|정책브리핑|보도자료|보도참고자료|고객지원|학회|University|Extension|Vaisala|농촌진흥청|질병관리청|해양수산부|지식재산처|관세청|생활법령|뉴스룸|소방청|소방안전본부|소방서|보건환경연구원|농업기술원|농촌경제연구원|서울특별시|서울시|부산광역시|공식/;
const MEDIA_RX = /일보|신문|뉴스(?!룸)|경제(?!교육)|방송|위키트리|코메디닷컴|블로터|지디넷|타임스|매일|YTN|SBS|GQ|미디어|포스트|프라임|육아크루|직썰|케이벤치|이투데이|노컷|이데일리|모닝|코스인|머니투데이|칼럼|뷰어스|뉴시스|연합/;
function sourceKind(p) {
  const b = String(p.basis || '').replace(/KDI 경제교육·정보센터/g, '').replace(/하이서울뉴스|내 손안에 서울/g, '서울시');
  const off = OFFICIAL_RX.test(b), med = MEDIA_RX.test(b);
  if (off && !med) return 'official';
  if (off && med) return 'mixed';
  return med ? 'media' : 'official';
}
const SOURCE_KIND_LABEL = {
  official: '공식자료 정리 — 공공기관·제조사·연구 자료를 직접 확인해 정리한 글',
  mixed: '공식자료·보도 종합 — 공공기관 발표와 이를 전한 언론 보도를 대조해 정리한 글',
  media: '보도 종합 — 여러 언론 보도를 대조해 정리한 글 (공식 원문을 찾지 못한 내용은 보도 기준)'
};
// 검증 정보 카드(2026-12-10): 모든 글 머리에 기준일·출처 수·직접 시험 여부·사실/의견 구분·제휴·정정 안내를 같은 형식으로
function trustCard(p) {
  const dm = p.text.match(/정보 기준일[:：]\s*(\d{4})(?:-|년\s*)(\d{1,2})(?:-|월\s*)(\d{1,2})/);
  const dataDate = dm ? `${dm[1]}.${dm[2].padStart(2, '0')}.${dm[3].padStart(2, '0')}` : formatDate(p.updated || p.date);
  const nSrc = refLinks(p).length;
  const pick = p.type === '추천';
  const rows = [
    ['글 성격', pick ? '추천·비교 — 공개된 시험 수치를 비교해 고른 글' : SOURCE_KIND_LABEL[sourceKind(p)]],
    ['정보 기준일', `${dataDate}${p.updated && formatDate(p.updated) !== formatDate(p.date) ? ` (마지막 수정 ${formatDate(p.updated)})` : ''}`],
    ['근거', `${p.basis ? esc(p.basis) + ' · ' : ''}${nSrc ? `원문 출처 ${nSrc}곳, 글 끝 「참고한 자료」에 링크` : '출처는 글 끝에 표시'}`],
    ['직접 시험', pick ? '하지 않음 — 공개된 시험 수치를 비교했습니다. 점수는 공개한 계산식으로 환산한 값입니다.' : '하지 않음 — 공개된 자료를 확인해 정리했습니다.'],
    ['사실과 의견', "수치·인용은 출처가 있는 사실이고, '이 글의 판단 기준'·'계산 예시'로 표시한 부분은 편집 의견입니다."],
    ['광고·제휴', p.affiliate ? '제휴 링크 있음 — 구매 시 수수료를 받지만 선정·순위에 영향을 주지 않습니다. 제품 협찬 없음.' : '제휴 링크·협찬 없음'],
    ['오류 정정', '틀린 내용을 발견하면 <a href="/contact/">알려 주세요</a>. 확인 후 고치고 수정일을 바꿉니다 · <a href="/editorial/">편집 원칙</a>']
  ];
  return `<details class="trust-card"><summary><span class="tc-k">검증 정보</span><span class="tc-s">기준일 ${dataDate}${nSrc ? ` · 출처 ${nSrc}곳` : ''} · 직접 시험 아님 · ${p.affiliate ? '제휴 링크 있음' : '광고·협찬 없음'}</span></summary><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></details>`;
}

function postPage(p) {
  const url = `${SITE_URL}/p/${p.slug}/`;
  const img = absUrl(p.thumb);
  let iso = '', isoMod = '';
  iso = kstIso(p.date); isoMod = kstIso(p.updated);
  const post = {
    '@type': 'BlogPosting',
    '@id': url + '#post',
    headline: p.title, description: p.desc, inLanguage: 'ko', mainEntityOfPage: url,
    author: OPERATOR ? { '@type': 'Person', name: OPERATOR, url: SITE_URL + '/about/', worksFor: { '@id': ORG_ID } } : { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    isPartOf: { '@id': SITE_URL + '/#website' },
    articleSection: p.category
  };
  { const refs = refLinks(p); if (refs.length) post.citation = refs.map(r => Object.assign({ '@type': 'CreativeWork', url: r.url }, r.name ? { name: r.name } : {})); }
  if (iso) { post.datePublished = iso; post.dateModified = isoMod || iso; }
  if (img) post.image = [img].concat(p.images.slice().sort((a, b) => (b.w || 0) - (a.w || 0)).map(i => i.src).filter(s => s && s !== img && /^https?:/.test(s))).slice(0, 4);
  // 이미지별 정보: 제작 주체와 AI 생성 여부를 명시 (저작권 오해 방지)
  const imageNodes = p.images.map(i => {
    const o = { '@type': 'ImageObject', contentUrl: i.src, url: i.src };
    if (i.alt) o.caption = i.alt;
    if (i.w && i.h) { o.width = i.w; o.height = i.h; }
    // 출처가 캡션에 적힌 사진(판매처·공식 사이트 등)은 그 출처만 밝히고, 사이트 저작권을 주장하지 않습니다.
    // AI 생성 이미지만 사이트가 만든 것으로 표기합니다. 출처를 알 수 없는 사진은 권리 정보를 비워 둡니다.
    if (i.ai) { o.creditText = SITE_NAME + ' (AI 생성 이미지)'; o.creator = { '@id': ORG_ID }; }
    else if (i.credit) { o.creditText = i.credit; o.creator = { '@type': 'Organization', name: i.credit }; } // creditText만 있고 creator가 없으면 서치콘솔 '이미지 메타데이터' 경고(2026-12-05)
    return o;
  });
  const crumbs = { '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL + '/' }
  ].concat(hasCatPage(p.category) ? [{ '@type': 'ListItem', position: 2, name: p.category, item: `${SITE_URL}/c/${catSlug(p.category)}/` }] : [])
   .concat([{ '@type': 'ListItem', position: hasCatPage(p.category) ? 3 : 2, name: p.title, item: url }]) };
  const faqNode = p.faq.length ? [{ '@type': 'FAQPage', mainEntity: p.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : [];
  const ld = { '@context': 'https://schema.org', '@graph': [post, crumbs].concat(imageNodes, faqNode, p.picksLd ? [p.picksLd] : []) };
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <link rel="icon" href="/favicon.ico" sizes="48x48" />
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/site.webmanifest" />
  <meta name="theme-color" content="#FAF9F6" />
  ${REDIRECT_JS}
  ${ADSENSE_HEAD}
  <script src="/sites-menu.js" defer></script>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(p.title)} | ${SITE_NAME}</title>
  <meta name="description" content="${esc(p.desc)}" />
  <link rel="canonical" href="${url}" />
  <meta name="robots" content="${p.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1'}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="${SITE_NAME}" />
  <meta property="og:title" content="${esc(p.title)}" />
  <meta property="og:description" content="${esc(p.desc)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:locale" content="ko_KR" />
  ${iso ? `<meta property="article:published_time" content="${esc(iso)}" />` : ''}
  ${isoMod ? `<meta property="article:modified_time" content="${esc(isoMod)}" />` : ''}
  <meta property="og:image" content="${esc(img || DEFAULT_OG)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(p.title)}" />
  <meta name="twitter:description" content="${esc(p.desc)}" />
  <link rel="alternate" type="application/rss+xml" title="${esc(SITE_NAME)}" href="${SITE_URL}/feed.xml" />
  <meta name="color-scheme" content="only light" />
  ${fontLinks}
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
  ${style}
  <style>a.back-btn { text-decoration: none; }
  .cta-wrap { text-align: center; margin: 44px 0 !important; }
  .post-hero { margin: 8px auto 32px; max-width: min(340px, 78%); } .post-hero img { display: block; width: 100%; height: auto; border-radius: 14px; box-shadow: 0 8px 24px rgba(0,0,0,.10); }
  article .cta-btn { display: inline-block; padding: 16px 40px; background: var(--accent) !important; color: #fff !important; font-weight: 700; font-size: 1.05rem; line-height: 1.3; border-radius: 999px; text-decoration: none !important; border-bottom: 0 !important; background-image: none !important; box-shadow: 0 6px 18px rgba(0,0,0,.14); transition: transform .2s, box-shadow .2s; }
  article .cta-btn:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(0,0,0,.22); color: #fff !important; }
  @media (prefers-color-scheme: dark) { article .cta-btn, article .cta-btn:hover { color: #0e0e0f !important; } }
  mark.hl { background: linear-gradient(transparent 58%, rgba(255,224,102,.75) 58%); color: inherit; padding: 0 1px; }
  @media (prefers-color-scheme: dark) { mark.hl { background: linear-gradient(transparent 58%, rgba(181,139,85,.45) 58%); } }
  .cta-wrap { margin: 44px 0 !important; text-align: left !important; }
  article a.cta-box { display: flex; align-items: center; gap: 20px; padding: 22px 24px; border-radius: 4px; background: var(--surface) !important; border: 1px solid var(--navy) !important; border-bottom: 1px solid var(--navy) !important; text-decoration: none !important; color: var(--ink) !important; background-image: none !important; transition: background .25s var(--ease); }
  article a.cta-box:hover { background: var(--surface-soft) !important; }
  .cta-txt { flex: 1; line-height: 1.45; } .cta-txt em { display: block; font-style: normal; font-size: .68rem; font-weight: 700; letter-spacing: .18em; color: var(--accent-strong); margin-bottom: 4px; }
  .cta-txt strong { display: block; font-family: var(--serif); font-weight: 500; font-size: 1.15rem; letter-spacing: -.02em; } .cta-txt small { display: block; margin-top: 4px; color: var(--ink-muted); font-size: .8rem; }
  article a.cta-box .cta-btn { flex: none; padding: 13px 22px; border-radius: 2px; background: var(--navy) !important; color: #fff !important; font-size: .9rem; font-weight: 650; letter-spacing: .02em; box-shadow: none; }
  @media (max-width: 520px) { article a.cta-box { flex-wrap: wrap; padding: 20px; } article a.cta-box .cta-btn { width: 100%; text-align: center; } }
  @media (prefers-color-scheme: dark) { article a.cta-box { border-color: var(--line) !important; } article a.cta-box .cta-btn { background: var(--accent) !important; color: #0e0e0f !important; } }
  .sticky-cta { position: fixed; left: 16px; right: 16px; bottom: 14px; z-index: 50; display: flex; justify-content: space-between; align-items: center; padding: 15px 20px; border-radius: 4px; background: var(--navy); color: #fff !important; font-weight: 650; font-size: .95rem; letter-spacing: .01em; text-decoration: none; box-shadow: 0 10px 30px rgba(16,29,48,.28); }
  .sticky-cta { opacity: 0; transform: translateY(24px); pointer-events: none; transition: opacity .25s, transform .25s; }
  .sticky-cta.on { opacity: 1; transform: none; pointer-events: auto; }
  .sticky-cta small { font-weight: 400; font-size: .72rem; opacity: .7; }
  @media (min-width: 900px) { .sticky-cta { display: none; } }
  .pk-cards { display: grid; gap: 0; margin: 22px 0 30px; border-top: 1px solid var(--navy); }
  .pk-card { padding: 24px 2px; border-bottom: 1px solid var(--line); }
  .pk-head { display: flex; align-items: center; gap: 16px; }
  .pk-head img { width: 76px; height: 76px; object-fit: cover; border-radius: 2px; margin: 0 !important; }
  .pk-rank { flex: none; width: 40px; font-family: var(--serif); font-size: 1.7rem; line-height: 1; color: var(--accent-strong); }
  .pk-first .pk-rank { color: var(--navy); }
  .pk-name { flex: 1; line-height: 1.4; } .pk-name strong { display: block; font-family: var(--serif); font-weight: 500; font-size: 1.15rem; letter-spacing: -.02em; } .pk-name span { color: var(--ink-sub); font-size: .88rem; } .pk-name small { display: block; margin-top: 3px; color: var(--accent-strong); font-size: .78rem; }
  .pk-score { text-align: right; line-height: 1.05; } .pk-score b { display: block; font-family: var(--serif); font-weight: 500; font-size: 1.9rem; color: var(--ink); } .pk-score small { font-size: .68rem; letter-spacing: .12em; color: var(--ink-muted); }
  .pk-bars { margin: 18px 0 10px; display: grid; gap: 7px; }
  .pk-bar { display: grid; grid-template-columns: 70px 1fr 30px; align-items: center; gap: 10px; font-size: .8rem; color: var(--ink-sub); }
  .pk-bar i { height: 3px; background: var(--line); overflow: hidden; } .pk-bar b { display: block; height: 100%; background: var(--accent); }
  .pk-first .pk-bar b { background: var(--navy); }
  .pk-bar em { font-style: normal; font-weight: 600; text-align: right; color: var(--ink); font-variant-numeric: tabular-nums; }
  .pk-fit { margin-top: 10px; font-size: .84rem; line-height: 1.55; color: var(--ink-sub); } .pk-fit p { margin: 2px 0; } .pk-fit b { color: var(--ink); font-weight: 600; margin-right: 4px; }
  .pk-facts { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: .8rem; color: var(--ink-muted); } .pk-facts b { color: var(--ink); font-weight: 600; }
  article a.pk-cta { display: inline-block; margin-top: 14px; padding: 10px 18px; border-radius: 2px; border: 1px solid var(--navy) !important; color: var(--navy) !important; font-size: .86rem; font-weight: 650; text-decoration: none !important; background-image: none !important; transition: all .2s var(--ease); }
  article a.pk-cta:hover { background: var(--navy) !important; color: #fff !important; }
  @media (prefers-color-scheme: dark) { .pk-first .pk-rank, .pk-first .pk-bar b { color: var(--accent); background: var(--accent); } .pk-first .pk-rank { background: none; } article a.pk-cta { border-color: var(--accent) !important; color: var(--accent) !important; } }
  .pk-sub { margin-bottom: 6px !important; }
  .updated-at { margin-left: 10px; color: var(--ink-sub); }
  .trust-box { font-size: .9rem; background: transparent; border-left: 2px solid var(--navy); padding: 4px 0 4px 18px; margin: -12px 0 36px; line-height: 1.65; color: var(--ink-sub); } .trust-box strong { color: var(--ink); font-family: var(--serif); font-weight: 500; }
  .trust-box summary { cursor: pointer; padding: 6px 0; } .trust-box summary::marker { color: var(--ink-muted); }
  .trust-box ul { margin: 6px 0 0; padding-left: 1.2em; } .trust-box li { margin: 2px 0; }
  .trust-card { margin: -8px 0 32px; border: 1px solid #e3dccf; border-left: 3px solid var(--navy); border-radius: 4px; background: #fbf9f5; font-size: .88rem; line-height: 1.6; color: var(--ink-sub); }
  .trust-card summary { cursor: pointer; list-style: none; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; padding: 12px 40px 12px 16px; position: relative; }
  .trust-card summary::-webkit-details-marker { display: none; }
  .trust-card summary::after { content: '+'; position: absolute; right: 16px; top: 10px; font-size: 1.1rem; color: var(--ink-muted); }
  .trust-card[open] summary::after { content: '−'; }
  .trust-card .tc-k { font-weight: 800; color: var(--ink); font-size: .86rem; }
  .trust-card .tc-s { font-size: .84rem; }
  .trust-card dl { margin: 0; padding: 4px 16px 14px; display: grid; grid-template-columns: 92px 1fr; gap: 0 12px; border-top: 1px solid #ebe5da; }
  .trust-card dt { font-weight: 700; color: var(--ink); font-size: .82rem; padding-top: 9px; }
  .trust-card dd { margin: 0; padding-top: 8px; }
  @media (max-width: 600px) { .trust-card dl { grid-template-columns: 1fr; } .trust-card dd { padding-top: 2px; padding-bottom: 4px; } }
  .picks td, .picks th { text-align: center; vertical-align: middle; } .picks td:nth-child(2) { text-align: left; }
  .picks .pick-top .pick-total { font-weight: 800; color: var(--accent); } .picks small { color: var(--ink-sub); font-weight: 400; } .picks thead small { color: inherit; }
  .picks-formula { font-size: .88rem; color: var(--ink-sub); line-height: 1.6; }
  .crumbs { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: .85rem; color: var(--ink-muted); margin-bottom: 8px; } .crumbs a { color: var(--ink-sub); text-decoration: none; padding: 6px 0; } .crumbs a:hover { color: var(--accent); }
  .byline { font-size: .84rem; color: var(--ink-muted); margin: -10px 0 26px; line-height: 1.6; } .byline a { color: var(--ink-sub); }
  .rel-tag { display: inline-block; font-size: .7rem; font-weight: 700; color: var(--accent-strong); border: 1px solid currentColor; border-radius: 2px; padding: 0 5px; margin-right: 8px; vertical-align: 2px; }
  .affiliate-notice { font-size: .9rem; color: var(--ink-sub); background: var(--surface); border: 1px solid var(--line); border-left: 2px solid var(--accent); padding: 12px 16px; margin: 0 0 32px; line-height: 1.6; }${TRUST_CSS}</style>
</head>
<body>
  <header class="gnb">
    <div class="gnb-top">
      <a class="logo" href="/">${SITE_NAME}</a>
      <a class="gnb-search" href="/search/" aria-label="글 검색"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></a>
    </div>
  </header>
  <div class="container">
    <nav class="crumbs" aria-label="현재 위치"><a href="/">홈</a>${hasCatPage(p.category) ? `<span aria-hidden="true">›</span><a href="/c/${catSlug(p.category)}/">${esc(p.category)}</a>` : ''}</nav>
    <article class="detail-container">
      <div class="detail-meta"><span class="card-tag">${hasCatPage(p.category) ? `<a href="/c/${catSlug(p.category)}/">${esc(p.category)}</a>` : esc(p.category)}</span>${p.date ? `<time datetime="${esc(iso)}">${formatDate(p.date)}</time>` : ''}${p.updated && formatDate(p.updated) !== formatDate(p.date) ? `<span class="updated-at">마지막 수정 <time datetime="${esc(isoMod)}">${formatDate(p.updated)}</time></span>` : ''}</div>
      <h1 class="detail-title">${esc(p.title)}</h1>
      ${OPERATOR ? `<p class="byline">작성·책임 <a href="/about/">${esc(OPERATOR)}</a> (운영자) · AI 도구로 초안을 만들고 공개 자료와 대조해 발행 · <a href="/editorial/">편집 원칙</a></p>` : ''}
      ${/-thumb-p\.webp$/.test(p.thumb || '') ? `<figure class="post-hero"><img src="${esc(p.thumb)}" alt="${esc(p.title)} 대표 이미지" width="1080" height="1350" fetchpriority="high" decoding="async" /></figure>` : ''}
      ${p.affiliate ? `<p class="affiliate-notice">${esc(p.notice)}${/영향/.test(p.notice) ? '' : ' 제휴 수익은 글의 내용과 추천 순위에 영향을 주지 않습니다.'}${/link\.coupang\.com|coupa\.ng/.test(p.html) ? ' 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.' : ''}</p>` : ''}
      ${trustCard(p)}
      <div id="content-area">${p.html}</div>
      ${p.type === '추천' && p.affiliate ? COUPANG_POST_CARD : ''}
      ${SHARE_HTML}
      ${relatedHtml(p)}
      ${crossHtml(p)}
    </article>
    ${(() => { const m = p.affiliate && p.html.match(/<a href="([^"]*)" rel="sponsored nofollow noopener" target="_blank" class="cta-box">/); return m ? `<a class="sticky-cta" href="${m[1]}" rel="sponsored nofollow noopener" target="_blank">추천 제품 보러 가기 <small>제휴 링크 &rarr;</small></a><script>(function(){var b=document.querySelector('.sticky-cta');if(!b)return;function f(){var h=document.documentElement,m=h.scrollHeight-h.clientHeight;b.classList.toggle('on',m>0&&h.scrollTop/m>=.3)}addEventListener('scroll',f,{passive:true});f()})();</script>` : ''; })()}
  </div>
  <footer class="site-footer"><span class="f-logo">${SITE_NAME}</span><span>${esc(FOOTER_TAGLINE)}</span></footer>
  ${trustNav()}
  <div id="progress"></div>
  <script>addEventListener('scroll',function(){var h=document.documentElement.scrollHeight-innerHeight;document.getElementById('progress').style.width=(h>0?scrollY/h*100:0)+'%'},{passive:true});</script>
</body>
</html>`;
}
// 허브 공통 모듈(2026-12-11): 홈 4개 분야·새 글·신뢰 데이터, /trust/, 통합 검색 — 4개 사이트 공통 hub.js
const HUB = require('./hub.js')({ OUT, SITE_URL, posts, esc, formatDate, getField });
const PF = fs.existsSync('platform.js') ? require('./platform.js')({ OUT, SITE_URL, SITE_NAME, esc, trustPage, posts }) : null;
TRUST.push({ slug: 'trust', nav: '신뢰 데이터', title: '신뢰 데이터 센터 — 글별 근거·출처·기준일·제휴 현황', desc: `${SITE_NAME}에 공개한 글의 근거 종류, 원문 출처 수, 정보 기준일, 제휴 여부를 글 파일에서 자동으로 모은 표입니다.`,
  body: HUB.trustBody(TRUST.filter(t => ['editorial', 'disclosure'].includes(t.slug)).map(t => [`/${t.slug}/`, t.title])) });
for (const p of posts) {
  const dir = path.join(OUT, 'p', p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), postPage(p));
}
for (const t of TRUST) {
  const dir = path.join(OUT, t.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), trustPage(t));
}

const CAT_INTRO = CONFIG.categoryIntros || {};
const catLast = c => posts.filter(p => p.category === c).map(p => p.updated || p.date).sort().pop() || '';
const CAT_PAGES = [...catCount.keys()].filter(hasCatPage).map(c => ({
  slug: 'c/' + catSlug(c), title: CAT_INTRO[c] ? `${c} 정보 모음` : c, last: catLast(c),
  desc: CAT_INTRO[c] ? `${CAT_INTRO[c]} 글 ${catCount.get(c)}편.` : `${SITE_NAME}의 '${c}' 카테고리 글 모음입니다.`,
  body: (CAT_INTRO[c] ? `<p class="cat-intro">${esc(CAT_INTRO[c])} 글 ${catCount.get(c)}편 · 최근 수정 ${formatDate(catLast(c))}</p>` : '') + `<ul class="cat-list">${posts.filter(p => p.category === c).map(p => `<li><a href="/p/${p.slug}/">${esc(p.title)}</a>${p.date ? `<time>${formatDate(p.date)}</time>` : ''}</li>`).join('')}</ul>`
}));
for (const t of CAT_PAGES) {
  const dir = path.join(OUT, t.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), trustPage(t));
}

// ---------- 오늘의 핫딜(/hotdeals/): 애드픽 공개 핫딜 피드 ----------
// 상품 목록은 /api/hotdeals(Pages Function, 1시간 캐시)에서 받아 브라우저에서 그립니다. 가격만 보여 주고 성능 평가는 하지 않습니다.
if (!AFF_PAUSE) {
  const css = `.fd-note{font-size:.8rem;line-height:1.4;color:var(--ink-muted);margin:0 0 8px!important}.hd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:8px!important}.hd-item{border:1px solid var(--line);border-radius:14px;padding:10px;text-decoration:none;color:var(--ink)!important;display:flex;flex-direction:column;gap:6px}.hd-item img{width:100%;aspect-ratio:1;object-fit:contain;background:#fff;border-radius:10px;margin:0!important;box-shadow:none!important}.hd-item .nm{font-size:.92rem;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.hd-item .pr{font-weight:800;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 4px}.hd-item .pr s{color:var(--ink-muted);font-weight:400;font-size:.82rem}.hd-item .off{color:#d0021b;font-weight:800;margin-right:4px}.hd-item .ml{font-size:.8rem;color:var(--ink-muted)}.hd-item .cpn{font-size:.72rem;line-height:1.35;color:var(--ink-muted);border-top:1px dashed var(--line);padding-top:5px}.hd-msg{color:var(--ink-sub)}.detail-container>*{margin-top:0!important}.detail-container>.detail-title{font-size:1.4rem;margin:0 0 8px!important;padding-bottom:0;border:0}.detail-container>.detail-title+*{margin-top:0}.back-btn{margin-bottom:4px!important;margin-top:-8px}.cp-card{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid #f0c9c9;background:linear-gradient(135deg,#fff6f4,#fff);border-radius:14px;padding:10px 12px;margin:0 0 10px;text-decoration:none;color:var(--ink)!important;transition:transform .15s,box-shadow .15s}.cp-card:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(208,2,27,.10)}.cp-l{display:flex;flex-direction:column;gap:2px}.cp-eye{color:#d0021b}.cp-title{font-size:.98rem}.cp-note{font-size:.74rem;line-height:1.35;color:var(--ink-muted)}.cp-arrow{flex:none;width:30px;height:30px;border-radius:50%;background:#d0021b;color:#fff;display:grid;place-items:center;font-weight:800}.tg-card{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#e8f4fd;border:1px solid #b9dcf5;border-radius:12px;padding:9px 12px;margin:0 0 10px;font-size:.86rem;text-decoration:none;color:#0b4f7c!important}.tg-card b{color:#0b4f7c}.hd-q{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:1rem;background:var(--bg,#fff);color:var(--ink);margin:0 0 6px!important}.hd-q:focus{outline:2px solid var(--accent);outline-offset:1px}.hd-tabs{display:flex;gap:6px;margin:0!important;padding-bottom:2px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}.hd-tabs::-webkit-scrollbar{display:none}.hd-tabs button{flex:none;border:1px solid var(--line);background:transparent;color:var(--ink);border-radius:999px;padding:6px 12px;font-size:.86rem;cursor:pointer}.hd-tabs button.on{background:var(--accent);border-color:var(--accent);color:#fff}.hd-tabs small{opacity:.75;margin-left:3px}`;
  const script = `(function(){var g=document.getElementById('hd-grid');var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};var ok=function(u){return /^https?:\\/\\//.test(u)};var won=function(n){return Number(n).toLocaleString('ko-KR')+'원'};
var CATS=[['food','식품'],['life','생활·주방'],['health','건강'],['digital','가전·디지털'],['leisure','스포츠·레저'],['travel','여행·티켓'],['etc','기타'],['fashion','명품·패션']];
var RX={travel:/입장권|호텔|리조트|eSIM|패스|투어|숙소|항공|체험|탑승권|라피트|아쿠아리움|전망대/,digital:/드라이어|청소기|스마트워치|이어폰|헤드폰|노트북|태블릿|모니터|충전기|키보드|마우스|TV|냉장고|세탁기|공기청정기|가습기|선풍기|전기/,leisure:/골프|러닝|등산|캠핑|자전거|요가|헬스|축구|야구|낚시|스파이크/,fashion:/지갑|스니커즈|자켓|재킷|니트|티셔츠|팔찌|목도리|머플러|가방|백팩|코트|패딩|셔츠|모자|벨트|귀걸이|목걸이|구두|로퍼|원피스|스커트|바지|팬츠/,health:/단백질|프로틴|비타민|마그네슘|콜라겐|영양제|유산균|홍삼|오메가|루테인|마스크|KF94|밀크씨슬|건강/,life:/이불|베개|물티슈|캡형|키친타월|화장지|휴지|주전자|생리대|라이너|세제|샴푸|린스|바디워시|치약|칫솔|냄비|프라이팬|수건|청소|섬유유연제|건전지|매트/,food:/요거트|곰탕|사골|멸치|프링글스|과자|김치|치즈|돈까스|돈카츠|붕어빵|햇반|버터|라면|우유|만두|고기|등심|햄|소시지|커피|음료|생수|쌀|김|떡|과일|귤|사과|국|밥/};
function cat(p){if(/트립닷컴|KKday|야놀자|여기어때|아고다/.test(p.mall)||RX.travel.test(p.name))return 'travel';if(p.mall==='필웨이'||RX.fashion.test(p.name))return 'fashion';if(RX.leisure.test(p.name))return 'leisure';if(RX.digital.test(p.name))return 'digital';if(RX.health.test(p.name))return 'health';if(RX.life.test(p.name))return 'life';if(RX.food.test(p.name)||p.mall==='CJ 더 마켓')return 'food';return 'etc'}
var tabs=document.getElementById('hd-tabs'),q=document.getElementById('hd-q'),all=[],cur='all',kw='';q.oninput=function(){kw=q.value.trim().toLowerCase();draw()};try{var q0=new URLSearchParams(location.search).get('q');if(q0){q.value=q0;kw=q0.trim().toLowerCase()}}catch(e){}
function draw(){var it=(cur==='all'?all:all.filter(function(p){return p.c===cur})).filter(function(p){return !kw||kw.split(/\s+/).every(function(w){return (p.name+' '+p.mall).toLowerCase().indexOf(w)>-1})});var cnt={};all.forEach(function(p){cnt[p.c]=(cnt[p.c]||0)+1});
tabs.innerHTML=[['all','전체']].concat(CATS).filter(function(c){return c[0]==='all'||cnt[c[0]]}).map(function(c){return '<button type="button" data-c="'+c[0]+'" class="'+(c[0]===cur?'on':'')+'">'+c[1]+'<small>'+(c[0]==='all'?all.length:cnt[c[0]])+'</small></button>'}).join('');
[].forEach.call(tabs.children,function(b){b.onclick=function(){cur=b.getAttribute('data-c');draw()}});
var none=!it.length&&kw;if(none)it=all;g.innerHTML=(none?'<p class="hd-msg" style="grid-column:1/-1">“'+esc(q.value)+'” 특가는 끝났거나 지금 목록에 없어요. 대신 진행 중인 핫딜을 보여 드릴게요.</p>':'')+it.map(function(p){var off=p.org>p.sale&&p.sale?Math.round((1-p.sale/p.org)*100):0;return '<a class="hd-item" href="'+esc(p.buyurl)+'" rel="sponsored nofollow noopener" target="_blank">'+(ok(p.photo)?'<img src="'+esc(p.photo)+'" alt="'+esc(p.name)+' 상품 사진" loading="lazy" referrerpolicy="no-referrer" onerror="this.hidden=true">':'')+'<span class="nm">'+esc(p.name)+'</span><span class="pr">'+(off>=5?'<span class="off">'+off+'%</span>':'')+(p.sale?won(p.sale):'')+(off>=5?'<s>'+won(p.org)+'</s>':'')+'</span><span class="ml">'+esc(p.mall)+'</span>'+(p.pin?'<span class="ml">'+esc(p.pin)+' 기준 가격</span>':'')+(/coupang\.com/.test(p.buyurl)?'<span class="cpn">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</span>':'')+'</a>'}).join('')}
Promise.all([fetch('/api/hotdeals').then(function(r){return r.ok?r.json():null}).catch(function(){return null}),fetch('/promo.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).catch(function(){return null})]).then(function(rs){var d=rs[0]||{},pm=(rs[1]&&rs[1].items||[]).filter(function(p){return !p.until||Date.parse(p.until)>Date.now()});var seen={};all=pm.concat(d.items||[]).filter(function(p){if(!ok(p.buyurl)||seen[p.name])return false;seen[p.name]=1;return true});if(!all.length){g.innerHTML='<p class="hd-msg">지금 핫딜 목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>';return}
var order=CATS.map(function(c){return c[0]});all.forEach(function(p){p.c=cat(p)});all.sort(function(a,b){return (b.pin?1:0)-(a.pin?1:0)||order.indexOf(a.c)-order.indexOf(b.c)});draw()}).catch(function(){g.innerHTML='<p class="hd-msg">지금 핫딜 목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>'})})();`;
  const coupang = `<a class="cp-card" href="https://link.coupang.com/a/jc7uS9d7n2" rel="sponsored nofollow noopener" target="_blank"><span class="cp-l"><strong class="cp-title"><span class="cp-eye">쿠팡</span> 오늘의 골드박스 특가</strong><span class="cp-note">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</span></span><span class="cp-arrow" aria-hidden="true">→</span></a>`;
  const body = coupang + `<p class="fd-note">모두 제휴 링크라 구매하면 운영자가 수수료를 받습니다. 가격은 저장된 값이라 판매처에서 확인하세요 · 1시간마다 갱신</p>
<input class="hd-q" id="hd-q" type="search" placeholder="상품·쇼핑몰 검색 (예: 귤, 단백질, 호텔)" aria-label="핫딜 검색" autocomplete="off">
<div class="hd-tabs" id="hd-tabs"></div>
<div class="hd-grid" id="hd-grid"><p class="hd-msg">핫딜을 불러오는 중이에요…</p></div>
<style>${css}</style><script>${script}</script>`;
  const hp = { slug: 'hotdeals', title: '오늘의 핫딜', desc: '제휴몰에서 지금 할인 중인 상품을 분야별로 모았습니다. 약 1시간마다 새 목록으로 바뀌며, 가격만 보여 주고 성능 평가는 하지 않습니다.', body };
  fs.mkdirSync(path.join(OUT, 'hotdeals'), { recursive: true });
  fs.writeFileSync(path.join(OUT, 'hotdeals', 'index.html'), noAds(trustPage(hp)).replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, follow" />')); // 애드센스 '가치 없는 콘텐츠' 대응(2026-12-05): 상품 목록 페이지는 검색 제외
  // 예전 주소(/finder/)로 들어오면 핫딜 페이지로 영구 이동
  fs.writeFileSync(path.join(OUT, '_redirects'), '/finder/ /hotdeals/ 301\n/finder /hotdeals/ 301\n');
}

// ---------- 메인 페이지(검색용 정보 추가) ----------
// 홈 화면 구조화 데이터: 이 사이트가 무엇인지(WebSite) + 누가 운영하는지(Organization) + 최신 글 목록
const homeLd = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', '@id': SITE_URL + '/#website', url: SITE_URL + '/', name: SITE_NAME, description: SITE_DESC, inLanguage: 'ko',
    publisher: { '@id': SITE_URL + '/#organization' } },
  Object.assign({ '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: SITE_URL + '/', logo: DEFAULT_OG, description: SITE_DESC }, CONFIG.alternateName ? { alternateName: CONFIG.alternateName } : {},
    SAME_AS.length ? { sameAs: SAME_AS } : {}, OPERATOR ? { founder: { '@type': 'Person', name: OPERATOR } } : {}),
  { '@type': 'ItemList', itemListElement: posts.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/p/${p.slug}/`, name: p.title })) }
] };
// 홈 자주 묻는 질문(site.config.json homeFaq): 화면에 보이는 FAQ + FAQPage 구조화 데이터
const HOME_FAQ = (CONFIG.homeFaq || []).filter(f => f && f.q && f.a);
if (HOME_FAQ.length) homeLd['@graph'].push({ '@type': 'FAQPage', mainEntity: HOME_FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
// 홈 글 목록을 HTML에 미리 그려 둡니다. (자바스크립트를 실행하지 않는 크롤러·심사자도 글 목록을 볼 수 있게)
// index.html 의 renderGrid 와 같은 모양이며, 스크립트가 돌면 같은 내용으로 다시 그려집니다.
const HOME_COLORS = ['#2f6b5e', '#b5562f', '#3b5ea8', '#a8456f', '#7a5a1e', '#5b4a9e'];
const homeCats = [...new Set(posts.map(p => p.category))];
const homeColor = {};
homeCats.slice().sort((a, b) => catCount.get(b) - catCount.get(a)).forEach((c, i) => { homeColor[c] = HOME_COLORS[i % HOME_COLORS.length]; });
const homeThumb = s => (!s || /^https?:\/\//.test(s)) ? s : './' + s.replace(/^\.?\//, '');
let staticImgN = 0;
const staticGrid = (homeCats.length > 1
  ? '<div class="filters">' + ['전체', ...homeCats].map(c => (c !== '전체' && hasCatPage(c)) ? `<a class="chip" href="/c/${catSlug(c)}/" style="--c:${homeColor[c]};text-decoration:none;display:inline-block" onclick="setFilter('${esc(c).replace(/'/g, "\\'")}');return false">${esc(c)}</a>` : `<button class="chip ${c === '전체' ? 'active' : ''}"${c === '전체' ? '' : ` style="--c:${homeColor[c]}"`} onclick="setFilter('${esc(c).replace(/'/g, "\\'")}')">${esc(c)}</button>`).join('') + '</div>'
  : '') +
  (() => {
    const card = p => {
      const t = homeThumb(getField(p.text, 'thumbnail') || getField(p.text, 'image') || getField(p.text, 'cover'));
      const d = getField(p.text, 'description');
      return `<a class="post-card" href="/p/${p.slug}/" style="--c:${homeColor[p.category]}"><div class="card-thumb">${t ? `<img src="${esc(t)}" alt="${esc(p.title)} 대표 이미지" ${(staticImgN++) < 2 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />` : `<span class="card-initial">${esc(p.title.charAt(0))}</span>`}</div><div class="card-body"><span class="card-tag">${p.type === '추천' ? '<span class="pick-badge">TOP PICK</span>' : ''}${esc(p.category)}</span><h2 class="card-title">${esc(p.title)}</h2>${d ? `<p class="card-desc">${esc(d)}</p>` : ''}<div class="card-footer"><span>${p.date ? formatDate(p.date) : ''}</span></div></div></a>`;
    };
    const buy = posts.filter(p => p.affiliate).sort((a, b) => (b.type === '추천') - (a.type === '추천')), info = posts.filter(p => !p.affiliate);
    const secs = [
      { id: 'buy', no: '01', en: 'Buying Guide', name: '추천·구매 가이드', note: '제휴 링크가 포함된 글입니다. 구매 시 수수료를 받지만, <b>제휴 수익은 선정과 순위에 영향을 주지 않습니다.</b>', list: buy },
        { id: 'info', no: '02', en: 'Life Info', name: '생활 정보', note: '공공기관 발표와 언론 보도를 확인해 정리한 글입니다. 글마다 머리의 「검증 정보」에 근거 종류를 표시합니다. 제휴 링크가 없습니다.', list: info }
    ].filter(x => x.list.length);
    return (secs.length > 1 ? '<nav class="sec-nav">' + secs.map(x => `<a href="#sec-${x.id}"><span class="sn-no">${x.no}</span><strong>${x.name}</strong><span class="sn-cnt">${x.list.length}편</span></a>`).join('') + '</nav>' : '') +
      secs.map((x, n) => `<section class="home-sec" id="sec-${x.id}"><div class="sec-head"><span class="sec-eyebrow">${x.no} — ${x.en}</span><h2>${x.name}</h2><span class="sec-count">${x.list.length}편</span><p>${x.note}</p></div><div class="post-grid ${n === 0 && x.id !== 'buy' && x.list.length > 2 ? 'has-feature' : ''}">${x.list.map(card).join('')}</div></section>`).join('');
  })();
const homeHead = `  ${REDIRECT_JS}
  ${ADSENSE_HEAD ? `<meta name="google-adsense-account" content="${ADSENSE_CLIENT}">` : ''}
  <meta name="description" content="${esc(SITE_DESC)}" />
  <link rel="canonical" href="${SITE_URL}/" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${SITE_NAME}" />
  <meta property="og:title" content="${SITE_NAME} - ${HOME_OG_SUFFIX}" />
  <meta property="og:description" content="${esc(SITE_DESC)}" />
  <meta property="og:url" content="${SITE_URL}/" />
  <link rel="alternate" type="application/rss+xml" title="${esc(SITE_NAME)}" href="${SITE_URL}/feed.xml" />
  <script type="application/ld+json">${JSON.stringify(homeLd).replace(/</g, '\\u003c')}</script>
  <style>${TRUST_CSS}</style>
</head>`;
let home = indexSrc.replace(/\s*<meta name="description"[^>]*>/, '').replace(/\s*<meta property="og:(type|site_name|title|description|url)"[^>]*>/g, '').replace('</head>', homeHead);
if (!home.includes('<div class="state-msg">글 목록을 조회 중입니다...</div>')) console.warn('경고: index.html 에서 글 목록 자리를 찾지 못했습니다.');
home = home.replace('<div class="state-msg">글 목록을 조회 중입니다...</div>', posts.length ? staticGrid : '<div class="state-msg">글 목록을 조회 중입니다...</div>');
// 리디자인 B (2026-12-05): 쇼핑 홈 맨 위에 검색창 + 지금 핫딜 (할인 큰 순 5개 + 쿠팡 골드박스)
const HOME_DEALS = `<section class="rd-deals" id="rd-deals"><form class="rd-search" action="/search/" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input name="q" type="search" placeholder="어떤 제품·정보를 찾으시나요?" aria-label="글·제품 검색"></form>
</section>
<script>(function(){var g=document.getElementById('rd-grid');function e(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}function n(v){return Number(String(v||'').replace(/[^0-9.]/g,''))||0}function w(v){return Math.round(v).toLocaleString('ko-KR')+'원'}
var cp='<a class="rd-d rd-cp" href="https://link.coupang.com/a/jc7uS9d7n2" rel="sponsored nofollow noopener" target="_blank"><span class="im">쿠팡<br>골드박스</span><span class="m">쿠팡</span><span class="n">오늘의 골드박스 특가 모음</span><span class="p">보러가기</span><s style="text-decoration:none">매일 새로 열려요</s></a>';
function go(){Promise.all([fetch('/api/hotdeals').then(function(r){var f=Number(r.headers.get('x-fetched'))||0,el=document.getElementById('rd-tm'),v=document.getElementById('rd-tmv');if(f&&el&&v){var tick=function(){var m=f+36e5-Date.now();if(m<=0){v.textContent='곧 갱신';return}var t=Math.ceil(m/1e3);v.textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};tick();el.hidden=false;setInterval(tick,1e3)}return r.ok?r.json():{}}).catch(function(){return{}}),fetch('/promo.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():{}}).catch(function(){return{}})]).then(function(rs){if(!g)return;var now=new Date().toISOString(),seen={},all=((rs[1].items||[]).filter(function(p){return !p.until||p.until>now})).concat(rs[0].items||[]);
var it=all.filter(function(p){if(seen[p.name])return false;seen[p.name]=1;var s=n(p.sale),o=n(p.org);p._off=o>s&&s>0?Math.floor((1-s/o)*100):0;return p._off>=10&&/^https:\\/\\//.test(p.photo||'')&&/^https?:\\/\\//.test(p.buyurl||'')}).sort(function(a,b){return b._off-a._off}).slice(0,5);
if(!it.length){g.innerHTML=cp;return}
g.innerHTML=cp+it.map(function(p){return '<a class="rd-d" href="'+e(p.buyurl)+'" rel="sponsored nofollow noopener" target="_blank"><span class="im"><img src="'+e(p.photo)+'" alt="'+e(p.name)+' 상품 사진" loading="lazy" referrerpolicy="no-referrer" onerror="this.hidden=true"></span><span class="m">'+e(p.mall)+'</span><span class="n">'+e(p.name)+'</span><span class="p"><em>'+p._off+'%</em>'+w(n(p.sale))+'</span><s>'+w(n(p.org))+'</s></a>'}).join('')})}if(!g)return;if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();go()}},{rootMargin:'300px'});io.observe(g)}else go()})();</script>
`;
// 오늘의 추천글(TOP PICK 글 중 날짜마다 1개씩 돌아가며) + 핫딜 바로가기 버튼 (2026-12-05)
const PICKS = posts.filter(p => p.type === '추천').map(p => ({ u: `/p/${p.slug}/`, t: p.title, d: getField(p.text, 'description'), i: homeThumb(getField(p.text, 'thumbnail') || getField(p.text, 'image') || getField(p.text, 'cover')), c: p.category, dt: p.date ? formatDate(p.date) : '' }));
const pickHtml = x => `<a class="rd-pick" id="rd-pick" href="${esc(x.u)}"><span class="im">${x.i ? `<img src="${esc(x.i)}" alt="${esc(x.t)} 대표 이미지" fetchpriority="high" decoding="async">` : ''}<span class="bd">TOP PICK</span></span><span class="tg">${esc(x.c)}</span><strong>${esc(x.t)}</strong>${x.d ? `<span class="ds">${esc(x.d)}</span>` : ''}<span class="dt">${esc(x.dt)}</span></a>`;
// 홈 구성 (2026-12-11 허브 리디자인): 첫 화면(검색·추천 검색어) → 4개 분야 → TODAY'S INSIGHT → 에디터 추천 → PRODUCT LAB(+핫딜) → 분야별 최신 글 → TRUST DATA → 소개
// 첫 화면 C안(2026-12-11): 오늘의 비교 = 추천 글 커버(날짜마다 1개씩 돌아가며) → 오늘의 핫딜(쿠팡 포함) → 분야 → LAB → 최신 글
const CARDS = PICKS.map(x => HUB.coverCard(x, "EDITOR'S PICK"));
const COVER = PICKS.length ? HUB.cover('오늘의 비교', CARDS[0]) + (CARDS.length > 1 ? `<script>(function(){var H=${JSON.stringify(CARDS).replace(/</g, '\\u003c')},d=Math.floor((Date.now()+324e5)/864e5)%H.length,a=document.getElementById('rd-pick');if(a&&d)a.outerHTML=H[d]})();</script>` : '') : '';
const HAS_DEALS = !AFF_PAUSE && fs.existsSync('functions/api/hotdeals.js');
const CP_CARD = '<a class="rd-d rd-cp" href="https://link.coupang.com/a/jc7uS9d7n2" rel="sponsored nofollow noopener" target="_blank"><span class="im">쿠팡<br>골드박스</span><span class="m">쿠팡</span><span class="n">오늘의 골드박스 특가 모음</span><span class="p">보러가기</span><s style="text-decoration:none">매일 새로 열려요</s></a>';
const DEALS = HAS_DEALS ? `<section class="hub-sec hub-deal" aria-labelledby="hub-deal-h"><div class="hub-h"><div><small>TODAY'S DEAL · 제휴</small><h2 id="hub-deal-h">오늘의 핫딜</h2><p>할인 폭이 큰 순서입니다. 가격은 저장된 값이라 판매처에서 확인하세요.<span class="tm" id="rd-tm" hidden> 다음 갱신까지 <i id="rd-tmv"></i></span></p></div><a class="hub-more" href="/hotdeals/">핫딜 전체 보기</a></div>
<div class="rd-grid" id="rd-grid">${CP_CARD}</div>
<p class="hub-note">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 핫딜의 모든 상품 링크는 제휴 링크라 구매하면 운영자가 수수료를 받습니다. 가격만 보여 주고 성능 평가는 하지 않습니다.</p></section>
${HOME_DEALS.replace(/<section class="rd-deals"[\s\S]*?<\/section>\s*/, '')}` : '';
const LAB = HUB.labTeaser(PF && PF.lab);
const LATEST_H = `<div class="hub-sec hub-latest"><div class="hub-h"><div><small>LATEST</small><h2>분야별 최신 글</h2><p>탭을 누르면 분류별로 볼 수 있습니다.</p></div></div></div>`;
if (!/<section class="promo-banner" id="promo-section">[\s\S]*?<\/section>/.test(home)) console.warn('경고: index.html 에서 홈 첫 화면(promo-banner)을 찾지 못했습니다.');
home = home.replace(/<section class="promo-banner" id="promo-section">[\s\S]*?<\/section>/, () => COVER || `<section class="promo-banner" id="promo-section">${HUB.heroExtra}</section>`);
home = home.replace('<main id="app">', DEALS + HUB.services + LAB + LATEST_H + '<main id="app">');
home = home.replace('</main>', '</main>\n' + HUB.todayList + HUB.trustHome + HUB.about(`${SITE_NAME} 소개`, SITE_DESC, [['/about/', '소개'], ['/editorial/', '편집 원칙'], ['/disclosure/', '광고·제휴 고지'], ['/trust/', '신뢰 데이터 센터']].filter(([u]) => TRUST.some(t => `/${t.slug}/` === u))));
if (HOME_FAQ.length) { const faqHtml = `<section class="hub-sec hub-faq"><h2>자주 묻는 질문</h2>${HOME_FAQ.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>`; home = home.replace(/<section class="hub-sec"><div class="hub-about">[\s\S]*?<\/section>/, m => m + faqHtml); }
home = home.replace('</footer>', '</footer>\n  ' + trustNav());
fs.writeFileSync(path.join(OUT, 'index.html'), home);

// ---------- sitemap / robots / posts.json ----------
// 스레드 핫딜 홍보로 소개한 상품(.tools/threads/hotdeal.py 가 관리). /hotdeals/ 맨 위에 고정됩니다.
// 이유몰 상품은 핫딜에서 제외(2026-12-11 사장님 요청). 홍보 고정 목록에서도 빼고 내보냅니다.
const NO_MALL = /이유몰|eyoumall/i;
if (fs.existsSync('promo.json')) { const pr = JSON.parse(fs.readFileSync('promo.json', 'utf8')); pr.items = (pr.items || []).filter(p => !NO_MALL.test([p.mall, p.buyurl, p.photo].join(' '))); fs.writeFileSync(path.join(OUT, 'promo.json'), JSON.stringify(pr)); }
if (ADSENSE_HEAD) fs.writeFileSync(path.join(OUT, 'ads.txt'), `google.com, ${ADSENSE_CLIENT.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
const urls = [`<url><loc>${SITE_URL}/</loc></url>`].concat(posts.filter(p => !p.noindex).map(p => { // noindex: true 글은 사이트맵 제외(2026-12-11)
  let last = '';
  { const k = kstIso(p.updated || p.date); if (k) last = `<lastmod>${k.slice(0, 10)}</lastmod>`; }
  return `<url><loc>${SITE_URL}/p/${p.slug}/</loc>${last}</url>`;
}), TRUST.concat(CAT_PAGES).map(t => `<url><loc>${SITE_URL}/${t.slug}/</loc>${t.last && kstIso(t.last) ? `<lastmod>${kstIso(t.last).slice(0, 10)}</lastmod>` : ''}</url>`));
// BRANDAI HUB 2.0 새 경로(/products/ /compare/ /tools/) — 기존 주소는 그대로 두고 덧붙이기만 합니다.
let PF_SEARCH = [];
if (PF) { const pf = PF; PF_SEARCH = pf.search || []; for (const u of pf) { if (/\/products\/[^/]+\/$/.test(u)) continue; urls.push(`<url><loc>${u}</loc></url>`); } }  // 상품 상세는 사이트맵 제외(2026-12-10 사장님 승인: 얇은 자동 페이지로 색인 안 됨 114개) — 페이지는 그대로 열림
{ // 사이트맵 수정일 보강(2026-12-11): 홈·신뢰 데이터·카테고리 = 해당 글 중 가장 최근 수정일. 근거 없는 날짜는 넣지 않습니다.
  const lm = list => { const d = list.map(p => kstIso(p.updated || p.date)).filter(Boolean).sort().pop(); return d ? d.slice(0, 10) : ''; };
  const live = posts.filter(p => !p.noindex), ALL = lm(live);
  const catOf = new Map(CAT_PAGES.map(t => [`${SITE_URL}/${t.slug}/`, lm(live.filter(p => p.category === t.title))]));
  // 비교표·LAB: 그 분류 근거 글(guides) 중 가장 최근 수정일 (비교표 내용이 그 글과 같은 자료라서)
  if (fs.existsSync('data/categories.json')) { const bySlug = new Map(live.map(p => [p.slug, p])); const ds = [];
    for (const c of JSON.parse(fs.readFileSync('data/categories.json', 'utf8'))) { const d = lm([].concat(c.guides || []).map(g => bySlug.get(typeof g === 'string' ? g : g && g.slug)).filter(Boolean)); if (d) { catOf.set(`${SITE_URL}/compare/${c.slug}/`, d); ds.push(d); } }
    const top = ds.sort().pop(); if (top) for (const u of ['lab', 'products', 'tools']) catOf.set(`${SITE_URL}/${u}/`, top); }
  for (let i = 0; i < urls.length; i++) { if (urls[i].includes('<lastmod>')) continue; const loc = (urls[i].match(/<loc>([^<]+)<\/loc>/) || [])[1]; const d = loc === `${SITE_URL}/` || loc === `${SITE_URL}/trust/` ? ALL : catOf.get(loc); if (d) urls[i] = urls[i].replace('</loc>', `</loc><lastmod>${d}</lastmod>`); }
}
// 애드센스 2차 '가치가 별로 없는 콘텐츠' 거절 대응(2026-12-17 사장님 승인 "싹다 진행"):
// 얇거나 제휴 링크 위주인 목록 페이지(/c/ 카테고리, /compare/ 비교표, /tools/, /products/)는 검색 제외(noindex) + 사이트맵 제외.
// 페이지 자체는 그대로 열리고 내부 링크·핫딜 버튼도 그대로 작동합니다. 승인 후 되돌리려면 THIN_DIRS 를 비우면 됩니다.
const THIN_DIRS = ['c', 'compare', 'tools', 'products'];
{ const isThin = loc => THIN_DIRS.some(d => loc.startsWith(`${SITE_URL}/${d}/`));
  for (let i = urls.length - 1; i >= 0; i--) { const loc = (urls[i].match(/<loc>([^<]+)<\/loc>/) || [])[1] || ''; if (isThin(loc)) urls.splice(i, 1); }
  const walk = dir => { if (!fs.existsSync(dir)) return; for (const f of fs.readdirSync(dir)) { const fp = path.join(dir, f); if (fs.statSync(fp).isDirectory()) walk(fp); else if (f === 'index.html') { const h = fs.readFileSync(fp, 'utf8'); const n = /<meta name="robots"[^>]*>/.test(h) ? h.replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, follow" />') : h.replace('<head>', '<head><meta name="robots" content="noindex, follow" />'); if (n !== h) fs.writeFileSync(fp, n); } } };
  for (const d of THIN_DIRS) walk(path.join(OUT, d)); }
fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
// 검색용 크롤러는 허용, AI 학습용 크롤러는 차단
// GEO(2026-12-05 사장님 결정): AI 학습 로봇 허용해 AI 답변에 사이트가 알려지게. 과도한 수집으로 알려진 Bytespider만 차단
const AI_TRAINING_BOTS = ['Bytespider'];
fs.writeFileSync(path.join(OUT, 'robots.txt'),
  `User-agent: *\nAllow: /\n${AFF_LINKS.length ? 'Disallow: /go/\n' : ''}\n` + AI_TRAINING_BOTS.map(b => `User-agent: ${b}\nDisallow: /\n`).join('\n') + `\nSitemap: ${SITE_URL}/sitemap.xml\n`);
// /go/<이름>/ : 제휴 링크로 넘겨 주는 중간 페이지 (검색 노출·색인 안 함)
// 2026-12-07 사장님 지시("애매하면 안전하게"): 바로 넘기지 않고, 제휴 고지·구매 전 확인 사항을 보여 준 뒤 이동(3초 뒤 자동 이동)
const mallOf = l => /coupang\.com|coupa\.ng/.test(l.url) ? '쿠팡' : /toss\.shopping|toss\.im/.test(l.url) ? '토스쇼핑' : ((l.name.match(/\(([^()]+)\)\s*$/) || [])[1] || '판매처');
const progOf = l => /coupang\.com|coupa\.ng/.test(l.url) ? '쿠팡 파트너스' : /toss\.shopping|toss\.im/.test(l.url) ? '토스쇼핑 쉐어링크' : '애드픽(쇼핑메이트)';
for (const l of AFF_PAUSE ? [] : AFF_LINKS) {
  const dir = path.join(OUT, 'go', l.go); fs.mkdirSync(dir, { recursive: true });
  const mall = mallOf(l), notice = l.notice || '본 게시글의 링크를 통해 구매 시 수수료를 제공받습니다.';
  fs.writeFileSync(path.join(dir, 'index.html'), `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${esc(mall)}(으)로 이동 중 | ${esc(SITE_NAME)}</title>
<style>body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#222;background:#fff}.w{max-width:520px;margin:0 auto;padding:36px 20px 120px;text-align:center}.m{color:#666;font-size:15px}.bar{height:6px;background:#e6e6e6;border-radius:3px;margin:22px auto;width:60%;overflow:hidden}.bar i{display:block;height:100%;width:0;background:#2f6fec;transition:width 3s linear}h1{font-size:24px;margin:10px 0 18px}.n{color:#2f6fec;font-weight:700;font-size:17px;margin:0 0 12px}.d{font-size:15px;line-height:1.6;margin:0 0 18px}.box{background:#f4f4f5;text-align:left;padding:16px 18px;border-radius:8px;font-size:14px;line-height:1.6;color:#444}.box p{margin:0 0 10px}.box p:last-child{margin:0}.btns{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;padding:14px 16px;background:#fff;border-top:1px solid #eee;max-width:520px;margin:0 auto}.btns a,.btns button{flex:1;font-size:17px;font-weight:700;padding:15px 0;border-radius:8px;text-decoration:none;text-align:center;cursor:pointer}.btns button{background:#fff;color:#2f6fec;border:1.5px solid #2f6fec}.btns a{flex:1.6;background:#2f6fec;color:#fff;border:0}</style></head><body><div class="w">
<div class="m">${esc(mall)}</div><div class="bar"><i id="b"></i></div><h1 id="t">쇼핑몰 이동 중</h1>
<p class="n">잠깐! ${esc(SITE_NAME)}에서 알려 드립니다</p>
<p class="d"><strong>${esc(notice)}</strong><br>이 링크는 ${esc(progOf(l))} 제휴 링크이며, 구매자에게 추가로 드는 비용은 없습니다.</p>
<div class="box"><p>· ${esc(SITE_NAME)} 글과 쇼핑몰의 상품정보·가격은 다를 수 있으니 구매 전 반드시 확인해 주세요.</p><p>· 용량·구성(묶음 수)이 글에서 비교한 시험 제품과 다를 수 있으니 상품정보를 확인해 주세요.</p><p>· 배송비·설치비 등 추가 비용은 구매 조건에 따라 생길 수 있습니다.</p><p>· 주문·결제·배송·교환·환불 등 판매와 관련한 책임은 해당 쇼핑몰에 있습니다.</p></div>
<noscript><p><a href="${esc(l.url)}" rel="sponsored nofollow">${esc(mall)}(으)로 이동하기</a></p></noscript></div>
<div class="btns"><a id="g" href="${esc(l.url)}" rel="sponsored nofollow">화면 이동</a></div>
<script>var u=${JSON.stringify(l.url)},t=setTimeout(function(){location.replace(u)},3000);requestAnimationFrame(function(){document.getElementById('b').style.width='100%'});</script></body></html>`);
}
// feed.xml: 새 글을 네이버 서치어드바이저 등 검색엔진이 빨리 알아채도록 하는 RSS 피드 (최신 30개)
const xmlEsc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const rssDate = d => { const t = new Date(d); return isNaN(t) ? '' : t.toUTCString(); };
const rssItems = posts.filter(p => !p.noindex).slice(0, 30).map(p => {
  const link = `${SITE_URL}/p/${p.slug}/`, pub = rssDate(p.date);
  return `  <item>\n    <title>${xmlEsc(p.title)}</title>\n    <link>${link}</link>\n    <guid isPermaLink="true">${link}</guid>\n` +
    `    <description>${xmlEsc(p.desc)}</description>\n    <category>${xmlEsc(p.category)}</category>\n` +
    (pub ? `    <pubDate>${pub}</pubDate>\n` : '') + `  </item>`;
});
fs.writeFileSync(path.join(OUT, 'feed.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n` +
  `  <title>${xmlEsc(SITE_NAME)}</title>\n  <link>${SITE_URL}/</link>\n  <description>${xmlEsc(SITE_DESC)}</description>\n  <language>ko</language>\n` +
  `  <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />\n` +
  (posts[0] ? `  <lastBuildDate>${rssDate(posts[0].updated || posts[0].date)}</lastBuildDate>\n` : '') +
  rssItems.join('\n') + `\n</channel>\n</rss>\n`);
// llms.txt: ChatGPT·Perplexity 같은 AI 검색이 사이트 구성을 한눈에 파악하도록 돕는 안내 파일 (llmstxt.org 형식)
const llmsLine = p => `- [${p.title.replace(/[\[\]]/g, '')}](${SITE_URL}/p/${p.slug}/): ${p.desc.replace(/\s+/g, ' ')}`;
const llmsCats = [...catCount.keys()].map(c => `## ${c}\n\n` + posts.filter(p => p.category === c && !p.noindex).map(llmsLine).join('\n'));
fs.writeFileSync(path.join(OUT, 'llms.txt'),
  `# ${SITE_NAME}\n\n> ${SITE_DESC}\n\n` + (CONFIG.alternateName ? `다른 이름: ${[].concat(CONFIG.alternateName).join(', ')}\n\n` : '') +
  (fs.existsSync(path.join(OUT, 'compare')) ? '## 시험 데이터 비교표\n\n한국소비자원 시험 수치를 품목별로 정리한 비교 페이지입니다. 수치마다 원문 출처를 적었습니다.\n\n' + fs.readdirSync(path.join(OUT, 'compare')).filter(d => fs.existsSync(path.join(OUT, 'compare', d, 'index.html'))).map(d => { const h = fs.readFileSync(path.join(OUT, 'compare', d, 'index.html'), 'utf8'); const t = (h.match(/<title>([^<|]+)/) || [])[1] || d; return `- [${t.trim()}](${SITE_URL}/compare/${d}/)`; }).join('\n') + '\n\n' : '') +
  (CONFIG.hasAffiliate ? `일부 글에는 제휴 링크가 있으며, 해당 글 맨 위에 표시합니다. 자세한 기준: ${SITE_URL}/disclosure/\n\n` : '') +
  llmsCats.join('\n\n') + '\n\n## 사이트 안내\n\n' +
  TRUST.map(t => `- [${t.title}](${SITE_URL}/${t.slug}/)`).join('\n') + '\n');
// posts.json: 홈 목록에 필요한 머리말(제목·날짜·카테고리·이미지)만 담습니다. (본문 제외 → 파일이 매우 작아짐)
// 홈 화면 코드는 text 안의 머리말을 읽으므로, 같은 모양의 짧은 text 를 만들어 줍니다.
const slimText = p => {
  const keep = getFrontmatter(p.text).split('\n').filter(l => /^(date|category|tag|image|thumbnail|cover|description|affiliate|type):/.test(l));
  return '---\ntitle: ' + String(p.title).replace(/[\r\n]+/g, ' ') + '\n' + keep.join('\n') + '\n---\n';
};
fs.writeFileSync(path.join(OUT, 'posts.json'), JSON.stringify(posts.map(p => ({ name: p.name, text: slimText(p), slug: p.slug }))));

// ---------- 글 검색(/search/) — 2026-12-07 추가 ----------
// 제목·설명·주제어·카테고리·비교표 제품명(브랜드+모델)을 브라우저에서 찾습니다. 결과가 없으면 지어내지 않고 '없음'과 핫딜 검색을 안내합니다.
{
  const prodOf = slug => { try { return JSON.parse(fs.readFileSync(path.join('.picks', slug + '.json'), 'utf8')).items.map(i => `${i.brand} ${i.model}`).join(' '); } catch (e) { return ''; } };
  const idx = posts.map(p => ({ u: `/p/${p.slug}/`, t: p.title, d: p.desc, c: p.category, y: p.type === '추천' ? 1 : 0, m: formatDate(p.updated || p.date),
    k: [getField(p.text, 'keyword'), getField(p.text, 'related'), prodOf(p.slug)].join(' ') }));
  fs.writeFileSync(path.join(OUT, 'search.json'), JSON.stringify(idx.concat(PF_SEARCH)));
  const body = HUB.searchBody(HAS_DEALS); // 4개 사이트 통합 검색(2026-12-11)
  fs.mkdirSync(path.join(OUT, 'search'), { recursive: true });
  fs.writeFileSync(path.join(OUT, 'search', 'index.html'), noAds(trustPage({ slug: 'search', title: '통합 검색 — 쇼핑·교육·스포츠·디지털', desc: `Brand Ai Hub 4개 분야(쇼핑·교육·스포츠·디지털) 글을 제목·주제어·제품명으로 한 번에 찾습니다.`, body }))
    .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, follow" />')); // 검색 결과 페이지는 색인하지 않음(구글 권장)
}
HUB.headerSearch(); // 모든 페이지 상단 검색창(2026-12-11)
// 2026-12-17 7일 복구: 홈·카테고리 카드가 1080px 원본 썸네일을 받아 모바일이 느렸음(Lighthouse 930KiB 낭비).
// images/sm/ 의 600px 썸네일로 바꿔 줍니다. 글 본문·공유 이미지(og:image)는 원본 그대로.
try { require('child_process').execSync('python3 .tools/small-thumbs.py images', { stdio: 'ignore' }); } catch (e) { console.warn('작은 썸네일 생성 건너뜀:', e.message); }
if (fs.existsSync('images/sm')) {
  fs.cpSync('images/sm', path.join(OUT, 'images', 'sm'), { recursive: true });
  const SM = new Set(fs.readdirSync('images/sm'));
  const smallify = f => { if (!fs.existsSync(f)) return; const s0 = fs.readFileSync(f, 'utf8');
    const s1 = s0.replace(/(src="|"thumb":"|thumb: ?'|thumb: ?")(?:https:\/\/[^"'\/]+)?\.?\/images\/([^"'\/]+-thumb-p\.webp)/g, (m, pre, name) => SM.has(name) ? `${pre}/images/sm/${name}` : m);
    if (s1 !== s0) fs.writeFileSync(f, s1); };
  smallify(path.join(OUT, 'index.html'));
  if (fs.existsSync(path.join(OUT, 'c'))) for (const d of fs.readdirSync(path.join(OUT, 'c'))) smallify(path.join(OUT, 'c', d, 'index.html'));
}
if (AFF_PAUSE) { // 제휴 일시 중지: 빠진 주소는 홈으로 임시 이동(302), 남은 페이지에서 제휴 링크는 지우고 빠진 글·핫딜로 가는 링크는 글자만 남김
  fs.writeFileSync(path.join(OUT, '_redirects'), ['/finder/', '/finder', '/hotdeals/', '/hotdeals', '/go/*'].concat(PAUSED.map(s => `/p/${s}/`)).map(u => `${u} / 302`).join('\n') + '\n');
  const dead = new RegExp(`<a [^>]*href="(?:${SITE_URL})?/(?:hotdeals/|p/(?:${PAUSED.map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') || '-'})/)"[^>]*>([\\s\\S]*?)<\\/a>`, 'g');
  const walk = d => { for (const n of fs.readdirSync(d)) { const f = path.join(d, n); if (fs.statSync(f).isDirectory()) walk(f); else if (n.endsWith('.html')) {
    const s0 = fs.readFileSync(f, 'utf8'); const s1 = s0.replace(/<a [^>]*rel="sponsored[^"]*"[^>]*>[\s\S]*?<\/a>/g, '').replace(dead, '$1').replace(/<p class="pf-disc">[\s\S]*?<\/p>/g, '').replace(/<li>오늘의 핫딜 — [^<]*<\/li>/g, '').replace('<h2>계산기와 할인 정보</h2>', '<h2>계산기</h2>'); if (s1 !== s0) fs.writeFileSync(f, s1); } } };
  walk(OUT);
}
console.log(`빌드 완료: 글 ${posts.length}개, 신뢰 페이지 ${TRUST.length}개, 카테고리 페이지 ${CAT_PAGES.length}개 → ${OUT}/ (sitemap.xml, robots.txt, posts.json 포함)`);
if (!CONTACT) console.log('주의: site.config.json의 contactEmail이 비어 있어 문의 페이지를 만들지 않았습니다.');
// CSS 캐시 버전 자동(2026-12-12): hub.css 내용 해시로 ?v= 를 바꿔 휴대폰이 옛 CSS를 쓰지 않게 함
(() => { const fs2 = require('fs'), p2 = require('path'), cr = require('crypto'); const OUTD = typeof OUT !== 'undefined' ? OUT : 'dist';
  const css = p2.join(OUTD, 'hub.css'); if (!fs2.existsSync(css)) return; const v = cr.createHash('md5').update(fs2.readFileSync(css)).digest('hex').slice(0, 10);
  const walk = d => { for (const n of fs2.readdirSync(d)) { const f = p2.join(d, n); if (fs2.statSync(f).isDirectory()) walk(f); else if (n.endsWith('.html')) { const s = fs2.readFileSync(f, 'utf8'); const t = s.replace(/hub\.css\?v=[\w-]+/g, 'hub.css?v=' + v); if (t !== s) fs2.writeFileSync(f, t); } } };
  walk(OUTD); })();
