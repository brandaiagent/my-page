# 인수인계 (2026-12-06 밤 작성, 사용 한도 95%로 수요일까지 중단)

> 새 세션은 이 파일을 처음부터 끝까지 읽고 시작한다. 항상 **한국어**로 답한다. 사용자 호칭은 "사장님".
> 이 파일은 공개 저장소에 있으므로 비밀값(키·토큰)을 절대 적지 않는다.

---

## 0. 지금 상태 한 줄
- 2026-12-06 21시 기준 모든 예약 작업(6개)을 **일시정지(enabled=false)** 했다. 12/10 점검 1회성 작업만 켜 둠.
- 재개는 사장님이 "다시 시작" 하면 → 아래 §3 표의 trigger 를 `update_trigger(enabled=true)` 로 켠다. (지우지 말 것 — 기록 유지)

---

## 1. 사이트·저장소

| 사이트 | 로컬 경로 | 도메인 | GitHub | 비고 |
|---|---|---|---|---|
| 쇼핑(본진) | /home/user/my-page | brandaihub.com | brandaiagent/my-page (공개) | 제휴 링크 글은 여기만 |
| 교육 | /home/user/brand-ai-edu | edu.brandaihub.com | brandaiagent/brand-ai-edu | 제휴 링크 금지 |
| 스포츠 | /home/user/brand-ai-sports | sports.brandaihub.com | brandaiagent/brand-ai-sports | 제휴 링크 금지, 선수·로고 사진 금지 |
| 디지털 | /home/user/brand-ai-digital | digital.brandaihub.com | brandaiagent/brand-ai-digital | 제휴 링크 금지 |

- 폴더가 없으면 `add_repo(owner=brandaiagent, repo=..., access=push)` → 안내대로 clone → `register_repo_root`.
- 빌드·배포: 각 저장소에서 `node build.js` (dist/ 는 gitignore) → commit → `git push origin HEAD` → Cloudflare Pages 자동 배포(1~3분).
- 배포 확인: `curl -s -o /dev/null -w '%{http_code}' "https://<도메인>/p/<slug>/?t=$RANDOM"` 200 + `<title>` + 본문 p1 이미지 200.
- 색인 요청: `python3 /home/user/my-page/.tools/indexnow.py <url> [url...]` (4개 도메인 모두 됨, 네이버 서치어드바이저 포함).
- 커밋 메시지 끝에 반드시:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_015aMWXsEAiWVuTqZ8JitoDD
  ```
  (새 세션이면 시스템이 주는 새 Claude-Session 줄을 쓴다. 커밋에 모델 ID 쓰지 말 것.)
- `git checkout -- <파일>` 은 권한 분류기에 막힘 → 되돌릴 땐 Edit 로 직접 고친다.

---

## 2. 글 쓰는 규칙 (핵심만 — 전체는 `/home/user/my-page/.content-guide.md` 필독)

### 공통
- 사실은 **직접 열어 본 자료로만**. 정부 사이트가 막히면 그 발표를 보도한 기사 원문. 확인 안 되는 문장은 삭제. 수치·후기·평점 창작 금지, AggregateRating 금지.
- 분량: **공백 제외 2,500자 이상** (`bash .tools/helpers/count.sh <md>` — 참고자료 섹션 이후는 안 셈).
- 구조: 첫 문단 = 질문에 대한 답(굵게) + `==형광펜==` 1줄 → 표 여러 개 → 본문 사진 1장 → FAQ 3개+ → `## 핵심 요약`(숫자 들어간 완결 문장 3줄) → `## 참고한 자료`(링크 + "확인일 YYYY-MM-DD") → "정보 기준일:" 줄.
- front matter: title, date, updated(지금 KST, 미래 시각 금지), category, description, affiliate, image(`/images/<slug>-thumb-p.webp`), keyword, related, intent, type(`정리` 또는 `추천`), basis.
- 내부 링크: 같은 사이트 기존 글 2개 이상 `/p/<slug>/`.
- 직접 계산한 숫자는 "(직접 계산)" 표기.
- 보도자료 자체 오류(요일 틀림 등)는 고쳐 쓰고 "정보 기준일" 줄에 밝힌다.

