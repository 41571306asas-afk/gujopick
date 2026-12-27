"""Customer page media checks under trial CSP, without real accounts or uploads."""
from pathlib import Path
import os,uuid
exec(Path(__file__).with_name('self.py').read_text().split('with sync_playwright()')[0])
def api(action,**data):
 r=call('customer',dict(action=action,token=str(uuid.uuid4()),**data))
 assert r['status']==200,r
 return r['d']
import threading,http.server,functools
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def end_headers(self):
  self.send_header('Access-Control-Allow-Origin','*')
  super().end_headers()
 def do_GET(self):
  if self.path.startswith('/api/projects?trial='):
   res=call('anonymous',{'trial':self.path.split('=')[1]})
   self.send_response(res['status']);self.send_header('Content-Type','text/html; charset=utf-8')
   self.send_header('Content-Security-Policy',res['d']['csp']);self.end_headers();self.wfile.write(res['d']['html'].encode());return
  try:super().do_GET()
  except (ConnectionResetError,BrokenPipeError):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(assets)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as pw:
 for n,t in enumerate(['supercar','bike','detailing','dealer-3d','pension-01']):
  if os.getenv('ONLY') and t not in os.environ['ONLY'].split(','):continue
  p=dict(template=t,industry='오토바이' if t=='bike' else '자동차',shop='체험 전시장',phone='01000000000',registration=str(2000000000+n),representative='시험',items='ferrari-296 | 180000 | 첫 매물\n차량 | 260000 | 안내',background='#eaeaea')
  api('selfPublish',profile=p,consent=True)
  key=api('list')['rows'][0]['trial']['key']
  b=pw.chromium.launch(executable_path=os.getenv('TEST_CHROME','/tmp/chromium'),args=['--no-sandbox','--disable-webgl' if os.getenv('NOGL') else '--enable-unsafe-swiftshader','--disable-gpu-sandbox','--disable-dev-shm-usage','--disable-accelerated-video-decode'])
  c=b.new_context(viewport={'width':660,'height':480})
  v=c.new_page();v.set_default_timeout(90000);v.on('pageerror',lambda e:errors.append([t,str(e)[:130]]))
  seen=[]
  v.on('request',lambda r:seen.append(r.url))
  v.on('console',lambda m:print(t,m.text[:1200],flush=True) if m.type=='error' and 'net::ERR_FAILED' not in m.text else None)
  v.on('console',lambda m:errors.append([t,m.text[:100]]) if 'Shader Error' in m.text or "Couldn't load texture" in m.text or 'violates the following Content Security Policy' in m.text else None)
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) else r.abort())
  try:
   v.goto(origin+'/api/projects?trial='+key,wait_until='domcontentloaded')
   if t=='supercar':
    v.evaluate("document.querySelector('#studio').scrollIntoView()")
    v.locator('#swatches button').last.evaluate('e=>e.click()')
    v.wait_for_function('window.__velora?.getSelectedHex()==="#d23434"')
    v.wait_for_timeout(2000)
    if not os.getenv('NOGL'):v.wait_for_function("document.querySelector('#glPoster').classList.contains('gone')")
    print('3D',v.locator('#glWrap canvas').count(),[s[-42:] for s in seen if '.glb' in s])
    assert any('.mp4' in s for s in seen)
   if t=='detailing':assert 'forge13.mp4' in v.locator('video').first.evaluate('e=>e.src')
   if t=='bike':
    v.wait_for_timeout(1800)
    assert any('bike/img/ride-' in s for s in seen)
   if t=='dealer-3d':
    v.wait_for_timeout(2800)
    print('dealer',len([s for s in seen if '/dealer/cars/' in s]))
    assert '296' in v.evaluate("document.querySelector('#gpContact').textContent")
   if t=='pension-01':
    v.evaluate("""()=>{const a=document.querySelectorAll('input[type=date]');a[0].value='2027-05-01';a[1].value='2027-05-04';a[1].dispatchEvent(new Event('change',{bubbles:true}))}""")
    v.wait_for_function("document.querySelector('#gpContact output')?.textContent.includes('540,000')")
   print(t,'done',flush=True)
  except Exception as e:errors.append([t,repr(e)[:130]])
  b.close()
 server.shutdown();node.terminate()
 print(errors);assert not errors

