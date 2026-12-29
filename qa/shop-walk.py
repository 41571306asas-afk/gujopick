# 결제 디자인을 하나씩 눌러 결제 화면까지 간다. 화면에 적힌 금액과 서버가 다시 계산한 금액이 같은지 본다.
# 실행: python3 qa/shop-walk.py http://localhost:4173 [원본만 raw | 공개한 홈페이지 site] [디자인 번호...]
import asyncio,sys,json,re,os,datetime
from playwright.async_api import async_playwright
B=sys.argv[1];MODE=sys.argv[2] if len(sys.argv)>2 else 'site';ONLY=[x for x in sys.argv[3:]];OUT=os.environ.get('SHOTS','/tmp/w');os.makedirs(OUT,exist_ok=True)
WEAR={'fashion':'mono','wear-hood':'hood','wear-knit':'knit','wear-tailor':'tailor','wear-used':'used','wear-denim':'denim'}
PEN=dict(zip(['pension-%02d'%i for i in range(1,11)],['01-forest-stay','02-pool-villa','03-hanok-stay','04-couple-spa','05-family-kids','06-laonhaje-poolvilla','07-moonlit-garden','08-soyo-stay','09-sea-forest-resort','10-cheongunjae-private-villa']))
ALL=['table','grocer','closet','scene',*WEAR,'flower','engrave','classes','night','ember','plates','reps','onair','floors',*PEN,'stay','curtain','keyrack','lightup']
raw=lambda i:'/wear/'+WEAR[i]+'.html' if i in WEAR else '/pension/'+PEN[i]+'.html' if i in PEN else '/stay/index.html' if i=='stay' else '/samples/'+i+'/index.html'
num=lambda s:int(re.sub(r'[^\d]','',s or '') or 0)
D=datetime.date.today();fri=D+datetime.timedelta((4-D.weekday())%7+7);IN,OUT2=fri.isoformat(),(fri+datetime.timedelta(3)).isoformat() # 금토 포함 3박
async def setv(g,sel,v):await g.evaluate("([s,v])=>{const e=document.querySelector(s);if(e.type==='checkbox'){if(!e.checked)e.click();return}e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}",[sel,v])
async def txt(g,sel):return await g.evaluate("s=>[...document.querySelectorAll(s)].map(e=>e.textContent).join('|')",sel)
async def drive(g,i):
 '화면을 눌러 보내기 직전까지 간다. (보내는 단추, 화면 금액)을 돌려준다'
 if ':@' in i: # 기본 디자인: 상품 카드의 담기와 작은 장바구니
  b=g.locator('[data-gp-buy] button',has_text='담기');n=await b.count();await b.first.click();await g.wait_for_timeout(250);k=g.locator('dialog.pick[open] .o button')
  if await k.count():await k.last.click();await g.wait_for_timeout(200)
  await g.locator('dialog.bag[open] .q button').last.click();return 'dialog.bag[open] .go',num(await g.locator('dialog.bag[open] .t').inner_text())
 i=i.split(':')[0]
 if i in('table','grocer','closet','scene'):
  await g.evaluate("()=>{const c=document.getElementById('cart');for(let k=0;k<3;k++){const b=[...document.querySelectorAll('article.it .pl,article.it button,button.it')].filter(b=>!c.contains(b)&&!b.closest('dialog'));b[k?1:0].click();const d=document.getElementById('db');if(d&&document.getElementById('dlg')?.open)d.click()}if(!c.open)c.showModal()}");await g.fill('#on','김손님');await g.fill('#op','010-1234-5678');await g.fill('#oa','서울 강남구 테헤란로 1');return '#of [type=submit]',num(await txt(g,'#cs'))
 if i in WEAR:
  await g.evaluate("location.hash='#/p/1'");await g.wait_for_timeout(500);z=g.locator('#sh-p [data-z]:not(:disabled)')
  if await z.count():await z.first.click()
  await g.locator('#sh-p [data-n]').click();await g.wait_for_timeout(500);f=await g.locator('#sh-o form input[type=text],#sh-o form input[type=tel]').all();await f[0].fill('김손님');await f[1].fill('010-1234-5678');await f[2].fill('서울 강남구 테헤란로 1');return '#sh-o form .cta',num(await txt(g,'#sh-o .sh-sm .t span:last-child'))
 if i=='flower':
  for k in(0,1,1):await g.locator('#rail button').nth(k).click();await g.wait_for_timeout(700)
  await g.fill('#nm','김손님');await g.fill('#ph','010-1234-5678');return '#form [type=submit]',num(await txt(g,'#sum'))
 if i=='engrave':
  await g.fill('#nm','하나둘');await setv(g,'#qn','40');await g.fill('#who','김손님');await g.fill('#tel','010-1234-5678');return '#form [type=submit]',num(await txt(g,'#st'))
 if i=='classes':
  await g.evaluate("show(0)");await g.fill('#nm','김손님');await g.fill('#ph','010-1234-5678');return '#db',num(await txt(g,'#db'))
 if i=='night':
  await g.evaluate("()=>{for(let k=0;k<3;k++)document.querySelectorAll('article.rk button')[k].click()}");await g.fill('#nm','김손님');await g.fill('#ph','010-1234-5678');return '#tf [type=submit]',num(await txt(g,'#ts'))
 if i in('ember','plates','reps','onair','floors'):
  await g.wait_for_selector('#pg [data-gp-buy]');return '#pg>div:nth-child(2) [data-gp-buy]',num((await txt(g,'#pg>div:nth-child(2) [data-gp-buy]')).split(' ',1)[-1]) or num(await txt(g,'#pg>div:nth-child(2) b'))
 if i=='pension-01':
  await setv(g,'#checkin',IN);await setv(g,'#checkout',OUT2);await setv(g,'#guests','4')
  for k in range(4):await g.evaluate("k=>document.querySelectorAll('.opt')[k].click()",k)
  await g.fill('#guestName','김손님');await g.fill('#guestPhone','010-1234-5678');return '#bookForm [type=submit]',None
 if i=='pension-02':
  await g.evaluate("""([a,b])=>{state.checkin=new Date(a+'T00:00:00');state.checkout=new Date(b+'T00:00:00');for(const o of OPTIONS)state.options[o.id]=true;state.guests=3;for(const f of ['renderAll','render','update','updateAll','renderCalendar','renderSummary'])try{eval(f)()}catch{}}""",[IN,OUT2]);return ('#mBtn' if (g.viewport_size['width']<600) else '#reserveBtn'),None
 if i=='pension-03':
  await setv(g,'#checkin',IN);await setv(g,'#checkout',OUT2);await g.click('#plus')
  for s in('#optBreakfast','#optBbq','#optTea'):await setv(g,s,1)
  return '#calcForm [type=submit]',num(await txt(g,'#sumTotal'))
 if i=='pension-04':
  await setv(g,'#checkin',IN);await g.evaluate("()=>{const n=document.querySelector('#nights');n.selectedIndex=Math.min(2,n.options.length-1);n.dispatchEvent(new Event('change',{bubbles:true}));for(const c of document.querySelectorAll('.opt,[data-opt],.option'))c.click()}");return '#bookBtn',num(await txt(g,'#total'))
 if i=='pension-05':
  await g.evaluate("()=>{const p=[...document.querySelectorAll('button')].filter(b=>/^[+＋]$/.test(b.textContent.trim()));p[0]?.click();p[1]?.click()}");await setv(g,'#checkin',IN);await setv(g,'#checkout',OUT2)
  for k in range(4):await g.evaluate("k=>document.querySelectorAll('.opt-check')[k].click()",k)
  return '#reserveBtn',num(await txt(g,'#total'))
 if i=='pension-06':
  await setv(g,'#bbIn',IN);await setv(g,'#bbOut',OUT2);await g.evaluate("()=>{const r=document.querySelector('#bbRoom');r.selectedIndex=r.options.length-1;r.dispatchEvent(new Event('change',{bubbles:true}));const n=document.querySelector('#bbGuests');n.selectedIndex=n.options.length-1;n.dispatchEvent(new Event('change',{bubbles:true}))}");return '#bbBtn',None
 if i in('pension-07','pension-08'):
  await setv(g,'#checkIn',IN);await setv(g,'#checkOut',OUT2);await setv(g,'#guests','3')
  if i[-1]=='8':await g.evaluate("document.querySelectorAll('[name=room]')[2].click()")
  for s in(('#exWine','#exDinner','#exLate') if i[-1]=='7' else('#exParking','#exEarly','#exMonitor')):await setv(g,s,1)
  return '#bookForm [type=submit]',num(await txt(g,'#rTotal'))
 if i in('pension-09','pension-10'):
  if i[-1]=='0':await g.click('#floatBook')
  await setv(g,'#checkIn',IN);await setv(g,'#checkOut',OUT2);await g.click('#guestPlus')
  for s in(('#optBreakfast','#optBbq','#optPool') if i[-1]=='9' else('#optBreakfast','#optChef','#optSpa','#optLate')):await setv(g,s,1)
  return ('#bookSubmit' if i[-1]=='9' else '#sheetSubmit'),num(await txt(g,'#sumTotal'))
 if i in('curtain','keyrack','lightup'):
  await g.evaluate("()=>{const b=document.querySelectorAll('#rl0 button,#kr button,#wn button');b[2].click()}");await g.wait_for_timeout(1200);await g.fill('#nm','김손님');await g.fill('#ph','010-1234-5678');return '#tf [type=submit]',None
 if i=='stay':
  await g.evaluate("()=>{const e=document.querySelector('#send');e.scrollIntoView()}");await g.wait_for_timeout(400);await g.click('#next');await g.wait_for_timeout(300);await g.evaluate("()=>[...document.querySelectorAll('button')].filter(b=>/^\\d+/.test(b.textContent.trim())&&!b.disabled)[11].click()");await g.wait_for_timeout(300);return '#send',None