### 사진
- Pixabay 만. 브랜드 로고·카드사 로고·선수·구단 로고 보이면 안 됨(확대해서 확인).
- 썸네일 4:5: picks.json `[[slug, "dl/<id>.jpg", 카테고리, "제목1줄\n2줄", "부제", "Brand Ai Agent|Edu|Sports|Digital"]]`
  → `node /home/user/my-page/.tools/photo-thumb.js picks.json outdir` → PIL 로 `images/<slug>-thumb-p.webp`(quality 82).
- 본문 사진: 1200px 폭 webp → `images/<slug>-p1-<단어>.webp`, md 에 `![설명](/images/...)`.
- 사진 도구: `.tools/helpers/pix.py "검색어" 6` (목록), `.tools/helpers/pixget.py <id> out.webp 600 dl/<id>.jpg` (다운로드).
  Pixabay 키는 **저장소에 없음**. `PIXABAY_KEY` 환경변수나 `~/.pixabay_key` 파일이 필요하다. 예전 세션 스크래치패드 `.pixabay_key` 에 있었으니, 없으면 사장님께 키 재입력을 부탁한다(채팅에 붙여달라고 하지 말고, 사장님이 직접 파일로 넣게 안내하거나 환경 설정 안내).

### 자료 찾기 요령 (이 환경에서 되는 것/안 되는 것)
- 되는 곳: KDI 경제교육·정보센터(정부 보도자료 PDF 원문), 언론사 기사, sen.go.kr, assets.msn.com.
- 안 되는 곳: mfds.go.kr, safetykorea.kr, kca.go.kr, korea.kr, law.go.kr, foodsafetykorea.go.kr → 글에 "이 환경에서 접속이 안 돼 KDI 게재 원문으로 확인" 명시.
- KDI 최신 보도자료 목록: `curl -s -A 'Mozilla/5.0' -e https://eiec.kdi.re.kr/ "https://eiec.kdi.re.kr/policy/materialList.do?pp=40&pg=1"`
  → 정규식 `materialView\.do\?num=(\d+)[^"]*">\s*<div class="list_txt">\s*<p>([^<]+)</p>\s*<span>([^<]+)</span>\s*<span>([\d.]+)` 로 번호·제목·기관·날짜.
  검색은 `&search_txt=<urlencode>`.
- PDF 받기: 상세페이지 `materialView.do?num=N` 에서 `callDownload.do?num=N&filenum=k&dtime=...` 추출 → Referer 를 그 상세페이지로 걸고 curl → `pdftotext -layout`. 포스터는 `pdftoppm -r 70 -png`.
- 뉴스 제목: `python3 .tools/helpers/gn.py "검색어"` (구글뉴스, 제목·날짜만). 기사 원문 URL: `python3 .tools/helpers/bn.py "검색어"` (빙뉴스, 한글 짧은 검색어가 잘 됨).
- MSN 기사 본문: `https://assets.msn.com/content/view/v2/Detail/ko-kr/<AA로 시작하는 id>` JSON(body, sourceHref).

### 사이트별
- **쇼핑 정보 글(정리)**: 제휴 링크·상품 버튼 없음. 생활가전 안전, 식품 안전·표시, 리콜, 소비자 피해 예방 등. 같은 날 분야 겹치지 않게.
- **쇼핑 추천 허브(추천)**: 소비자원 비교시험 기반 점수표(`.picks/<slug>.json` + md 의 `<!-- picks -->`). 점수 = 기준별 최저→50, 최고→100 선형 후 가중평균. TOP5 카드 사진은 **시험 모델 그 제품 사진만**. 버튼 2곳(1위). 링크는 사장님이 고른 뒤에만 발급.
- **스포츠**: 최근 48시간 화제 1개, 기사보다 한 단계 더(규정·기록·계산·일정). 예측·배당·토토·사생활·루머 금지. 카테고리 "야구" 등.
- **교육**: 신청·일정·제도 글. **디지털**: AI·앱·서비스 변화 글(카테고리 "AI", "앱").

