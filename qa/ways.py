"""업종 적기, 디자인 고르기, 가게 이름 세 단계와 참고 사이트를 PC와 휴대폰 화면으로 끝까지 눌러 본다. 먼저 GP_REF=<시험 사이트 폴더> node qa/maker-server.mjs 4173 을 띄운다."""
import asyncio,sys,re,os,json
from playwright.async_api import async_playwright
B='http://localhost:4173';OUT=os.environ.get('OUT','/tmp/w/ways');MOCK=os.environ.get('MOCK','/tmp/w/mock');os.makedirs(OUT,exist_ok=True)
async def route(r):
 u=r.request.url
 if 'localhost' in u or u.startswith(('data:','blob:')):return await r.continue_()
 if 'unsplash' in u:
  f=MOCK+'/'+re.search(r'photo-([\w-]+)',u).group(1)+'.webp'
  if not os.path.exists(f):f=MOCK+'/1470770841072-f978cf4d019e.webp'
  if os.path.exists(f):return await r.fulfill(status=200,content_type='image/webp',body=open(f,'rb').read(),headers={'Access-Control-Allow-Origin':'*'})
 await r.abort()
bad=[]
def ok(name,v,more=''):
 print(('PASS ' if v else 'FAIL ')+name+(' · '+str(more) if more!='' else ''));
 if not v:bad.append(name)
async def page(br,W,H,login=True):
 cx=await br.new_context(viewport={'width':W,'height':H},locale='ko-KR',has_touch=W<600,is_mobile=W<600,device_scale_factor=1);await cx.route('**/*',route);pg=await cx.new_page();pg.errs=[]
 pg.on('pageerror',lambda e:pg.errs.append(str(e)[:160]));pg.on('response',lambda r:pg.errs.append(str(r.status)+' '+r.url[-60:]) if r.status>=500 else None)
 if login:await pg.goto(B+'/qa/login')
 return pg
async def shot(pg,n):await pg.screenshot(path=f'{OUT}/{n}.png')
async def name(pg,shop='바람결상회'):
 await pg.wait_for_selector('[name=shop]');await pg.fill('[name=shop]',shop);await pg.fill('[name=phone]','02-123-4567')
