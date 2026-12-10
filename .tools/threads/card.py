"""스레드용 카드 이미지(1080x1350): 라벨 + 제목 + 제품 사진 + 수치 3칸 + 출처."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FD = os.path.join(os.path.dirname(__file__), 'fonts')


def make(src, out, title, stats, name, source, label='한국소비자원 시험 결과'):
    W, H = 1080, 1350
    BG, INK, SUB, ACC, BOX = (246, 243, 238), (24, 24, 27), (110, 105, 98), (200, 80, 40), (236, 231, 223)
    F = lambda s, b=True: ImageFont.truetype(os.path.join(FD, 'P-ExtraBold.ttf' if b else 'P-Medium.ttf'), s)
    im = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(im)
    f = F(30, False)
    tw = d.textlength(label, font=f)
    d.rounded_rectangle((72, 80, 72 + tw + 48, 132), 26, fill=INK)
    d.text((96, 88), label, font=f, fill='white')
    y = 170
    for line in title.split('\n')[:2]:
        fs = 76
        while d.textlength(line, font=F(fs)) > W - 144 and fs > 48:
            fs -= 4
        d.text((72, y), line, font=F(fs), fill=INK)
        y += 96
    if len(title.split('\n')) == 1:
        y += 96
    py, ph = y + 30, 640
    d.rounded_rectangle((72, py, W - 72, py + ph), 36, fill='white')
    p = Image.open(src).convert('RGB')
    s = min(560 / p.width, 560 / p.height)
    p = p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 80, 2))
    im.paste(p, ((W - p.width) // 2, py + (ph - p.height) // 2))
    sy, n, gap = py + ph + 36, len(stats), 20
    bw = (W - 144 - gap * (n - 1)) // n
    for i, (v, l) in enumerate(stats):
        x = 72 + i * (bw + gap)
        d.rounded_rectangle((x, sy, x + bw, sy + 150), 24, fill=BOX)
        fs = 52
        while d.textlength(v, font=F(fs)) > bw - 24 and fs > 30:
            fs -= 4
        d.text((x + bw / 2, sy + 58), v, font=F(fs), fill=ACC, anchor='mm')
        d.text((x + bw / 2, sy + 114), l, font=F(26, False), fill=SUB, anchor='mm')
    nm = name if d.textlength(name, font=F(28, False)) < W - 400 else name[:30] + '…'
    d.text((72, H - 92), nm, font=F(28, False), fill=INK)
    d.text((72, H - 52), source[:40], font=F(22, False), fill=SUB)
    d.text((W - 72, H - 52), 'brandaihub.com', font=F(24), fill=INK, anchor='rs')
    im.save(out, 'JPEG', quality=92)
