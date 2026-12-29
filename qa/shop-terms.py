# 약관과 정책, 주소 검색, 가벼운 주문서를 손님과 사장님 화면에서 눌러 본다. python3 qa/shop-terms.py http://localhost:4173
import asyncio,sys,json,os
from playwright.async_api import async_playwright
B=sys.argv[1];OUT=os.environ.get('SHOTS','/tmp/w');bad=[]
def ok(n,v,x=''):print(('PASS ' if v else 'FAIL ')+n+(' · '+str(x)[:260] if x!='' else ''));(v or bad.append(n))
async def local(route):
 q=route.request;h={**q.headers};h.pop('host',None)
 if 'origin' in h:h['origin']=B
 await route.fulfill(response=await route.fetch(url=q.url.replace('https://gujo.me',B),headers=h))
# 주소 검색 회사의 화면 대신 고른 결과만 돌려주는 가짜 화면
POST="window.kakao={Postcode:function(o){this.embed=function(el){el.innerHTML='<button type=button id=pick>서울 강남구 테헤란로 1</button>';el.querySelector('#pick').onclick=()=>o.oncomplete({zonecode:'06236',userSelectedType:'R',address:'서울 강남구 테헤란로 1',roadAddress:'서울 강남구 테헤란로 1',jibunAddress:'서울 강남구 역삼동 1',buildingName:'견본빌딩'})}}}"
async def ctx(b,W,H,qa=None,post=True):
 c=await b.new_context(viewport={'width':W,'height':H},is_mobile=W<600,has_touch=W<600);await c.route('https://gujo.me/**',local)
 await c.route('**/postcode.v2.js',(lambda r:r.fulfill(body=POST,content_type='text/javascript')) if post else (lambda r:r.abort()))
 if qa:await c.add_cookies([{'name':'qa','value':qa,'url':B}])
 g=await c.new_page();g.er=[];g.on('pageerror',lambda e:'serviceWorker' in str(e) or g.er.append(str(e)[:200]));return g
async def over(g):return await g.evaluate('document.documentElement.scrollWidth-innerWidth')
async def shot(g,n,full=False):
 try:await g.screenshot(path=f'{OUT}/{n}.png',full_page=full,timeout=15000)
 except Exception as e:print('shot',n,str(e)[:60])
