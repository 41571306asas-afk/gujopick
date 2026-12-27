from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit
import re,sys,os
root=Path(sys.argv[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('TEST_CHROME'),args=['--no-sandbox'])
 p=b.new_page()
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:120]))
 def route(r):
  u=urlsplit(r.request.url)
  f=root/u.path.lstrip('/')
  if u.hostname=='desk.local' and f.is_file():return r.fulfill(path=f)
  return r.abort()
 p.route('**/*',route)
 pages=sorted(root.glob('selfdemo-*.html'))
 assert len(pages)==28
 bad=[]
 for w in [390,1440]:
  p.set_viewport_size({'width':w,'height':820})
  for page in pages:
   errors.clear()
   p.goto('https://desk.local/'+page.name,wait_until='domcontentloaded')
   p.wait_for_timeout(300)
   p.evaluate('scrollTo(0,document.body.scrollHeight*0.58)')
   p.wait_for_timeout(120)
   text=p.locator('body').inner_text()
   width=p.evaluate('document.documentElement.scrollWidth')
   wrong=[] if page.stem=='demo-original' else re.findall('시술|헤어살롱|펜션|숙박|객실|할인|[0-9],000|디자이너|투숙|지바겐|매물|시승|VELORA|제주|서울|체크인|카페|주막|필라테스|[0-9]+박',text)
   expected='헤어살롱' if page.stem=='demo-original' else '전자마켓'
   if errors or width>w+1 or wrong or expected not in text or p.locator('#starting').count():
    bad.append((w,page.stem,width,wrong,errors.copy(),text[:28]))
    print(bad[-1],flush=True)
 print(len(pages)*2,'checked',len(bad),'review')
 assert not bad
