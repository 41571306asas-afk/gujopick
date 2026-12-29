"""고객이 덜 헤매게 돕는 것들을 눌러 본다: 공개 전 할 일, 사진 여러 장 넣기, 하루 무료 공개, 문의 알림.
먼저 node qa/maker-server.mjs 4173 을 띄운다. PICS=<사진이 든 폴더>"""
import asyncio,os,glob,json,random
src=open(os.path.dirname(os.path.abspath(__file__))+'/ways.py').read().split("async def run(")[0];ns={'__name__':'x'};os.environ.setdefault('OUT','/tmp/w/help');exec(src,ns)
page,shot,ok,bad,name,B=ns['page'],ns['shot'],ns['ok'],ns['bad'],ns['name'],ns['B']
from playwright.async_api import async_playwright
PICS=sorted(glob.glob(os.environ.get('PICS','/tmp/pics')+'/*.jpg'))
# 시험 브라우저는 알림 회사에 닿지 않으므로 기기 등록만 흉내 낸다. 서버로 가는 값과 화면은 실제와 같다.
FAKE="""(()=>{let on=null;const b=n=>btoa(String.fromCharCode(...n)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');const P=PushManager.prototype
P.getSubscription=async()=>on;P.subscribe=async o=>{const k=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),p=new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey)),a=crypto.getRandomValues(new Uint8Array(16)),endpoint='https://fcm.googleapis.com/fcm/send/'+crypto.randomUUID();return on={endpoint,options:{applicationServerKey:o.applicationServerKey.buffer||o.applicationServerKey},toJSON:()=>({endpoint,keys:{p256dh:b(p),auth:b(a)}}),unsubscribe:async()=>{on=null;return true}}}
Notification.requestPermission=async()=>'granted';Object.defineProperty(Notification,'permission',{get:()=>on?'granted':'default'})})()"""
async def make(pg,tpl,trade,shop):
 await pg.goto('about:blank');await pg.goto(B+'/maker.html#/new/trade/'+trade);await pg.wait_for_selector('.s2');await pg.click('.more')
 await pg.click(f'.tpl[data-t="{tpl}"] .use');await name(pg,shop);await pg.click('.s3 .send');await pg.wait_for_selector('.ed',timeout=25000);await pg.wait_for_timeout(1600)
