#!/bin/bash
# 공백 제외 본문 글자 수(HTML 태그·이미지·참고자료 이후 제외) + 참고자료 수
for f in "$@"; do python3 - "$f" <<'PY'
import sys,re
s=open(sys.argv[1],encoding='utf-8').read()
body=s.split('\n---',1)[1] if s.startswith('---') else s
body=body.split('\n',1)[1]
main=body.split('## 참고한 자료')[0]
main=re.sub(r'<figure>[\s\S]*?</figure>','',main); main=re.sub(r'<[^>]+>','',main); main=re.sub(r'\[([^\]]*)\]\([^)]*\)',r'\1',main)
main=re.sub(r'[#*|>\-`]','',main)
n=len(re.sub(r'\s','',main))
src=len(re.findall(r'^- \[',body.split('## 참고한 자료')[1],re.M)) if '## 참고한 자료' in body else 0
print(f"{n:5d}자 src={src} {sys.argv[1]}")
PY
done
