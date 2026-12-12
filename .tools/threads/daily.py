"""스레드 일상 글 1건 (DAILY_PROMPT.md). 사용법: python3 .tools/threads/daily.py run 글.json | recent"""
import json, os, re, subprocess, sys
from datetime import datetime, timedelta, timezone

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
KST = timezone(timedelta(hours=9))
LOG = os.path.join(ROOT, '.drafts/threads/daily-log.json')
TRAILER = "\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_015aMWXsEAiWVuTqZ8JitoDD"
BAN = r'https?://|#\S|✔|✅|여러분|결론적으로|결론은|요약하자면|~해보세요|꿀팁 정리|광고|쿠팡|최저가|\n\s*\d+[.)]\s|\n\s*[-•]\s'


def load(p, d):
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else d


def git(*a):
    subprocess.run(['git', '-C', ROOT, *a], check=True, capture_output=True)


def run(path):
    g = load(path, {})
    text, reply = g.get('text', '').strip(), g.get('reply', '').strip()
    CLICHE = ['알람', '이불', '냉장고', '점심 뭐', '메뉴 고민', '장바구니', '배달비', '최소주문', '월요일', '다이어트', '단톡방', '5분만']
    hit = [w for w in CLICHE if w in text]
    if hit:
        raise SystemExit(f'클리셰 소재 {hit} — 금지 소재(DAILY_PROMPT.md 개편안). 다른 소재로')
    if not 12 <= len(text) <= 160:
        raise SystemExit(f'본문 길이 {len(text)}자 — 12~160자로(짧게)')
    if len(reply) > 120:
        raise SystemExit('댓글은 120자 이하로')
    for t in (text, reply):
        m = re.search(BAN, '\n' + t)
        if m:
            raise SystemExit(f"금지 표현 '{m.group(0).strip()}' — DAILY_PROMPT.md 확인")
    if len(re.findall(r'[\U0001F300-\U0001FAFF☀-➿]', text + reply)) > 1:
        raise SystemExit('이모지는 1개까지')
    log = load(LOG, [])
    now = datetime.now(KST)
    cut = (now - timedelta(days=30)).isoformat()
    first = text.splitlines()[0][:12]
    if any(x['at'] > cut and x['text'].splitlines()[0][:12] == first for x in log):
        raise SystemExit('최근 30일 글과 첫 줄이 겹쳐요')
    jp = os.path.join(ROOT, '.drafts/threads', now.strftime('%Y-%m-%d') + f"-daily-{now.strftime('%H%M')}.json")
    post = {'text': text, 'replies': [reply] if reply else [], 'topic': '일상, 공감'}
    json.dump(post, open(jp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    o = subprocess.run([sys.executable, os.path.join(ROOT, '.tools/threads/post.py'), 'post', jp], capture_output=True, text=True)
    if o.returncode:
        raise SystemExit('게시 실패: ' + (o.stdout + o.stderr)[-300:])
    link = json.loads(o.stdout.strip().splitlines()[-1]).get('permalink', '')
    log.append({'at': now.isoformat(), 'kind': g.get('kind', ''), 'text': text, 'permalink': link})
    json.dump(log, open(LOG, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    git('pull', '-q', '--rebase', '--autostash')
    git('add', LOG, jp)
    git('commit', '-qm', '[CI Skip] 스레드 일상글 기록' + TRAILER)
    git('push', '-q', 'origin', 'HEAD')
    print(f"스레드 일상글 {now.strftime('%H')}시: {text.splitlines()[0]} — {link}")


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'run':
        run(a[1])
    else:
        for x in load(LOG, [])[-15:]:
            print(x['at'][:16], x.get('kind', ''), '|', x['text'].splitlines()[0])
