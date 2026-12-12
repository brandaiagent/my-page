"""스레드 '저장해둬' 리스트 카드 템플릿 (1080x1350).
사용: python3 savelist.py 데이터.json 출력.jpg
데이터: {"hook": ["1줄", "2줄"], "items": [["상황", "번호", "기관"], ...], "foot": "출처 줄"}
번호·기관은 공식 출처로 확인한 것만 넣는다."""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

FD = os.path.join(os.path.dirname(__file__), 'fonts')
F = lambda s, b=True: ImageFont.truetype(os.path.join(FD, 'P-ExtraBold.ttf' if b else 'P-Medium.ttf'), s)


def make(data, out):
    W, H = 1080, 1350
    im = Image.new('RGB', (W, H), (18, 18, 22))
    d = ImageDraw.Draw(im)
    y = 70
    for line in data['hook']:
        fs = 84
        while d.textlength(line, font=F(fs)) > W - 120:
            fs -= 4
        d.text((W / 2, y), line, font=F(fs), fill=(255, 72, 72), anchor='mt', stroke_width=3, stroke_fill=(60, 0, 0))
        y += fs + 22
    y += 30
    items = data['items']
    rh = min(84, (H - y - 110) // len(items))
    for i, (sit, num, org) in enumerate(items):
        ry = y + i * rh
        d.rounded_rectangle((50, ry, W - 50, ry + rh - 12), 18, fill=(34, 34, 42))
        cy = ry + (rh - 12) / 2
        d.text((80, cy), sit, font=F(34, False), fill='white', anchor='lm')
        d.text((W - 80, cy - 9), num, font=F(40), fill=(255, 214, 64), anchor='rm')
        d.text((W - 80, cy + 22), org, font=F(20, False), fill=(160, 160, 170), anchor='rm')
    d.text((60, H - 60), data.get('foot', ''), font=F(22, False), fill=(140, 140, 150), anchor='lm')
    d.text((W - 60, H - 60), 'brandaihub.com', font=F(24), fill='white', anchor='rm')
    im.save(out, 'JPEG', quality=92)


if __name__ == '__main__':
    make(json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2])
