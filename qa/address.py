"""아이디.gujo.me 주소를 처음부터 끝까지 눌러 본다. 시험 서버(GP_ADDR=1 qa/maker-server.mjs)와 qa/address-host.mjs 를 먼저 띄운다."""
import os,re
from playwright.sync_api import sync_playwright
B=os.environ.get('GP_QA','http://localhost:4173');T=os.environ.get('GP_TLS','4443');O=os.environ.get('GP_OUT','/tmp/w/');bad=[];os.makedirs(O,exist_ok=True)
def ok(n,v,m=''):
 print(('PASS ' if v else 'FAIL ')+n,'' if v else m);v or bad.append(n)
P="async b=>{const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return {s:r.status,...await r.json()}}"
wide=lambda g:g.evaluate('document.documentElement.scrollWidth-innerWidth')<=0
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox',f'--host-resolver-rules=MAP *.gujo.me:443 127.0.0.1:{T}, MAP gujo.me:443 127.0.0.1:{T}, MAP gujopick.com:443 127.0.0.1:{T}'],**({'executable_path':os.environ['GP_CHROME']} if os.environ.get('GP_CHROME') else {}),**({'proxy':{'server':os.environ['HTTPS_PROXY'],'bypass':'.gujo.me,gujo.me,gujopick.com,localhost'}} if os.environ.get('HTTPS_PROXY') else {}))
 def page(W=1280,H=860,**k):
  c=b.new_context(viewport={'width':W,'height':H},locale='ko-KR',ignore_https_errors=True,**k);g=c.new_page();g.er=[];g.on('pageerror',lambda e:g.er.append(str(e)[:200]));return c,g
 def site(g,shop,reg):
  id=g.evaluate(P,{'action':'site.create','way':'sample','asis':True,'template':'restaurant','industry':'한식당','info':{'shop':shop,'phone':'032-555-0101','owner':'홍길동','address':'인천 부평구 1','registration':reg}})['id']
  o=g.evaluate(P,{'action':'site.open','id':id});d=o['draft']
  for x in d.get('sections',[]):
   if x['type']=='reviews':x['hide']=True
  g.evaluate(P,{'action':'site.save','id':id,'rev':o['rev'],'doc':d});return id
 for name,k in (('pc',{}),('m',dict(W=390,H=844,is_mobile=True,has_touch=True,device_scale_factor=2))):
  c,g=page(permissions=['clipboard-read','clipboard-write'],**k);g.goto(B+'/qa/login?who=customer');id=site(g,'빛나식당',('12345678'+('91' if name=='pc' else '92')))
  g.goto(B+'/maker.html#/edit/'+id);g.wait_for_selector('.go[data-a=publish]');g.wait_for_timeout(1200);g.click('.go[data-a=publish]');g.wait_for_selector('dialog .adr input');g.wait_for_function("document.querySelector('.adr input').value!==''")
  first='bitnasikdang';ok(name+' 상호로 정한 주소가 미리 채워짐',g.input_value('.adr input')==first,g.input_value('.adr input'));g.locator('.adr').scroll_into_view_if_needed();g.wait_for_timeout(300);g.screenshot(path=O+f'addr-{name}-1.png')
  for v,w in (('ab','세 글자'),('한글','영문 소문자'),('admin','쓸 수 없는'),)+((('isk0309','이미 쓰고'),) if name=='m' else ()):
   g.fill('.adr input',v);g.wait_for_function("document.querySelector('.adr-say.no')",timeout=6000);ok(f'{name} {v} 는 막고 까닭을 알려 줌',w in g.inner_text('.adr-say'),g.inner_text('.adr-say'));g.evaluate("document.querySelector('.adr-say').className='adr-say'")
  g.screenshot(path=O+f'addr-{name}-2.png');want='isk0309' if name=='pc' else 'my-shop77';g.fill('.adr input',want.upper());g.wait_for_selector('.adr-say.ok');ok(name+' 대문자는 소문자로',g.input_value('.adr input')==want);g.wait_for_timeout(200);g.screenshot(path=O+f'addr-{name}-3.png')
  [x.check() for x in g.locator('dialog .tog input[type=checkbox]').all()];g.click('dialog .acts .go');g.wait_for_selector('dialog [data-copy]',timeout=15000);u=g.input_value('dialog label input[readonly]');ok(name+' 공개한 뒤 새 주소를 보여 줌',u==f'https://{want}.gujo.me/',u);g.wait_for_timeout(300);g.screenshot(path=O+f'addr-{name}-4.png');ok(name+' 가로로 넘치지 않음',wide(g))
  # 손님
  _,s=page(**k);r=s.goto(u);s.wait_for_timeout(1800);ok(name+' 손님이 새 주소로 들어옴',r.status==200 and '빛나식당' in s.title()+s.content() and s.url==u,(r.status,s.url));ok(name+' 사진이 모두 보임',s.evaluate("[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.src&&!/unsplash|pexels/.test(i.src)).map(i=>i.src).slice(0,3)")==[],s.evaluate("[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src).slice(0,3)"));s.screenshot(path=O+f'addr-{name}-5.png')
  key=g.evaluate(P,{'action':'site.list'})['sites'][0]['order']['key'];s.goto('https://gujo.me/site/'+key+'?from=qr');s.wait_for_timeout(800);ok(name+' 예전 주소는 새 주소로 넘어감',s.url==u+'?from=qr',s.url)
  # 주소 바꾸기
  g.goto(B+'/maker.html#/desk/'+id+'/set');g.wait_for_selector('[data-addr]');ok(name+' 설정에 주소가 보임',want+'.gujo.me' in g.inner_text('.dk-body'));g.screenshot(path=O+f'addr-{name}-6.png');g.click('[data-addr]');g.wait_for_selector('dialog .adr input');nxt=want+'-new';g.fill('.adr input',nxt);g.wait_for_selector('.adr-say.ok');g.wait_for_timeout(200);g.screenshot(path=O+f'addr-{name}-7.png');g.click('dialog .go');g.wait_for_function(f"document.querySelector('.dk-body')?.innerText.includes('{nxt}.gujo.me')",timeout=9000);ok(name+' 바꾼 주소가 바로 보임',True);ok(name+' 설정 화면 넘침 없음',wide(g))
  s.goto(u);s.wait_for_timeout(800);ok(name+' 바꾸기 전 주소도 새 주소로 이어짐',s.url==f'https://{nxt}.gujo.me/',s.url);r=s.goto('https://nobody-here.gujo.me/');ok(name+' 없는 주소는 안내 화면',r.status==404 and '공개 중인 홈페이지가 없어요' in s.inner_text('body'),s.inner_text('body')[:80])
  ok(name+' 오류 없음',not g.er+s.er,g.er+s.er)
  c.close()
 b.close()
print('실패',len(bad),bad);raise SystemExit(1 if bad else 0)
