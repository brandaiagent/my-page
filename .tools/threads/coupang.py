"""스레드 쿠팡 제휴글 1건 — life_tip_hub (사장님 지시 2026-12-10: "하루 5개, 싹다 제휴글만 쿠팡 위주로")

흐름: .affiliate-links.json 의 쿠팡 링크(사장님이 준 것만) 중 최근 6일 안 올린 상품 1개 고르기
 → Claude 가 HOTDEAL_PROMPT.md 방식으로 그 상품의 소비자원 시험 수치만으로 글을 씀
 → 제품 사진 JPG 배포 확인 → 게시(본문 끝 광고 표시, 링크 댓글에 쿠팡 파트너스 문구) → 기록·push.

사용법:
  python3 .tools/threads/coupang.py pick            # 고를 상품과 사실 자료(시험 수치) 보기
  python3 .tools/threads/coupang.py run 글.json      # 게시
글.json: {"go": pick 의 go 그대로, "text": 본문(440자 이하), "reply": 댓글 첫머리(질문 1개)}
규칙: 가격·수치는 pick 이 보여 준 자료에 있는 것만(스크립트가 '…원' 숫자 검사). 현재 쿠팡 판매가는 모르므로 쓰지 않음.
"""
import json, os, re, subprocess, sys, time, urllib.request
from datetime import datetime, timedelta, timezone

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
KST = timezone(timedelta(hours=9))
LOG = os.path.join(ROOT, '.drafts/threads/coupang-log.json')
NOTICE = "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."
BANNED = r'품절|재고|마감\s*임박|한정\s*수량|역대급|버그|사고침|최저가|폭발|난리|대란|완판|인생템|무조건|다 팔리|특가|할인|✔|✅|☑|셨죠\?|👇'
# 철에 맞는 분류 먼저(겨울: 가습기·탄소매트·보습·바디워시·필터)
# 사장님 지시(2026-12-10 "필터는 ㄴㄴ 구매 전환률 높은 것만"): 실제 전환 데이터가 없어 '싸고 누구나 쓰는 소모품 + 겨울 수요' 분류만 올림.
# 필터(기종 한정), 모션데스크·리클라이너·의류관리기(고가) 제외. 쿠팡 파트너스 실적을 받으면 이 목록을 실적 순으로 바꿀 것.
ALLOW = ['bodywash', 'moisturizer', 'humidifier', 'carbon_mat', 'induction_pot', 'capsule_detergent', 'fabric_deodorizer']
REPEAT_DAYS = 6
SEASON = {m: ['humidifier', 'carbon_mat', 'moisturizer', 'bodywash', 'air_filter', 'induction_pot', 'capsule_detergent', 'fabric_deodorizer'] for m in (11, 12, 1, 2)}
TRAILER = "\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_015aMWXsEAiWVuTqZ8JitoDD"


def load(p, d):
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception:
        return d


def git(*a):
    subprocess.run(['git', '-C', ROOT, *a], check=True, capture_output=True)


def ok(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url + '?t=%d' % time.time(), headers={'User-Agent': 'brandaihub-threads/1.0'}), timeout=20) as r:
            return r.status == 200 and len(r.read()) > 1000
    except Exception:
        return False


def candidates():
    prods = {}
    for f in os.listdir(os.path.join(ROOT, 'data/products')):
        p = load(os.path.join(ROOT, 'data/products', f), {})
        a = p.get('affiliate') or {}
        if 'link.coupang' in a.get('url', ''):
            prods[a['url']] = p
    out = []
    for l in load(os.path.join(ROOT, '.affiliate-links.json'), {'links': []})['links']:
        if 'link.coupang' in l.get('url', '') and l.get('go') and l['url'] in prods:
            out.append((l, prods[l['url']]))
    # 사장님 지시 2026-12-15: 쿠팡글은 '많이 찾는 것·할인 상품'을 사장님이 준 링크로 우선 (go 가 hot- 로 시작, 시험 자료 없음)
    for l in load(os.path.join(ROOT, '.affiliate-links.json'), {'links': []})['links']:
        if 'link.coupang' in l.get('url', '') and str(l.get('go', '')).startswith('hot-'):
            out.append((l, {'name': l['name'].replace(' (쿠팡)', ''), 'category_id': 'hot', 'hot': True,
                            'description': '사장님이 준 쿠팡 링크. 시험·후기 자료 없음 — 상품명과 사장님이 알려 준 가격만 사실로 씀',
                            'specifications': {k: l[k] for k in ('user_price', 'user_price_note', 'user_price_at') if k in l}}))
    return out