async def run(br,W,H,tag):
 # 1. 업종을 적고, 디자인을 고르고, 가게 이름을 넣어 편집까지
 pg=await page(br,W,H);await pg.goto(B+'/maker.html#/new');await pg.wait_for_selector('.designs .dc');await shot(pg,tag+'-start');ok(tag+' 첫 화면에 갈래가 하나',await pg.locator('.ways3').count()==0 and await pg.locator('[data-all]').count()==1);ok(tag+' 가로로 밀리지 않음',await pg.evaluate('document.documentElement.scrollWidth')<=W)
 await pg.fill('#trade','인천에서 중고노트북 매입해요');await pg.press('#trade','Enter');await pg.wait_for_selector('.s2');await pg.wait_for_timeout(1500);await shot(pg,tag+'-tpl');t=await pg.inner_text('.s2-h');ok(tag+' 업종을 알아듣고 금액 하나','노트북' in t and '99,000원' in t);ok(tag+' 디자인 화면 가로',await pg.evaluate('document.documentElement.scrollWidth')<=W)
 n=await pg.locator('.tpl').count();await pg.click('.more');ok(tag+' 더 보기',n==6 and await pg.locator('.tpl').count()>30)
 await pg.click('[data-look=orig]');ok(tag+' 원본으로 보기',await pg.locator('.tpl iframe').count()==0 and await pg.locator('[data-asis]').count()>30);await pg.click('[data-look=mine]')
 second=await pg.get_attribute('.tpl:nth-child(2)','data-t');await pg.click('.tpl:nth-child(2) .use');await pg.wait_for_selector('.s3');ok(tag+' 적은 지역을 다시 묻지 않음',await pg.input_value('[name=address]')=='인천')
 await pg.click('[data-other]');await pg.wait_for_selector('.s2');ok(tag+' 고른 디자인이 맨 앞',await pg.get_attribute('.tpl:nth-child(1)','data-t')==second);await pg.go_back();await pg.wait_for_selector('.s3');ok(tag+' 뒤로 가기는 한 단계씩',True)
 await pg.click('.s3 .send');ok(tag+' 이름이 없으면 멈춤','업체 이름' in await pg.inner_text('.toast'));await name(pg);await pg.wait_for_timeout(2500);ok(tag+' 적은 이름이 미리보기에 바로','바람결상회' in await pg.frame_locator('.dv-m iframe.on').locator('body').inner_text());await shot(pg,tag+'-name');ok(tag+' 금액','99,000원' in await pg.inner_text('.cost'));ok(tag+' 이름 화면 가로',await pg.evaluate('document.documentElement.scrollWidth')<=W)
 await pg.click('.s3 .send');await pg.wait_for_selector('.ed',timeout=20000);await pg.wait_for_timeout(1500);await shot(pg,tag+'-ed');st=(await (await pg.request.get(B+'/qa/state')).json());ok(tag+' 고른 디자인으로 저장',st[0]['way']=='sample' and st[0]['tpl']['id']==second and st[0]['shop']=='바람결상회',st[0]['tpl']['id'])
 # 디자인을 먼저 고른 경우: 업종을 적어 두었으면 다시 묻지 않고, 아니면 업종만 묻는다
 await pg.goto(B+'/maker.html#/new');await pg.wait_for_selector('.dc');await pg.click('[data-all]');await pg.click('.dc[data-id=cafe] [data-make]');await pg.wait_for_selector('#ind');ok(tag+' 업종만 물음','로스팅하우스' in await pg.inner_text('.steps1'));await pg.fill('#ind','횟집');await pg.press('#ind','Enter');await pg.wait_for_selector('.s3');await pg.go_back();await pg.go_back();await pg.wait_for_selector('.dc');await pg.fill('#trade','카페');await pg.click('.hc:nth-child(2) [data-make]');await pg.wait_for_selector('.s3');ok(tag+' 업종을 적어 두면 바로 이름','카페' in await pg.inner_text('.s3 .lead'))
 # 메인에서 적고 온 경우와 알아듣지 못한 업종
 await pg.goto('about:blank');await pg.goto(B+'/maker.html#/new/trade/횟집');await pg.wait_for_selector('.s2');ok(tag+' 메인에서 적은 업종으로 바로 디자인','횟집' in await pg.inner_text('.s2 h1'));await pg.goto('about:blank');await pg.goto(B+'/maker.html#/new/trade/뚜루뚜뚜');await pg.wait_for_selector('#more .q');ok(tag+' 모르는 업종은 한 번 되묻기',await pg.locator('#more .opts button').count()>1);await shot(pg,tag+'-ask');await pg.click('#more .opts button');await pg.wait_for_selector('.s2');ok(tag+' 답하면 디자인으로',True)
 # 2. 참고 사이트
 for host,trade in [('gnu.example-d.co.kr','중고노트북 매입'),('forest.example-b.co.kr','애견카페')]:
  await pg.goto('about:blank');await pg.goto(B+'/maker.html#/new/url/'+host);await pg.wait_for_selector('.ok1',timeout=20000);ok(tag+' 주소를 적고 오면 바로 분석',await pg.input_value('#ref')==host);await shot(pg,f'{tag}-ref-{host[:3]}')
  await pg.click('[data-next]');await pg.wait_for_selector('#ind');await pg.fill('#ind',trade);await pg.click('[data-next]');await name(pg);await pg.wait_for_timeout(2500);c=await pg.inner_text('.cost');ok(tag+' 참고 사이트 총액','총 199,000원' in c,host+' '+trade);await shot(pg,f'{tag}-refname-{host[:3]}')
  await pg.click('.s3 .send');await pg.wait_for_selector('.ed',timeout=20000);await pg.wait_for_timeout(1200);st=(await (await pg.request.get(B+'/qa/state')).json());ok(tag+' 참고 방식 저장',st[0]['way']=='url')
 await pg.goto('about:blank');await pg.goto(B+'/maker.html#/new/trade/카페');await pg.wait_for_selector('.s2-u');await pg.fill('#ref2','gnu.example-d.co.kr');await pg.click('.s2-u button');await pg.wait_for_selector('.ok1',timeout=20000);await pg.click('[data-next]');await pg.wait_for_selector('.s3');ok(tag+' 디자인 화면에서 참고 사이트로, 업종은 다시 묻지 않음','총 199,000원' in await pg.inner_text('.cost'))
 # 3. 분석 실패
 for host,why in [('nowhere.example-x.co.kr','찾지 못했어요'),('blocked.example-x.co.kr','막고'),('inside.example-x.co.kr','공개된'),('http://127.0.0.1:8080/','공개된'),('localhost','공개된')]:
  await pg.goto('about:blank');await pg.goto(B+'/maker.html#/new/url/'+host.replace('/','%2F'));await pg.wait_for_selector('.no1',timeout=20000);t=await pg.inner_text('.no1');ok(tag+' 분석 실패 이유 '+host,why in t and '99,000원' in t and '199,000' not in t)
 await shot(pg,tag+'-fail');await pg.click('[data-plain]');await pg.wait_for_selector('#ind');await pg.fill('#ind','전자담배매장');await pg.click('[data-next]');await pg.wait_for_selector('.s2');n=await pg.locator('.tpl').count();ok(tag+' 전자담배 제약 안내','온라인 판매가 금지' in await pg.inner_text('.told'),n);await pg.click('.tpl .use');await name(pg);await pg.wait_for_timeout(1500);await shot(pg,tag+'-vape');ok(tag+' 일반 제작으로 돌아오면 99,000원','99,000원' in await pg.inner_text('.cost') and '199,000' not in await pg.inner_text('main'))
 # 4. 주소를 읽지 못하면 화면 사진으로 이어간다 (사진을 읽는 sharp 가 없는 곳에서는 SHOT=0 으로 건너뛴다)
 if os.environ.get('SHOT')!='0':
  from PIL import Image,ImageDraw
  im=Image.new('RGB',(1280,2400),'#ffffff');d=ImageDraw.Draw(im);d.rectangle((0,0,1280,80),fill='#0f5132');d.rectangle((0,80,1280,680),fill='#22352c');d.rectangle((90,300,560,360),fill='#f4f4f4');d.rectangle((90,420,260,470),fill='#f59e0b')
  for i in range(8):d.rectangle((90+i%4*285,800+i//4*380,345+i%4*285,1100+i//4*380),fill='#d9c7a8');d.rectangle((90+i%4*285,1115+i//4*380,260+i%4*285,1135+i//4*380),fill='#333333')
  d.rectangle((0,1700,1280,2000),fill='#0f5132');d.rectangle((0,2200,1280,2400),fill='#1b1b1b');im.save(OUT+'/shot.png')
  await pg.goto('about:blank');await pg.goto(B+'/maker.html#/new/url/blocked.example-x.co.kr');await pg.wait_for_selector('.no1',timeout=20000);await pg.set_input_files('[data-shot]',OUT+'/shot.png');await pg.wait_for_selector('.ok1',timeout=20000);t=await pg.inner_text('.ok1');await shot(pg,tag+'-shot');ok(tag+' 화면 사진에서 특징 읽기','화면 사진에서' in t,t.replace('\n',' ')[:160])
  await pg.click('[data-next]');await pg.wait_for_selector('#ind');await pg.fill('#ind','애견카페');await pg.click('[data-next]');await name(pg);await pg.wait_for_timeout(1800);await shot(pg,tag+'-shotname');t=await pg.inner_text('.s3');ok(tag+' 화면 사진으로 만든 시안','99,000원' in t and '199,000' not in t)
 # 5. 로그인하지 않은 손님: 이름까지 넣고 나서야 로그인을 부탁하고, 돌아오면 이어서 저장한다
 g=await page(br,W,H,False);await g.goto(B+'/maker.html#/new/trade/미용실');await g.wait_for_selector('.s2');await g.click('.tpl .use');await name(g,'손님미용실');await g.click('.s3 .send');await g.wait_for_selector('dialog .dlg');ok(tag+' 저장할 때만 로그인','로그인' in await g.inner_text('dialog'));await g.goto(B+'/qa/login');await g.goto(B+'/maker.html#/new');await g.wait_for_selector('.ed',timeout=20000);st=(await (await g.request.get(B+'/qa/state')).json());ok(tag+' 로그인하고 오면 이어서 저장',st[0]['shop']=='손님미용실')
 g=await page(br,W,H,False);await g.goto(B+'/maker.html#/new/url/gnu.example-d.co.kr');await g.wait_for_selector('dialog .dlg');await g.goto(B+'/qa/login');await g.goto(B+'/maker.html#/new');await g.wait_for_selector('.ok1',timeout=20000);ok(tag+' 로그인하고 오면 이어서 분석',True)
 ok(tag+' 화면 오류 없음',not pg.errs,pg.errs[:4] or '')
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  for W,H,t in [(1280,860,'pc'),(390,844,'m')]:await run(br,W,H,t)
  await br.close()
 print('실패',len(bad),bad);sys.exit(bool(bad))
asyncio.run(main())
