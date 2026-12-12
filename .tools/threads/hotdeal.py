"""스레드 핫딜 홍보 1건 올리기 — life_tip_hub

흐름: brandaihub.com/api/hotdeals(이미 서버에서 1시간 캐시한 애드픽 자료)에서 할인 큰 상품 1개 고르기
 → promo.json 에 3일간 고정(핫딜 페이지 맨 위) → commit+push → 배포 확인
 → 본문(할인율·가격) + 댓글(링크 https://brandaihub.com/hotdeals/?q=키워드) 게시 → 기록.

사용법:
  python3 .tools/threads/hotdeal.py pick         # 고를 상품·문구만 미리 보기 (게시 안 함)
  python3 .tools/threads/hotdeal.py run          # 실제 게시
규칙: 가격·할인율은 피드 값 그대로(지어내지 않음). 몰 이름도 실제 몰만. 쿠팡 문구는 쿠팡 상품일 때만.
"""
import json, os, random, re, subprocess, sys, time, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
KST = timezone(timedelta(hours=9))
LOG = os.path.join(ROOT, '.drafts/threads/hotdeal-log.json')
PROMO = os.path.join(ROOT, 'promo.json')
UA = {'User-Agent': 'brandaihub-threads/1.0'}

HOOKS = [  # 예비 문구(--copy 없이 돌릴 때만). 2026-12-09 사장님 핫딜 큐레이션 지침: 역대급·버그·품절 임박 같은 근거 없는 표현 금지
    "{mall}에서 이 구성 할인 중\n{short}\n{org_s} → {price}\n링크는 댓글에 👇",
    "{short}\n평소 {org} → 지금 {price}\n조건은 댓글 링크에서 확인 👇",
]
# 사장님 지침(2026-12-09 HOTDEAL_PROMPT.md) 금지 표현: 근거 없는 품절·재고·인기·최저가·과장
BANNED = r'품절|재고|마감\s*임박|한정\s*수량|역대급|버그|사고침|최저가|폭발|난리|대란|완판|인생템|무조건|다 팔리|✔|✅|☑|셨죠\?|👇'


def strike(t):
    return ''.join(ch + '\u0336' for ch in t)



def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()


def won(n):
    return f"{int(n):,}원"


def clean(name):
    n = re.sub(r'\[[^\]]*\]|\([^)]*\)|【[^】]*】', ' ', name)
    n = re.sub(r'SSG\.COM|무료배송|특가|단독', ' ', n)
    return re.sub(r'\s+', ' ', n).strip()


def keyword(item, items):
    toks = [t for t in re.split(r'[\s,/+]+', clean(item['name'])) if len(t) >= 2]
    hay = [(p['name'] + ' ' + p['mall']).lower() for p in items]
    for k in range(1, min(len(toks), 4) + 1):
        ws = [t.lower() for t in toks[:k]]
        if sum(all(w in h for w in ws) for h in hay) == 1:
            return ' '.join(toks[:k])
    return ' '.join(toks[:3]) or item['name'][:12]


def load(p, d):
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception:
        return d


def pick(force=None):
    items = json.loads(get('https://brandaihub.com/api/hotdeals'))['items']
    names = {x['name'] for x in items}
    items += [x for x in load(PROMO, {'items': []}).get('items', []) if force and x['name'] not in names]  # 지정 재게시용: 고정해 둔 상품도 후보
    log = load(LOG, [])
    cut = (datetime.now(KST) - timedelta(days=14)).isoformat()
    used = {x['name'] for x in log if x.get('at', '') > cut}
    last_mall = log[-1]['mall'] if log else ''
    c = []
    for p in items:
        if not p.get('sale') or not p.get('org') or p['org'] <= p['sale'] or p['name'] in used:
            continue
        # 이유몰은 유통기한 임박·재고 상품 위주라 통째로 제외 (사장님 지시 2026-12-10)
        if '이유몰' in p.get('mall', '') or 'eyoumall' in p.get('buyurl', '') + p.get('url', ''):
            continue
        # 유통기한 임박 제외(사장님 지시 2026-12-05)
        if re.search(r'B급|리퍼|중고|상담|유통기한|소비기한|기한\s*임박|임박|유통\s*~|~\s*\d{2}[./]\d{1,2}', p['name']) or (force and force not in p['name']):
            continue
        off = int((1 - p['sale'] / p['org']) * 100)
        # 90% 이상 할인은 정가 부풀리기 의심 → 제외 (사장님 승인 2026-12-06, 이유몰 건강식품 92%·94% 사례)
        if off < 15 or off >= 90 or not re.search(r'\.(jpe?g|png)(\?|$)', p.get('photo', ''), re.I):
            continue
        c.append((off, off, p))
    if not c:
        raise SystemExit('올릴 만한 핫딜이 없어요(할인 15% 이상·사진·중복 조건)')
    # 사장님 지시(2026-12-05): 분야·몰 상관없이 할인율이 가장 큰 '개특가' 먼저
    c.sort(key=lambda x: -x[1])
    # 사진이 안 열리는 상품(404 등)은 건너뜀 (2026-12-05: 같은 상품 사진 404로 3회 실패)
    for _, off, p in c:
        try:
            if len(get(p['photo'])) > 1000:
                break
        except Exception:
            continue
    else:
        raise SystemExit('올릴 만한 핫딜이 없어요(사진이 열리는 상품 없음)')
    short = clean(p['name'])
    if len(short) > 24:
        short = short[:23].rstrip() + '…'
    kw = keyword(p, items)
    now = datetime.now(KST)
    hook = HOOKS[len(log) % len(HOOKS)].format(mall=p['mall'], short=short, off=off, price=won(p['sale']), org=won(p['org']), org_s=strike(won(p['org'])))
    url = 'https://brandaihub.com/hotdeals/?q=' + urllib.parse.quote(kw)
    reply = f"구매 링크 👉 {url}\n{now.month}/{now.day} {now.hour}시 가격이라 바뀔 수 있어요. 옵션·배송비는 링크에서 확인해 주세요." + "\n\n팔로우해 두면 확인해 볼 만한 핫딜만 골라서 올려요 🔔"
    ch = {'hook': hook.split('\n')[0], 'short': short, 'org': won(p['org']), 'org_s': strike(won(p['org'])), 'sale': won(p['sale']), 'off': off,
          'mall': p['mall'], 'url': url, 'at': f"{now.month}/{now.day} {now.hour}시"}
    return {'item': p, 'off': off, 'kw': kw, 'ch': ch, 'post': {'text': hook, 'image_url': p['photo'], 'replies': [reply], 'ad': True, 'topic': '핫딜, 쇼핑, 세일'}, 'now': now}