### 제휴 규칙 (절대)
- 쿠팡 파트너스: 핫딜 배너 + 추천 글 끝에만, 문구 "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다." **애드픽 쿠팡 쓰지 말 것.** 쿠팡 링크는 사장님이 직접 줄 때만.
- 애드픽(ADPICK MCP): `search_products` 로 후보만 보여주고, **사장님이 번호로 고른 뒤에만** `create_affiliate_link`. 한 번에 최대 5개, 한도 우회 금지. 발급 링크는 `.affiliate-links.json` 에 go 값과 함께 저장(ended 표시 링크 사용 금지).
- 정리(정보) 글엔 제휴 링크 없음. 교육·스포츠·디지털엔 제휴 링크 없음.
- 개인정보(사장님 이메일·전화) 외부 전송 금지.

---

## 3. 예약 작업 (전부 이 세션 session_015aMWXsEAiWVuTqZ8JitoDD 로 발사됨)

| trigger_id | 이름 | 시각(KST) | 상태 |
|---|---|---|---|
| trig_01PabqXyVeBZjYFSjKyvnnmR | 블로그 자동 발행 (4개 사이트 1개씩) | 08:37, 20:37 | ⏸ 정지 |
| trig_01D5gFY3gRA9bzQVfqnMrwAE | 발행 알림(TODAY.md 읽어 폰·메일 알림) | 09:41, 21:41 | ⏸ 정지 |
| trig_01UMef1XaLWCBgvzzAT3R5o1 | 쇼핑 정보 글 하루 3개 | 11:23, 16:23, 19:23 | ⏸ 정지 |
| trig_0158MoehoJ3SNzvv2YuLcgGs | 스레드 핫딜 1개 | 12:41 | ⏸ 정지 |
| trig_01TSzwqgAzAxqwcmsGr6UyoG | 스레드 정보글 1개 | 21:13 | ⏸ 정지 |
| trig_016pYpQdFSqPM4Q8jvLmqFBd | 추천 허브 제작 1개 | 14:17 | ⏸ 정지 |
| trig_01U65u9XrkWGbgx6oPv7qFXF | 12/10 실적 점검·5번째 사이트 결정(1회) | 12/10 10:00 | ✅ 켜짐 |


> **2026-12-07 재개 (새 세션 session_01PHERfPz1J93WAnvQr3taWk)**: 위 옛 trigger 들은 새 세션에서 조회되지 않음. 사장님 선택으로 아래를 새로 만듦.
> | trigger_id | 이름 | 시각(KST) | 상태 |
> |---|---|---|---|
> | trig_01YN865KeJr4P4cMuirzNpkw | 블로그 자동 발행 (2026-12-07 하루 4회로 변경, 사이트당 최대 4개) | 08:37, 12:37, 16:37, 20:37 | ✅ |
> | trig_01X3QGr4otg1SNsbZdPiLMVa | 추천 허브 제작 1개 | 14:17 | ✅ |
> | trig_018n7LhUv88pkMPZFN7SvqcZ | 발행 알림 | 09:41, 21:41 | ✅ |
> | trig_01AYXqunME73WDz9t8m9AGbE | 스레드 핫딜 | 12:41 | ⏸ (사장님이 스레드 직접 올림) |
> | trig_016q2eQx76T9N3yP8SwmrkAV | 스레드 정보글 | 21:13 | ⏸ (사장님이 스레드 직접 올림) |
> - 쇼핑 정보 글 하루 3개 작업은 새로 만들지 않음(사장님 선택).
> - Pixabay 키 없음 → 사장님이 환경 변수 PIXABAY_KEY 로 넣기로 안내함. 들어오기 전엔 사진 필요한 글은 초안 보관.
> - 2026-12-07: 사장님 지시("걍 해 저걸로")로 키를 이 컨테이너의 `~/.pixabay_key`(권한 600, 저장소 밖)에 넣음. 작동 확인. **컨테이너가 새로 만들어지면 사라짐** → 그때 키가 없으면 사장님께 환경 설정의 환경 변수 `PIXABAY_KEY` 로 넣어 달라고 요청(키 값은 파일·커밋에 절대 기록 금지).

