import sys,re,html,urllib.parse,subprocess
for q in sys.argv[1:]:
    u="https://www.bing.com/news/search?format=rss&q="+urllib.parse.quote(q)
    d=subprocess.run(["curl","-s","-m","20","-A","Mozilla/5.0",u],capture_output=True,text=True).stdout
    print("===",q,len(d))
    for a,l in re.findall(r'<item><title>(.*?)</title><link>(.*?)</link>',d)[:10]:
        m=re.search(r'url=([^&]+)',html.unescape(l)); print(html.unescape(a),'|',urllib.parse.unquote(m.group(1)) if m else l)
