"""스레드 정보글 1건 올리기 — life_tip_hub (사장님 지시 2026-12-05: 핫딜 사이에 정보글 섞기)

흐름: 손으로 쓴 글.json(본문 + 번호 댓글) + brandaihub 글 slug
 → 그 글 썸네일(webp)을 JPG로 바꿔 images/threads/info-<slug>.jpg 로 commit+push → 배포 확인
 → 게시(post.py) → .drafts/threads/info-log.json · YYYY-MM-DD.md 기록 → commit+push.

사용법:
  python3 .tools/threads/info.py run 글.json
글.json: {"slug": "brandaihub 글 slug", "text": "후킹 1~3줄 + 👇", "replies": ["1. ...", "2. ...", "3. ... 자세한 표: https://brandaihub.com/p/<slug>/", "질문"]}
규칙: 사실은 해당 사이트 글(공식자료로 확인된 내용)에 있는 것만. 광고 아님(제휴 링크 없음) → ad 표시 없음.
같은 slug 는 다시 올리지 않음.
"""
import json, os, subprocess, sys, time, urllib.request
from datetime import datetime, timedelta, timezone

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
KST = timezone(timedelta(hours=9))
LOG = os.path.join(ROOT, '.drafts/threads/info-log.json')
TRAILER = "\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01PHERfPz1J93WAnvQr3taWk"


def git(*a):
    subprocess.run(['git', '-C', ROOT, *a], check=True, capture_output=True)


def ok(url):
    try:
        req = urllib.request.Request(url + ('&' if '?' in url else '?') + 't=%d' % time.time(), headers={'User-Agent': 'brandaihub-threads/1.0'})
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status == 200 and len(r.read()) > 1000
    except Exception:
        return False


def run(path):
    g = json.load(open(path, encoding='utf-8'))
    slug, now = g['slug'], datetime.now(KST)
    log = json.load(open(LOG, encoding='utf-8')) if os.path.exists(LOG) else []
    if any(x['slug'] == slug for x in log):
        raise SystemExit(f'이미 올린 글이에요: {slug}')
    page = f'https://brandaihub.com/p/{slug}/'
    if not ok(page):
        raise SystemExit(f'사이트 글이 아직 안 열려요: {page}')
    for x in [g['text']] + g['replies']:
        if len(x) > 500:
            raise SystemExit(f'500자 초과: {len(x)}자')
    from PIL import Image
    rel = f'images/threads/info-{slug}.jpg'
    os.makedirs(os.path.join(ROOT, 'images/threads'), exist_ok=True)
    Image.open(os.path.join(ROOT, f'images/{slug}-thumb-p.webp')).convert('RGB').save(os.path.join(ROOT, rel), 'JPEG', quality=88)
    img = 'https://brandaihub.com/' + rel
    git('pull', '-q', '--rebase', '--autostash')
    git('add', rel)
    git('commit', '-qm', f'스레드 정보글 이미지: {slug}' + TRAILER)
    git('push', '-q', 'origin', 'HEAD')
    for _ in range(40):  # 배포 대기(최대 약 10분)
        if ok(img):
            break
        time.sleep(15)
    else:
        raise SystemExit('이미지 배포 확인 실패 — 게시하지 않았어요')
    post = {'text': g['text'], 'image_url': img, 'replies': g['replies']}
    jp = os.path.join(ROOT, '.drafts/threads', now.strftime('%Y-%m-%d') + f'-info-{now.strftime("%H%M")}.json')
    json.dump(post, open(jp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    out = subprocess.run([sys.executable, os.path.join(ROOT, '.tools/threads/post.py'), 'post', jp], capture_output=True, text=True)
    if out.returncode:
        raise SystemExit('게시 실패: ' + (out.stdout + out.stderr)[-300:])
    link = json.loads(out.stdout.strip().splitlines()[-1]).get('permalink', '')
    hook = g['text'].splitlines()[0]
    log.append({'at': now.isoformat(), 'slug': slug, 'hook': hook, 'permalink': link})
    json.dump(log[-300:], open(LOG, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    with open(os.path.join(ROOT, '.drafts/threads', now.strftime('%Y-%m-%d') + '.md'), 'a', encoding='utf-8') as f:
        f.write(f"\n- {now.strftime('%H:%M')} [정보] {hook} — {slug} — {link}\n")
    git('add', '.drafts/threads')
    git('commit', '-qm', f"[CI Skip] 스레드 정보글 기록 {now.strftime('%m-%d %H:%M')}" + TRAILER)
    git('push', '-q', 'origin', 'HEAD')
    print(f"스레드 정보글 {now.strftime('%H')}시: {hook} — {link}")


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'run':
        run(sys.argv[2])
    else:
        print(__doc__)
