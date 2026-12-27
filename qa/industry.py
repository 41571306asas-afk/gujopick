from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit
import os,sys
root=Path(sys.argv[1])
with sync_playwright() as pw:
 for gpu in (True,False):
  b=pw.chromium.launch(executable_path=os.getenv('TEST_CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader' if gpu else '--disable-webgl'])
  p=b.new_page(viewport={'width':1320,'height':860})
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)[:150]))
  def route(r):
   u=urlsplit(r.request.url)
   f=root/u.path.lstrip('/')
   if u.hostname=='desk.local' and f.is_file():return r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
   return r.abort()
  p.route('**/*',route)
  p.goto('https://desk.local/motion-demo.html')
  for k in (['phone','cup','dryer','laptop','fitness','beauty','camera','house','car','bag','food','brand'] if gpu else ['cup']):
   p.select_option('#kind',k)
   frame=p.frame_locator('iframe')
   frame.locator('#cityVideo[data-model="'+(k if gpu else 'photo')+'"]').wait_for(state='attached',timeout=16000)
   v=frame.locator('#cityVideo')
   for _ in range(30):
    if v.evaluate("x=>x.currentTime>0 && x.videoWidth>0"):break
    p.wait_for_timeout(120)
   assert v.evaluate("x=>x.currentTime>0 && x.videoWidth>0")
   assert not errors,errors
   print('PASS',k,gpu,flush=True)
   if gpu and k=='cup':p.screenshot(path='/tmp/cupqa.png')
  b.close()
