# 손님 회원: 홈페이지 단추 → 가입 → 로그인한 주문 → 내 주문 → 정보 수정 → 비밀번호 찾기 → 사장님 손님 관리. python3 qa/member-flow.py http://localhost:4173
import asyncio,sys,json,os
from playwright.async_api import async_playwright
B=sys.argv[1];OUT=os.environ.get('SHOTS','/tmp/w');bad=[]
def ok(n,v,x=''):print(('PASS ' if v else 'FAIL ')+n+(' · '+str(x)[:200] if x!='' else ''));(v or bad.append(n))
async def local(route):
 q=route.request;h={**q.headers};h.pop('host',None)
 if 'origin' in h:h['origin']=B
 try:await route.fulfill(response=await route.fetch(url=q.url.replace('https://gujo.me',B),headers=h))
 except Exception:pass
async def ctx(b,W,H,qa=None):
 c=await b.new_context(viewport={'width':W,'height':H},is_mobile=W<600,has_touch=W<600);await c.route('https://gujo.me/**',local)
 if qa:await c.add_cookies([{'name':'qa','value':qa,'url':B}])
 g=await c.new_page();g.er=[];g.on('pageerror',lambda e:'serviceWorker' in str(e) or g.er.append(str(e)[:200]));return g
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();c=await b.new_context();S=json.loads(await(await c.request.get(B+'/qa/shops')).text());K=S['closet']
  for W,H,t in((390,844,'phone'),(1366,860,'pc')):
   g=await ctx(b,W,H);mail=f'{t}@example.invalid'
   await g.goto(B+'/site/'+K['key']);await g.wait_for_selector('#gp-mem',state='attached');await g.wait_for_timeout(500);await g.screenshot(path=f'{OUT}/m-{t}-0.png');await g.evaluate("()=>document.querySelector('#gp-mem').shadowRoot.querySelector('button').click()");await g.screenshot(path=f'{OUT}/m-{t}-00.png');L=await g.evaluate("()=>[...document.querySelector('#gp-mem').shadowRoot.querySelectorAll('a')].map(a=>a.href)");ok(t+' 홈페이지 로그인 단추',len(L)==3 and all('/member.html?s='+K['key'] in x for x in L),L[:1])
   await g.goto(B+f"/member.html?s={K['key']}#/join");await g.wait_for_selector('[name=email]');await g.click('.go');await g.wait_for_timeout(200);ok(t+' 빈칸으로는 가입되지 않음',(await g.inner_text('.err'))!='',await g.inner_text('.err'))
   await g.fill('[name=email]',mail);await g.fill('[name=password]','abcd1234');await g.fill('[name=name]','김손님');await g.fill('[name=phone]','01012345678');await g.check('[name=age]');await g.check('[name=use]');await g.check('[name=agree]');await g.check('[name=mk]');await g.screenshot(path=f'{OUT}/m-{t}-1.png',full_page=True);await g.click('.go');await g.wait_for_selector('text=가입했습니다');ok(t+' 가입하면 내 주문으로','내 주문' in await g.inner_text('h1'));await g.screenshot(path=f'{OUT}/m-{t}-2.png',full_page=True)
   # 로그인한 채 주문
   async def cart():
    await g.goto(B+'/site/'+K['key']);await g.wait_for_timeout(600);await g.evaluate("()=>{const b=document.querySelectorAll('button.it')[0];b.click();document.getElementById('db').click()}");await g.wait_for_timeout(300);await g.click('#of [type=submit]');await g.wait_for_url('**/buy.html*');await g.wait_for_selector('[name=m]')
   await cart();ok(t+' 주문서에 이름과 이메일이 채워짐',await g.input_value('[name=n]')=='김손님' and await g.input_value('[name=email]')==mail);await g.click('[data-hand]');await g.fill('[name=zip]','06236');await g.fill('[name=a]','서울 강남구 테헤란로 1');await g.fill('[name=d]','101호');await g.screenshot(path=f'{OUT}/m-{t}-3.png',full_page=True);await g.locator('.go:visible').first.click();await g.wait_for_selector('text=모의');await g.locator('[name=choice]').first.click();await g.wait_for_selector('text=주문이 완료됐습니다');ok(t+' 회원 주문 뒤 내 주문으로 가는 길',await g.locator('text=내 주문 모두 보기').count()==1)
   await g.click('text=내 주문 모두 보기');await g.wait_for_selector('.od button');ok(t+' 내 주문 목록','결제 완료' in await g.inner_text('.od'));await g.screenshot(path=f'{OUT}/m-{t}-4.png',full_page=True);await g.click('.od button');await g.wait_for_selector('text=주문이 완료됐습니다');ok(t+' 목록에서 주문 열기',True)
   await cart();ok(t+' 두 번째 주문은 주소까지 채워짐',await g.input_value('[name=zip]')=='06236' and await g.input_value('[name=d]')=='101호')
   await g.goto(B+f"/member.html?s={K['key']}#/me");await g.wait_for_selector('#f1');await g.screenshot(path=f'{OUT}/m-{t}-5.png',full_page=True);await g.fill('#f1 [name=name]','김바꿈');await g.click('#f1 .go');await g.wait_for_selector('text=저장했습니다');ok(t+' 정보 수정',await g.input_value('#f1 [name=name]')=='김바꿈')
   await g.click('[data-out]');await g.wait_for_selector('text=비밀번호 찾기');await g.click('text=비밀번호 찾기');await g.wait_for_selector('h1:has-text("비밀번호 찾기")');await g.fill('[name=email]',mail);await g.click('.go');await g.wait_for_selector('[name=code]');M=json.loads(await(await g.request.get(B+'/qa/mail')).text());code=next(m for m in M if m['to']==mail and m['kind']=='code')['lines'][1];await g.fill('[name=code]',code);await g.fill('[name=password]','newpass12');await g.click('.go');await g.wait_for_selector('text=비밀번호를 바꿨습니다');ok(t+' 비밀번호 찾기',True)
   # 비회원 주문 뒤 가입하면 그 주문이 들어온다
   await g.click('.tabs a >> nth=1');await g.wait_for_selector('[data-out]');await g.click('[data-out]');await g.wait_for_selector('text=비밀번호 찾기');await cart();ok(t+' 주문서에서 로그인으로 가는 길',await g.locator('a[href*="back=cart"]').count()==1);await g.click('a[href*="back=cart"]');await g.wait_for_selector('text=로그인하지 않고 주문하기');await g.screenshot(path=f'{OUT}/m-{t}-6.png');await g.click('text=로그인하지 않고 주문하기');await g.wait_for_selector('[name=a]')
   await g.fill('[name=n]','박비회원');await g.fill('[name=p]','01055556666');await g.click('[data-hand]');await g.fill('[name=zip]','06236');await g.fill('[name=a]','서울 강남구 테헤란로 1');await g.locator('.go:visible').first.click();await g.wait_for_selector('text=모의');await g.locator('[name=choice]').first.click();await g.wait_for_selector('text=회원가입하고 주문을 모아 보세요');await g.screenshot(path=f'{OUT}/m-{t}-7.png',full_page=True);await g.locator('a.btn',has_text='회원가입').click();await g.wait_for_selector('[name=age]')
   await g.fill('[name=email]','b'+mail);await g.fill('[name=password]','abcd1234');await g.fill('[name=name]','박비회원');await g.fill('[name=phone]','01055556666');await g.check('[name=age]');await g.check('[name=use]');await g.check('[name=agree]');await g.click('.go');await g.wait_for_selector('.od button');ok(t+' 방금 한 비회원 주문이 내 주문에',await g.locator('.od button').count()==1 and '방금 한 주문' in await g.inner_text('body'))
   o1=await g.evaluate('document.documentElement.scrollWidth-innerWidth')
   # 사장님
   s=await ctx(b,W,H,K['qa']);await s.goto(B+'/maker.html#/desk/'+K['id']+'/people');await s.wait_for_selector('[data-p]');ok(t+' 손님 목록','김바꿈' in await s.inner_text('[data-pl]') and '박비회원' in await s.inner_text('[data-pl]'));await s.screenshot(path=f'{OUT}/m-{t}-8.png',full_page=True);await s.fill('[data-find]','박비');await s.wait_for_timeout(200);n=await s.locator('[data-p]').count();ok(t+' 이름으로 찾기',n>=1 and '김바꿈' not in await s.inner_text('[data-pl]'),n);await s.locator('[data-p]').first.click();await s.wait_for_selector('[data-memo]');await s.fill('[data-memo] textarea','문 앞에 두기');await s.click('[data-memo] button');await s.wait_for_selector('.toast >> text=메모를 저장했습니다');await s.wait_for_timeout(200);await s.screenshot(path=f'{OUT}/m-{t}-9.png');await s.locator('dialog [data-o]').first.click();await s.wait_for_selector('.sh-d .bill');ok(t+' 손님에서 주문 열기',True)
   await s.goto(B+'/maker.html#/edit/'+K['id']+'/ops');await s.wait_for_selector('[data-mem] input');ok(t+' 회원가입 켜짐',await s.is_checked('[data-mem] input'));await s.evaluate("()=>document.querySelector('[data-mem]').scrollIntoView({block:'center'})");await s.wait_for_timeout(200);await s.screenshot(path=f'{OUT}/m-{t}-10.png');await s.locator('[data-mem] input').evaluate('e=>e.click()');await s.wait_for_timeout(2600);r=json.loads(await(await s.request.post(B+'/api/projects',data={'action':'site.open','id':K['id']},headers={'origin':B})).text());ok(t+' 끄기 저장',r['draft'].get('mem')=={'on':False},r['draft'].get('mem'));await s.locator('[data-mem] input').evaluate('e=>e.click()');await s.wait_for_timeout(2600)
   o2=await s.evaluate('document.documentElement.scrollWidth-innerWidth');ok(t+' 넘침과 오류 없음',o1<=0 and o2<=0 and not g.er+s.er,[o1,o2]+g.er+s.er)
   for x in(g,s):await x.context.close()
  await b.close()
 print('실패',len(bad),bad);sys.exit(1 if bad else 0)
asyncio.run(main())