def facts(l, p):
    post = (l.get('usedIn') or [''])[0]
    img = p.get('image_url') or ''
    if not img:
        for cand in (f'images/{post}-thumb-p.webp', f'images/{post}-thumb.webp'):
            if os.path.exists(os.path.join(ROOT, cand)):
                img = '/' + cand
                break
    return {'go': l['go'], 'name': p['name'], 'category': p['category_id'], 'description': p.get('description', ''),
            'specifications': p.get('specifications', {}), 'test_price': [(o.get('merchant'), o.get('price'), o.get('last_checked_at')) for o in p.get('offers', []) if o.get('source_type') == 'public_test'],
            'source': (p.get('sources') or [{}])[0].get('title', ''), 'post': f'https://brandaihub.com/p/{post}/' if post else '',
            'compare': '', 'image': img, 'coupang': l['url']}


def pick():
    log = load(LOG, [])
    cut = (datetime.now(KST) - timedelta(days=REPEAT_DAYS)).isoformat()
    used = {x['go'] for x in log if x.get('at', '') > cut}
    last_cat = log[-1].get('category') if log else ''
    c = [(l, p) for l, p in candidates() if l['go'] not in used and (p.get('hot') or p['category_id'] in ALLOW)]
    if not c:
        raise SystemExit('올릴 쿠팡 상품이 없어요(최근 %d일 모두 사용' % REPEAT_DAYS + ')')
    count = {}
    for x in log:
        count[x['go']] = count.get(x['go'], 0) + 1
    month = datetime.now(KST).month
    season = SEASON.get(month, [])
    c.sort(key=lambda lp: (not lp[1].get('hot'), lp[0].get('addedAt', '') and -int(lp[0].get('addedAt', '0').replace('-', '')), lp[1]['category_id'] == last_cat, lp[1]['category_id'] not in season, count.get(lp[0]['go'], 0), not lp[1].get('image_url')))
    return facts(*c[0])