- 각 작업의 전체 지시문은 `list_triggers` 로 볼 수 있다(지시문 안에 단계·보고 형식이 다 있음).
- 블로그 자동 발행 회차에서: 쇼핑은 그날 정보 글 3개가 이미 나갔으면 건너뛴다(§2 하루 몫).
- 다른 세션에서 재개하면 trigger 가 여전히 옛 세션으로 발사된다. 새 세션에서 받으려면 `update_trigger` 로는 대상 세션을 못 바꾸니, 사장님께 확인 후 새 세션에서 같은 지시문으로 다시 만들고 옛 것은 정지 유지.

---

## 4. 스레드 (@life_tip_hub)
- **2026-12-07 사장님: "쓰레드는 내가 올릴게" → 자동 게시 중단(트리거 정지 유지, 토큰 요청 안 함).**
- 하루 합계 **5개, 전부 제휴글**(2026-12-10 사장님 지시 "하루 5개만, 싹다 제휴글만 쿠팡 위주로"): 쿠팡글 10·15·19·22시 13분(`.tools/threads/coupang.py`, 사장님이 준 쿠팡 링크만, 시험 수치만 사용) + 핫딜 12:41. 정보글 트리거는 일시정지.
- 핫딜: `python3 .tools/threads/hotdeal.py run` (스크립트가 다 함). 광고 표시 "광고 · 구매 시 수수료를 받아요"(본문 끝), topic_tag "핫딜, 쇼핑, 세일", #광고 해시태그 금지. 가격 손대지 말 것.
- 정보글: `{"slug","text","replies"}` JSON 을 손으로 써서 `python3 .tools/threads/info.py run <json>`. 규칙은 `.tools/threads/MASTER.md`. 소재는 이미 발행된 정리 글 중 `.drafts/threads/info-log.json` 에 없는 것.
  - 이미 올림: sns-live-commerce-refund-checklist, norovirus-home-disinfection-bleach, glp1-obesity-drug-overseas-resale-penalty.
  - 다음 후보: kids-winter-clothes-recall-26-products-check, gmo-full-labeling-soy-sauce-oil-2026, kimchi-refrigerator-fire-recall-check.
- 토큰은 프록시가 넣어 줌(코드·파일에 토큰 없음). 대량 메시지·자동 팔로우·좋아요 금지.
- 텔레그램은 취소됨. 홈 상품 그리드·베팅 콘텐츠 없음.

---

## 5. 오늘(12/6) 발행한 것

