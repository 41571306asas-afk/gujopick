"""고객 편집 화면을 PC와 휴대폰 크기로 눌러 본다: 예시 사진 고르기, 사진만/문구만/색상만 바꾸기, 전체 디자인, 공개 창. qa/ways.py 와 같은 시험 서버를 쓴다."""
import asyncio,json,sys
sys.argv=[sys.argv[0]];import importlib.util,os
src=open(os.path.join(os.path.dirname(__file__),'ways.py'),encoding='utf8').read().replace('asyncio.run(main())','');exec(compile(src,'ways.py','exec'))
OUT=os.environ.get('OUT','/tmp/w/editor');os.makedirs(OUT,exist_ok=True)
CALL='async b=>{const r=await fetch("/api/projects",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});const j=await r.json();if(!r.ok)throw Error(JSON.stringify(j));return j}'
async def make(pg,q,tpl=None):
 return (await pg.evaluate(CALL,{'action':'site.create','industry':q,'info':{'shop':'바람결상회','phone':'0200000000'},**({'way':'sample','template':tpl} if tpl else {'way':'trade'})}))['id']
async def draft(pg,i):
 await pg.wait_for_timeout(1700);return await pg.evaluate(CALL,{'action':'site.open','id':i})
pics=lambda d:set(__import__('re').findall(r'media:[\w-]+',json.dumps(d)))
async def run(br,W,H,tag):
 for tpl in ['mall','cafe']:
  n=f'{tag} {tpl} ';pg=await page(br,W,H);i=await make(pg,'중고노트북 매입',tpl);await pg.goto(B+'/maker.html#/edit/'+i);await pg.wait_for_selector('.ed',timeout=20000);await pg.wait_for_timeout(1500);a=(await draft(pg,i))['draft']
  await pg.click('[data-tab=design]');await pg.wait_for_selector('.renew');await shot(pg,f'{tag}-{tpl}-design')
  await pg.click('[data-renew=photos]');b=(await draft(pg,i))['draft'];ok(n+'사진만 바꾸기',pics(a)!=pics(b));await shot(pg,f'{tag}-{tpl}-photos')
  await pg.click('[data-renew=words]');c=(await draft(pg,i))['draft'];ok(n+'문구만 바꾸면 사진은 그대로',pics(b)==pics(c) and json.dumps(b)!=json.dumps(c))
  await pg.click('[data-renew=color]');d=(await draft(pg,i))['draft'];ok(n+'색상만 바꾸기',d['theme']!=c['theme'] and pics(d)==pics(c));await shot(pg,f'{tag}-{tpl}-color')
  await pg.click('[data-a=undo]');e=(await draft(pg,i))['draft'];ok(n+'실행 취소',e['theme']==c['theme'])
  if W<700 and await pg.locator('[data-tab=photos]').count():pass
  await pg.click('[data-tab=photos]');await pg.wait_for_timeout(400);await pg.locator('.panel [data-photo], [data-photo]').first.click() if tpl=='mall' else await pg.locator('.pics button, .panel .pb').first.click()
  await pg.wait_for_selector('dialog[open]');
  if not await pg.locator('dialog[open] [data-lib]').count():
   await pg.click('dialog[open] [data-close]');await pg.locator('[data-photo]').nth(1).click();await pg.wait_for_selector('dialog[open] [data-lib]')
  await pg.click('dialog[open] [data-lib]');await pg.wait_for_selector('.lib-g button');k=await pg.locator('.lib-g button').count();await pg.wait_for_timeout(500);await shot(pg,f'{tag}-{tpl}-lib');ok(n+'같은 업종 사진',k>5,k)
  await pg.fill('.lib input','커피');await pg.wait_for_timeout(500);t=await pg.inner_text('.lib [data-n]');ok(n+'사진 찾기','찾은 사진' in t,t);await pg.locator('.lib-g button').nth(2).click();key=await pg.locator('.lib-g button').nth(2).get_attribute('data-pick');await shot(pg,f'{tag}-{tpl}-pick')
  await pg.click('dialog[open] [data-ok]');f=(await draft(pg,i))['draft'];ok(n+'고른 사진 적용','media:'+key in pics(f),key)
  await pg.click('[data-tab=design]');await pg.click('.renew [data-switch]');await pg.wait_for_selector('.ref-in');await pg.wait_for_timeout(600);await shot(pg,f'{tag}-{tpl}-switch')
  await pg.fill('.ref-in input','gnu.example-d.co.kr');await pg.click('.ref-in button');await pg.wait_for_selector('[data-use]',timeout=20000);await shot(pg,f'{tag}-{tpl}-ref');await pg.click('[data-use]');await pg.wait_for_timeout(2500);await pg.wait_for_selector('.ed',timeout=20000);g=await draft(pg,i);ok(n+'참고 디자인 입히기',g['site']['way']=='url' and g['draft']['tpl']['id']=='refer');await shot(pg,f'{tag}-{tpl}-after')
  await pg.click('[data-tab=design]');await pg.click('.renew [data-switch]');await pg.wait_for_selector('[data-plain]');await pg.click('[data-plain]');await pg.wait_for_timeout(2500);await pg.wait_for_selector('.ed',timeout=20000);g=await draft(pg,i);ok(n+'일반 시안과 처음 금액으로',g['site']['way']!='url' and g['draft']['tpl']['id']==tpl)
  ok(n+'화면 오류 없음',not pg.errs,pg.errs[:4] or '');await pg.context.close()
asyncio.run(main())
