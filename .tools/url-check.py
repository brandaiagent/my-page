#!/usr/bin/env python3
"""기존 주소 보호 점검: 4개 사이트 sitemap의 모든 주소를 열어 기준 목록(.drafts/platform/url-baseline-*.csv)과 비교.
사용: python3 .tools/url-check.py [기준csv]   → 사라진 주소, 200이 아닌 주소, canonical/robots/제목 변화를 출력"""
import urllib.request,re,csv,sys,ssl,os,glob,concurrent.futures as cf
ctx=ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt') if os.path.exists('/root/.ccr/ca-bundle.crt') else None
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 url-check'}),timeout=30,context=ctx)
        return r.status,r.read().decode('utf-8','ignore')
    except urllib.error.HTTPError as e: return e.code,''
    except Exception: return 0,''
base=sys.argv[1] if len(sys.argv)>1 else sorted(glob.glob(os.path.join(os.path.dirname(__file__),'..','.drafts','platform','url-baseline-*.csv')))[-1]
old={r['url']:r for r in csv.DictReader(open(base))}
def chk(u):
    st,h=get(u)
    c=re.search(r'rel="canonical" href="([^"]+)"',h);rb=re.search(r'name="robots" content="([^"]+)"',h);t=re.search(r'<title>(.*?)</title>',h,re.S)
    return u,str(st),c.group(1) if c else '',rb.group(1) if rb else '',t.group(1).strip() if t else ''
now_sitemap=set()
for s in sorted({r['site'] for r in old.values()}):
    _,x=get(f'https://{s}/sitemap.xml'); now_sitemap|=set(re.findall(r'<loc>(.*?)</loc>',x))
with cf.ThreadPoolExecutor(8) as ex: res=list(ex.map(chk,sorted(old)))
prob=0
for u,st,c,rb,t in res:
    o=old[u];msg=[]
    if st!='200': msg.append(f'상태 {st}')
    if c!=o['canonical']: msg.append(f'canonical {o["canonical"]} → {c}')
    if rb!=o['robots']: msg.append(f'robots {o["robots"]} → {rb}')
    if u not in now_sitemap: msg.append('sitemap에서 빠짐')
    if msg: prob+=1;print('✗',u,'|','; '.join(msg))
new=now_sitemap-set(old)
print(f'기준 {len(old)}개 점검, 문제 {prob}개, 새로 생긴 주소 {len(new)}개 (기준: {os.path.basename(base)})')
