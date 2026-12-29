"""사업자가 아닌 개인이 사업자등록번호 없이 만들고 공개하고 결제까지 가는지 눌러 본다.
먼저 GP_PUBLIC=<빌드한 public> node qa/maker-server.mjs 4173 을 띄운다."""
import asyncio,os,random
src=open(os.path.dirname(os.path.abspath(__file__))+'/ways.py').read().split("async def run(")[0];ns={'__name__':'x'};os.environ.setdefault('OUT','/tmp/w/solo');exec(src,ns)
page,shot,ok,bad,name,B=ns['page'],ns['shot'],ns['ok'],ns['bad'],ns['name'],ns['B']
from playwright.async_api import async_playwright
async def make(pg,tpl,trade,shop):
 await pg.goto('about:blank');await pg.goto(B+'/maker.html#/new/trade/'+trade);await pg.wait_for_selector('.s2');await pg.click('.more')
 await pg.click(f'.tpl[data-t="{tpl}"] .use');await name(pg,shop);await pg.fill('[name=phone]','010-%04d-%04d'%(random.randrange(1000,9999),random.randrange(10000)));await pg.click('.s3 .send');await pg.wait_for_selector('.ed',timeout=25000);await pg.wait_for_timeout(1600)
async def ticks(pg):
 for c in await pg.locator('dialog input[type=checkbox]').all():await c.check()
 w=pg.locator('dialog [name=won][value=keep]') # 결제하는 디자인은 예시 금액을 그대로 팔지 직접 골라야 공개된다
 if await w.count() and not await pg.locator('dialog [name=won]:checked').count():await w.check()
async def run(br,W,H,tag):
 for tpl,trade,shop in (('wave','공방','김씨공방'),('table','꽃집','동네꽃집')):
  t=f'{tag} {tpl}';pg=await page(br,W,H);await make(pg,tpl,trade,shop)
  T=await pg.locator('.todo:not([hidden]) [data-do=info]').all_inner_texts();ok(t+' 할 일에 사업자번호가 없음',len(T)==1 and '대표자명' in T[0] and '사업자' not in T[0],T)
  # 할 일을 건너뛰고 바로 공개를 눌러도 대표자명만 묻는다
  await pg.click('.bar .go');await pg.wait_for_selector('dialog [name=owner]');ok(t+' 번호 칸은 선택으로 보임',await pg.locator('dialog [name=registration]').count()==1 and '선택' in await pg.locator('dialog label:has([name=registration])').inner_text());await shot(pg,f'{tag}-{tpl}-1-need')
  await pg.fill('dialog [name=owner]','김개인');await pg.click('dialog .go');await pg.wait_for_selector('dialog .plans');x=await pg.inner_text('dialog');ok(t+' 안내에도 번호 이야기 없음','사업자' not in x)
  await ticks(pg);await pg.click('dialog form .go');await pg.wait_for_selector('dialog [data-copy]');u=await pg.input_value('dialog input[readonly]')
  v=await page(br,W,H,False);await v.goto(u);await v.wait_for_timeout(1200);x=await v.evaluate('document.body.innerText');ok(t+' 손님 화면 하단',('김개인' in x) and ('사업자' not in x),[l for l in x.split('\n') if '김개인' in l][:2]);await v.evaluate('scrollTo(0,document.body.scrollHeight)');await v.wait_for_timeout(900);await shot(v,f'{tag}-{tpl}-2-foot');await v.context.close()
  # 같은 사람이 한 번 더 만들면 무료 공개는 막히고 결제로 이어진다
  await pg.keyboard.press('Escape');await make(pg,tpl,trade,shop+' 둘');await pg.click('.bar .go');await pg.wait_for_selector('dialog [name=owner]');await pg.fill('dialog [name=owner]','김개인');await pg.click('dialog .go');await pg.wait_for_selector('dialog .plans');await ticks(pg);await pg.click('dialog form .go');await pg.wait_for_timeout(1500)
  x=await pg.inner_text('body');ok(t+' 두 번째 무료 공개는 막고 이유를 알림','한 사람당 한 번만' in x);await shot(pg,f'{tag}-{tpl}-3-again')
  await pg.check('dialog [name=how][value=pay]');await ticks(pg);await pg.click('dialog form .go');await pg.wait_for_selector('dialog .bill');await pg.fill('dialog [name=signer]','김개인');await ticks(pg);await pg.click('dialog form .go');await pg.wait_for_url('**/checkout.html*',timeout=20000);ok(t+' 결제 화면까지 감',True)
  await pg.context.close()
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  for W,H,tag in ((1366,860,'pc'),(390,844,'phone')):await run(br,W,H,tag)
  await br.close()
 print('실패',len(bad));[print(' -',b) for b in bad]
asyncio.run(main())
