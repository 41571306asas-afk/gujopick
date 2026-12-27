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
  from urllib.parse import parse_qsl
  data=call('anonymous',dict(parse_qsl(r.request.url.split('?')[1])))
  if 'pdf' in data['d']:return r.fulfill(content_type=data['d']['type'],body=__import__('base64').b64decode(data['d']['pdf']))
  return r.fulfill(status=data['status'],body=data['d']['html'],headers={'Content-Security-Policy':data['d']['csp']},content_type='text/html; charset=utf-8')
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

 c.on('pageerror',lambda e:print('ERR',str(e)[:170],flush=True))
 c.set_default_timeout(8000)
 f=c.locator('[data-action=selfPublish]')
 f.locator('xpath=..').locator('summary').click()
 for n,v in dict(shop='전자마켓',industry='중고폰 매입',phone='01000000000',registration='0000000000',representative='시험 대표',items='아이폰 | 상담\n갤럭시 | 문의',hours='평일 10시',tagline='중고폰 매입 견적').items():f.locator('[name='+n+']').fill(v)
 f.locator('[name=cover]').set_input_files(str(assets/'assets/cafe-main-nq5npgc7.jpg'))
 f.frame_locator('iframe').get_by_text('중고폰 매입 견적',exact=True).first.wait_for()
 assert '시술' not in f.frame_locator('iframe').locator('body').inner_text()
 try: submit(c,'selfPublish',consent=True)
 except:
  print(c.locator('#msg').text_content(),errors);raise
 link=c.locator('a[href*="?trial="]').first.get_attribute('href')
 print('published',flush=True)
 assert c.locator('[data-action=selfEdit]').count()
 submit(c,'selfEdit',tagline='매입 가격 상담',consent=True)
 guest=b.new_page()
 guest.route('**/*',lambda r:route(r,'anonymous'))
 guest.on('console',lambda e:print(e.text[:160]) if e.type=='error' else None)
 guest.goto('https://desk.local'+link)
 guest.locator('#preview-lookbook').wait_for(timeout=5000)
 guest.wait_for_function('document.querySelector(\'main img\').naturalWidth>0',timeout=4000)
 assert guest.locator('h1').inner_text()=='매입 가격 상담'
 assert not guest.locator('[data-action=extendTrial]').count()
 submit(c,'accept',signer='시험 고객',consent=True)
 a.reload();submit(a,'paid',price=99000,note='qa-test')
 c.reload();c.locator('a[href*="/site/"]').first.wait_for()
 submit(c,'requestDomain',domain='store.example.com')
 assert not errors,errors
 print('PASS self site')
node.terminate()
