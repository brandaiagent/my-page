#!/usr/bin/env python3
"""키워드 고르기: 수요는 많고 경쟁은 낮은 롱테일 찾기 (네이버 검색광고 API 키 없이 쓰는 근사치)

사용법: python3 .tools/kw-score.py 씨앗키워드1 [씨앗2 ...] [--top 15]
수요(0~10): 네이버·구글 자동완성에 뜨는지·순위, 그 키워드 자체의 하위 자동완성 개수.
경쟁(0~10): 네이버 블로그 탭 상위 10개 중 제목에 키워드 단어가 다 들어간 글 수(최적화된 경쟁 글) + 최근 7일 안 글 수.
추천 = 수요 - 경쟁. 월간 검색수 실측이 필요하면 naver-volume.py(검색광고 API 키 필요)로 확인.
"""
import json, re, sys, time, urllib.parse, urllib.request
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'ko-KR'})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode('utf-8', 'ignore')


def naver_ac(q):
    try:
        d = json.loads(get('https://ac.search.naver.com/nx/ac?' + urllib.parse.urlencode({'q': q, 'con': 1, 'frm': 'nv', 'ans': 2, 'r_format': 'json', 'r_enc': 'UTF-8', 'st': 100})))
        return [x[0] for x in d['items'][0]]
    except Exception:
        return []


def google_ac(q):
    try:
        return json.loads(get('https://suggestqueries.google.com/complete/search?' + urllib.parse.urlencode({'client': 'firefox', 'hl': 'ko', 'q': q})))[1]
    except Exception:
        return []


def blog_comp(q):
    try:
        h = get('https://search.naver.com/search.naver?' + urllib.parse.urlencode({'ssc': 'tab.blog.all', 'query': q}))
    except Exception:
        return None, None
    titles = [re.sub(r'</?mark>', '', t) for t in re.findall(r'"title"\s*:\s*"([^"]{8,120})"', h) if '블로그' not in t][:10]
    words = [w for w in q.split() if len(w) >= 2]
    exact = sum(1 for t in titles if all(w in t.replace(' ', '') or w in t for w in words))
    recent = len(re.findall(r'"?(\d)일 전', h[:200000]))
    return exact, min(recent, 10)


def main():
    a = sys.argv[1:]
    top = 15
    if '--top' in a:
        i = a.index('--top'); top = int(a[i + 1]); a = a[:i] + a[i + 2:]
    cands = {}
    for seed in a:
        n, g = naver_ac(seed), google_ac(seed)
        for rank, k in enumerate(n):
            cands.setdefault(k, {'n': 99, 'g': 99})['n'] = min(cands.get(k, {'n': 99})['n'], rank)
        for rank, k in enumerate(g):
            cands.setdefault(k, {'n': 99, 'g': 99})['g'] = min(cands.get(k, {'g': 99})['g'], rank)
        for k in (n[:4] + g[:4]):  # 한 단계 더 펼치기
            for rank, k2 in enumerate(naver_ac(k + ' ')):
                if k2 not in cands:
                    cands[k2] = {'n': 10 + rank, 'g': 99}
            time.sleep(0.3)
    rows = []
    for k, v in list(cands.items())[:60]:
        if len(k.split()) < 2 or re.search(r'[a-z]{3,}', k):  # 한 단어(경쟁 셈)·영문 쇼핑몰/브랜드명 제외 → 롱테일만
            continue
        sub = len(naver_ac(k + ' '))
        dem = (4 if v['n'] < 10 else 2 if v['n'] < 20 else 0) + (3 if v['g'] < 10 else 0) + min(sub, 8) * 3 / 8
        ex, rc = blog_comp(k)
        if ex is None:
            continue
        comp = ex * 0.7 + rc * 0.3
        rows.append((round(dem - comp, 1), round(dem, 1), round(comp, 1), ex, rc, k))
        time.sleep(0.6)
    rows.sort(reverse=True)
    print('추천 | 수요 | 경쟁 | 제목일치/10 | 최근7일 | 키워드')
    for r in rows[:top]:
        print(' | '.join(map(str, r)))


if __name__ == '__main__':
    main()
