"""고객 한 명의 전체 흐름: 만들기 → 고치기 → 다시 접속 → 하루 무료 공개 → 방문자 문의 → 만료 → 결제 확인 → 같은 주소 복구.
먼저 GP_REF=<시험 사이트 폴더> node qa/maker-server.mjs 4173 을 띄운다. 실제 결제와 외부 전송은 없다."""
import asyncio,sys,re,os,json
from playwright.async_api import async_playwright
B='http://localhost:4173';OUT=os.environ.get('OUT','/tmp/w/open');os.makedirs(OUT,exist_ok=True);bad=[]
def ok(n,v,m=''):
 print(('PASS ' if v else 'FAIL ')+n+(' · '+str(m) if m!='' else ''));v or bad.append(n)
async def route(r):
 u=r.request.url
 if 'localhost' in u or u.startswith(('data:','blob:')):return await r.continue_()
 OUTSIDE.add(re.sub(r'^https?://([^/]+).*',r'\1',u));await r.abort()
OUTSIDE=set();REG=['1234567891','2208110019','2208110023','2208110038']
async def ctx(br,W,H,who):
 c=await br.new_context(viewport={'width':W,'height':H},locale='ko-KR',is_mobile=W<600,has_touch=W<600);await c.route('**/*',route);p=await c.new_page();p.errs=[];p.on('pageerror',lambda e:p.errs.append(str(e)[:160]))
 if who:await p.goto(B+'/qa/login?who='+who)
 return p
state=lambda p:p.evaluate("fetch('/qa/state').then(r=>r.json())")
async def opened(p):
 try:await p.wait_for_selector('dialog[open] >> text=공개했습니다',timeout=15000)
 except Exception:raise Exception('공개하지 못함: '+' / '.join(await p.locator('.toast').all_inner_texts()))