async def local(route): # 공개한 홈페이지의 결제 화면은 늘 gujo.me 에서 열린다. 시험에서는 로컬 서버가 대신 답한다
 q=route.request;h={**q.headers};h.pop('host',None)
 if 'origin' in h:h['origin']=B
 await route.fulfill(response=await route.fetch(url=q.url.replace('https://gujo.me',B),headers=h))
async def main():
 bad=0
 async with async_playwright() as p:
  b=await p.chromium.launch();shops={}
  if MODE=='site':
   c=await b.new_context();shops=json.loads(await(await c.request.get(B+'/qa/shops?more='+','.join(x for x in ONLY if ':' in x))).text());await c.close()
  for i in ONLY or ALL:
   for W in[int(x) for x in os.environ.get("WIDE","1366,390").split(",")]:
    c=await b.new_context(viewport={'width':W,'height':850 if W>600 else 844},is_mobile=W<600,has_touch=W<600);await c.route('https://gujo.me/**',local);g=await c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:160]));msg=''
    try:
     await g.goto(B+(raw(i) if MODE=='raw' else '/site/'+shops[i]['key']),wait_until='domcontentloaded');await g.wait_for_timeout(900)
     sel,seen=await drive(g,i);await g.wait_for_timeout(300);f=g.locator(sel).first;label=(await f.inner_text()).strip();await f.scroll_into_view_if_needed(timeout=4000);await g.screenshot(path=f'{OUT}/{MODE}-{i.replace(':','_')}-{W}-a.png')
     try:await f.click(timeout=4000)
     except Exception:await f.evaluate('e=>e.click()')
     await g.wait_for_url('**/buy.html*',timeout=8000);
     if i.split(':')[0] in('curtain','keyrack','lightup'):
      await g.wait_for_selector('[name=a]');await g.screenshot(path=f'{OUT}/{MODE}-{i}-{W}-d.png');await g.locator('form .go').click()
     await g.wait_for_selector('.sum',timeout=8000);await g.wait_for_timeout(400);total=num(await g.locator('.sum').first.inner_text())
     await g.screenshot(path=f'{OUT}/{MODE}-{i.replace(':','_')}-{W}-b.png',full_page=True);wide=await g.evaluate('document.documentElement.scrollWidth-innerWidth')
     if seen is not None and seen!=total:msg+=f' 금액이 다름 화면 {seen} 결제 {total}'
     if '결제' not in label:msg+=' 단추 글자: '+label
     if wide>0:msg+=f' 가로로 {wide}px 넘침'
     er=[e for e in er if 'serviceWorker' not in e];print(('FAIL ' if msg or er else 'PASS ')+f'{i} {W} {label!r} {total:,}원'+msg+(' '+str(er) if er else ''))
    except Exception as e:
     msg=str(e).split('\n')[0][:200];print('FAIL',i,W,msg,er)
     try:await g.screenshot(path=f'{OUT}/{MODE}-{i.replace(':','_')}-{W}-x.png')
     except Exception:pass
    bad+=bool(msg or er);await c.close()
  await b.close()
 print('실패',bad);sys.exit(1 if bad else 0)
asyncio.run(main())
