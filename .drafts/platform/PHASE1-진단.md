# BRANDAI HUB 2.0 — PHASE 1 진단·백업 보고 (2026-12-07)

## 1. 현재 시스템 (바꾸지 않고 유지할 것)

| 항목 | 현재 방식 |
|---|---|
| 사이트 생성 | 자체 `build.js`(Node + marked) → `dist/` 정적 HTML. 프레임워크 없음 |
| 배포 | GitHub `main` push → Cloudflare Pages 자동 배포 (저장소 4개: my-page·brand-ai-edu·brand-ai-sports·brand-ai-digital) |
| 글 저장 | 저장소 맨 위 `<slug>.md` (frontmatter). 주소 = `/p/<파일이름>/` |
| CMS | Decap CMS `/admin/` (GitHub 로그인) |
| 서버 기능 | `functions/_middleware.js`(옛 주소 301), `functions/api/hotdeals.js`(애드픽 공개 핫딜, 1시간 캐시) |
| 데이터베이스 | 없음 (D1·KV 연결 없음) |
| 광고 | AdSense 코드(head) + `ads.txt` (승인 심사 중) |
| 제휴 | `.affiliate-links.json` → `/go/<이름>/` 이동 페이지(robots 차단·noindex) |
| SEO | 글마다 canonical·JSON-LD·OG, sitemap.xml, feed.xml(noindex), llms.txt, robots.txt(AI 학습봇 차단), IndexNow |
| 검색 | `/search/` (search.json, 브라우저 검색) |
| 자동 게시 | Claude 예약 작업(정기·보강·속보·발행알림) — 저장소 밖 |

## 2. 기존 주소 기준 목록

- 파일: `.drafts/platform/url-baseline-2026-12-07.csv` — sitemap 주소 **159개** (쇼핑 56, 스포츠 36, 교육 35, 디지털 32)
- 점검 결과: 159개 모두 200, canonical = 자기 주소, noindex 없음
- sitemap 밖 주요 경로: `/hotdeals/`(noindex), `/search/`, `/go/*`(차단), `/admin/`, `/city/`, `/api/hotdeals`, `/feed.xml`, `/llms.txt`, `/ads.txt`, `/finder/`→`/hotdeals/` 301
- **변경 전후 비교:** `python3 .tools/url-check.py` → 사라진 주소·상태·canonical·robots 변화를 출력. 모든 배포 전후에 실행.

## 3. 백업·복구

| 방법 | 내용 |
|---|---|
| Git 기록 | 백업 시점 커밋: my-page `7fcccb6`, edu `5318ebd`, sports `e00d9d5`, digital `193a8a0` |
| 복구 | Cloudflare Pages 대시보드 → 배포 목록에서 이전 배포 "롤백"(즉시), 또는 해당 커밋으로 되돌림 |
| 백업 태그 | GitHub 태그 push는 이 환경에서 막혀 있음(403) → 커밋 번호로 대신 기록 |

## 4. 테스트 환경

- 브랜치 `platform-dev` → **https://platform-dev.my-page-eyb.pages.dev/** (확인 완료: 200, `x-robots-tag: noindex`라 검색 노출 없음)
- 새 기능은 이 브랜치에서 먼저 만들고 확인 → 사장님 승인 후 `main`에 합침

## 5. 마스터 지시와 현재 규칙이 부딪치는 부분 (승인 필요)

1. **메인페이지 개편(4번) vs 메인 전면 교체 금지(9번)** → 기존 메인 유지, 새 진입 영역을 위에 덧붙이는 방식 제안
2. **AdSense 승인 전** → 이전에 '가치 없는 콘텐츠' 지적. 얇은 상품 목록 페이지가 늘면 심사에 불리 → 새 플랫폼 페이지는 승인 전까지 noindex 또는 테스트 환경에만 두기 제안
3. **상품 데이터·가격** → 지금 합법적으로 쓸 수 있는 출처: 소비자원 비교시험(이미 글에 쓴 가습기 13·공기청정기 필터 20·보습크림 8·층간소음매트 8 등), 제조사 공식 페이지, 애드픽 피드. 쿠팡 파트너스 API·네이버 브랜드커넥트는 사장님 계정 연동 필요. 무단 크롤링 금지 → 가격 추적은 초기엔 "확인일 표시 + 수동/제휴 피드"만 가능
4. **제휴 링크 규칙** → 기존 규칙(사장님이 고른 뒤에만 발급, 쿠팡은 사장님 제공 시만)을 추천 엔진에도 그대로 적용
5. **관리자** → 새 비밀번호 체계 대신, 이미 GitHub 로그인으로 보호되는 Decap CMS에 '상품' 메뉴를 추가하는 방식 제안(추가 비용·비밀값 없음). D1이 필요한 클릭 기록·가격 이력은 PHASE 5·7에서 Cloudflare 대시보드 설정과 함께

