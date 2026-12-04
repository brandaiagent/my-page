"""핫딜을 텔레그램 채널·X(트위터)에도 함께 올리기.

비밀값은 코드·파일에 두지 않고, 환경 설정의 환경 변수에서만 읽는다(사장님이 직접 입력).
  텔레그램: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID(예: @brandaihub_hotdeal)
  X:       X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET (OAuth 1.0a, 앱 권한 Read and write)
값이 없으면 그 채널은 조용히 건너뛴다.

사용법:
  python3 channels.py check                  # 어떤 채널이 준비됐는지
  python3 channels.py test-telegram "문구"    # 텔레그램에 시험 글
"""
import base64, hashlib, hmac, json, os, secrets, sys, time, urllib.parse, urllib.request

UA = {'User-Agent': 'brandaihub-hotdeal/1.0'}


def ready(name):
    keys = {'telegram': ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'],
            'x': ['X_API_KEY', 'X_API_SECRET', 'X_ACCESS_TOKEN', 'X_ACCESS_SECRET']}[name]
    return all(os.environ.get(k) for k in keys)


# ---------- 텔레그램 ----------
def telegram(method, **params):
    url = f"https://api.telegram.org/bot{os.environ['TELEGRAM_BOT_TOKEN']}/{method}"
    req = urllib.request.Request(url, data=urllib.parse.urlencode(params).encode(), headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"텔레그램 오류 {e.code}: {e.read().decode()[:300]}")


def esc(t):
    return str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def post_telegram(d):
    """d: hook, short, org, sale, off, mall, url, image_url, at"""
    cap = (f"<b>{esc(d['hook'])}</b>\n{esc(d['short'])}\n<s>{esc(d['org'])}</s> → <b>{esc(d['sale'])}</b> ({d['off']}%↓)\n"
           f"{esc(d['mall'])} · {esc(d['at'])} 가격 기준\n\n👉 <a href=\"{esc(d['url'])}\">구매 링크</a>\n#광고")
    r = telegram('sendPhoto', chat_id=os.environ['TELEGRAM_CHAT_ID'], photo=d['image_url'], caption=cap, parse_mode='HTML')
    m = r.get('result', {})
    chat = m.get('chat', {}).get('username')
    return f"https://t.me/{chat}/{m.get('message_id')}" if chat else str(m.get('message_id'))


# ---------- X (OAuth 1.0a) ----------
def _oauth(method, url, params=None):
    q = lambda s: urllib.parse.quote(str(s), safe='~')
    o = {'oauth_consumer_key': os.environ['X_API_KEY'], 'oauth_nonce': secrets.token_hex(16),
         'oauth_signature_method': 'HMAC-SHA1', 'oauth_timestamp': str(int(time.time())),
         'oauth_token': os.environ['X_ACCESS_TOKEN'], 'oauth_version': '1.0'}
    allp = {**(params or {}), **o}
    base = '&'.join([method, q(url), q('&'.join(f"{q(k)}={q(allp[k])}" for k in sorted(allp)))])
    key = f"{q(os.environ['X_API_SECRET'])}&{q(os.environ['X_ACCESS_SECRET'])}"
    o['oauth_signature'] = base64.b64encode(hmac.new(key.encode(), base.encode(), hashlib.sha1).digest()).decode()
    return 'OAuth ' + ', '.join(f'{q(k)}="{q(v)}"' for k, v in sorted(o.items()))


def _x(method, url, body=None, ctype=None):
    h = {**UA, 'Authorization': _oauth(method, url)}
    if ctype:
        h['Content-Type'] = ctype
    req = urllib.request.Request(url, data=body, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"X 오류 {e.code}: {e.read().decode()[:300]}")


def post_x(d, image_path=None):
    media = None
    if image_path:
        bnd = secrets.token_hex(12)
        raw = open(image_path, 'rb').read()
        body = (f"--{bnd}\r\nContent-Disposition: form-data; name=\"media_category\"\r\n\r\ntweet_image\r\n"
                f"--{bnd}\r\nContent-Disposition: form-data; name=\"media\"; filename=\"card.jpg\"\r\nContent-Type: image/jpeg\r\n\r\n").encode() + raw + f"\r\n--{bnd}--\r\n".encode()
        media = _x('POST', 'https://api.x.com/2/media/upload', body, f'multipart/form-data; boundary={bnd}').get('data', {}).get('id')
    text = f"{d['hook']}\n{d['short']}\n{d['org_s']} → {d['sale']}\n\n👉 {d['url']}\n#광고 #핫딜"
    payload = {'text': text}
    if media:
        payload['media'] = {'media_ids': [media]}
    r = _x('POST', 'https://api.x.com/2/tweets', json.dumps(payload).encode(), 'application/json')
    return f"https://x.com/i/web/status/{r.get('data', {}).get('id')}"


def post_all(d, image_path=None):
    out = {}
    for name, fn in (('telegram', lambda: post_telegram(d)), ('x', lambda: post_x(d, image_path))):
        if not ready(name):
            continue
        try:
            out[name] = fn()
        except Exception as e:  # 한 채널 실패가 다른 채널을 막지 않게
            out[name] = '실패: ' + str(e)[:200]
    return out


if __name__ == '__main__':
    a = sys.argv[1:] or ['check']
    if a[0] == 'check':
        print({n: ready(n) for n in ('telegram', 'x')})
        if ready('telegram'):
            print('telegram bot:', telegram('getMe').get('result', {}).get('username'))
    elif a[0] == 'test-telegram':
        print(telegram('sendMessage', chat_id=os.environ['TELEGRAM_CHAT_ID'], text=a[1] if len(a) > 1 else '연결 시험'))