async def saved(p):await p.wait_for_function("document.querySelector('.st').textContent==='저장됨'",timeout=15000)
async def run(br,W,H,tag,q,ref,price):
 n=f'{tag} {q}{" (참고 주소)" if ref else ""} '
 p=await ctx(br,W,H,'customer');shot=lambda k:p.screenshot(path=f'{OUT}/{tag}-{"url" if ref else "trade"}-{k}.png')
 if ref:
  await p.goto(B+'/maker.html#/new/url/'+ref);await p.wait_for_selector('.ok1',timeout=20000);await p.click('[data-next]');await p.wait_for_selector('#ind');await p.fill('#ind',q);await p.click('[data-next]')
 else:
  await p.goto(B+'/maker.html#/new');await p.wait_for_selector('#trade');await p.fill('#trade',q);await p.press('#trade','Enter');await p.wait_for_selector('.s2');await p.click('.tpl .use')
 await p.wait_for_selector('[name=shop]');await p.fill('[name=shop]','바람결상회');await p.fill('[name=phone]','010-1234-5678')
 await p.wait_for_timeout(1500);await p.click('.s3 .send');await p.wait_for_selector('.ed',timeout=20000);await p.wait_for_timeout(1500)
 # 제목을 직접 고치고 저장한 뒤 다른 창에서 다시 연다
 f=p.frame_locator('.frame');h=f.locator('h1').first;await h.click();await p.keyboard.press('Control+A');await p.keyboard.type('제가 고친 제목');await p.keyboard.press('Tab');await p.wait_for_timeout(500);await saved(p)
 url=p.url;p2=await p.context.new_page();await p2.goto(url);await p2.wait_for_selector('.ed');await p2.wait_for_timeout(1200);ok(n+'다시 접속해도 고친 제목 유지','제가 고친 제목' in await p2.frame_locator('.frame').locator('h1').first.inner_text());await p2.close()
 # 공개 창: 사업자 정보가 비었으면 먼저 받는다
 await p.click('[data-a=publish]:not(.left)');await p.wait_for_selector('dialog[open]');await p.wait_for_timeout(300)
 if await p.locator('dialog[open] [name=owner]').count():
  await p.fill('dialog[open] [name=owner]','홍길동');await p.fill('dialog[open] [name=registration]',REG.pop())
  for k,v in [('address','인천 남동구 예술로 149'),('hours','평일 10:00–19:00'),('email','a@example.com')]:
   if await p.locator(f'dialog[open] [name={k}]').count() and not await p.input_value(f'dialog[open] [name={k}]'):await p.fill(f'dialog[open] [name={k}]',v)
  await p.click('dialog[open] .go');await p.wait_for_selector('dialog[open] [name=how]')
 t=await p.inner_text('dialog[open]');await shot('publish');ok(n+'공개 전에 하루와 결제 금액 안내','하루 무료로 공개' in t and f'{price:,}원' in t)
 for c in await p.locator('dialog[open] input[type=checkbox][required]').all():await c.check()
 await p.click('dialog[open] .go');await opened(p);link=await p.input_value('dialog[open] input[readonly]');await shot('opened');await p.evaluate("document.querySelector('dialog[open]').close()")
 ok(n+'편집 화면에 남은 시간',(lambda t:all(x in t for x in ('무료','남음','결제하기')))(await p.inner_text('.left')) if await p.locator('.left:visible').count() else False)
 o=[x for x in await state(p) if x.get('trial')][0];end=o['trial']['end']
 v=await ctx(br,390,844,None);r=await v.goto(link);await v.wait_for_timeout(1500);body=await v.inner_text('body');await v.screenshot(path=f'{OUT}/{tag}-{"url" if ref else "trade"}-visit.png')
 ok(n+'방문자에게 고친 내용과 남은 시간이 보임',r.status==200 and '제가 고친 제목' in body and '남은 시간' in body);ok(n+'무료 공개는 검색 노출 차단','noindex' in await v.content() or 'noindex' in (r.headers.get('x-robots-tag') or ''))
 # 방문자 문의 → 주인 문의함
 if ref:
  await v.wait_for_selector('form[data-lead]');await v.fill('form[data-lead] [name=name]','김손님');await v.fill('form[data-lead] [name=phone]','010-2222-3333')
  for s in await v.locator('form[data-lead] select[required]').all():await s.select_option(index=1)
  for s in await v.locator('form[data-lead] input[required][name^=q]').all():await s.fill('256GB' if await s.get_attribute('type')=='text' else '2027-01-05')
  await v.check('form[data-lead] [name=consent]');await v.click('form[data-lead] button[type=submit]');await v.wait_for_timeout(2000);m=await v.inner_text('.q-msg');ok(n+'방문자 문의 접수','접수번호' in m,m)
  await p.click('[data-tab=leads]');await p.wait_for_selector('.lead');ok(n+'문의함에 도착','김손님' in await p.inner_text('.lead'))
  if await p.locator('[data-shut]:visible').count():await p.click('[data-shut]')
  await v.goto(link)
 # 다시 게시해도 시간이 늘지 않는다
 await h.click();await p.keyboard.press('Control+A');await p.keyboard.type('두 번째 제목');await p.keyboard.press('Tab');await p.wait_for_timeout(500);await saved(p);await p.click('[data-a=publish]:not(.left)');await p.wait_for_selector('dialog[open] .go')
 for c in await p.locator('dialog[open] input[type=checkbox][required]').all():await c.check()
 await p.click('dialog[open] .go');await opened(p);await p.evaluate("document.querySelector('dialog[open]').close()")
 o=[x for x in await state(p) if x.get('trial')][0];ok(n+'다시 게시해도 끝나는 시각 그대로',o['trial']['end']==end);await v.reload();ok(n+'다시 게시한 내용 반영','두 번째 제목' in await v.inner_text('body'))
 # 처음 공개한 때로 되돌리고, 다시 최신으로
 if not ref:
  await p.click('[data-tab=history]');await p.wait_for_selector('[data-ver]');await p.click('[data-ver="1"]');await p.wait_for_selector('[data-back]');await p.wait_for_timeout(500);await p.click('[data-back]');await p.wait_for_timeout(1200);ok(n+'이전에 공개한 내용으로 되돌리기','제가 고친 제목' in await f.locator('h1').first.inner_text())
  await p.click('[data-a=undo]');await p.wait_for_timeout(500);ok(n+'되돌리기 취소','두 번째 제목' in await f.locator('h1').first.inner_text());await saved(p)
 # 만료
 await p.evaluate("fetch('/qa/expire')");await p.wait_for_timeout(300);r=await v.reload();t=await v.inner_text('body');await v.screenshot(path=f'{OUT}/{tag}-{"url" if ref else "trade"}-end.png');ok(n+'무료 공개가 끝난 뒤 본문 차단',r.status==410 and '두 번째 제목' not in await v.content(),r.status)
 await p.reload();await p.wait_for_selector('.ed');await p.wait_for_timeout(1200);ok(n+'만료 뒤에도 주인은 편집 가능','두 번째 제목' in await p.frame_locator('.frame').locator('h1').first.inner_text())
 # 결제 신청 → 관리자 확인
 await p.click('[data-a=publish]:not(.left)');await p.wait_for_selector('dialog[open] [name=signer]');t=await p.inner_text('dialog[open]');await shot('pay');ok(n+'만료 뒤 결제 금액 '+f'{price:,}',f'{price:,}원' in t and '같은 주소' in t)
 await p.fill('dialog[open] [name=signer]','홍길동')
 for c in await p.locator('dialog[open] input[type=checkbox][required]').all():await c.check()
 await p.click('dialog[open] .go');await p.wait_for_timeout(1500);o=[x for x in await state(p) if x.get('trial')][0];ok(n+'서버에 남은 신청 금액',(o.get('quote') or {}).get('price')==price,(o.get('quote') or {}).get('price'))
 a=await ctx(br,1440,900,'owner');a.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await a.goto(B+'/projects.html');await a.wait_for_selector('article');x=a.locator('article',has_text=o['receipt']).locator('form[data-action=paid]')
 await x.evaluate("e=>{for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true}");await x.locator('[name=price]').fill(str(price));await x.locator('[name=note]').fill('QA-'+o['receipt'][-6:]);await x.locator('button').click();await a.wait_for_timeout(1500)
 r=await v.goto(link);t=await v.inner_text('body');ok(n+'결제 확인 뒤 같은 주소, 같은 내용',r.status==200 and '두 번째 제목' in t and '남은 시간' not in t,r.status);await v.screenshot(path=f'{OUT}/{tag}-{"url" if ref else "trade"}-paid.png')
 ok(n+'화면 오류 없음',not p.errs and not v.errs and not a.errs,(p.errs+v.errs+a.errs)[:3] or '')
 for z in (p,v,a):await z.context.close()
async def main():
 async with async_playwright() as pw:
  br=await pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for W,H,t in [(1280,860,'pc'),(390,844,'m')]:
   if len(sys.argv)>1 and sys.argv[1]!=t:continue
   for q,ref,price in [('중고노트북매입','',99000),('카페','gnu.example-d.co.kr',199000)]:
    try:await run(br,W,H,t,q,ref,price)
    except Exception as e:ok(f'{t} {q} 끝까지 진행',False,str(e)[:300])
  await br.close()
 ai=[h for h in OUTSIDE if re.search('anthropic|openai|googleapis.com$',h) and 'fonts' not in h];ok('브라우저가 유료 AI 주소를 부르지 않음',not ai,sorted(OUTSIDE));print('실패',len(bad),bad);sys.exit(bool(bad))
asyncio.run(main())