## 6. 예상 운영비

| 항목 | 무료 범위 | 예상 |
|---|---|---|
| Cloudflare Pages·Functions | 요청 10만/일 | 0원 |
| D1 | 읽기 500만/일, 5GB | 0원 |
| KV | 읽기 10만/일 | 0원 |
| Workers AI | 1만 뉴런/일 | 0원(초과 시 AI 없이 기본 검색만) |
| 합계 | | **월 0원 예상** (5만 원 한도 안) |

## 7. 제안 순서 (각 단계 테스트 환경 확인 → 승인 → 반영)

| PHASE | 내용 | 기존 주소 영향 |
|---|---|---|
| 2 | 상품 데이터 파일(`products/*.json`, CSV 일괄 등록) + CMS 상품 메뉴. 첫 데이터: 소비자원 시험 상품 | 없음 |
| 3 | 새 경로 `/products/<slug>/`, `/compare/` (모바일 카드형 비교) | 새 주소만 추가 |
| 3-1 | 계산기 `/tools/` (가습기 전기요금·공기청정기 유지비) | 새 주소만 추가 |
| 4 | 자연어 추천 `/ai/` (등록 상품 안에서만, 규칙 점수 + Workers AI 선택) | 새 주소만 추가 |
| 5 | 관심 상품·최근 비교(브라우저 저장), 가격 이력(D1) | 없음 |
| 6 | 기존 글 ↔ 비교·계산기 내부 링크 | 기존 글 본문에 링크 추가(주소 변화 없음) |
| 7 | 제휴 클릭 집계, 광고 영역 | 없음 |
| 8 | 성능·보안·모바일 점검 | 없음 |

## 8. 사장님 결정 (2026-12-07)
- 새 페이지 검색 노출: **바로 노출** (sitemap 포함, index)
- 메인: **기존 유지 + 진입 영역 덧붙이기**
- 관리: **기존 /admin 에 '상품' 메뉴 추가**

## 9. 진행 현황
| 단계 | 상태 | 비고 |
|---|---|---|
| PHASE 1 | 완료 | 주소 159개 기준 목록, `.tools/url-check.py`, 테스트 환경 |
| PHASE 2 | 테스트 환경 완료 | `data/products/*.json` 13개(소비자원 가습기), `data/categories.json`, /admin 상품 메뉴, `.tools/products-csv.py`(export/import, 왕복 검증) |
| PHASE 3 | 테스트 환경 완료 | `/products/`, `/products/<slug>/` 13개, `/compare/humidifier/`(2~5개 선택·정렬·방식 필터·정렬 기억), `/tools/`, `/tools/humidifier-electricity/` |
| 운영 반영 | 완료 (12-07) | 사장님 승인. 기존 159개 문제 0, 새 주소 17개, indexnow 완료 |
| PHASE 6 일부 | 완료 | 가습기 글 4개 링크, 메인 진입 영역(핫딜 아래) |
| 2026-12-08 운영 반영 | 완료 | 5개 분류 44개(가습기13·탄소매트10·바디워시10·보습크림8·의류관리기3), 분류 공통 엔진, 분류별 /admin 메뉴, 디자인 사이트 색 통일, 핫딜 띠 개편. 기존 159개 문제 0, 새 주소 52개, indexnow 58건 |
| 다음 후보 | 대기 | 공기청정기 호환필터 20개(원자료 확인 필요), 층간소음매트(등급형), 모션데스크 7종(12/8 글과 함께), AI 추천(/ai/), 관심 상품 저장 |
