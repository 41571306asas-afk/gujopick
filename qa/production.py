from playwright.sync_api import sync_playwright
import subprocess,json,pathlib,sys
node=subprocess.Popen(['node','qa/isolated-desk.mjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
def call(w,b):
 node.stdin.write(json.dumps({'who':w,'b':b})+'\n');node.stdin.flush()
 return json.loads(node.stdout.readline())
assets=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'public')
errors=[]
def route(r,role):
 if not r.request.url.startswith('https://desk.local/'):return r.abort()
 f=r.request.url.split('desk.local/')[-1].split('?')[0]
 if f=='api/projects' and '?trial=' in r.request.url:
  data=call('anonymous',dict(trial=r.request.url.split('?trial=')[1]))
  return r.fulfill(status=data['status'],body=data['d']['html'],content_type='text/html; charset=utf-8')
 if f in ('api/account','api/projects','api/studio'):
  d=call(role,dict(op='image',id=r.request.url.split('id=')[-1]) if r.request.method=='GET' else r.request.post_data_json)
  if d['status']!=200:print(d,flush=True)
  if 'pdf' in d['d']:return r.fulfill(content_type=d['d']['type'],body=__import__('base64').b64decode(d['d']['pdf']))
  return r.fulfill(status=d['status'],json=d['d'])
 if (assets/f).resolve().is_relative_to(assets.resolve()) and (assets/f).is_file():return r.fulfill(path=assets/f)
 if f=='v2':return r.fulfill(body=b'DELIVERY 2026',headers={'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename=result.txt'})
 if f in ['projects.html','projects.js']:return r.fulfill(path=assets/f)
 return r.abort()
def page(w,width):
 p=b.new_page(viewport={'width':width,'height':900});p.set_default_timeout(3200)
 p.context.route('**/*',lambda r:route(r,w));p.on('dialog',lambda d:d.accept());p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('https://desk.local/projects.html')
 p.locator('#filter').wait_for()
 return p
def submit(p,action,**values):
 f=p.locator('form[data-action='+action+']').first
 f.evaluate("e=>{if(e.closest('details'))e.closest('details').open=true}")
 for k,v in values.items():
  loc=f.locator('[name='+k+']')
  if v==True and type(v)==bool:loc.check()
  elif k in ['choice','rating','stage']:loc.select_option(v)
  else:loc.fill(str(v))
 el=f.element_handle()
 f.locator('button[type=submit]').first.click()
 el.wait_for_element_state('hidden')
 assert not p.locator('#msg').inner_text()
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),action
 print(action,'OK',flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').getenv('TEST_CHROME'),args=['--no-sandbox'])
 c=page('customer',390);a=page('owner',1366)

 submit(c,'create',shop='카페 온유',note='디저트와 커피를 소개하고 싶어요',consent=True)
 assert c.locator('.kpis').count()==0
 a.reload()
 submit(a,'production',minutes=60,hourly=10000,ai=1000,stage='프리뷰',domain='example.invalid')
 submit(a,'quote',price=99000,limit=2,note='홈페이지')
 def work():
  f=a.locator('[data-action=saveDraft]')
  f.evaluate("e=>e.closest('details').open=true")
  return f
 f=work()
 f.locator('[name=target]').fill('https://example.invalid')
 f.locator('[name=detail]').fill('커피와 디저트')
 def button(k):return f.locator('[data-work='+k+']')
 button('enhance').click()
 f.get_by_text('밝기·대비',exact=False).wait_for()
 for k in ['banner','detail','menu','html','video']:
  with a.expect_download(timeout=60000) as x: button(k).click()
  print(k,x.value.path().stat().st_size,flush=True)
  assert x.value.path().stat().st_size>1000
  if k=='video':
   check=subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=width,height','-of','json',str(x.value.path())])
   info=json.loads(check)
   assert float(info['format']['duration'])==6 and info['streams'][0]==dict(width=720,height=1280)
  if __import__('os').getenv('EXPORT_DEMO')=='yes':x.value.save_as('/tmp/production-'+k)
 f.locator('[data-share]').click()
 a.get_by_text('시안 선택',exact=True).wait_for()
 c.reload()
 c.locator('[data-sample="1"]').click()
 c.frame_locator('#sheet iframe').locator('h1').wait_for()
 c.keyboard.press('Escape')
 submit(c,'select',choice='1')
 submit(c,'publishTrial',consent=True)
 assert not c.locator('form[data-action=extendTrial]').count()
 link=c.locator('a[href*="?trial="]').first.get_attribute('href')
 guest=b.new_page()
 guest.route('**/*',lambda r:route(r,'anonymous'))
 guest.goto('https://desk.local'+link)
 assert '카페 온유' in guest.title()
 a.reload();submit(a,'extendTrial',hours=2)
 c.reload()
 submit(c,'accept',signer='시험 고객',consent=True)
 a.reload();submit(a,'paid',price=99000,note='qa-test')
 submit(a,'sendFinal')
 c.reload()
 with c.expect_download(timeout=5500) as x:c.locator('[data-final=download]').click()
 assert '카페 온유' in x.value.path().read_text()
 submit(a,'expense',item='광고비',amount=1000)
 a.set_viewport_size({'width':390,'height':900})
 assert a.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 print('PASS production UI')
node.terminate()
