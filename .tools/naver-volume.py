#!/usr/bin/env python3
"""네이버 검색광고 키워드 도구로 실제 월간 검색수 조회

사용법: python3 naver-volume.py 키워드1 키워드2 ... [--related N]
  --related N : 입력 키워드마다 연관 키워드 상위 N개도 함께 보여 줌 (기본 0)
환경 변수(값은 코드·저장소에 쓰지 않는다): NAVER_AD_CUSTOMER_ID, NAVER_AD_ACCESS_LICENSE, NAVER_AD_SECRET_KEY
출력: 키워드 | PC 월간 | 모바일 월간 | 합계 | 경쟁 정도(광고 기준 높음/중간/낮음)
※ 월간 검색수는 최근 30일 기준 네이버 검색광고 제공 값. 10 미만은 "< 10" 으로 옴.
"""
import base64, hashlib, hmac, json, os, sys, time, urllib.parse, urllib.request

BASE = "https://api.searchad.naver.com"


def call(uri, params):
    cid, lic, sec = (os.environ.get(k) for k in ("NAVER_AD_CUSTOMER_ID", "NAVER_AD_ACCESS_LICENSE", "NAVER_AD_SECRET_KEY"))
    if not (cid and lic and sec):
        raise SystemExit("환경 변수 NAVER_AD_CUSTOMER_ID / NAVER_AD_ACCESS_LICENSE / NAVER_AD_SECRET_KEY 가 필요합니다")
    ts = str(int(time.time() * 1000))
    sig = base64.b64encode(hmac.new(sec.encode(), f"{ts}.GET.{uri}".encode(), hashlib.sha256).digest()).decode()
    req = urllib.request.Request(BASE + uri + "?" + urllib.parse.urlencode(params),
                                 headers={"X-Timestamp": ts, "X-API-KEY": lic, "X-Customer": cid, "X-Signature": sig})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())


def num(v):
    return 5 if v == "< 10" else int(v)


def lookup(keywords, related=0):
    out = []
    for i in range(0, len(keywords), 5):  # 한 번에 최대 5개
        chunk = keywords[i:i + 5]
        d = call("/keywordstool", {"hintKeywords": ",".join(k.replace(" ", "") for k in chunk), "showDetail": 1})["keywordList"]
        want = {k.replace(" ", ""): k for k in chunk}
        for row in d:
            rk = row["relKeyword"]
            if rk in want:
                out.append((want[rk], row, True))
        if related:
            others = [r for r in d if r["relKeyword"] not in want]
            others.sort(key=lambda r: -(num(r["monthlyPcQcCnt"]) + num(r["monthlyMobileQcCnt"])))
            out += [(r["relKeyword"], r, False) for r in others[:related * len(chunk)]]
        time.sleep(0.3)
    return out


if __name__ == "__main__":
    a = sys.argv[1:]
    rel = 0
    if "--related" in a:
        j = a.index("--related"); rel = int(a[j + 1]); a = a[:j] + a[j + 2:]
    for k, r, mine in lookup(a, rel):
        pc, mo = r["monthlyPcQcCnt"], r["monthlyMobileQcCnt"]
        print(f"{'*' if mine else ' '} {k} | PC {pc} | 모바일 {mo} | 합계 {num(pc)+num(mo)} | 경쟁 {r.get('compIdx')}")
