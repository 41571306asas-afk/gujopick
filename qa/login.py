"""로그인하러 갔다가 만들던 자리로 돌아오는지 눌러 본다. 구조픽 로그인 화면이 필요하므로 build.mjs 로 만든 public 폴더를 쓴다.
먼저 GP_PUBLIC=<빌드한 public> node qa/maker-server.mjs 4173 을 띄운다."""
import asyncio,os,json,uuid
src=open(os.path.dirname(os.path.abspath(__file__))+'/ways.py').read().split("async def run(")[0];ns={'__name__':'x'};os.environ.setdefault('OUT','/tmp/w/login');exec(src,ns)
page,shot,ok,bad,name=ns['page'],ns['shot'],ns['ok'],ns['bad'],ns['name']
from playwright.async_api import async_playwright
B='http://localhost:4173'
async def theme(pg):return await pg.evaluate("async()=>{const id=location.hash.split('/')[2];const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'site.open',id})}).then(r=>r.json());return {shop:r.draft.info.shop,bg:r.draft.theme.bg}}")
async def to_save(pg,shop):
 await pg.goto(B+'/maker.html#/new/trade/미용실');await pg.wait_for_selector('.s2');await pg.click('.tpl[data-t=hair] .use');await pg.wait_for_selector('.s3 .bgp');await pg.click('.bgp [aria-label=분홍색]');await name(pg,shop);await pg.click('.s3 .send');await pg.wait_for_selector('dialog .dlg')
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  for W,H,tag in ((1440,900,'PC'),(390,844,'폰')):
   mail='shop-'+uuid.uuid4().hex[:8]+'@example.invalid';pw=uuid.uuid4().hex
   # 1. 처음 온 손님: 이름과 색까지 넣고 저장 → 회원가입 → 저장된 편집 화면
   g=await page(br,W,H,False);await to_save(g,'가입손님');await shot(g,tag+'-1-dialog');t=await g.inner_text('dialog');ok(tag+' 로그인과 회원가입을 따로 안내','회원가입' in t and '포토' not in t)
   await g.click('dialog a[href="/#/signup"]');await g.wait_for_selector('.gp-join');await g.wait_for_timeout(600);ok(tag+' 구조픽 화면으로 감',g.url.endswith('/#/signup') and '구조픽 포토' not in await g.inner_text('.gp-join'));n=await g.evaluate("getComputedStyle(document.querySelector('.gp-join'),'::before').content");ok(tag+' 돌아간다는 안내','가입하면 만들던 홈페이지로' in n,n);await shot(g,tag+'-2-join')
   for f,v in (('email',mail),('password',pw),('name','시험'),('phone','010-0000-0000'),('shopName','')):
    await g.wait_for_selector(f'.gp-join [name={f}]');await g.fill(f'.gp-join [name={f}]',v);await g.click('.gp-join button[type=submit]')
   await g.wait_for_selector('.gp-join [name=discoverySource]');await g.check('.gp-join [name=discoverySource] >> nth=0',force=True);await g.check('.gj-agree input',force=True);await g.click('.gp-join button[type=submit]')
   await g.wait_for_selector('.ed',timeout=25000);await g.wait_for_timeout(1200);d=await theme(g);ok(tag+' 가입하면 만들던 홈페이지가 바로 저장됨',d=={'shop':'가입손님','bg':'#fbebed'},d);ok(tag+' 돌아올 곳은 한 번만 씀',await g.evaluate("sessionStorage.getItem('gp-login-back')")is None);await shot(g,tag+'-3-editor')
   # 2. 가입한 손님이 다른 기기에서: 로그인으로 이어서 저장
   g=await page(br,W,H,False);await to_save(g,'로그인손님');await g.click('dialog a[href="/#/login"]');await g.wait_for_selector('.gp-join [name=email]');await shot(g,tag+'-4-login');await g.fill('.gp-join [name=email]',mail);await g.click('.gp-join button[type=submit]');await g.fill('.gp-join [name=password]','wrong-'+pw[:6]);await g.click('.gp-join button[type=submit]');await g.wait_for_timeout(1500);ok(tag+' 비밀번호가 틀리면 그 자리에 머묾','/#/login' in g.url and await g.locator('.gp-join [role=alert]').count()==1)
   await g.fill('.gp-join [name=password]',pw);await g.click('.gp-join button[type=submit]');await g.wait_for_selector('.ed',timeout=25000);await g.wait_for_timeout(1200);d=await theme(g);ok(tag+' 로그인하면 만들던 홈페이지가 바로 저장됨',d=={'shop':'로그인손님','bg':'#fbebed'},d)
   # 3. 카카오처럼 인증하고 마이페이지로 돌아온 경우: 이미 로그인돼 있으면 만들던 자리로 옮긴다
   g=await page(br,W,H,False);await to_save(g,'카카오손님');await g.click('dialog a[href="/#/login"]');await g.wait_for_selector('.gp-join');await g.goto(B+'/qa/login');await g.goto(B+'/#/mypage');await g.wait_for_selector('.ed',timeout=25000);await g.wait_for_timeout(1200);d=await theme(g);ok(tag+' 카카오 로그인 뒤에도 이어서 저장',d['shop']=='카카오손님',d)
   # 4. 만들기에서 온 게 아니면 원래대로
   g=await page(br,W,H,False);await g.goto(B+'/#/login');await g.wait_for_selector('.gp-join');n=await g.evaluate("getComputedStyle(document.querySelector('.gp-join'),'::before').content");ok(tag+' 평소 로그인에는 안내가 없음',n=='none');await g.fill('.gp-join [name=email]',mail);await g.click('.gp-join button[type=submit]');await g.fill('.gp-join [name=password]',pw);await g.click('.gp-join button[type=submit]');await g.wait_for_timeout(3000);ok(tag+' 평소 로그인은 마이페이지로','maker.html' not in g.url,g.url[-20:])
   # 5. 오래됐거나 정하지 않은 곳으로는 돌려보내지 않는다
   for why,v in (('30분 지남',{'to':'/maker.html#/new','at':0}),('다른 사이트',{'to':'https://example.com/','at':9e15}),('정하지 않은 화면',{'to':'/tm.html','at':9e15}),('주소 속이기',{'to':'//example.com/maker.html','at':9e15})):
    await g.goto('about:blank');await g.goto(B+'/maker.html#/');await g.evaluate("v=>{if(v.at>1e15)v.at=Date.now();sessionStorage.setItem('gp-login-back',JSON.stringify(v))}",v);await g.goto(B+'/#/mypage');await g.wait_for_timeout(1500);ok(tag+' 돌려보내지 않음: '+why,g.url.startswith(B+'/#/'),g.url[-30:])
   # 6. 머리글의 로그인
   g=await page(br,W,H,False);await g.goto(B+'/maker.html#/new');await g.wait_for_selector('.mt-my');await g.click('.mt-my');await g.wait_for_selector('.gp-join');ok(tag+' 머리글 로그인도 같은 화면',await g.evaluate("JSON.parse(sessionStorage.getItem('gp-login-back')).to")=='/maker.html#/new')
   ok(tag+' 화면 오류 없음',not g.errs,g.errs[:3] or '')
  await br.close()
 print('실패',len(bad),bad)
asyncio.run(main())
