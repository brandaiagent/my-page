"""4개 사이트 글끼리 주제어가 겹치는 다른 사이트 글을 찾아 각 저장소 crosslinks.json 에 저장 (글당 최대 2개).
사용법: python3 .tools/crosslinks.py  (4개 저장소가 /home/user 아래 있어야 함) → 각 저장소에서 build·commit."""
import os, re, json, hashlib, unicodedata
BASE = '/home/user'
SITES = {'my-page': ('쇼핑', 'https://brandaihub.com'), 'brand-ai-edu': ('교육', 'https://edu.brandaihub.com'),
         'brand-ai-sports': ('스포츠', 'https://sports.brandaihub.com'), 'brand-ai-digital': ('디지털', 'https://digital.brandaihub.com')}
STOP = set('추천 비교 방법 정리 확인 기준 이유 2026년 2025년 2027년 2026 2027 top 소비자원 시험 점수표 제품 고르는 가지 주의 차이 신청 일정 총정리 무엇 언제 얼마 이렇게 바뀐 달라진 꼭 알아야 할 것 체크 가이드 후기 사용법 가격 기간 무료 계산 계산법 다른 플러스 신고 적발 조건 서비스 예약 허용 금지 정부 가이드라인 출시 마감 지원 뜻 의미 이유 정리 총정리'.split())


def field(t, k):
    m = re.search(rf'^{k}:\s*"?(.*?)"?\s*$', t, re.M)
    return m.group(1) if m else ''


def slug(name):
    b = unicodedata.normalize('NFC', name[:-3])
    return b.lower() if re.match(r'^[a-z0-9][a-z0-9_-]*$', b, re.I) else 'post-' + hashlib.sha1(b.encode()).hexdigest()[:8]


def words(s):
    s = re.sub(r'[^0-9a-z가-힣\s]', ' ', s.lower())
    out = set()
    for w in s.split():
        w = re.sub(r'(으로|에서|하는|하기|이란|란|의|은|는|이|가|을|를|과|와|도)$', '', w)
        if len(w) >= 2 and w not in STOP and not re.search(r'\d', w):
            out.add(w)
    return out


posts = []
for r, (label, url) in SITES.items():
    d = os.path.join(BASE, r)
    for f in sorted(os.listdir(d)):
        if not f.endswith('.md') or f.lower().startswith('readme'):
            continue
        t = open(os.path.join(d, f), encoding='utf-8').read()
        if not t.startswith('---'):
            continue
        title = field(t, 'title')
        if not title:
            continue
        kw = words(field(t, 'keyword') + ' ' + field(t, 'related') + ' ' + title)
        posts.append({'repo': r, 'site': label, 'url': f"{url}/p/{slug(f)}/", 'slug': slug(f), 'title': title, 'w': kw})

res = {r: {} for r in SITES}
for p in posts:
    cands = []
    for q in posts:
        if q['repo'] == p['repo']:
            continue
        common = p['w'] & q['w']
        if len(common) >= 2:
            cands.append((len(common), q, sorted(common)))
    cands.sort(key=lambda c: -c[0])
    picked, seen = [], set()
    for sc, q, common in cands:
        if q['url'] in seen:
            continue
        picked.append({'site': q['site'], 'url': q['url'], 'title': q['title'], 'why': common[:4]})
        seen.add(q['url'])
        if len(picked) == 2:
            break
    if picked:
        res[p['repo']][p['slug']] = picked
for r in SITES:
    json.dump(res[r], open(os.path.join(BASE, r, 'crosslinks.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(r, len(res[r]), '/', sum(1 for p in posts if p['repo'] == r))
