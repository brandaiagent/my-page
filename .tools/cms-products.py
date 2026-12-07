#!/usr/bin/env python3
"""data/categories.json 을 읽어 admin/cms-config.yml 의 상품 메뉴(분류마다 하나)를 다시 만듭니다. 새 분류를 추가한 뒤 실행."""
import json
cats=json.load(open('data/categories.json'))
y=open('admin/cms-config.yml').read()
y=y[:y.index('\n  # BRANDAI HUB 2.0 상품 데이터')]
head='''      - {label: "주소 이름(slug, 영어 소문자·하이픈, 만든 뒤 바꾸지 마세요)", name: slug, widget: string}
      - {label: "id(주소 이름과 같게)", name: id, widget: string}
      - {label: 상품명, name: name, widget: string}
      - {label: 브랜드, name: brand, widget: string}
      - {label: 모델명, name: model, widget: string}
      - {label: 분류, name: category_id, widget: hidden, default: %s}
      - {label: 설명, name: description, widget: text}
      - {label: "사진(시험한 그 모델 사진만, /images/...)", name: image_url, widget: string, required: false}
      - {label: "이런 분께(한 줄)", name: fit, widget: string, required: false}
      - {label: "아쉬운 점(한 줄)", name: con, widget: string, required: false}
'''
tail='''      - {label: 참고 메모, name: notes, widget: list, required: false}
      - {label: 제조사 공식 페이지, name: official_url, widget: string, required: false}
      - label: "제휴 링크(사장님이 고른 것만)"
        name: affiliate
        widget: object
        required: false
        fields:
          - {label: "링크 이름(상품명 (판매처))", name: label, widget: string}
          - {label: 링크 주소, name: url, widget: string}
          - {label: "/go/ 이름(.affiliate-links.json 의 go 값)", name: go, widget: string, required: false}
          - {label: 판매처, name: merchant, widget: string}
          - {label: "고지 문구(쿠팡은 파트너스 문구 그대로)", name: notice, widget: string}
          - {label: 등록일, name: added_at, widget: string, required: false}
      - label: 판매처·가격
        name: offers
        widget: list
        required: false
        fields:
          - {label: 판매처, name: merchant, widget: string}
          - {label: "가격(원)", name: price, widget: number, value_type: int}
          - {label: 통화, name: currency, widget: hidden, default: KRW}
          - {label: "제휴 링크", name: affiliate_url, widget: string, required: false}
          - {label: 출처 종류, name: source_type, widget: select, options: [public_test, maker, affiliate_feed, manual]}
          - {label: "가격 확인일(예: 2026-12-07)", name: last_checked_at, widget: string}
      - label: 가격 기록
        name: price_history
        widget: list
        required: false
        fields:
          - {label: 판매처, name: merchant, widget: string}
          - {label: "가격(원)", name: observed_price, widget: number, value_type: int}
          - {label: 확인일, name: observed_at, widget: string}
          - {label: 출처 주소, name: source, widget: string}
      - label: 출처
        name: sources
        widget: list
        fields:
          - {label: 자료 이름, name: title, widget: string}
          - {label: 주소, name: source_url, widget: string}
          - {label: 종류, name: source_type, widget: select, options: [public_test, maker, manual_doc, affiliate_feed]}
          - {label: 발표일, name: published, widget: string, required: false}
          - {label: 확인일, name: checked_at, widget: string}
          - {label: 검증 상태, name: verification_status, widget: select, options: [verified, partially_verified, unverified, expired]}
      - {label: "관련 글 주소 이름", name: related_posts, widget: list, required: false}
      - {label: 검증 상태, name: verification_status, widget: select, options: [verified, partially_verified, unverified, expired], default: unverified}
      - {label: 등록일, name: created_at, widget: string}
      - {label: 수정일, name: updated_at, widget: string}
'''
out='\n  # BRANDAI HUB 2.0 상품 데이터 (data/products/*.json) — 분류마다 메뉴 하나. .tools/cms-products.py 가 만듭니다.\n'
for c in cats:
    out+=f'''  - name: products_{c["id"]}
    label: "상품: {c["name"]}"
    label_singular: "{c["name"]}"
    folder: data/products
    extension: json
    format: json
    create: true
    filter: {{field: category_id, value: {c["id"]}}}
    identifier_field: name
    slug: "{{{{fields.slug}}}}"
    summary: "{{{{name}}}} · {{{{verification_status}}}}"
    fields:
'''+head%c["id"]+'''      - label: 사양·시험값
        name: specifications
        widget: object
        fields:
'''
    for f in c['fields']:
        if f['k'] in (c.get('derived') or {}): continue
        lab=f['l']+(f" ({f['u']})" if f.get('u') else '')
        if f.get('bool'): w='widget: boolean, default: false'
        elif f.get('bin'): w='widget: select, options: [기준 충족, 기준 미달]'
        elif f.get('grade'): w='widget: select, options: [상대적 우수, 우수, 양호, 보통, 미흡]'
        elif f['k']=='humidifier_type': w='widget: select, options: [초음파식, 가열식, 복합식, 기화식]'
        elif f.get('u') and f['k']!='humidification_ml_h': w='widget: number, value_type: float'
        else: w='widget: string'
        out+=f'          - {{label: "{lab}", name: {f["k"]}, {w}, required: false}}\n'
    if c['id']=='humidifier': out+='          - {label: 공기청정 겸용, name: air_purifier_combo, widget: boolean, default: false}\n'
    if c['id']=='air_filter': out+='          - {label: 금지 성분 MIT 검출, name: mit_detected, widget: boolean, default: false}\n'
    out+='          - {label: 안전성 기준 적합, name: safety_pass, widget: boolean, default: true}\n'+tail
open('admin/cms-config.yml','w').write(y+out)
print('상품 메뉴', len(cats), '개')
