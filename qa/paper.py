"""배경색 고르기를 PC와 휴대폰에서 끝까지 눌러 본다: 3단계 미리보기, 저장, 편집 화면에서 바꾸기와 되돌리기, 로그인 복귀, 참고 사이트. 먼저 GP_REF=<시험 사이트 폴더> node qa/maker-server.mjs 4173 을 띄운다."""
import asyncio,os,json
src=open(os.path.dirname(os.path.abspath(__file__))+'/ways.py').read().split("async def run(")[0];ns={'__name__':'x'};os.environ.setdefault('OUT','/tmp/w/paper');exec(src,ns)
page,shot,ok,bad,name=ns['page'],ns['shot'],ns['ok'],ns['bad'],ns['name']
from playwright.async_api import async_playwright
B='http://localhost:4173'
async def body(pg,sel='.dv-pc'):
 return await pg.frame_locator(sel+' iframe.on').last.locator('body').evaluate("()=>{const s=new Set();for(const e of [document.documentElement,document.body,...document.querySelectorAll('*')]){const r=e.getBoundingClientRect();if(r.width>innerWidth*.9&&r.height>200)s.add(getComputedStyle(e).backgroundColor)}return [...s]}")
async def pick(pg,trade,tid):
 await pg.goto('about:blank');await pg.goto(B+'/maker.html#/new/trade/'+trade);await pg.wait_for_selector('.s2');await pg.click('.more') if await pg.locator('.more:visible').count() else None;await pg.click(f'.tpl[data-t="{tid}"] .use');await pg.wait_for_selector('.s3 .bgp');await pg.wait_for_timeout(1800)
async def editbg(pg):
 f=pg.frames[-1];out=[]
 for f in pg.frames[1:]:
  try:out+=await f.evaluate("()=>{const s=new Set();for(const e of [document.documentElement,document.body,...document.querySelectorAll('*')]){const r=e.getBoundingClientRect();if(r.width>innerWidth*.9&&r.height>200)s.add(getComputedStyle(e).backgroundColor)}return [...s]}")
  except Exception as e:pass
 return out
