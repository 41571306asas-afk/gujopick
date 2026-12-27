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
 if f in ('api/account','api/projects'):
  d=call(role,r.request.post_data_json)
  if d['status']!=200:print(d,flush=True)
  if 'pdf' in d['d']:return r.fulfill(content_type='application/pdf',body=__import__('base64').b64decode(d['d']['pdf']))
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
  elif k in ['choice','rating']:loc.select_option(v)
  else:loc.fill(str(v))
 el=f.element_handle()
 f.locator('button').click()
 el.wait_for_element_state('hidden')
 assert not p.locator('#msg').inner_text()
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),action
 print(action,'OK',flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').getenv('TEST_CHROME'),args=['--no-sandbox'])
 c=page('customer',390);a=page('owner',1366)
 c.goto('https://desk.local/order.html?gpForm=1&sample=cinematic#/homepage')
 c.wait_for_timeout(700)

 for k,v in [('shopName','데모 카페'),('businessType','카페'),('message','테스트 접수'),('phone','01000000001'),('email','customer@example.invalid')]:
  for _ in range(3):
   if not c.locator('#'+k).is_visible(): c.get_by_text('다음',exact=True).last.click()
  c.fill('#'+k,v)
 c.locator('#consent').check()
 c.get_by_text('신청 완료하고 2안 받기',exact=True).last.click()
 c.wait_for_timeout(600)
 assert call('customer',{'action':'list'})['d']['rows'],(errors,c.locator('form').inner_text()[-250:])
 print('PASS website customer form')
 c.goto('https://desk.local/projects.html')
 a.reload();submit(a,'manage',manager='담당',cost=15000,note='private')
 submit(a,'quote',price=99000,limit=1,note='기본형, 수정 1회')
 submit(a,'samples',first='https://example.invalid/a',second='https://example.invalid/b')
 c.reload();submit(c,'select',choice='1')
 c.reload();submit(c,'accept',signer='시험 고객',consent=True)
 with c.expect_download(timeout=8000) as doc:
  c.locator('[data-pdf]').click()
 assert doc.value.path().read_bytes().startswith(b'%PDF')
 print('PASS signed document download')
 c.locator('[data-print]').click();assert '계약 확인서' in c.locator('dialog').inner_text();c.keyboard.press('Escape')
 a.reload();submit(a,'paid',price=99000,note='DEMO-1')
 a.reload();submit(a,'deliver',url='https://example.invalid/v1',note='첫 전달')
 c.reload();submit(c,'revise',note='색상 변경')
 a.reload();submit(a,'deliver',url='https://desk.local/v2',note='최종')
 c.reload();assert c.get_by_text('결과물 열기').get_attribute('href').endswith('v2')
 with c.expect_download(timeout=5000) as x:
  c.get_by_text('결과물 열기').click()
 assert x.value.path().read_bytes()==b'DELIVERY 2026'
 print('PASS download bytes')
 c.reload()
 submit(c,'finish');submit(c,'review',rating='5',note='후기')
 submit(c,'dispute',price=9000,note='부분 환불')
 a.reload();submit(a,'resolve',price=9000,note='DEMO-2')
 assert not call('other',{'action':'list'})['d']['rows']
 assert 'private' not in json.dumps(call('customer',{'action':'list'}))
 assert not errors,errors
 print('PASS browser QA')
node.terminate()
