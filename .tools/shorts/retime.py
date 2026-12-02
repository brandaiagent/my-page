#!/usr/bin/env python3
"""목소리를 바꾼 뒤 장면 길이를 음성에 맞춤: python3 retime.py spec.json 작업폴더
각 줄을 그 목소리로 먼저 읽혀 길이를 재고(장면 = 음성 + 0.35초, 마지막 장면 +1초),
자막 등장 시점은 장면 안 비율대로 옮긴다. segs 가 장면과 1:1 이면 그대로, 아니면 전체 비율로 늘린다."""
import json, subprocess, sys, os, re
from pathlib import Path
sp, W = sys.argv[1], Path(sys.argv[2]); S = json.load(open(sp)); sc = S['scenes']
probe = dict(S, total=len(sc) * 8, scenes=[{'s': i * 8, 'e': i * 8 + 8, 'say': x.get('say', '')} for i, x in enumerate(sc)])
pp = W / 'probe.json'; W.mkdir(parents=True, exist_ok=True); json.dump(probe, open(pp, 'w'), ensure_ascii=False)
out = subprocess.run(['python3', os.path.join(os.path.dirname(__file__), 'narration.py'), 'tts', str(pp), str(W / 'probe')], capture_output=True, text=True, check=True).stdout
D = {int(m.group(1)): float(m.group(2)) for m in re.finditer(r'장면 (\d+): ([\d.]+)초', out)}
t = 0; old_total = S['total']
for i, x in enumerate(sc):
    os_, oe = x['s'], x['e']; nd = round(D.get(i, oe - os_ - 0.35) + 0.35 + (1.0 if i == len(sc) - 1 else 0), 2)
    r = nd / (oe - os_)
    def mv(a): return round(t + (a - os_) * r, 2)
    for it in x.get('items', []) + x.get('rows', []): it['at'] = mv(it['at'])
    for k in ('small', 'arrow'):
        if k in x: x[k]['at'] = mv(x[k]['at'])
    x['s'], x['e'] = round(t, 2), round(t + nd, 2); t += nd
S['total'] = round(t, 2)
if len(S['segs']) == len(sc):
    for g, x in zip(S['segs'], sc): g['d'] = round(x['e'] - x['s'], 2)
else:
    k = S['total'] / old_total
    for g in S['segs']: g['d'] = round(g['d'] * k, 2)
    S['segs'][-1]['d'] = round(S['total'] - sum(g['d'] for g in S['segs'][:-1]), 2)
json.dump(S, open(sp, 'w'), ensure_ascii=False, indent=1); print('total', S['total'])
