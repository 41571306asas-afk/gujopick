"""홈페이지를 만들어 카드로 결제하고 바로 열리는지 눌러 본다. 모의 페이플만 쓰고 실제 결제는 없다.
먼저 GP_PUBLIC=<빌드한 public> node qa/maker-server.mjs 4173 을 띄운다."""
import asyncio,os,random,uuid
src=open(os.path.dirname(os.path.abspath(__file__))+'/ways.py').read().split("async def run(")[0];ns={'__name__':'x'};os.environ.setdefault('OUT','/tmp/w/pay');exec(src,ns)
page,shot,ok,bad,name,B=ns['page'],ns['shot'],ns['ok'],ns['bad'],ns['name'],ns['B']
from playwright.async_api import async_playwright
async def make(pg,shop,trade='횟집',tpl='wave'):
 await pg.goto('about:blank');await pg.goto(B+'/maker.html#/new/trade/'+trade);await pg.wait_for_selector('.s2');await pg.click('.more');await pg.click(f'.tpl[data-t="{tpl}"] .use');await name(pg,shop);await pg.click('.s3 .send');await pg.wait_for_selector('.ed',timeout=25000);await pg.wait_for_timeout(1300)
 await pg.click('[data-do=info]');await pg.fill('.panel [name=owner]','홍길동');await pg.fill('.panel [name=registration]',str(random.randrange(10**9,10**10)));await pg.press('.panel [name=registration]','Tab');await pg.wait_for_function("document.querySelector('.st').textContent==='저장됨'",timeout=20000)
 return (await pg.evaluate('location.hash')).split('/')[2]
async def ticks(pg):
 for c in await pg.locator('dialog input[type=checkbox]').all():await c.check()
async def orders(pg):return [o for o in await (await pg.request.get(B+'/qa/state')).json() if o['kind']=='service']
async def to_pay(pg):
 await pg.wait_for_selector('dialog [name=signer]');await ticks(pg);await pg.click('dialog form .go');await pg.wait_for_selector('.pay [data-pay]',timeout=15000)
async def choose(pg,word):
 await pg.check('[data-agree]');await pg.click('[data-pay]');await pg.get_by_text('모의 결제창').wait_for();await pg.get_by_role('button',name=word).click()
