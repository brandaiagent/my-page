#!/usr/bin/env python3
"""'발표되면 반영' 같은 약속을 남긴 글을 4개 저장소에서 찾아 오래된 순으로 보여 준다.
사용: python3 .tools/followups.py [사이트명]   (사이트명: 쇼핑/교육/스포츠/디지털, 생략 시 전체)
보강 대상 고를 때 이 목록을 GSC 목록보다 먼저 본다(사건이 이미 났는데 글이 옛 내용인 경우가 가장 위험)."""
import re,sys,glob,os
R={'쇼핑':'/home/user/my-page','교육':'/home/user/brand-ai-edu','스포츠':'/home/user/brand-ai-sports','디지털':'/home/user/brand-ai-digital'}
P=re.compile(r'(발표되면|공고가 나오면|나오면 이 글|확정되면|결과가 나오면|결정되면|공시되면)[^\n]{0,40}(반영|추가|고쳐|업데이트)')
SKIP=re.compile(r'새 시험 결과가 나오면')  # 소비자원 상시 문구는 제외
want=sys.argv[1] if len(sys.argv)>1 else None
out=[]
for site,d in R.items():
    if want and site!=want: continue
    for f in glob.glob(d+'/*.md'):
        t=open(f,encoding='utf-8').read()
        if '\nnoindex: true' in t[:1500]: continue
        for m in P.finditer(t):
            s=t[max(0,m.start()-50):m.end()]
            if SKIP.search(s): continue
            u=re.search(r'^updated:\s*(\S+)',t,re.M)
            out.append(((u.group(1) if u else '')[:10],site,os.path.basename(f)[:-3],re.sub(r'\s+',' ',s)[-90:]))
            break
for x in sorted(out): print(' | '.join(x))
print(f'총 {len(out)}개')
