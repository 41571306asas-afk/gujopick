# 손님 주문 → 모의 결제 → 판매자 배송 → 손님 구매 확정 → 대표 정산까지 화면으로 눌러 본다. python3 qa/shop-ops.py http://localhost:4173
import asyncio,sys,json,os
from playwright.async_api import async_playwright
B=sys.argv[1];OUT=os.environ.get('SHOTS','/tmp/w');bad=[]
def ok(n,v,x=''):print(('PASS ' if v else 'FAIL ')+n+(' · '+str(x)[:200] if x!='' else ''));(v or bad.append(n))
async def local(route):
 q=route.request;h={**q.headers};h.pop('host',None)
 if 'origin' in h:h['origin']=B
 await route.fulfill(response=await route.fetch(url=q.url.replace('https://gujo.me',B),headers=h))
async def ctx(b,W,H,qa=None):
 c=await b.new_context(viewport={'width':W,'height':H},is_mobile=W<600,has_touch=W<600);await c.route('https://gujo.me/**',local)
 if qa:await c.add_cookies([{'name':'qa','value':qa,'url':B}])
 g=await c.new_page();g.er=[];g.on('dialog',lambda d:asyncio.ensure_future(d.accept()));g.on('pageerror',lambda e:'serviceWorker' in str(e) or g.er.append(str(e)[:200]));return g