todo=lambda pg:pg.locator('.todo:not([hidden]) [data-do]').all_inner_texts()
async def draft(pg):return await pg.evaluate("async()=>{const id=location.hash.split('/')[2];const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'site.open',id})});return (await r.json()).draft}")
async def run(br,W,H,tag):
 for tpl,trade,shop in (('wave','횟집','바다횟집'),('cafe','카페','온도커피'),('gauge','중고노트북','가나전자')):
  t=f'{tag} {tpl}';pg=await page(br,W,H);await pg.context.grant_permissions(['notifications']);await pg.add_init_script(FAKE);await make(pg,tpl,trade,shop)
  T=await todo(pg);print('   할 일:',T);ok(t+' 시작부터 할 일이 보임',any('사진' in x for x in T) and any('주소' in x for x in T) and any('필수' in x for x in T));await shot(pg,f'{tag}-{tpl}-1-todo')
  ok(t+' 가로로 밀리지 않음',await pg.evaluate('document.documentElement.scrollWidth')<=W);h=await pg.evaluate("[document.querySelector('.stage').getBoundingClientRect(),document.querySelector('.tabs').getBoundingClientRect(),document.querySelector('.todo').getBoundingClientRect()].map(r=>[Math.round(r.top),Math.round(r.bottom),Math.round(r.height)])");ok(t+' 화면이 겹치지 않음',h[0][0]>=h[2][1]-1 and h[0][2]>300 and h[2][2]<64 and h[1][1]<=H+1,h)
  # 사진 여러 장
  n0=[int(''.join(c for c in x if c.isdigit())) for x in T if '사진' in x][0]
  await pg.click('[data-do=photos]');await pg.wait_for_selector('.many');await pg.wait_for_timeout(300);await shot(pg,f'{tag}-{tpl}-2-photos')
  async with pg.expect_file_chooser() as fc:await pg.click('.many')
  await (await fc.value).set_files(PICS[:6]);await pg.wait_for_selector('.seats',timeout=60000);await pg.wait_for_timeout(300);await shot(pg,f'{tag}-{tpl}-3-seats')
  s0=await pg.evaluate("[...document.querySelectorAll('.seats i')].slice(0,2).map(x=>x.style.backgroundImage)");await pg.click('.seats [data-i="0"]');await pg.click('.seats [data-i="1"]');s1=await pg.evaluate("[...document.querySelectorAll('.seats i')].slice(0,2).map(x=>x.style.backgroundImage)");ok(t+' 두 장 자리 바꾸기',s0==s1[::-1] and s0[0]!=s0[1])
  await pg.click('dialog [data-ok]');await pg.wait_for_timeout(2600);T=await todo(pg);n1=[int(''.join(c for c in x if c.isdigit())) for x in T if '사진' in x];n1=n1[0] if n1 else 0;ok(t+' 넣은 만큼 할 일이 줄어듦',n1<=n0-min(6,n0)+0,f'{n0} → {n1}')
  await pg.wait_for_function("document.querySelector('.st').textContent==='저장됨'",timeout=20000);d=json.dumps(await draft(pg));ok(t+' 서버에 저장됨',len(set(x[:64] for x in d.split('"src": "img-')[1:]))>=min(6,n0),len(set(x[:64] for x in d.split('"src": "img-')[1:])))
  if W<900:await pg.evaluate("document.querySelector('.panel').classList.remove('open')")
  await pg.wait_for_timeout(500);await shot(pg,f'{tag}-{tpl}-4-filled');await pg.click('[data-a=undo]');await pg.wait_for_timeout(900);T=await todo(pg);ok(t+' 한 번에 되돌리기',any(str(n0) in x for x in T));await pg.click('[data-a=redo]');await pg.wait_for_timeout(900)
  # 남은 자리도 채우기
  if n1:
   await pg.click('[data-do=photos]')
   async with pg.expect_file_chooser() as fc:await pg.click('.many')
   await (await fc.value).set_files(PICS[6:9]);await pg.wait_for_selector('.seats',timeout=60000)
   if await pg.locator('[data-rest]').count():await pg.check('[data-rest]')
   await pg.click('dialog [data-ok]');await pg.wait_for_timeout(2600);T=await todo(pg);ok(t+' 남은 자리까지 채우면 사진 할 일이 사라짐',not any('사진' in x for x in T),[x for x in T if '사진' in x])
  # 주소와 사업자 정보
  await pg.click('[data-do=address]');await pg.wait_for_timeout(350);ok(t+' 주소 칸으로 감',await pg.evaluate("document.activeElement.name")=='address');await pg.fill('.panel [name=address]','인천 중구 항동 1-1')
  await pg.click('[data-do=info]');await pg.wait_for_timeout(350);ok(t+' 빈 필수 칸으로 감',await pg.evaluate("document.activeElement.name")=='owner');await pg.fill('.panel [name=owner]','홍길동');await pg.fill('.panel [name=registration]',str(random.randrange(10**9,10**10)));await pg.press('.panel [name=registration]','Tab');await pg.wait_for_timeout(900)
  T=await todo(pg);print('   남은 할 일:',T);ok(t+' 넣으면 사라짐',not any('주소' in x or '대표자' in x for x in T))
  if any('금액' in x for x in T):await pg.click('[data-do=price]');await pg.wait_for_timeout(300);ok(t+' 금액 고치는 곳으로 감',await pg.locator('.panel h2').first.inner_text() in ('내용','목록'));await shot(pg,f'{tag}-{tpl}-5-price')
  if W<900:await pg.evaluate("document.querySelector('.panel').classList.remove('open')")
  # 하루 무료 공개
  await pg.click('.bar .go');await pg.wait_for_selector('dialog .plans');x=await pg.inner_text('dialog');ok(t+' 하루 무료 안내','하루 무료로 공개' in x and '24시간' in x and '1시간' not in x);await shot(pg,f'{tag}-{tpl}-6-publish')
  for c in await pg.locator('dialog input[type=checkbox]').all():await c.check()
  await pg.click('dialog form .go');await pg.wait_for_selector('dialog [data-copy]');await pg.wait_for_timeout(400);x=await pg.inner_text('dialog');ok(t+' 공개 직후 알림 안내','알려 드릴까요' in x and '월' in x);await shot(pg,f'{tag}-{tpl}-7-open')
  u=await pg.input_value('dialog input[readonly]')
  if tpl=='wave':
   await pg.click('dialog [data-bellgo]');await pg.wait_for_selector('.panel [data-bell1]');await pg.click('.panel [data-bell1]');await pg.wait_for_selector('.panel [data-bellt]',timeout=15000);ok(t+' 알림 켜기','새 문의를 알려 드립니다' in await pg.inner_text('.panel'));await shot(pg,f'{tag}-{tpl}-8-bell')
  if await pg.locator('dialog').count():await pg.keyboard.press('Escape')
  await pg.wait_for_timeout(300);left=await pg.inner_text('.left');ok(t+' 남은 시간',('23시간' in left or '24시간' in left),left)
  v=await page(br,W,H,False);await v.goto(u);await v.wait_for_timeout(900);ok(t+' 손님 화면 위 안내','시간' in await v.inner_text('.trial') and '1440' not in await v.inner_text('.trial'),(await v.inner_text('.trial')).strip());await shot(v,f'{tag}-{tpl}-9-guest')
  # 문의 → 문의함
  sid=(await pg.evaluate("location.hash")).split('/')[2];key=u.split('/')[-1]
  r=await pg.request.post(B+'/api/projects?lead='+key,data={'name':'김손님','phone':'010-1111-2222','item':'예약','message':'자리 있나요','consent':'on'});ok(t+' 문의 접수',r.status==200,await r.text())
  await pg.goto('about:blank');await pg.goto(B+'/maker.html#/edit/'+sid+'/leads');await pg.wait_for_selector('.lead');await pg.wait_for_timeout(900);ok(t+' 알림 주소로 열면 문의함','김손님' in await pg.inner_text('.panel') and await pg.locator('.panel [data-bell]').count()==1);await shot(pg,f'{tag}-{tpl}-10-leads')
  # 닫으면 다시 나오지 않는다
  if await pg.locator('.todo:not([hidden])').count():
   if W<900:await pg.evaluate("document.querySelector('.panel').classList.remove('open')")
   await pg.click('.todo [data-hide]');await pg.wait_for_timeout(200);await pg.reload();await pg.wait_for_selector('.ed');await pg.wait_for_timeout(900);ok(t+' 닫은 안내는 다시 나오지 않음',await pg.locator('.todo:not([hidden])').count()==0)
  # 끝난 뒤
  await pg.request.get(B+'/qa/expire');await pg.reload();await pg.wait_for_selector('.ed');await pg.wait_for_timeout(700);await pg.click('.bar .go');await pg.wait_for_selector('dialog');ok(t+' 끝난 뒤 결제 안내','무료 공개가 끝났습니다' in await pg.inner_text('dialog'))
  await pg.goto(B+'/maker.html#/');await pg.wait_for_timeout(900);await shot(pg,f'{tag}-{tpl}-11-home');ok(t+' 화면 오류 없음',not pg.errs,pg.errs[:3] or '');await pg.context.close();await v.context.close()
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  for W,H,tag in ((1440,900,'PC'),(390,844,'폰')):await run(br,W,H,tag)
  await br.close()
 print('실패',len(bad),bad)
asyncio.run(main())