| 시각 | 사이트 | 제목 | 주소 |
|---|---|---|---|
| 08:45 | 스포츠 | MLB 직장폐쇄 5년 만에 돌입… | sports…/p/mlb-lockout-2026-korean-players-kbo/ |
| 08:45 | 교육 | 정시 무료 상담 어디서?… | edu…/p/jeongsi-free-counseling-briefing-december-2027/ |
| 08:45 | 디지털 | 챗GPT 닷츠로 올리브영·무신사 쇼핑… | digital…/p/chatgpt-dots-shopping-oliveyoung-musinsa/ |
| 11:26 | 쇼핑 정보 | 아이 패딩·장갑·슬라임 등 26개 리콜… | brandaihub.com/p/kids-winter-clothes-recall-26-products-check/ |
| 16:27 | 쇼핑 정보 | 해외에서 사 온 비만치료제, 지인에게 팔거나 나눠 주면 처벌? | brandaihub.com/p/glp1-obesity-drug-overseas-resale-penalty/ |
| 19:28 | 쇼핑 정보 | 간장·물엿·콩기름도 GMO 표시, 12월 31일부터… | brandaihub.com/p/gmo-full-labeling-soy-sauce-oil-2026/ |
| 20:40 | 스포츠 | 원태인 4년 195억, 계약금 100억·연봉 30→10억 구조… | sports…/p/won-taein-samsung-195-contract-breakdown/ |
| 20:41 | 교육 | FSS 어린이 금융스쿨 8기 신청, 12월 14일 마감… | edu…/p/fss-kids-financial-school-8th-apply/ |
| 20:43 | 디지털 | 구글플레이 외부결제 12월 31일부터… | digital…/p/google-play-external-payment-december-31/ |
| 21:13 | 스레드 | 해외여행 가서 비만 주사 사 왔는데… | threads.com/@life_tip_hub/post/Dgm1Gn5FFNX |

- 쇼핑 사이트 글 수: **정리 36편 / 전체 40편**. 재계산: `cd /home/user/my-page && grep -l '^type: "정리"' *.md | wc -l ; grep -l '^title:' *.md | wc -l`
- **애드센스 재신청 조건 = 전체 40편 초과(41편부터).** 다음 쇼핑 글 1개만 더 올리면 "애드센스 재신청 가능" 을 사장님께 알린다. (거절 사유는 '가치가 별로 없는 콘텐츠'였음. 재신청은 사장님이 직접.)
- 주제 기록: `.drafts/topics/2026-12-06.md`, 발행 결과: `.drafts/TODAY.md`.

---

## 6. 사장님 답을 기다리는 것 (재개하면 먼저 물어보기)

> 2026-12-07 새 세션(session_01PHERfPz1J93WAnvQr3taWk)에서 1~3 모두 처리함: 바디워시 Hmall(go: bodywash-flower-milk)·보습크림 SSG 453g(go: moisturizer-cetaphil) 링크 발급·두 허브 발행, 핫딜은 할인율 90% 이상 제외(hotdeal.py). 쇼핑 사이트 전체 42편 → 애드센스 재신청 가능.

1. **바디워시 추천 허브** 초안 `.drafts/bodywash-recommend-2026.md` (+ `.picks/bodywash-recommend-2026.json`, 이미지 준비됨, `[1위 꽃을든남자 우유 바디샤워 보러 가기](LINK_NEEDED)` 2곳).
   애드픽 후보(최대 5개 골라 주면 발급):
   1) Hmall 꽃을든남자 1000ml 17,200원(같은 모델) 2) SSG VBTM 꽃을든남자 18,340원(제품명 접두어 확인 필요) 3) 롯데홈쇼핑 VTM 28,140원(접두어 확인 필요) 4) Hmall 도브 1L 8,010원 5) SSG 도브 1000ml 13,170원 6) G마켓 도브 1000ml×3 17,010원 7) 보리보리 도브 1L 1+1 14,900원
   → 고르면: create_affiliate_link → LINK_NEEDED 교체 → 루트로 이동, date/updated 지금 → build → push → 확인 → `.affiliate-links.json` 저장 → `hub-candidates.md` 5번 "발행" 표시.
2. **보습크림 허브 링크**: 세타필(G마켓 22,350원 / SSG 28,710원), 이니스프리(11번가 22,800원 / SSG 26,600원 / G마켓 35,340원).
3. **핫딜 필터**: 이유몰 90% 넘게 할인된 건강식품(92%, 94% 두 번 나옴)을 핫딜에서 뺄지.

---

