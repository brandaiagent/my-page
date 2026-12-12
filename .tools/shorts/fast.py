#!/usr/bin/env python3
"""빠른 템포 + 전체 자막 + 무공백 (사장님 지시 2026-12-13)
사용법: python3 fast.py spec.json 작업폴더 [배속=1.15] [피치=1.03]
작업폴더/say{i}.wav (narration.py 가 만든 장면별 음성)를 다시 씀:
  1) 앞뒤 무음 잘라냄  2) 배속·살짝 높은 톤(텐션)  3) 문장 사이 0.05초만 두고 붙임
  4) 장면 시간 = 음성 길이에 딱 맞춤, 자막 등장 시점도 같이 당김
  5) 나레이션 전체를 어절 묶음 자막(caps)으로 화면에 띄움 (첫 장면은 훅 문구가 곧 자막이라 생략)
결과: spec 덮어씀 + 작업폴더/narration_fast.m4a, spec["narr"] 에 경로 기록 → make-short.py 가 이 음성을 그대로 씀
배속은 장면별로 spec scenes[i]["speed"] 로 덮어쓸 수 있음"""
import json, subprocess, sys, re
from pathlib import Path

sp, W = sys.argv[1], Path(sys.argv[2])
SPEED = float(sys.argv[3]) if len(sys.argv) > 3 else 1.15
PITCH = float(sys.argv[4]) if len(sys.argv) > 4 else 1.03
GAP, TAIL = 0.05, 0.9  # 문장 사이, 마지막 장면(링크 안내) 여유
S = json.load(open(sp)); sc = S['scenes']


def dur(p):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)],
                                capture_output=True, text=True, check=True).stdout)


trim = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02"
files, D = [], []
for i, x in enumerate(sc):
    src = W / f'say{i}.wav'; dst = W / f'fast{i}.wav'
    sp_ = x.get('speed', SPEED)
    af = (f"{trim},areverse,{trim},areverse,aresample=44100,asetrate={int(44100 * PITCH)},aresample=44100,"
          f"atempo={sp_ / PITCH:.4f},acompressor=threshold=-18dB:ratio=3:attack=5:release=80")
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(src), '-af', af, '-ac', '1', str(dst)], check=True)
    files.append(dst); D.append(dur(dst))

# 장면 시간 다시 짜기
t = 0.0
for i, x in enumerate(sc):
    os_, oe = x['s'], x['e']
    nd = D[i] + (TAIL if i == len(sc) - 1 else GAP)
    r = nd / (oe - os_)
    mv = lambda a: round(t + max(0, a - os_) * r * 0.6, 2)  # 키워드는 원래보다 더 빨리 터지게
    for it in x.get('items', []) + x.get('rows', []): it['at'] = mv(it['at'])
    for k in ('small', 'arrow'):
        if k in x: x[k]['at'] = mv(x[k]['at'])
    x['s'], x['e'], x['_v'] = round(t, 2), round(t + nd, 2), round(D[i], 2)
    t += nd
S['total'] = round(t, 2)

# 전체 자막: 어절을 ~9자 단위로 묶고 글자 수 비율로 시간 배분
def chunks(say):
    L = lambda c: len(c.replace(' ', ''))
    out, cur = [], ''
    for w in say.split():
        glue = bool(re.match(r'(개|원|배|도|시간|분|초)', w)) and bool(re.search(r'[0-9열두한세네만천백]$', cur))
        if cur and not glue and L(cur + w) > 10:
            out.append(cur); cur = w
        else:
            cur = (cur + ' ' + w).strip()
        if re.search(r'[.,!?]$', cur) and L(cur) >= 5:
            out.append(cur); cur = ''
    if cur: out.append(cur)
    m = []
    for c in out:  # 4자 이하 꼬리는 앞 줄에 붙임
        if m and L(c) <= 4 and L(m[-1] + c) <= 14: m[-1] += ' ' + c
        else: m.append(c)
    return [c.rstrip('.,') for c in m]

caps = []
for i, x in enumerate(sc):
    if i == 0 or not x.get('say'):
        continue
    cs = x.get('cap') or chunks(x['say']); n = sum(len(c.replace(' ', '')) for c in cs); a = x['s']
    for c in cs:
        d = x['_v'] * len(c.replace(' ', '')) / n
        caps.append({'s': round(a, 2), 'e': round(a + d, 2), 'txt': c, 'scene': i}); a += d
    caps[-1]['e'] = x['e']
S['caps'] = caps
for x in sc: x.pop('_v', None)

# 세그먼트 길이
if len(S['segs']) == len(sc):
    for g, x in zip(S['segs'], sc): g['d'] = round(x['e'] - x['s'], 2)
S['segs'][-1]['d'] = round(S['total'] - sum(g['d'] for g in S['segs'][:-1]), 2)

# 음성 붙이기 (사이 GAP 만)
ins, flt = [], []
for k, (f, x) in enumerate(zip(files, sc)):
    ins += ['-i', str(f)]; flt.append(f"[{k}:a]adelay={int(x['s'] * 1000)}:all=1[a{k}]")
mix = ''.join(f'[a{k}]' for k in range(len(files))) + \
      f"amix=inputs={len(files)}:normalize=0,loudnorm=I=-13:TP=-1.2,apad,atrim=0:{S['total']}[out]"
out = W / 'narration_fast.m4a'
subprocess.run(['ffmpeg', '-y', '-v', 'error', *ins, '-filter_complex', ';'.join(flt + [mix]), '-map', '[out]',
                '-ac', '2', '-c:a', 'aac', '-b:a', '160k', str(out)], check=True)
S['narr'] = str(out)
json.dump(S, open(sp, 'w'), ensure_ascii=False, indent=1)
print('total', S['total'], '| 문장', [round(d, 2) for d in D], '| 자막', len(caps), '개')
