import sys, json, subprocess, urllib.parse, os
# usage: python3 pix.py "query" [n]  -> prints id | tags | url
key = (os.environ.get('PIXABAY_KEY') or open(os.path.expanduser('~/.pixabay_key')).read()).strip()
q = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 8
u = 'https://pixabay.com/api/?' + urllib.parse.urlencode({'key': key, 'q': q, 'image_type': 'photo', 'per_page': max(3, n), 'safesearch': 'true', 'orientation': 'horizontal'})
d = json.loads(subprocess.run(['curl', '-s', '-m', '20', u], capture_output=True).stdout)
for h in d.get('hits', [])[:n]:
    print(h['id'], '|', h['tags'], '|', h['largeImageURL'])