## 6-1. 2026-12-07 제휴 링크 작업
- 추천 허브 6개 TOP 5 전부 링크 연결(사장님 제공 쿠팡 파트너스 + 토스쇼핑 쉐어링크 1개 + 애드픽). 점수표 아래에 쿠팡·토스 고지 문구.
- 쿠팡·토스 원문 규정은 이 환경에서 접속 불가로 미확인 → 사장님께 원문 요청 중. 확인 전엔 쿠팡·토스 상품 사진 넣지 않음, 새 링크 추가 보류.
- 사진 없는 카드 8개: 필터119·메이저필터·베스트필터, 신일전자·곰표한일전자(탄소매트), 신일전자·미로·르젠(가습기). '인터넷 아무 사진' 금지(저작권) — 판매처·제조사 시험 모델 이미지만.
- 애드픽 매체관리에 brandaihub.com 등록 완료(사장님, 12/7). 광고 표기는 최상단(제목 위) 확인.

## 6-2. 2026-12-07 기타
- 환경(Default) 허용 주소 추가: assets.msn.com, eiec.kdi.re.kr, en.wikipedia.org, news.google.com, www.bing.com (gn.py·bn.py·MSN·KDI 정상). www.premierleague.com·www.bbc.com·www.skysports.com 는 환경 서비스가 거부(셋 중 일부) — 한꺼번에 넣으면 전체 실패하니 나눠서.
- 제휴 링크 /go/ 중간 페이지: 노써치식 안내(제휴 고지·구매 전 확인) 후 3초 자동 이동, 정지 버튼 없음(사장님 지시).
- 커뮤니티 칸(사이트별 1개): 보류. 안 A=카카오 오픈채팅·네이버 카페 연결, 안 B=사이트 내 게시판(Cloudflare D1 필요, 승인제).
- 스포츠 '이강인 베티스 5-6' 글: 사장님이 보류시킴(쓰라고 하면 작성).

## 7. 남은 할 일 (우선순위)
1. 12/10 점검(1회성 trigger 가 알려줌): 애드픽 실적(get_my_performance 11/26~12/10), 4개 사이트 글 수, 사장님께 **서치콘솔·네이버 서치어드바이저 캡처 요청** → 색인 속도 보고 사이트당 하루 발행 수 조절(가이드 '속도 조절'), 5번째 사이트 분야(정부 지원금·생활 행정 / 육아·출산 / 자동차 생활) 결정.
2. 애드센스 재신청 안내(쇼핑 41편 되면).
3. 대방어 글이 제휴 링크 단 뒤 검색 노출에서 사라졌던 건 재확인(서치콘솔 캡처로). 필요하면 대방어 추천 글 따로.
4. 미룬 것: 로봇청소기 구독 글 공식자료 중심 재작성, 무선청소기 비교자료 확인 후 허브 여부, 옛 글 `## 핵심 요약` 채우기, 교육·스포츠·디지털 허브 기능 이식.

---

## 8. 하면 안 되는 것 (요약)
- 비밀값을 파일·저장소·환경변수 설정에 쓰기 / 사장님께 토큰을 채팅에 붙여 달라 하기. Cloudflare·Gemini 자격증명 폼은 사장님이 "제미나이 연동하자" 할 때만.
- 미래 시각 date, 확인 안 된 사실, 로고·선수 사진, 시험 모델 아닌 제품 사진.
- 사장님 선택 없이 애드픽 링크 발급, 애드픽 쿠팡 사용, 정보 글에 제휴 링크.
- 스레드 하루 5개 초과, 자동 팔로우·좋아요·대량 메시지.
- 예약 작업 삭제(정지만).

> 2026-12-07: 사장님 요청으로 Default 환경 네트워크를 **전체 허용(unrestricted)** 으로 변경. 연합뉴스·뉴시스·한국경제·다음·네이버뉴스·지디넷·전자신문·KBO·LG전자 접속 확인. 식약처·농사로·소비자24는 해외 접속 차단(연결 끊김)이라 여전히 안 열림 → 보도 기사·정책브리핑으로 대조.
