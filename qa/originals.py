# 원본 견본 편집 화면을 실제 브라우저로 시험한다. 먼저 node --no-warnings qa/maker-server.mjs 4173 을 켜 둔다.
# 사용: python3 qa/originals.py [견본 id …]   사진은 외부에서 받지 않고 회색 그림으로 대신한다.
import asyncio,io,json,os,re,sys,time
from playwright.async_api import async_playwright
from PIL import Image
B='http://localhost:4173';R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=R+'/originals/dist/'
ALL=[x['id'] for x in json.load(open(D+'_index.json',encoding='utf8'))];ids=[a for a in sys.argv[1:] if a[0]!='-'] or ALL;SHOT='-s' in sys.argv
buf=io.BytesIO();Image.new('RGB',(1200,800),(150,170,160)).save(buf,'WEBP');PH=buf.getvalue();up=io.BytesIO();Image.new('RGB',(1500,1000),(200,60,40)).save(up,'JPEG');UP=up.getvalue()
bad=[];ok=0
def check(id,name,v,more=''):
 global ok
 if v: ok+=1
 else: bad.append(f'{id} · {name} {more}');print('  실패',id,name,str(more)[:300],flush=True)
async def one(br,id):
 REG=str(1000000000+ALL.index(id)*7919+int(time.time())%1000*100000)
 T=json.load(open(D+id+'.json',encoding='utf8'));cx=await br.new_context(viewport={'width':1440,'height':900},locale='ko-KR');pg=await cx.new_page();err=[]
 async def rt(r):
  u=r.request.url
  if 'localhost' in u:return await r.continue_()
  if 'unsplash' in u:return await r.fulfill(status=200,content_type='image/webp',body=PH,headers={'Access-Control-Allow-Origin':'*'})
  await r.abort()
 await cx.route('**/*',rt);pg.on('pageerror',lambda e:err.append(str(e)[:200]));pg.on('console',lambda m:err.append(m.text[:200]) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
 await pg.goto(B+'/qa/login');await pg.goto(B+'/maker.html#/try/'+id);await pg.wait_for_selector('.ed.try .frame');await pg.click('.bar .go');await pg.wait_for_selector('dialog form [name=shop]')
 info=dict(shop='바람결상회',phone='010-2222-3333',address='강원 양양군 현남면 1',hours='매일 09:00–21:00')
 for k in ('shop','phone'):await pg.fill(f'dialog form [name={k}]',info[k])
 await pg.click('dialog form .go');await pg.wait_for_selector('.ed:not(.try) .frame');await pg.wait_for_timeout(1500)
 await pg.click('[data-tab=info]')
 for k in ('address','hours'):await pg.fill(f'[data-info] [name={k}]',info[k]);await pg.press(f'[data-info] [name={k}]','Tab')
 await pg.wait_for_timeout(1500);await pg.click('[data-tab=text]')
 fr=lambda:[f for f in pg.frames if f.parent_frame==pg.main_frame][-1]
 body=lambda:fr().evaluate('document.body.innerText')
 save=lambda:pg.wait_for_function("document.querySelector('.st').textContent==='저장됨'",timeout=9000)
 t=await body();check(id,'상호와 전화가 들어감','바람결상회' in t and '010-2222-3333' in t);left=[x for x in T['info']['shop'] if x in t];check(id,'견본 상호가 남지 않음',not left,left)
 # 글자: 왼쪽 칸에서 고치면 화면이 바로 바뀐다
 K=[(k,s) for k,s in T['t'].items() if not any(s.get(x) for x in('a','off','blank','g','j','tiny')) and '{' not in s['v'] and s.get('s',-1)>=0 and not T['s'][s['s']].get('lock') and s['s'] not in T.get('off',[])]
 if K:
  k,s=K[0];q=await pg.query_selector(f'[data-zone="{s["s"]}"] summary');await q.click();sel=json.dumps(['t',k]).replace(' ','')
  await pg.fill(f"[data-x='{sel}']",'새로 쓴 문구');await pg.wait_for_timeout(250);check(id,'문구가 바로 바뀜',await fr().evaluate("document.body.textContent.includes('새로 쓴 문구')"),k);await save()
 # 화면에서 눌러 고치기
 await pg.evaluate("document.querySelector('.panel').scrollTop=0")
 # 목록
 L=[(k,l) for k,l in T['l'].items() if k!='gym:menu' and l['rows'] and not l.get('fix') and not (l.get('max') and l.get('min')==l['max']) and any(s['t']=='text' and not s.get('html') for _,_,s in l['f'])];L.sort(key=lambda x:x[1].get('main') is None)
 if L:
  k,l=L[0];c=l.get('main',next(c for c,_,s in l['f'] if s['t']=='text'));n=len(l['rows']);await pg.click('[data-tab=lists]');await pg.select_option('[data-xlist]',k)
  await pg.evaluate("document.querySelector('.rows li[data-i=\"0\"] details').open=true");sel=json.dumps(['l',k,0,c],ensure_ascii=False,separators=(',',':'));await pg.fill(f"[data-x='{sel}']",'새 이름 하나');await pg.wait_for_timeout(2600);t=await body();vis=await fr().evaluate("document.body.textContent.includes('새 이름 하나')");check(id,'목록 이름이 화면에 반영',vis,k)
  # 처음부터 가장 많이 담긴 목록은 추가 단추가 없어야 맞다. 하나 지워 자리를 만든 뒤 추가를 시험한다
  if l.get('max') and n>=l['max']:
   check(id,'한도에서는 추가 단추 없음',await pg.locator('[data-xadd]').count()==0)
   if not await pg.locator('.rows li[data-i="1"] [data-xrm]').first.is_visible():await pg.click('.rows li[data-i="1"] summary')
   if not await pg.locator('.rows li[data-i="1"] [data-xrm]').first.is_visible():await pg.click('.rows li[data-i="1"] summary')
   await pg.locator('.rows li[data-i="1"] [data-xrm]').first.click();await pg.wait_for_timeout(1500);n-=1
  await pg.click('[data-xadd]');await pg.wait_for_timeout(1800);cnt=await pg.locator('.panel .rows li').count();check(id,'항목 추가',cnt==n+1,(cnt,n))
  if n>1 and not await pg.locator('.rows li[data-i="1"] [data-xrm]').first.is_visible():await pg.click('.rows li[data-i="1"] summary')
  await pg.locator('.rows li[data-i="1"] [data-xrm]').first.click();await pg.wait_for_timeout(1500);check(id,'항목 삭제',await pg.locator('.panel .rows li').count()==n);await save()
 # 사진 바꾸기
 await pg.click('[data-tab=photos]');P=pg.locator('.pics [data-photo]')
 if await P.count():
  await P.first.click();await pg.set_input_files('dialog input[type=file]',{'name':'a.jpg','mimeType':'image/jpeg','buffer':UP});await pg.wait_for_function("!document.querySelector('dialog [data-ok]').disabled&&document.querySelector('dialog .crop img')",timeout=15000);await pg.wait_for_timeout(400);await pg.click('dialog [data-ok]');await pg.wait_for_timeout(2500)
  # 손 사진을 바꾼 네일 견본은 손톱 자리를 맞춰야 새 사진이 나온다
  if await pg.locator('.dlg.nails').count():
   await pg.wait_for_function("!/찾고 있습니다/.test(document.querySelector('[data-say]').textContent)",timeout=60000);b=await pg.locator('.lapv>canvas').first.bounding_box()
   for i,k in ((1,.3),(2,.5)):
    await pg.click(f'[data-f="{i}"]');await pg.mouse.move(b['x']+b['width']*k,b['y']+b['height']*.6);await pg.mouse.down();await pg.mouse.move(b['x']+b['width']*k,b['y']+b['height']*.4,steps=4);await pg.mouse.up()
   await pg.click('.nails [data-ok]');await pg.wait_for_timeout(3000);check(id,'맞춘 손톱에만 디자인을 입힘',await fr().evaluate("document.querySelectorAll('#nv .na').length")==2)
  check(id,'올린 사진이 화면에 나옴',await fr().evaluate("document.documentElement.outerHTML.includes('data:image/')||JSON.stringify($gp.D).includes('data:image/')"));await save()
 # 색
 await pg.click('[data-tab=design]');C=pg.locator('.cs input[type=color]')
 if await C.count():
  await C.first.evaluate("e=>{e.value='#1e88e5';e.dispatchEvent(new Event('input',{bubbles:true}))}");await pg.wait_for_timeout(1700);check(id,'색이 바뀜',await fr().evaluate("document.documentElement.outerHTML.includes('#1e88e5')"));await save()
 # 되돌리기
 before=await pg.evaluate("document.querySelector('[data-a=undo]').disabled");check(id,'되돌리기 켜짐',not before)
 # 게시
 for n in range(3):
  await pg.click('.go[data-a=publish]');await pg.wait_for_selector('dialog[open]')
  if await pg.locator('dialog [name=owner]').count():
   await pg.fill('dialog [name=owner]','김하늘');await pg.fill('dialog [name=registration]',REG);await pg.click('dialog .go');await pg.wait_for_timeout(500)
  if await pg.locator('dialog [name=owner]').count()==0:break
 for c in await pg.query_selector_all('dialog input[type=checkbox]'):await c.check()
 if SHOT:await pg.screenshot(path=f'/tmp/h/pub-{id}.png')
 await pg.click('dialog form .go');
 try:await pg.wait_for_selector('dialog [data-copy]',timeout=9000)
 except Exception:check(id,'게시',False,await pg.evaluate("document.querySelector('dialog')?.innerText+' / '+document.querySelector('.toast')?.innerText"));await cx.close();return
 u=await pg.input_value('dialog input[readonly]');check(id,'편집기 오류 없음',not err,err[:3])
 # 손님 화면
 v=await cx.new_page();e2=[];v.on('pageerror',lambda e:e2.append(str(e)[:200]));v.on('console',lambda m:e2.append(m.text[:220]) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
 r=await v.goto(u);await v.wait_for_timeout(1500);t=await v.evaluate("(()=>{const c=document.body.cloneNode(true);c.querySelectorAll('script,style').forEach(x=>x.remove());return c.textContent})()");check(id,'손님 화면 열림',r.status==200 and '바람결상회' in t and REG[:3]+'-'+REG[3:5]+'-'+REG[5:] in t,r.status);check(id,'고친 문구가 손님에게 보임',not K or '새로 쓴 문구' in t);check(id,'견본 안내가 남지 않음',not re.search('견본|예시 템플릿|가상|0000-0000',t),re.findall('.{0,16}(?:견본|예시 템플릿|가상|0000-0000).{0,16}',t)[:3])
 await v.evaluate("document.querySelector('#gp-law [data-gp-ask]').click()");await v.wait_for_timeout(300)
 await v.fill('input[name=name]','손님');await v.fill('input[name=phone]','010-9999-8888');await v.fill('textarea[name=message]','문의합니다 '+id);await v.check('input[name=consent]');await v.click('button.g');await v.wait_for_timeout(900)
 check(id,'손님 화면 오류 없음',not e2,e2[:3])
 if SHOT:await v.screenshot(path=f'/tmp/h/live-{id}.png')
 await v.close();await pg.click('dialog [data-close]') if await pg.locator('dialog [data-close]').count() else await pg.keyboard.press('Escape');await pg.click('[data-tab=leads]');await pg.wait_for_timeout(700);check(id,'문의함 도착','문의합니다 '+id in await pg.inner_text('.panel'))
 print('완료',id,flush=True);await cx.close()
async def go():
 async with async_playwright() as p:
  br=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
  for id in ids:
   try:await one(br,id)
   except Exception as e:check(id,'시험 중단',False,str(e)[:300])
  await br.close()
 print(f'통과 {ok} 실패 {len(bad)}');sys.exit(bool(bad))
asyncio.run(go())
