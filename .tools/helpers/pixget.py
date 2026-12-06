import sys, json, subprocess, urllib.parse, os
from PIL import Image
# usage: python3 pixget.py <id> <out.webp> [width] [raw.jpg]
here = os.path.dirname(os.path.abspath(__file__))
key = (os.environ.get('PIXABAY_KEY') or open(os.path.expanduser('~/.pixabay_key')).read()).strip()
pid, out = sys.argv[1], sys.argv[2]
w = int(sys.argv[3]) if len(sys.argv) > 3 else 1200
u = 'https://pixabay.com/api/?' + urllib.parse.urlencode({'key': key, 'id': pid})
h = json.loads(subprocess.run(['curl', '-s', '-m', '20', u], capture_output=True).stdout)['hits'][0]
raw = sys.argv[4] if len(sys.argv) > 4 else os.path.join(here, 'dl', f'{pid}.jpg')
os.makedirs(os.path.dirname(raw), exist_ok=True)
subprocess.run(['curl', '-s', '-m', '60', '-o', raw, h['largeImageURL']], check=True)
im = Image.open(raw).convert('RGB')
if im.width > w:
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
im.save(out, 'WEBP', quality=80)
print(out, im.size)
