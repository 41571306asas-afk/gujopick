from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit
import os,sys,time
def wait(expr,timeout):
 end=time.monotonic()+timeout/1000
 while time.monotonic()<end:
  if p.evaluate(expr):return
  p.wait_for_timeout(120)
 raise AssertionError(expr)
root=Path(sys.argv[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('TEST_CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 errors=[]
 for t in sys.argv[2:] or ['supercar','detailing','cinematic','bike','dealer-3d']:
  p=b.new_page(viewport={'width':390,'height':820})
  p.on('pageerror',lambda e:errors.append(str(e)[:150]))
  p.on('console',lambda e:print(e.text[:130]) if e.type=='error' and 'ERR_FAILED' not in e.text else None)
  def route(r):
   u=urlsplit(r.request.url)
   f=root/u.path.lstrip('/')
   if u.hostname=='desk.local' and f.is_file():
    if f.suffix=='.html':
     return r.fulfill(body=f.read_text().replace('<script defer','<script nonce="qa123" defer'),content_type='text/html; charset=utf-8',headers={'Content-Security-Policy':"sandbox allow-scripts; default-src 'none'; img-src 'self' data:; media-src 'self' blob:; script-src 'nonce-qa123'; font-src data: 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net; style-src 'unsafe-inline' 'self' https://fonts.googleapis.com https://cdn.jsdelivr.net"})
    return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
   return r.abort()
  p.route('**/*',route)
  p.goto('https://desk.local/motion-'+t+'-phone.html',wait_until='domcontentloaded')
  try:
   if t=='dealer-3d':
    wait("document.querySelector('#gl')?.dataset.models?.includes('phone')",timeout=30000)
   else:
    wait("[...document.querySelectorAll('video')].some(x=>x.dataset.model==='phone' && x.currentTime>0 && x.videoWidth>0 && !x.paused)",timeout=14000)
    if t=='supercar':
     p.screenshot(path='/tmp/superqa.png',timeout=12000)
     p.evaluate("document.querySelector('#studio').scrollIntoView({behavior:'instant'})")
     wait("document.querySelector('#glWrap').dataset.model==='phone'",timeout=12000)
     before=p.locator('#glWrap').get_attribute('data-angle')
     p.mouse.move(95,390);p.mouse.down();p.mouse.move(245,385,steps=3);p.mouse.up()
     p.wait_for_timeout(480)
     assert abs(float(p.locator('#glWrap').get_attribute('data-angle'))-float(before))>1
     p.screenshot(path='/tmp/propqa.png',timeout=12000)
   print(t,p.evaluate("[...document.querySelectorAll('video,#glWrap,#gl')].map(x=>[x.id,x.currentTime,x.videoWidth,{...x.dataset}])"),errors,flush=True)
  except Exception as ex:
   print('FAIL',t,str(ex)[:90],errors,p.evaluate("[...document.querySelectorAll('video,#glWrap,#gl')].map(x=>[x.id,x.currentTime,x.videoWidth,x.clientWidth,x.clientHeight,{...x.dataset}])"),flush=True);errors.append(t)
  p.close()
 assert not errors,errors
