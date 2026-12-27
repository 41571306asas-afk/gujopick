from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit
import sys,os
root=Path(sys.argv[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('TEST_CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1320,'height':840})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:160]))
 def route(r):
  u=urlsplit(r.request.url)
  f=root/u.path.lstrip('/')
  if u.hostname=='desk.local' and f.is_file():return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
  return r.abort()
 p.route('**/*',route)
 p.goto('https://desk.local/photo-demo.html#'+os.environ['PREVIEW_PHOTO_KEY'])
 frame=p.frame_locator('iframe')
 def wait():
  frame.locator('html[data-photo-studio=isolated]').wait_for(state='attached',timeout=25000)
  p.wait_for_timeout(1050)
 wait()
 for w in (1320,390):
  p.set_viewport_size({'width':w,'height':840})
  p.wait_for_timeout(320)
  p.screenshot(path='/tmp/testphoto'+str(w)+'.png')
 p.click('#compare')
 p.screenshot(path='/tmp/photopair.png')
 p.click('#site')
 for t in sys.argv[2:] or ['hair','cinematic','bike','detailing','dealer-3d']:
  p.select_option('#design',t)
  p.wait_for_timeout(220)
  wait()
  assert frame.locator('img.gp-isolated').count()>0
  assert frame.locator('html').evaluate('x=>x.scrollWidth<=innerWidth+1'),t
  print(t,frame.locator('img.gp-isolated').count(),frame.locator('body').evaluate('x=>x.scrollWidth'),errors,flush=True)
  if t in ['hair','cinematic','detailing']:p.screenshot(path='/tmp/testphoto'+t+'.png')
 assert not errors,errors