def make_card(r):
    import base64
    p, now = r['item'], r['now']
    raw = get(p['photo'])
    # 큰 원본 사진은 base64가 명령줄 길이 한도를 넘음(2026-12-11 오류) → 1200px JPEG로 줄여서 넣음
    if len(raw) > 300_000:
        import tempfile
        with tempfile.TemporaryDirectory() as td:
            src, dst = os.path.join(td, 'in'), os.path.join(td, 'out.jpg')
            open(src, 'wb').write(raw)
            subprocess.run(['convert', src + '[0]', '-resize', '1200x1200>', '-quality', '85', dst], check=True)
            raw = open(dst, 'rb').read()
    mime = 'image/png' if raw[:4] == b'\x89PNG' else 'image/jpeg'
    data = {'photo': f"data:{mime};base64," + base64.b64encode(raw).decode(), 'mall': p['mall'], 'name': clean(p['name']),
            'off': r['off'], 'org': won(p['org']), 'sale': won(p['sale']), 'at': f"{now.month}/{now.day} {now.hour}시"}
    rel = f"images/threads/hotdeal-{now.strftime('%Y%m%d-%H%M')}.jpg"
    out = os.path.join(ROOT, rel)
    html = os.path.join(ROOT, '.tools/threads/hotdeal-card.html')
    js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});"
          "const d=require('fs').readFileSync(process.argv[3],'utf8');await p.goto(process.argv[1]+'#'+encodeURIComponent(d));await p.waitForTimeout(2500);await p.screenshot({path:process.argv[2],type:'jpeg',quality:90});await b.close()})()")
    # 사진 데이터는 명령줄 길이 한도(128KB)를 넘으므로 임시 파일로 넘김(2026-12-11)
    import tempfile
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False, encoding='utf8') as tf:
        json.dump(data, tf, ensure_ascii=False)
    try:
        subprocess.run(['node', '-e', js, 'file://' + html, out, tf.name], check=True, capture_output=True, cwd=ROOT)
    finally:
        os.unlink(tf.name)
    return rel


def git(*a):
    subprocess.run(['git', '-C', ROOT, *a], check=True, capture_output=True)


def apply_copy(r, cp):
    """Claude가 HOTDEAL_PROMPT.md 대로 쓴 문구를 끼운다. 가격은 피드 값과 맞아야 하고 금지 표현이 없어야 함."""
    p = r['item']
    text = cp['text'].strip()
    if won(p['sale']) not in text:
        raise SystemExit(f"문구에 피드 할인가 {won(p['sale'])}가 없어요 — 가격을 지어내지 마세요")
    for n in re.findall(r'[\d,]{3,}원', text):
        if n not in (won(p['sale']), won(p['org'])):
            raise SystemExit(f"피드에 없는 가격 {n} — 확인된 가격만 쓰세요")
    for t in (text, cp.get('reply', '')):
        m = re.search(BANNED, t)
        if m:
            raise SystemExit(f"금지 표현 '{m.group(0)}' — 근거 없는 품절·인기·최저가 표현 금지")
    if len(text) > 220:  # 사장님 지시 2026-12-12: 간결하게
        raise SystemExit(f"본문이 너무 길어요({len(text)}자, 220자 이하)")
    now = r['now']
    url = 'https://brandaihub.com/hotdeals/?q=' + urllib.parse.quote(r['kw'])
    lead = cp.get('reply', '').strip()
    r['post']['text'] = text
    r['post']['replies'] = [(lead + '\n\n' if lead else '') + f"구매 링크 👉 {url}\n{now.month}/{now.day} {now.hour}시 가격이라 바뀔 수 있어요. 옵션·배송비는 링크에서 확인해 주세요."]
    r['ch']['hook'] = text.split('\n')[0]
    return r


