# 홈·카테고리 카드용 작은 썸네일(가로 600px) 생성. 원본은 그대로 두고 images/sm/ 에 같은 이름으로 만든다.
# build.js 가 자동 실행. 이미 있고 원본보다 최신이면 건너뜀.
import os, sys
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else 'images'
dst = os.path.join(src, 'sm'); os.makedirs(dst, exist_ok=True)
n = 0
for f in os.listdir(src):
    if not f.endswith('.webp') or not f.endswith('-thumb-p.webp'): continue
    a, b = os.path.join(src, f), os.path.join(dst, f)
    if os.path.exists(b) and os.path.getmtime(b) >= os.path.getmtime(a): continue
    im = Image.open(a).convert('RGB')
    if im.width > 600: im = im.resize((600, round(im.height * 600 / im.width)), Image.LANCZOS)
    im.save(b, 'WEBP', quality=74); n += 1
print(f'작은 썸네일 {n}개 생성')
