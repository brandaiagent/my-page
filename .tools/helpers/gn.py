import sys,re,html,urllib.parse,subprocess
for q in sys.argv[1:]:
    u="https://news.google.com/rss/search?q="+urllib.parse.quote(q)+"&hl=ko&gl=KR&ceid=KR:ko"
    d=subprocess.run(["curl","-s","-m","20",u],capture_output=True,text=True).stdout
    print("===",q)
    for a,c in re.findall(r'<item><title>(.*?)</title>.*?<pubDate>(.*?)</pubDate>',d)[:12]: print(html.unescape(a),'|',c[5:22])