def run(force=None, copy=None):
    cp = load(copy, None) if copy else None
    if copy and not cp:
        raise SystemExit('--copy 파일을 읽지 못했어요')
    r = pick(cp['name'] if cp else force)
    if cp:
        if r['item']['name'] != cp['name']:
            raise SystemExit('고른 상품이 문구의 상품과 달라요 — 다시 pick 하세요')
        r = apply_copy(r, cp)
    p, now = r['item'], r['now']
    promo = load(PROMO, {'items': []})
    keep = [x for x in promo.get('items', []) if x.get('until', '') > now.isoformat() and x['name'] != p['name']]
    keep.insert(0, {k: p[k] for k in ('name', 'photo', 'mall', 'sale', 'org', 'buyurl')} | {'pin': f"{now.month}/{now.day} {now.hour}시", 'until': (now + timedelta(days=3)).isoformat()})
    json.dump({'items': keep[:20]}, open(PROMO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    rel = make_card(r)
    r['post']['image_url'] = 'https://brandaihub.com/' + rel
    git('pull', '-q', '--rebase', '--autostash')
    git('add', 'promo.json', rel)
    git('commit', '-qm', f"스레드 핫딜 고정: {p['name'][:40]}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01PHERfPz1J93WAnvQr3taWk")
    git('push', '-q', 'origin', 'HEAD')
    for _ in range(40):  # 배포 대기(최대 약 10분)
        try:
            if p['name'] in get('https://brandaihub.com/promo.json?t=%d' % time.time()).decode() and get(r['post']['image_url']):
                break
        except Exception:
            pass
        time.sleep(15)
    else:
        raise SystemExit('promo.json 배포 확인 실패 — 게시하지 않았어요')
    slug = now.strftime('%Y-%m-%d') + f"-hotdeal-{now.strftime('%H%M')}"
    jp = os.path.join(ROOT, '.drafts/threads', slug + '.json')
    json.dump(r['post'], open(jp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    out = subprocess.run([sys.executable, os.path.join(ROOT, '.tools/threads/post.py'), 'post', jp], capture_output=True, text=True)
    if out.returncode:
        raise SystemExit('게시 실패: ' + (out.stdout + out.stderr)[-300:])
    link = json.loads(out.stdout.strip().splitlines()[-1]).get('permalink', '')
    # 텔레그램·X에도 (환경 변수에 토큰이 있을 때만)
    sys.path.insert(0, os.path.dirname(__file__))
    import channels
    extra = {} if True else channels.post_all(  # 텔레그램 중단(사장님 지시 2026-12-05). X 연결 시 다시 켜기
        {**r['ch'], 'image_url': r['post']['image_url']}, os.path.join(ROOT, rel))
    log = load(LOG, [])
    log.append({'at': now.isoformat(), 'name': p['name'], 'mall': p['mall'], 'kw': r['kw'], 'off': r['off'], 'sale': p['sale'], 'permalink': link, 'extra': extra})
    json.dump(log[-300:], open(LOG, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    md = os.path.join(ROOT, '.drafts/threads', now.strftime('%Y-%m-%d') + '.md')
    with open(md, 'a', encoding='utf-8') as f:
        f.write(f"\n- {now.strftime('%H:%M')} [핫딜] {r['post']['text'].splitlines()[0]} — {p['mall']} {r['off']}% {won(p['sale'])} — {link}\n")
    git('add', '.drafts/threads')
    git('commit', '-qm', f"[CI Skip] 스레드 핫딜 기록 {now.strftime('%m-%d %H:%M')}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01PHERfPz1J93WAnvQr3taWk")
    git('push', '-q', 'origin', 'HEAD')
    print(f"스레드 핫딜 {now.strftime('%H')}시: {r['post']['text'].splitlines()[0]} ({p['mall']} {r['off']}% {won(p['sale'])}) — {link}" + ''.join(f" / {k}: {v}" for k, v in extra.items()))


if __name__ == '__main__':
    sys.argv = [a for a in sys.argv if a != '--card'] + (['--card'] if '--card' in sys.argv else [])
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'pick'
    if cmd == 'pick':
        r = pick(sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != '--card' else None)
        if '--card' in sys.argv:
            print('card:', make_card(r))
        it = r['item']
        print(json.dumps({'name': it['name'], 'mall': it['mall'], 'org': won(it['org']), 'sale': won(it['sale']), 'off': r['off'],
                          'buyurl': it['buyurl'], 'photo': it['photo'], 'kw': r['kw'], 'checked_at': r['ch']['at'],
                          'fallback_post': r['post'], 'buyurl_ok': 'd41325' in it['buyurl']}, ensure_ascii=False, indent=1))
    elif cmd == 'run':
        a = sys.argv[2:]
        cp = a[a.index('--copy') + 1] if '--copy' in a else None
        a = [x for x in a if x not in ('--copy', cp)]
        run(a[0] if a else None, cp)
