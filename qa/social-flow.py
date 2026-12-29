# 간편 로그인: 운영자가 키를 넣고 → 손님이 카카오로 가입 → 다시 로그인 → 사장님 키. 모의 로그인만 쓴다. python3 qa/social-flow.py http://localhost:4173
import asyncio,sys,json,os
from playwright.async_api import async_playwright
sys.path.insert(0,os.path.dirname(__file__));B=sys.argv[1];OUT=os.environ.get('SHOTS','/tmp/w');bad=[]
def ok(n,v,x=''):print(('PASS ' if v else 'FAIL ')+n+(' · '+str(x)[:200] if x!='' else ''));(v or bad.append(n))
async def ctx(b,W,H,qa=None):
 c=await b.new_context(viewport={'width':W,'height':H},is_mobile=W<600,has_touch=W<600)
 if qa:await c.add_cookies([{'name':'qa','value':qa,'url':B}])
 g=await c.new_page();g.er=[];g.on('pageerror',lambda e:'serviceWorker' in str(e) or g.er.append(str(e)[:200]));return g
KEYS={'kakao':('0'*32,'kakao-secret'),'naver':('0000NaverId','naver-secret'),'google':('000-abc.apps.googleusercontent.com','google-secret')}
async def put(o,p,shot=None):
 await o.click(f'[data-ske={p}]');await o.fill('dialog [name=id]',KEYS[p][0]);await o.fill('dialog [name=secret]',KEYS[p][1])
 if shot:await o.wait_for_timeout(250);await o.screenshot(path=shot)
 await o.click('dialog .go');await o.wait_for_selector(f'[data-sp={p}][data-sk=off]')
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();c=await b.new_context();S=json.loads(await(await c.request.get(B+'/qa/shops')).text());K=S['closet']
  o=await ctx(b,1366,860);await o.goto(B+'/qa/login?who=owner');await o.goto(B+'/maker.html#/settle');await o.wait_for_selector('[data-ske=kakao]')
  for i,k in enumerate(KEYS):await put(o,k,f'{OUT}/k-key.png' if i==0 else None)
  await o.locator('[data-social]').screenshot(path=f'{OUT}/k-owner.png');ok('운영자 키 넣기',await o.locator('[data-sk=off]').count()==3 and 'kakao-secret' not in await o.content())
  for W,H,t in((390,844,'phone'),(1366,860,'pc')):
   g=await ctx(b,W,H);await g.goto(B+f"/member.html?s={K['key']}#/login");await g.wait_for_selector('[data-sns=kakao]');ok(t+' 로그인 단추 세 개',await g.locator('[data-sns]').count()==3);await g.screenshot(path=f'{OUT}/k-{t}-0.png')
   if W<600:
    await g.click('[data-sns=kakao]');await g.wait_for_selector('text=모의 카카오 로그인');await g.click('#no');await g.wait_for_selector('[data-sns=kakao]');ok('취소하면 로그인 화면으로',True)
    await g.click('[data-sns=kakao]');await g.click('#ok');await g.wait_for_selector('text=빠진 것만 채우면');ok('카카오가 준 이름과 번호가 채워짐',await g.input_value('[name=name]')=='김카카오' and await g.input_value('[name=phone]')=='010-1111-2222' and await g.locator('[name=email]').count()==0);await g.screenshot(path=f'{OUT}/k-{t}-1.png');await g.check('[name=age]');await g.check('[name=use]');await g.check('[name=agree]');await g.click('.go');await g.wait_for_selector('text=가입했습니다')
    await g.goto(B+f"/member.html?s={K['key']}#/me");await g.wait_for_selector('#f1');ok('내 정보에 연결됨 표시','카카오 로그인 연결됨' in await g.inner_text('body'));await g.click('[data-out]')
   else:await g.click('[data-sns=kakao]')
   if W<600:await g.wait_for_selector('[data-sns=kakao]');await g.click('[data-sns=kakao]')
   await g.click('#ok');await g.wait_for_selector('h1:has-text("내 주문")');ok(t+' 두 번째부터 바로 로그인','로그인했습니다' in await g.inner_text('body'));ok(t+' 사장님 홈페이지로 돌아가기',(await g.get_attribute('a.btn','href'))=='/site/'+K['key']);await g.screenshot(path=f'{OUT}/k-{t}-2.png');ok(t+' 넘침과 오류 없음',await g.evaluate('document.documentElement.scrollWidth-innerWidth')<=0 and not g.er,g.er);await g.context.close()
  s=await ctx(b,390,844,K['qa']);await s.goto(B+'/maker.html#/shop/'+K['id']+'/people');await s.wait_for_selector('[data-ske=naver]');ok('사장님 화면에 간편 로그인','카카오, 네이버, 구글 로그인이 보입니다' in await s.inner_text('body'));await put(s,'naver');await s.screenshot(path=f'{OUT}/k-seller.png',full_page=True);ok('사장님 키 넣기',await s.locator('[data-sp=naver][data-sk=off]').count()==1);ok('사장님 화면 넘침과 오류 없음',await s.evaluate('document.documentElement.scrollWidth-innerWidth')<=0 and not s.er+o.er,s.er+o.er)
  # 이메일로 가입한 손님이 네이버로 왔을 때 비밀번호로 잇기, 다른 앱 안에서는 구글 숨김
  g=await ctx(b,390,844);await g.goto(B+f"/member.html?s={K['key']}#/join");await g.fill('[name=email]','nv@example.invalid');await g.fill('[name=password]','abcd1234');await g.fill('[name=name]','이네이버');await g.fill('[name=phone]','01033334444');await g.check('[name=age]');await g.check('[name=use]');await g.check('[name=agree]');await g.click('.go');await g.wait_for_selector('text=가입했습니다');await g.context.clear_cookies();await g.goto(B+f"/member.html?s={K['key']}&n=1#/login");await g.click('[data-sns=naver]');await g.click('#ok');await g.click('text=이미 회원이면');await g.wait_for_selector('h1:has-text("회원 연결")');await g.fill('[name=email]','nv@example.invalid');await g.fill('[name=password]','abcd1234');await g.screenshot(path=f'{OUT}/k-link.png');await g.click('.go');await g.wait_for_selector('text=네이버 로그인을 연결했습니다');ok('비밀번호로 네이버 연결',not g.er,g.er)
  c=await b.new_context(viewport={'width':390,'height':844},user_agent='Mozilla/5.0 (iPhone) KAKAOTALK 11.0');g=await c.new_page();await g.goto(B+f"/member.html?s={K['key']}#/login");await g.wait_for_selector('[data-sns=kakao]');ok('카카오톡 안에서는 구글 숨김',await g.locator('[data-sns]').count()==2)
  await b.close()
 print('실패',len(bad),bad);sys.exit(1 if bad else 0)
asyncio.run(main())