async def buy(g,key,method='card',choice='결제하기'):
 await g.goto(B+'/site/'+key+'#/p/1');await g.wait_for_timeout(700);await g.locator('#sh-p [data-z]:not(:disabled)').first.click();await g.locator('#sh-p [data-n]').click();await g.wait_for_timeout(400)
 # '바로 구매'는 견본 주문서를 거치지 않고 결제 화면으로 간다
 await g.wait_for_url('**/buy.html*');await g.wait_for_selector('[name=zip]');await g.fill('[name=n]','김손님');await g.fill('[name=p]','01012345678');await g.fill('[name=a]','서울 강남구 테헤란로 1');await g.locator(f'[name=m][value={method}]').check()
 await g.locator('.go:visible').first.click();await g.wait_for_timeout(300);ok('우편번호 없이는 넘어가지 않음','buy.html' in g.url)
 await g.fill('[name=zip]','06236');await g.check('[name=agree]');await g.locator('.go:visible').first.click();await g.wait_for_selector('text=모의');await g.screenshot(path=f'{OUT}/o-window.png')
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();c=await b.new_context();S=json.loads(await(await c.request.get(B+'/qa/shops')).text());F=S['fashion'];St=S['pension-01']
  for W,H,t in((1366,860,'pc'),(390,844,'phone')):
   g=await ctx(b,W,H);await buy(g,F['key'],'kakao' if W<600 else 'card')
   await g.locator('[name=choice]').first.click();await g.wait_for_url('**/buy.html?o=*');await g.wait_for_selector('text=주문이 완료됐습니다');x=await g.inner_text('body');ok(t+' 손님 주문 완료','결제 완료' in x);await g.screenshot(path=f'{OUT}/o-{t}-done.png',full_page=True);link=g.url
   s=await ctx(b,W,H,F['qa']);NAV='.dk-side nav' if W>960 else '.dk-dock';await s.goto(B+'/maker.html#/');await s.wait_for_selector(NAV+' a[href$=orders] em');ok(t+' 첫 화면이 관리페이지','#/desk/'+F['id'] in s.url,s.url);ok(t+' 메뉴에 할 일 수',(await s.inner_text(NAV+' a[href$=orders] em')).strip()=='1',await s.inner_text(NAV+' a[href$=orders] em'));await s.screenshot(path=f'{OUT}/s-{t}-home.png',full_page=True);await s.click(NAV+' a[href$=orders]');await s.wait_for_selector('[data-o]');await s.screenshot(path=f'{OUT}/s-{t}-list.png',full_page=True)
   await s.locator('[data-o]').first.click();await s.wait_for_selector('.sh-d .bill');await s.screenshot(path=f'{OUT}/s-{t}-one.png');await s.click('[data-act=ready]');await s.wait_for_selector('.sh-d header .dk-p:text-is("준비 중")');await s.fill('[name=no]','123456789012');await s.click('[data-ship] button');await s.wait_for_selector('.sh-d header .dk-p:text-is("배송 중")');ok(t+' 배송 시작','123456789012' in await s.inner_text('.sh-d'));await s.click('.sh-d [data-close]')
   await g.reload();await g.wait_for_selector('text=123456789012');await g.screenshot(path=f'{OUT}/o-{t}-sent.png',full_page=True);await g.locator('button',has_text='구매 확정').first.click();await g.wait_for_timeout(900);ok(t+' 구매 확정','구매 확정' in await g.inner_text('h1'),await g.inner_text('h1'))
   # 두 번째 주문은 손님이 취소한다
   await buy(g,F['key']);await g.locator('[name=choice]').first.click();await g.wait_for_url('**/buy.html?o=*');await g.wait_for_selector('text=주문이 완료됐습니다');await g.locator('button',has_text='취소').first.click();await g.fill('dialog textarea, dialog input','색을 바꾸려고요');await g.screenshot(path=f'{OUT}/o-{t}-cancel.png');await g.locator('dialog .go').click();await g.wait_for_timeout(900);ok(t+' 손님 취소',"취소" in await g.inner_text('h1'),await g.inner_text('h1'))
   await s.goto(B+'/maker.html#/');await s.goto(B+'/maker.html#/shop/'+F['id']);await s.wait_for_selector('.dk-tabs');ok(t+' 예전 주문 주소도 열림','/orders' in s.url,s.url);await s.goto(B+'/maker.html#/desk/'+F['id']+'/money');await s.wait_for_selector('[data-account2]');await s.screenshot(path=f'{OUT}/s-{t}-money.png',full_page=True)
   await s.click('[data-account2]');await s.select_option('[name=bank]','국민은행');await s.fill('[name=no]','123-456-7890123');await s.fill('dialog [name=name]','김판매');await s.screenshot(path=f'{OUT}/s-{t}-acc.png');await s.click('dialog .go');await s.wait_for_selector('.dk-acc >> text=*0123');ok(t+' 정산 계좌는 뒷자리만 보임','1234567890123' not in await s.inner_text('body'))
   await s.goto(B+'/maker.html#/desk/'+F['id']+'/goods');await s.wait_for_selector('.dk-t.goods form');q=s.locator('.dk-t.goods form').first;await q.locator('input').fill('0');await q.locator('button').click();await s.wait_for_selector('.dk-t.goods .dk-p.hot');ok(t+' 재고 품절',True);await s.screenshot(path=f'{OUT}/s-{t}-stock.png');q=s.locator('.dk-t.goods form').first;await q.locator('input').fill('');await q.locator('button').click();await s.wait_for_timeout(500)
   over=await s.evaluate('document.documentElement.scrollWidth-innerWidth');ok(t+' 가로 넘침 없음',over<=0,over)
   # 수정 화면의 결제 설정
   await s.goto(B+'/maker.html#/edit/'+F['id']+'/ops');await s.wait_for_selector('[data-sales]');await s.screenshot(path=f'{OUT}/s-{t}-sales.png');await s.fill('[data-sales] [name=fee]','4000');await s.locator('[data-sales] [name=fee]').press('Tab');await s.wait_for_timeout(2600)
   r=json.loads(await(await s.request.post(B+'/api/projects',data={'action':'site.open','id':F['id']},headers={'origin':B})).text());ok(t+' 배송비 저장',r['draft'].get('pay',{}).get('fee')==4000,r['draft'].get('pay'))
   n=await ctx(b,W,H,St['qa']);await n.goto(B+'/maker.html#/desk/'+St['id']+'/days');await n.wait_for_selector('.dk-form [name=a]');await n.fill('[name=a]','2027-02-10' if W>600 else '2027-03-10');await n.fill('[name=b]','2027-02-12' if W>600 else '2027-03-12');await n.click('.dk-form .main');await n.wait_for_selector('[data-un]');ok(t+' 숙소 날짜 막기',True);await n.screenshot(path=f'{OUT}/s-{t}-days.png')
   ok(t+' 화면 오류 없음',not(g.er+s.er+n.er),g.er+s.er+n.er)
   for x in(g,s,n):await x.context.close()
  # 무통장입금: 사장님이 수정 화면에서 계좌를 넣고, 손님이 주문하고, 입금 확인, 환불까지
  K=S['closet']
  for W,H,t in((390,844,'phone'),(1366,860,'pc')):
   s=await ctx(b,W,H,K['qa'])
   if W<600:
    await s.goto(B+'/maker.html#/edit/'+K['id']+'/ops');await s.wait_for_selector('[data-depbox] button');await s.screenshot(path=f'{OUT}/b-{t}-0.png');await s.click('[data-depbox] button');await s.select_option('dialog [name=bank]','카카오뱅크');await s.fill('dialog [name=no]','3333-01-2345678');await s.fill('dialog [name=name]','김사장');await s.screenshot(path=f'{OUT}/b-{t}-1.png');await s.click('dialog .go');await s.wait_for_selector('[data-depbox] >> text=5678');ok(t+' 수정 화면에서 계좌 넣기',True)
   g=await ctx(b,W,H);await g.goto(B+'/site/'+K['key']);await g.wait_for_timeout(700);await g.evaluate("()=>{const b=document.querySelectorAll('button.it')[0];b.click();document.getElementById('db').click()}");await g.wait_for_timeout(300);await g.click('#of [type=submit]');await g.wait_for_url('**/buy.html*');await g.wait_for_selector('[name=m][value=bank]');await g.locator('[name=m][value=bank]').check();await g.wait_for_timeout(200)
   ok(t+' 무통장입금을 고르면 단추가 주문하기',(await g.locator('.go:visible').first.inner_text()).endswith('주문하기'));await g.fill('[name=n]','김손님');await g.fill('[name=p]','01012345678');await g.fill('[name=zip]','06236');await g.fill('[name=a]','서울 강남구 테헤란로 1');await g.fill('[name=payer]','이입금');await g.fill('[name=cash]','01012345678');await g.check('[name=agree]');await g.screenshot(path=f'{OUT}/b-{t}-2.png',full_page=True);await g.locator('.go:visible').first.click();await g.wait_for_selector('.dep');x=await g.inner_text('.dep');ok(t+' 계좌와 금액 안내','3333012345678' in x and '이입금' in x and '김사장' in x,x.replace('\n',' ')[:120]);await g.screenshot(path=f'{OUT}/b-{t}-3.png',full_page=True)
   await s.goto(B+'/maker.html#/');await s.goto(B+'/maker.html#/desk/'+K['id']+'/orders/bank');await s.wait_for_selector('[data-o]');ok(t+' 입금 대기 목록','입금 확인' in await s.inner_text('.dk-body'));await s.locator('[data-o]').first.click();await s.wait_for_selector('.sh-d [data-act=deposit]');await s.wait_for_timeout(250);await s.screenshot(path=f'{OUT}/b-{t}-4.png');await s.click('.sh-d [data-act=deposit]');await s.wait_for_selector('.sh-d header .dk-p:text-is("새 주문")');x=await s.inner_text('.sh-d');ok(t+' 입금 확인','현금영수증' in x and '무통장입금' in x and '다음 카드 정산' in x)
   await g.reload();await g.wait_for_selector('text=결제 완료');await g.locator('[data-cancel]').click();await g.fill('dialog [name=r]','마음이 바뀌어서');await g.fill('dialog [name=bk]','신한은행');await g.fill('dialog [name=bn]','김손님');await g.fill('dialog [name=ba]','110222333444');await g.screenshot(path=f'{OUT}/b-{t}-5.png');await g.locator('dialog .go').click();await g.wait_for_selector('text=취소 요청을 확인하고 있습니다')
   await s.click('.sh-d [data-close]');await s.goto(B+'/maker.html#/desk/'+K['id']+'/orders/claim');await s.locator('tr[data-o]',has_text='취소 요청').first.click();await s.wait_for_selector('.sh-d >> text=110222333444');await s.click('.sh-d [data-refund]');await s.wait_for_selector('text=손님 계좌로 돌려주셨나요');await s.screenshot(path=f'{OUT}/b-{t}-6.png');await s.locator('dialog .go',has_text='돌려줬습니다').click();await s.wait_for_selector('.sh-d >> text=취소됨');ok(t+' 계좌 환불 기록',True);await s.click('.sh-d [data-close]')
   await s.goto(B+'/maker.html#/desk/'+K['id']+'/money');await s.wait_for_selector('[data-depon]');await s.screenshot(path=f'{OUT}/b-{t}-7.png',full_page=True);over=await s.evaluate('document.documentElement.scrollWidth-innerWidth');ok(t+' 무통장입금 화면 넘침과 오류 없음',over<=0 and not g.er+s.er,[over]+g.er+s.er)
   for x in(g,s):await x.context.close()
  o=await ctx(b,1366,860);await o.goto(B+'/qa/login?who=owner');await o.goto(B+'/maker.html#/settle');await o.wait_for_selector('.sh-m');await o.screenshot(path=f'{OUT}/w-1.png',full_page=True);await o.click('[data-now]');await o.click('dialog .go');await o.wait_for_selector('[data-pay]');await o.screenshot(path=f'{OUT}/w-2.png',full_page=True);await o.click('[data-pay]');await o.click('dialog .go');await o.wait_for_selector('text=지급 완료');ok('대표 정산: 마감하고 지급 완료',True);await o.click('[data-direct]');await o.wait_for_timeout(500);ok('무통장입금 수수료 끄기',not await o.is_checked('[data-direct]'));await o.click('[data-direct]');await o.wait_for_timeout(500);await o.fill('[name=pg]','3.3');await o.click('.sh-f .go');await o.wait_for_timeout(500);ok('PG 요율 저장',await o.input_value('[name=pg]')=='3.3');ok('대표 화면 오류 없음',not o.er,o.er)
  await b.close()
 print('실패',len(bad),bad);sys.exit(1 if bad else 0)
asyncio.run(main())