async def run(br,W,H,tag):
 # 1. 하루 무료 공개가 끝난 뒤 결제: 닫기, 거절, 성공
 pg=await page(br,W,H);sid=await make(pg,'결제횟집');await pg.evaluate("document.querySelector('.panel').classList.remove('open')");await pg.click('.bar .go');await pg.wait_for_selector('dialog .plans');t=await pg.inner_text('dialog');ok(tag+' 카드로 결제하면 바로 열린다는 안내','카드로 결제하면 바로 열립니다' in t and '입금' not in t);await ticks(pg);await pg.click('dialog form .go');await pg.wait_for_selector('dialog [data-copy]');u=await pg.input_value('dialog input[readonly]')
 await pg.request.get(B+'/qa/expire');v=await page(br,W,H,False);r=await v.goto(u);ok(tag+' 하루가 지나면 닫힘',r.status==410)
 await pg.reload();await pg.wait_for_selector('.ed');await pg.wait_for_timeout(900);await pg.click('.bar .go');await pg.wait_for_selector('dialog [name=signer]');await shot(pg,tag+'-1-sign');await to_pay(pg);await pg.wait_for_timeout(300);await shot(pg,tag+'-2-order');t=await pg.inner_text('.pay');ok(tag+' 주문서 금액과 안내','99,000원' in t and '바로 열립니다' in t and '계좌이체로 할게요' in t);ok(tag+' 가로로 밀리지 않음',await pg.evaluate('document.documentElement.scrollWidth')<=W)
 await pg.click('[data-pay]');await pg.wait_for_timeout(300);ok(tag+' 동의해야 결제','동의' in await pg.inner_text('#err'))
 await choose(pg,'창 닫기로 시험');await pg.wait_for_selector('.bad');ok(tag+' 창을 닫으면 결제 안 됨','창을 닫았습니다' in await pg.inner_text('.bad'));await choose(pg,'카드 거절로 시험');await pg.wait_for_selector('.bad');ok(tag+' 거절되면 결제 안 됨','결제되지 않았습니다' in await pg.inner_text('.bad'));await shot(pg,tag+'-3-deny');r=await v.goto(u);ok(tag+' 결제 전에는 그대로 닫혀 있음',r.status==410)
 # 두 창에서 결제창을 열어 두고 차례로 결제해도 한 번만
 two=await pg.context.new_page();await two.goto(pg.url.split('&pay')[0]);await two.wait_for_selector('.pay [data-pay]');await two.check('[data-agree]');await two.click('[data-pay]');await two.get_by_text('모의 결제창').wait_for()
 await choose(pg,'결제하기');await pg.wait_for_selector('.ok');await pg.wait_for_timeout(300);await shot(pg,tag+'-4-done');t=await pg.inner_text('.pay');ok(tag+' 결제 끝 화면','홈페이지가 열렸어요' in t and '정식 운영' in t)
 await two.get_by_role('button',name='결제하기').click();await two.wait_for_selector('.ok');O=[o for o in await orders(pg) if o.get('site')==sid];ok(tag+' 두 번 눌러도 한 번만 결제',len(O)==1 and O[0]['status']=='정식 운영' and sum('카드 결제' in (e.get('note') or '') for e in O[0]['log'])==1);await two.close()
 r=await v.goto(u);ok(tag+' 같은 주소로 바로 열림',r.status==200 and await v.locator('.trial').count()==0);await shot(v,tag+'-5-live')
 await pg.click('.pay .go.sub:has-text("홈페이지 이어서 고치기")');await pg.wait_for_selector('.ed');await pg.wait_for_timeout(1200);ok(tag+' 편집 화면으로 돌아옴',sid in pg.url and await pg.locator('.todo:not([hidden])').count()==0 and await pg.locator('.left:visible').count()==0);await pg.click('.bar .go');await pg.wait_for_selector('dialog');ok(tag+' 이제는 바로 반영','정식 운영 중' in await pg.inner_text('dialog'));await pg.keyboard.press('Escape')
 # 2. 공개하지 않고 바로 결제
 g=await page(br,W,H);s2=await make(g,'바로카페','카페','cafe');await g.evaluate("document.querySelector('.panel').classList.remove('open')");await g.click('.bar .go');await g.wait_for_selector('dialog .plans');await g.check('[name=how][value=pay]');await ticks(g);await g.click('dialog form .go');await g.wait_for_selector('dialog [name=signer]');ok(tag+' 같은 확인을 두 번 묻지 않음',await g.locator('dialog input[type=checkbox]').count()==2);await g.fill('dialog [name=signer]','홍길동');await g.locator('dialog input[type=checkbox]').first.check();await g.click('dialog form .go');await g.wait_for_timeout(500);ok(tag+' 환불 안내에 동의해야 결제로 넘어감',await g.locator('dialog [name=noback]:invalid').count()==1);await to_pay(g)
 # 결제 직전에 돌아갔다가 다시
 await g.click('.pay .quiet');await g.wait_for_selector('.ed');await g.wait_for_timeout(900);await g.click('.bar .go');await g.wait_for_selector('dialog .plans, .pay [data-pay]',timeout=15000)
 if await g.locator('dialog .plans').count():await g.check('[name=how][value=pay]');await ticks(g);await g.click('dialog form .go');await g.wait_for_selector('.pay [data-pay]',timeout=15000)
 ok(tag+' 돌아갔다가 다시 결제로',True)
 # 로그인이 풀린 채 결제 주소를 열면 로그인 뒤 돌아온다
 link=g.url;n=await page(br,W,H,False);await n.goto(link);await n.wait_for_selector('.pay .go');ok(tag+' 로그인 안내','로그인이 필요합니다' in await n.inner_text('.pay'));await n.click('.pay .go');await n.wait_for_selector('.gp-join');b=await n.evaluate("getComputedStyle(document.querySelector('.gp-join'),'::before').content");ok(tag+' 로그인하면 결제로 돌아온다는 안내','돌아가요' in b,b[:60])
 m=await page(br,W,H);await m.goto(link);await m.wait_for_timeout(900);ok(tag+' 남의 주문은 볼 수 없음','홍길동' not in await m.inner_text('body') and await m.locator('[data-pay]').count()==0)
 await choose(g,'결제하기');await g.wait_for_selector('.ok');href=await g.get_attribute('.pay a.go[target=_blank]','href');r=await v.goto(B+href);ok(tag+' 바로 결제한 홈페이지도 열림',r.status==200)
 # 3. 대표가 카드 취소하면 닫힌다
 o=[o for o in await orders(g) if o.get('site')==s2][0];post="async b=>{const r=await fetch(b.u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b.d)});return r.json()}"
 L=await g.evaluate(post,{'u':'/api/projects','d':{'action':'list'}});ver=[x['version'] for x in L['rows'] if x['receipt']==o['receipt']][0];await g.evaluate(post,{'u':'/api/projects','d':{'action':'dispute','id':o['receipt'],'version':ver,'token':str(uuid.uuid4()),'price':99000,'note':'취소 부탁드립니다'}})
 ok(tag+' 고객은 스스로 카드 취소를 못 함',(await g.evaluate(post,{'u':'/api/pay','d':{'op':'refund','id':o['receipt'],'amount':99000}})).get('error')=='대표 전용입니다.')
 own=await page(br,W,H,False);await own.goto(B+'/qa/login?who=owner');await own.goto(B+'/maker.html#/');x=await own.evaluate(post,{'u':'/api/pay','d':{'op':'refund','id':o['receipt'],'amount':99000}});ok(tag+' 대표가 카드 취소',x.get('refunded')==99000,x);r=await v.goto(B+href);ok(tag+' 전액 취소하면 주소가 닫힘',r.status==404)
 for q,w in ((pg,'결제'),(g,'바로 결제'),(own,'대표')):ok(f'{tag} {w} 화면 오류 없음',not q.errs,q.errs[:2] or '')
 for q in (pg,g,v,n,m,own):await q.context.close()
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  for W,H,tag in ((1440,900,'PC'),(390,844,'폰')):await run(br,W,H,tag)
  await br.close()
 print('실패',len(bad),bad)
asyncio.run(main())