def run(path):
    g = load(path, None) or {}
    f = next((facts(l, p) for l, p in candidates() if l['go'] == g.get('go')), None)
    if not f:
        raise SystemExit('go 에 맞는 쿠팡 상품이 없어요')
    text = g['text'].strip()
    known = json.dumps(f, ensure_ascii=False)
    for n in re.findall(r'\d[\d,]*\s?원', text + g.get('reply', '')):
        digits = n.replace(',', '').replace('원', '').strip()
        if digits not in known.replace(',', '') and n.strip() not in known:
            raise SystemExit(f"자료에 없는 금액 '{n}' — 시험 수치에 있는 것만 쓰세요")
    if g.get('card') == 'none':  # 텍스트만 올리는 회차 (사장님 지시 2026-12-12: 매번 같은 카드 금지)
        f['image'] = ''
    card = g.get('card') if isinstance(g.get('card'), dict) else {}
    if f['image'] and not (card.get('title') and len(card.get('stats') or []) == 3):
        raise SystemExit('card 가 필요해요: {"title": "제목(줄바꿈 \\n, 2줄 이하)", "stats": [["값","항목"]x3]}')
    ctext = card.get('title', '') + ' ' + ' '.join(v for v, _ in card.get('stats', []))
    for n in re.findall(r'\d[\d,.]*', ctext):
        if n.replace(',', '').rstrip('.') not in known.replace(',', ''):
            raise SystemExit(f"카드에 자료에 없는 숫자 '{n}' — 시험 수치에 있는 것만 쓰세요")
    for t in (text, g.get('reply', ''), ctext):
        m = re.search(BANNED, t)
        if m:
            raise SystemExit(f"금지 표현 '{m.group(0)}'")
    if len(text) > 220:  # 사장님 지시 2026-12-12: 간결하게
        raise SystemExit(f'본문이 너무 길어요({len(text)}자) — 220자 이하로')
    if re.search(r'소비자원|시험|\d+개', text.splitlines()[0]):
        raise SystemExit('첫 줄에 소비자원·시험·N개 금지 — 사람 말로 호기심부터')
    if re.search(r"'(우수|양호|보통)'", text):
        raise SystemExit("'우수'·'양호' 같은 시험 등급 인용 금지 — 쉬운 말로 풀어 쓰기")
    now = datetime.now(KST)
    img = ''
    if f['image']:
        from PIL import Image
        sys.path.insert(0, os.path.dirname(__file__))
        import card as cardmod
        rel = f"images/threads/cpc-{f['go']}-{now.strftime('%Y%m%d%H%M')}.jpg"
        out = os.path.join(ROOT, rel)
        if not os.path.exists(out):
            os.makedirs(os.path.dirname(out), exist_ok=True)
            cardmod.make(os.path.join(ROOT, f['image'].lstrip('/')), out, card['title'], card['stats'], f['name'], '출처: ' + (f['source'] or '한국소비자원'))
            git('pull', '-q', '--rebase', '--autostash')
            git('add', rel)
            git('commit', '-qm', f"스레드 쿠팡글 이미지: {f['go']}" + TRAILER)
            git('push', '-q', 'origin', 'HEAD')
        img = 'https://brandaihub.com/' + rel
        for _ in range(40):
            if ok(img):
                break
            time.sleep(15)
        else:
            raise SystemExit('이미지 배포 확인 실패 — 게시하지 않았어요')
    lead = g.get('reply', '').strip()
    reply = (lead + '\n\n' if lead else '') + f"쿠팡에서 보기 👉 {f['coupang']}\n{NOTICE}"
    post = {'text': text, 'replies': [reply], 'ad': True, 'topic': '쇼핑, 살림템, 추천'}
    if img:
        post['image_url'] = img
    jp = os.path.join(ROOT, '.drafts/threads', now.strftime('%Y-%m-%d') + f"-coupang-{now.strftime('%H%M')}.json")
    json.dump(post, open(jp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    o = subprocess.run([sys.executable, os.path.join(ROOT, '.tools/threads/post.py'), 'post', jp], capture_output=True, text=True)
    if o.returncode:
        raise SystemExit('게시 실패: ' + (o.stdout + o.stderr)[-300:])
    link = json.loads(o.stdout.strip().splitlines()[-1]).get('permalink', '')
    log = load(LOG, [])
    log.append({'at': now.isoformat(), 'go': f['go'], 'name': f['name'], 'category': f['category'], 'hook': text.splitlines()[0], 'permalink': link})
    json.dump(log[-500:], open(LOG, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    with open(os.path.join(ROOT, '.drafts/threads', now.strftime('%Y-%m-%d') + '.md'), 'a', encoding='utf-8') as fp:
        fp.write(f"\n- {now.strftime('%H:%M')} [쿠팡] {text.splitlines()[0]} — {f['name']} — {link}\n")
    git('pull', '-q', '--rebase', '--autostash')
    git('add', '.drafts/threads')
    git('commit', '-qm', f"[CI Skip] 스레드 쿠팡글 기록 {now.strftime('%m-%d %H:%M')}" + TRAILER)
    git('push', '-q', 'origin', 'HEAD')
    print(f"스레드 쿠팡글 {now.strftime('%H')}시: {text.splitlines()[0]} ({f['name']}) — {link}")


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'pick':
        print(json.dumps(pick(), ensure_ascii=False, indent=1))
    elif len(sys.argv) > 2 and sys.argv[1] == 'run':
        run(sys.argv[2])
    else:
        print(__doc__)