async def sheet(g,k):
 await g.evaluate("()=>{const b=document.querySelectorAll('button.it')[0];b.click();document.getElementById('db').click()}");await g.wait_for_timeout(300);await g.click('#of [type=submit]');await g.wait_for_url('**/buy.html*');await g.wait_for_selector('[name=n]')
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();c=await b.new_context();S=json.loads(await(await c.request.get(B+'/qa/shops')).text());K=S['closet'];T=S['pension-01']
  for W,H,t in((390,844,'phone'),(1366,860,'pc')):
   g=await ctx(b,W,H);await g.goto(B+'/site/'+K['key']);await g.wait_for_timeout(900)
   L=await g.evaluate("()=>[...document.querySelectorAll('a[href*=\"shop-terms.html\"]')].map(a=>[a.textContent,a.href,a.getClientRects().length>0])");ok(t+' 홈페이지 맨 아래에 약관 세 가지',[x[0] for x in L]==['이용약관','개인정보처리방침','배송·교환·환불'] and all(x[2] for x in L),L)
   await g.locator('a[href*="shop-terms.html"]').first.scroll_into_view_if_needed();await g.wait_for_timeout(300);await shot(g,f't-{t}-foot')
   await sheet(g,K['key']);await g.wait_for_timeout(300);x=await g.inner_text('main');ok(t+' 주문서에는 상품, 배송 정보, 결제만',all(w in x for w in('주문 상품','배송 정보','결제 수단','결제 금액')) and not any(w in x for w in('환불 안내','통신판매중개자','사업자등록번호')) and await g.locator('[name=agree]').count()==0,[w for w in('환불 안내','통신판매중개자','사업자등록번호') if w in x]);await shot(g,f't-{t}-buy',True)
   await g.fill('[name=n]','김손님');await g.fill('[name=p]','01012345678');await g.locator('.go:visible').first.click();await g.wait_for_timeout(200);ok(t+' 주소 없이는 넘어가지 않음','주소' in await g.inner_text('.err'),await g.inner_text('.err'))
   await g.click('[data-zip]');await g.click('#pick');await g.wait_for_timeout(150);ok(t+' 주소 검색으로 채움',await g.input_value('[name=zip]')=='06236' and '견본빌딩' in await g.input_value('[name=a]') and await g.locator('[name=d]').is_visible());await g.fill('[name=d]','101호');await shot(g,f't-{t}-buy2',True)
   for k,w in(('use','제1조'),('privacy','받는 정보와 쓰는 곳'),('refund','교환과 반품을 받는 기간')):
    await g.evaluate("document.querySelector('.by').scrollIntoView({block:'center'})");await g.locator(f'[data-legal={k}]:visible').first.click();await g.wait_for_selector('.lg-d .lg');ok(t+' 주문서에서 보기 '+k,w in await g.inner_text('.lg-d'));k=='use' and await shot(g,f't-{t}-dlg');await g.click('.lg-d [data-x]')
   ok(t+' 적던 내용이 그대로',await g.input_value('[name=n]')=='김손님');await g.locator('.go:visible').first.click();await g.wait_for_selector('text=모의');await g.locator('[name=choice]').first.click();await g.wait_for_selector('text=주문이 완료됐습니다');x=await g.inner_text('main');ok(t+' 주문 완료 화면에 받는 곳','견본빌딩' in x and '101호' in x);await shot(g,f't-{t}-done',True);await g.click('[data-legal=refund]');await g.wait_for_selector('.lg-d .lg');await g.click('.lg-d [data-x]');ok(t+' 주문서 넘침 없음',await over(g)<=0)
   # 회원가입
   await g.goto(B+'/member.html?s='+K['key']+'#/join');await g.wait_for_selector('[name=all]');x=await g.inner_text('.cons');ok(t+' 가입 동의에 이용약관과 개인정보','이용약관에 동의합니다' in x and '개인정보 수집과 이용에 동의합니다' in x);await shot(g,f't-{t}-join',True)
   await g.fill('[name=email]',f'kim-{t}@example.invalid');await g.fill('[name=password]','abcd12345');await g.fill('[name=name]','김회원');await g.fill('[name=phone]','01022223333');await g.click('.go');await g.wait_for_timeout(150);ok(t+' 동의하지 않으면 가입하지 않음','14세' in await g.inner_text('.err'),await g.inner_text('.err'))
   await g.check('[name=all]');ok(t+' 모두 동의',all([await g.is_checked(f'[name={n}]') for n in('age','use','agree','mk')]));await g.uncheck('[name=mk]');ok(t+' 하나 끄면 모두 동의도 꺼짐',not await g.is_checked('[name=all]'))
   await g.click('[data-zip]');await g.click('#pick');await g.fill('[name=d]','7층');await g.click('.go');await g.wait_for_selector('text=가입했습니다');await g.goto(B+'/member.html?s='+K['key']+'#/me');await g.wait_for_selector('#f1');ok(t+' 가입할 때 적은 배송지가 내 정보에',await g.input_value('[name=zip]')=='06236' and await g.input_value('[name=d]')=='7층');await shot(g,f't-{t}-me',True);ok(t+' 회원 화면 넘침과 오류 없음',await over(g)<=0 and not g.er,g.er)
   # 회원 주문서에는 저장한 주소
   await g.goto(B+'/site/'+K['key']);await g.wait_for_timeout(700);await sheet(g,K['key']);ok(t+' 회원 주문서에 저장한 주소',await g.input_value('[name=zip]')=='06236' and await g.input_value('[name=d]')=='7층')
   # 약관 화면
   await g.goto(B+'/shop-terms.html?s='+K['key']+'#refund');await g.wait_for_selector('.lg h3');x=await g.inner_text('main');ok(t+' 배송비가 실제 값으로','배송비는' in x and '7일 안에' in x and '사업자등록번호' in x);await shot(g,f't-{t}-page',True);await g.click('nav.tabs a[href="#privacy"]');await g.wait_for_timeout(200);x=await g.inner_text('main');ok(t+' 개인정보처리방침에 회원 항목','회원가입' in x and '택배회사' in x and '5년' in x);ok(t+' 약관 화면 넘침과 오류 없음',await over(g)<=0 and not g.er,g.er)
   await g.context.close()
   # 사장님이 고친다
   s=await ctx(b,W,H,K['qa']);await s.goto(B+'/maker.html#/desk/'+K['id']+'/set');await s.wait_for_selector('[data-pol]');await s.locator('[data-pol]').first.scroll_into_view_if_needed();await shot(s,f't-{t}-set',True);ok(t+' 설정에 약관과 정책 세 가지',await s.locator('[data-pol]').count()==3)
   await s.click('[data-pol=refund]');await s.wait_for_selector('.dk-pol textarea');await s.wait_for_timeout(300);await shot(s,f't-{t}-edit');v=await s.input_value('.dk-pol textarea');today=await s.evaluate("new Date(Date.now()+324e5).toISOString().slice(0,10)");ok(t+' 주문이 있으면 7일 뒤로 넣어 둠',await s.input_value('.dk-pol [name=from]')>today,await s.input_value('.dk-pol [name=from]'))
   mine=v.replace('- 마음이 바뀌어 반품하면','- '+t+' 시험 문구입니다. 마음이 바뀌어 반품하면',1) if t=='phone' else v+'\n- pc 시험 문구입니다.';await s.fill('.dk-pol textarea',mine);await s.click('.dk-pol .go');await s.wait_for_selector('.dk-pol',state='detached');await s.wait_for_timeout(300);x=await s.inner_text('.dk-body');ok(t+' 언제부터 바뀌는지 보임','새 내용으로 바뀝니다' in x)
   g=await ctx(b,W,H);await g.goto(B+'/shop-terms.html?s='+K['key']+'#refund');await g.wait_for_selector('.lg-n');now=await g.evaluate("[...document.querySelectorAll('section>.lg')].map(x=>x.textContent).join('')");ok(t+' 적용 전에는 지금 내용 그대로, 바뀔 내용은 따로',t+' 시험 문구' not in now and t+' 시험 문구' in await g.evaluate("document.querySelector('.lg-n').textContent"));await g.click('.lg-n summary');await shot(g,f't-{t}-next',True)
   await s.click('[data-pol=refund]');await s.wait_for_selector('.dk-pol textarea');await s.fill('.dk-pol [name=from]',today);await s.click('.dk-pol .go');await s.wait_for_selector('.dk-pol',state='detached');await g.reload();await g.wait_for_selector('.lg h3');now=await g.evaluate("[...document.querySelectorAll('section>.lg')].map(x=>x.textContent).join('')");ok(t+' 오늘부터로 바꾸면 바로 보임',t+' 시험 문구' in now and '법이 손님에게 더 유리하면' in now)
   await s.click('[data-pol=refund]');await s.wait_for_selector('.dk-pol textarea');await s.click('[data-base]');await s.fill('.dk-pol [name=from]',today);await s.click('.dk-pol .go');await s.wait_for_selector('.dk-pol',state='detached');await s.wait_for_timeout(300);await g.reload();await g.wait_for_selector('.lg h3');now=await g.evaluate("[...document.querySelectorAll('section>.lg')].map(x=>x.textContent).join('')");ok(t+' 기본 내용으로 되돌리기',t+' 시험 문구' not in now)
   ok(t+' 설정 화면 넘침과 오류 없음',await over(s)<=0 and not s.er+g.er,s.er+g.er);await s.context.close();await g.context.close()
  # 다른 사람은 못 고친다
  s=await ctx(b,390,844,T['qa']);r=await s.request.post(B+'/api/shop',data={'op':'termsave','site':K['id'],'k':'use','t':None},headers={'origin':B});ok('다른 사장님은 고칠 수 없음',r.status in(403,404),r.status);await s.context.close()
  # 숙소: 환불 이름이 다르고 주소를 묻지 않는다
  g=await ctx(b,390,844);await g.goto(B+'/shop-terms.html?s='+T['key']);await g.wait_for_selector('.lg h3');ok('숙소는 예약 취소·환불',(await g.locator('nav.tabs a').all_inner_texts())==['이용약관','개인정보처리방침','예약 취소·환불']);await g.goto(B+'/shop-terms.html');await g.wait_for_selector('.lg h3');ok('견본 약관','견본 매장' in await g.inner_text('body'));await g.context.close()
  # 주소 검색을 열 수 없으면 직접 적는다
  g=await ctx(b,390,844,post=False);await g.goto(B+'/site/'+K['key']);await g.wait_for_timeout(700);await sheet(g,K['key']);await g.click('[data-zip]');await g.wait_for_selector('[data-zb]:not([hidden])',timeout=20000);said=await g.inner_text('.err');await g.fill('[name=zip]','63100');await g.fill('[name=a]','제주 제주시 첨단로 1');await g.locator('[name=d]').click();ok('검색이 막히면 직접 적기',await g.locator('[name=zip]').is_visible() and '직접 적어' in said,said);await shot(g,'t-phone-hand',True);await g.context.close()
  await b.close()
 print('FAIL '+', '.join(bad) if bad else 'ALL PASS');sys.exit(bool(bad))
asyncio.run(main())
