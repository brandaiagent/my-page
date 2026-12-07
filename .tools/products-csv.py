#!/usr/bin/env python3
"""상품 CSV 일괄 등록/내보내기.
  내보내기: python3 .tools/products-csv.py export 상품.csv   (엑셀에서 열어 고치는 양식)
  등록:     python3 .tools/products-csv.py import 상품.csv   (같은 slug는 해당 칸만 고침, 없으면 새로 만듦. 기존 칸은 지우지 않음)
빈 칸은 '모름'으로 두고 값을 지어내지 않습니다. 제휴 링크는 사장님이 고른 것만 넣습니다."""
import csv,json,os,sys,datetime,re
D='data/products'
_C=json.load(open('data/categories.json'))
SPEC=list(dict.fromkeys([f['k'] for c in _C for f in c['fields'] if f['k'] not in (c.get('derived') or {})]+['air_purifier_combo','safety_pass']))
TEXT={f['k'] for c in _C for f in c['fields'] if f.get('grade') or not f.get('u')}|{'humidification_ml_h'}
COLS=['slug','name','brand','model','category_id','description']+SPEC+['price','merchant','price_checked_at','affiliate_url','official_url','source_title','source_url','source_published','verification_status']
def num(v):
    try: return int(v) if re.fullmatch(r'-?\d+',v) else float(v)
    except: return v
def export(fn):
    with open(fn,'w',newline='',encoding='utf-8-sig') as f:
        w=csv.DictWriter(f,COLS);w.writeheader()
        for n in sorted(os.listdir(D)):
            p=json.load(open(os.path.join(D,n)));o=(p.get('offers') or [{}])[0];s=(p.get('sources') or [{}])[0]
            r={k:p.get(k,'') for k in COLS[:6]};r.update({k:p['specifications'].get(k,'') if p['specifications'].get(k) is not None else '' for k in SPEC})
            r.update(price=o.get('price',''),merchant=o.get('merchant',''),price_checked_at=o.get('last_checked_at',''),affiliate_url=o.get('affiliate_url',''),official_url=p.get('official_url',''),source_title=s.get('title',''),source_url=s.get('source_url',''),source_published=s.get('published',''),verification_status=p.get('verification_status',''))
            w.writerow(r)
    print('내보냄:',fn)
def imp(fn):
    today=(datetime.datetime.utcnow()+datetime.timedelta(hours=9)).date().isoformat();made=upd=0
    for r in csv.DictReader(open(fn,encoding='utf-8-sig')):
        r={k:(v or '').strip() for k,v in r.items()}
        if not re.fullmatch(r'[a-z0-9-]+',r.get('slug','')): print('건너뜀(slug 형식):',r.get('slug'));continue
        fp=os.path.join(D,r['slug']+'.json')
        p=json.load(open(fp)) if os.path.exists(fp) else {'id':r['slug'],'slug':r['slug'],'specifications':{},'offers':[],'price_history':[],'sources':[],'related_posts':[],'notes':[],'image_url':'','official_url':'','created_at':today,'verification_status':'unverified'}
        new=not os.path.exists(fp)
        for k in COLS[:6]:
            if r.get(k): p[k]=r[k]
        for k in SPEC:
            if r.get(k): p['specifications'][k]={'true':True,'false':False}.get(r[k].lower(),r[k] if k in TEXT else num(r[k]))
        if r.get('official_url'): p['official_url']=r['official_url']
        if r.get('price'):
            o={'merchant':r.get('merchant') or '미기재','price':num(r['price']),'currency':'KRW','affiliate_url':r.get('affiliate_url',''),'source_type':next((x.get('source_type') for x in p['offers'] if x.get('merchant')==(r.get('merchant') or '미기재')),'manual'),'last_checked_at':r.get('price_checked_at') or today}
            p['offers']=[o]+[x for x in p['offers'] if x.get('merchant')!=o['merchant']]
            h={'merchant':o['merchant'],'observed_price':o['price'],'observed_at':o['last_checked_at'],'source':r.get('source_url','')}
            if h not in p['price_history']: p['price_history'].append(h)
        if r.get('source_url') and not any(s.get('source_url')==r['source_url'] for s in p['sources']):
            p['sources'].append({'source_url':r['source_url'],'source_type':'manual_doc','title':r.get('source_title') or r['source_url'],'published':r.get('source_published',''),'checked_at':today,'verification_status':r.get('verification_status') or 'unverified'})
        if r.get('verification_status') in ('verified','partially_verified','unverified','expired'): p['verification_status']=r['verification_status']
        if not p['sources']: p['verification_status']='unverified'
        p['updated_at']=today
        json.dump(p,open(fp,'w'),ensure_ascii=False,indent=1);made+=new;upd+=not new
    print(f'새로 {made}개, 고침 {upd}개')
{'export':export,'import':imp}[sys.argv[1]](sys.argv[2])