async def state(pg):
 return await pg.evaluate("async()=>{const id=location.hash.split('/')[2];const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'site.open',id})}).then(r=>r.json());return r.draft.theme}")
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch()
  for W,H,tag in ((1440,900,'PC'),(390,844,'폰')):
   pg=await page(br,W,H);dv='.dv-pc' if W>600 else '.dv-m'
   for tid,nm,want,first in (('hair','하늘색','rgb(232, 241, 251)','원본'),('mall','연두색','rgb(235, 244, 230)','기본'),('wear-knit','베이지','rgb(243, 234, 219)','쇼핑몰')):
    await pick(pg,'미용실',tid);await pg.click(f'.bgp [aria-label={nm}]');await pg.wait_for_timeout(2300);c=await body(pg,dv);ok(f'{tag} {first} {tid} 미리보기 색',want in c,'' if want in c else c)
    ok(tag+' 이름표가 바뀜',nm in await pg.inner_text('.bg-h'));ok(tag+' 가로로 밀리지 않음',await pg.evaluate('document.documentElement.scrollWidth')<=W)
    await name(pg);await pg.wait_for_timeout(1900);c=await body(pg,dv);ok(f'{tag} 이름을 적어도 색 유지',want in c)
    if tid=='hair':
     await pg.reload();await pg.wait_for_selector('.s3 .bgp');await pg.wait_for_timeout(1500);ok(tag+' 새로고침해도 색 유지',nm in await pg.inner_text('.bg-h'));await name(pg)
    await pg.click('.s3 .send');await pg.wait_for_selector('.ed',timeout=20000);await pg.wait_for_timeout(2600);c=await editbg(pg);ok(f'{tag} {tid} 편집 화면으로 이어짐',want in c,'' if want in c else c);t=await state(pg);ok(tag+' 저장된 색',t.get('bg')==('#'+''.join(f'{int(x):02x}' for x in want[4:-1].split(','))),t)
    # 편집 화면에서 바꾸고 되돌리기
    await pg.click('[data-tab=design]') if await pg.locator('[data-tab=design]').count() else None
    await pg.wait_for_selector('.bgp');await shot(pg,f'{tag}-ed-{tid}');await pg.click('.bgp [aria-label=분홍색]');await pg.wait_for_timeout(2600);c=await editbg(pg);ok(f'{tag} {tid} 편집 화면에서 바꾸기','rgb(251, 235, 237)' in c,'' if 'rgb(251, 235, 237)' in c else c)
    await pg.click('.bgp [data-bg=""]');await pg.wait_for_timeout(2600);c=await editbg(pg);ok(f'{tag} {tid} 원래 색으로','rgb(251, 235, 237)' not in c and want not in c)
    await pg.click('[data-a=undo]') if W>600 else await pg.locator('[data-a=undo]').first.click();await pg.wait_for_timeout(2600);c=await editbg(pg);ok(f'{tag} {tid} 실행 취소','rgb(251, 235, 237)' in c)
    await pg.wait_for_timeout(2500);t=await state(pg);ok(tag+' 자동 저장',t.get('bg')=='#fbebed',t.get('bg'))
   # 바꿀 수 없는 디자인, 어두운 디자인, 직접 고르기
   await pick(pg,'미용실','supercar');ok(tag+' 3D 디자인은 안내만','배경까지 이어진' in await pg.inner_text('.bgp') and await pg.locator('.bgp [data-bg]').count()==0);await shot(pg,tag+'-3d')
   await pick(pg,'헬스장','gym');L=await pg.locator('.bgp [data-bg]').evaluate_all('a=>a.map(x=>x.ariaLabel)');ok(tag+' 어두운 디자인은 어두운 색만','남색' in L and '하늘색' not in L)
   await pg.click('.bgp [aria-label=남색]');await pg.wait_for_timeout(2300);await shot(pg,tag+'-gym')
   await pg.click('[data-other]');await pg.wait_for_selector('.s2');await pg.click('.tpl[data-t=bakery] .use') if await pg.locator('.tpl[data-t=bakery]').count() else (await pg.click('.more'),await pg.click('.tpl[data-t=bakery] .use'))
   await pg.wait_for_selector('.s3 .bgp');await pg.wait_for_timeout(1800);v=await pg.inner_text('.bg-h');ok(tag+' 밝기가 다른 디자인으로 바꾸면 원래 색부터','디자인 그대로' in v,v.replace('\n',' '));await shot(pg,tag+'-switch')
   await pg.locator('.bg-own input').evaluate("e=>{e.value='#2244cc';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}");await pg.wait_for_timeout(2300);t=await pg.inner_text('.bgp');ok(tag+' 진한 색을 직접 고르면 맞추고 알림','조금 밝게' in t and '직접 고른 색' in t);await shot(pg,tag+'-own')
   ok(tag+' 화면 오류 없음',not pg.errs,pg.errs[:4] or '')
  # 참고 사이트
  pg=await page(br,1440,900);await pg.goto(B+'/maker.html#/new/url/gnu.example-d.co.kr');await pg.wait_for_selector('.ok1',timeout=20000);await pg.click('[data-next]');await pg.wait_for_selector('#ind');await pg.fill('#ind','카페');await pg.click('[data-next]');await pg.wait_for_selector('.s3 .bgp');await pg.wait_for_timeout(1800);await pg.click('.bgp [aria-label=아이보리]');await pg.wait_for_timeout(2300);c=await body(pg);ok('참고 사이트 디자인도 색이 바뀜','rgb(250, 246, 236)' in c,c);await name(pg);await pg.click('.s3 .send');await pg.wait_for_selector('.ed',timeout=20000);await pg.wait_for_timeout(2000);ok('참고 사이트 편집 화면',(await state(pg)).get('bg')=='#faf6ec')
  # 로그인하지 않은 손님
  g=await page(br,1440,900,False);await pick(g,'미용실','hair');await g.click('.bgp [aria-label=분홍색]');await name(g);await g.click('.s3 .send');await g.wait_for_selector('dialog .dlg');await g.goto(B+'/qa/login');await g.goto(B+'/maker.html#/new');await g.wait_for_selector('.ed',timeout=20000);await g.wait_for_timeout(1500);ok('로그인하고 와도 고른 색으로 저장',(await state(g)).get('bg')=='#fbebed')
  await br.close()
 print('실패',len(bad),bad)
asyncio.run(main())
