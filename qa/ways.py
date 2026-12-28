"""세 가지 제작 방법을 PC와 휴대폰 화면으로 끝까지 눌러 본다. 먼저 GP_REF=<시험 사이트 폴더> node qa/maker-server.mjs 4173 을 띄운다."""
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
 # 1. 업종만
 pg=await page(br,W,H);await pg.goto(B+'/maker.html#/new');await pg.wait_for_selector('.ways3');await shot(pg,tag+'-way');t=await pg.inner_text('.ways3');ok(tag+' 방법별 금액',t.count('99,000원')==3 and '총 199,000원' in t)
 await pg.click('[data-way=trade]');await pg.fill('#ind','인천에서 중고노트북 매입해요');await pg.click('[data-next]');await pg.wait_for_selector('[name=shop]');ok(tag+' 적은 지역을 다시 묻지 않음',await pg.input_value('[name=address]')=='인천');await name(pg);await shot(pg,tag+'-name');await pg.click('[data-next]');await pg.wait_for_selector('.page.see');await pg.wait_for_timeout(2500);await shot(pg,tag+'-see');ok(tag+' 확인 화면 금액','99,000원' in await pg.inner_text('.cost'))
 await pg.click('[data-turn]');await pg.wait_for_timeout(2500);await shot(pg,tag+'-turn');await pg.click('[data-next]');await pg.wait_for_selector('.ed',timeout=20000);await pg.wait_for_timeout(1500);await shot(pg,tag+'-ed');ok(tag+' 업종만으로 편집까지',True)
 st=(await (await pg.request.get(B+'/qa/state')).json());ok(tag+' 서버에 남은 방식',st[0]['way']=='trade',st[0]['tpl']['id'])
 # 2. 참고 사이트
 for host,trade in [('gnu.example-d.co.kr','중고노트북 매입'),('forest.example-b.co.kr','중고노트북 매입'),('gnu.example-d.co.kr','애견카페')]:
  await pg.goto(B+'/maker.html#/new/url/'+host);await pg.reload();await pg.wait_for_selector('#ref');ok(tag+' 주소가 채워짐',await pg.input_value('#ref')==host);await pg.click('[data-next]');await pg.wait_for_selector('.ok1',timeout=20000);await shot(pg,f'{tag}-ref-{host[:3]}')
  await pg.click('[data-next]');await pg.wait_for_selector('#ind');await pg.fill('#ind',trade);await pg.click('[data-next]');await name(pg);await pg.click('[data-next]');await pg.wait_for_selector('.page.see');await pg.wait_for_timeout(2500);c=await pg.inner_text('.cost');ok(tag+' 참고 사이트 총액','총 199,000원' in c,host+' '+trade)
  fr=pg.frames[-1];h=await fr.evaluate('document.documentElement.scrollHeight');await shot(pg,f'{tag}-refsee-{host[:3]}-{trade[:2]}')
  await pg.click('[data-next]');await pg.wait_for_selector('.ed',timeout=20000);await pg.wait_for_timeout(1200);await shot(pg,f'{tag}-refed-{host[:3]}-{trade[:2]}')
  st=(await (await pg.request.get(B+'/qa/state')).json());ok(tag+' 참고 방식 저장',st[0]['way']=='url')
 # 3. 분석 실패
 for host,why in [('react.example-e.co.kr','프로그램으로'),('nowhere.example-x.co.kr','찾지 못했어요'),('blocked.example-x.co.kr','막고'),('inside.example-x.co.kr','공개된'),('http://127.0.0.1:8080/','공개된'),('localhost','공개된')]:
  await pg.goto(B+'/maker.html#/new/url/'+host.replace('/','%2F'));await pg.reload();await pg.wait_for_selector('#ref');await pg.click('[data-next]');await pg.wait_for_selector('.no1',timeout=20000);t=await pg.inner_text('.no1');ok(tag+' 분석 실패 이유 '+host,why in t and '99,000원' in t and '199,000' not in t)
 await shot(pg,tag+'-fail');await pg.click('[data-plain]');await pg.wait_for_selector('#ind');await pg.fill('#ind','전자담배매장');await pg.click('[data-next]');await name(pg);await pg.click('[data-next]');await pg.wait_for_selector('.page.see');await pg.wait_for_timeout(2000);await shot(pg,tag+'-vape');ok(tag+' 일반 제작으로 돌아오면 99,000원','99,000원' in await pg.inner_text('.cost') and '199,000' not in await pg.inner_text('main'));ok(tag+' 전자담배 제약 안내','온라인 판매가 금지' in await pg.inner_text('main'))
 # 4. 주소를 읽지 못하면 화면 사진으로 이어간다
 from PIL import Image,ImageDraw
 im=Image.new('RGB',(1280,2400),'#ffffff');d=ImageDraw.Draw(im);d.rectangle((0,0,1280,80),fill='#0f5132');d.rectangle((0,80,1280,680),fill='#22352c');d.rectangle((90,300,560,360),fill='#f4f4f4');d.rectangle((90,420,260,470),fill='#f59e0b')
 for i in range(8):d.rectangle((90+i%4*285,800+i//4*380,345+i%4*285,1100+i//4*380),fill='#d9c7a8');d.rectangle((90+i%4*285,1115+i//4*380,260+i%4*285,1135+i//4*380),fill='#333333')
 d.rectangle((0,1700,1280,2000),fill='#0f5132');d.rectangle((0,2200,1280,2400),fill='#1b1b1b');im.save(OUT+'/shot.png')
 await pg.goto(B+'/maker.html#/new/url/blocked.example-x.co.kr');await pg.reload();await pg.wait_for_selector('#ref');await pg.click('[data-next]');await pg.wait_for_selector('.no1',timeout=20000);await pg.set_input_files('[data-shot]',OUT+'/shot.png');await pg.wait_for_selector('.ok1',timeout=20000);t=await pg.inner_text('.ok1');await shot(pg,tag+'-shot');ok(tag+' 화면 사진에서 특징 읽기','화면 사진에서' in t,t.replace('\n',' ')[:160])
 await pg.click('[data-next]');await pg.wait_for_selector('#ind');await pg.fill('#ind','애견카페');await pg.click('[data-next]');await name(pg);await pg.click('[data-next]');await pg.wait_for_selector('.page.see',timeout=20000);await pg.wait_for_timeout(1800);await shot(pg,tag+'-shotsee');t=await pg.inner_text('.page.see');ok(tag+' 화면 사진으로 만든 시안','99,000원' in t and '199,000' not in t)
 ok(tag+' 화면 오류 없음',not pg.errs,pg.errs[:4] or '')
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  for W,H,t in [(1280,860,'pc'),(390,844,'m')]:await run(br,W,H,t)
  await br.close()
 print('실패',len(bad),bad);sys.exit(bool(bad))
asyncio.run(main())
