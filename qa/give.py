"""사장님에게 넘기기를 처음부터 끝까지 눌러 본다. 먼저 node --no-warnings qa/maker-server.mjs 4173 을 새로 띄운다. 다른 포트면 GP_QA=http://localhost:4193"""
import os
from playwright.sync_api import sync_playwright
B=os.environ.get('GP_QA','http://localhost:4173');O=os.environ.get('GP_OUT','/tmp/w/');bad=[];os.makedirs(O,exist_ok=True)
def ok(n,v,m=''):
 print(('PASS ' if v else 'FAIL ')+n,m);v or bad.append(n)
MAKE="""async()=>{const p=b=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());const ids=[];for(const [t,i,s] of [['spin','세탁소','문앞세탁'],['mall','카페','골목카페']])ids.push((await p({action:'site.create',way:'sample',asis:true,template:t,industry:i,info:{shop:s,phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10시'}})).id);return ids}"""
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':os.environ['GP_CHROME']} if os.environ.get('GP_CHROME') else {}))
 def page(W=1180,H=760,**k):
  c=b.new_context(viewport={'width':W,'height':H},locale='ko-KR',**k);g=c.new_page();g.er=[];g.on('pageerror',lambda e:g.er.append(str(e)[:200]));return c,g
 wide=lambda g:g.evaluate('document.documentElement.scrollWidth-innerWidth')<=0
 a,g=page(permissions=['clipboard-read','clipboard-write']);g.goto(B+'/qa/login?who=customer');ids=g.evaluate(MAKE)
 g.goto(B+'/maker.html#/sites');g.wait_for_selector('.sites li');ok('일반 회원에게는 넘기기가 보이지 않음',g.locator('[data-give]').count()==0)
 # 대표가 파트너로 정한다
 o,w=page();w.goto(B+'/qa/login?who=owner');w.goto(B+'/maker-admin.html#/people');w.wait_for_selector('.ppl-l a');w.click('.ppl-l a');w.wait_for_selector('[data-mate]');w.screenshot(path=O+'mate.png');w.click('[data-mate]');w.wait_for_timeout(300);w.click('dialog button:has-text("파트너로 정하기")');w.wait_for_selector('h1 .ppl-c');ok('파트너로 정함',w.inner_text('[data-mate]')=='파트너에서 빼기')
 w.goto(B+'/maker-admin.html#/people');w.wait_for_selector('.ppl-l a');ok('목록에 파트너 표시',w.locator('.ppl-l .ppl-c:has-text("파트너")').count()==1)
 g.reload();g.wait_for_selector('[data-give]');ok('파트너에게는 보임',g.locator('[data-give]').count()==2);g.wait_for_timeout(600);g.screenshot(path=O+'list.png')
 g.click(f'[data-give="{ids[0]}"]');g.wait_for_selector('dialog .gv');g.wait_for_timeout(300);g.screenshot(path=O+'give1.png');g.click('[data-make]');g.wait_for_selector('.gv-u input');link=g.input_value('.gv-u input');g.wait_for_timeout(500);g.screenshot(path=O+'give2.png');ok('링크',B+'/maker.html#/take/' in link)
 g.click('[data-copy]');g.wait_for_timeout(300);ok('주소 복사',g.evaluate('navigator.clipboard.readText()')==link);g.click('dialog [data-close]');ok('넘기는 중 표시',g.inner_text(f'[data-give="{ids[0]}"]')=='넘기는 중')
 # 사장님이 휴대폰으로 받는다
 c,m=page(390,844,is_mobile=True,has_touch=True,device_scale_factor=2);m.goto(link);m.wait_for_selector('.gv-p h1');m.wait_for_timeout(600);m.screenshot(path=O+'take1.png',full_page=True);ok('로그인 전에도 무엇인지 보임','문앞세탁' in m.inner_text('h1') and m.locator('[data-take]').count()==0 and wide(m))
 m.goto(B+'/qa/login?who=customer');m.goto(link);m.wait_for_selector('[data-take]');m.wait_for_timeout(300);m.screenshot(path=O+'take2.png',full_page=True);m.click('[data-take]');m.wait_for_timeout(400);m.screenshot(path=O+'take3.png');m.click('dialog button:has-text("받기")');m.wait_for_url('**#/edit/**');m.wait_for_timeout(2500);m.screenshot(path=O+'take4.png');ok('받은 뒤 편집 화면',ids[0] in m.url)
 m.goto(B+'/maker.html#/sites');m.wait_for_selector('.sites li');ok('받은 사람 목록에 있고 넘기기는 없음',m.locator('.sites li').count()==1 and m.locator('[data-give]').count()==0 and wide(m))
 m.goto(B+'/maker.html#/new');m.goto(link);m.wait_for_selector('.gv-p h1');ok('쓴 링크는 다시 쓸 수 없음','받을 수 없는' in m.inner_text('h1'))
 g.goto(B+'/maker.html#/new');g.goto(B+'/maker.html#/sites');g.wait_for_selector('.gv-h');g.wait_for_timeout(500);g.screenshot(path=O+'given.png');ok('넘긴 목록',g.locator('.sites').first.locator('li').count()==1 and '아직 결제 전' in g.inner_text('.gv-h + .sites'))
 # 링크 거두기
 g.click(f'[data-give="{ids[1]}"]');g.click('[data-make]');g.wait_for_selector('.gv-u input');l2=g.input_value('.gv-u input');g.click('dialog [data-close]');g.click(f'[data-give="{ids[1]}"]');g.wait_for_selector('[data-keep]');g.click('[data-keep]');g.wait_for_timeout(700);ok('거둔 뒤 단추',g.inner_text(f'[data-give="{ids[1]}"]')=='사장님에게 넘기기')
 m.goto(B+'/maker.html#/new');m.goto(l2);m.wait_for_selector('.gv-p h1');ok('거둔 링크는 열리지 않음','받을 수 없는' in m.inner_text('h1'))
 # 남은 것까지 모두 넘겨도 넘긴 목록은 보인다
 g.click(f'[data-give="{ids[1]}"]');g.click('[data-make]');g.wait_for_selector('.gv-u input');l3=g.input_value('.gv-u input');m.goto(B+'/maker.html#/new');m.goto(l3);m.wait_for_selector('[data-take]');m.click('[data-take]');m.click('dialog button:has-text("받기")');m.wait_for_url('**#/edit/**')
 g.goto(B+'/maker.html#/new');g.goto(B+'/maker.html#/desk');g.wait_for_selector('.gv-h');ok('모두 넘긴 뒤에도 넘긴 목록',g.locator('.gv-h + .sites li').count()==2)
 w.click('.ppl-l a:has-text("파트너")') if w.locator('.ppl-l a:has-text("파트너")').count() else None
 ok('오류 없음',not (g.er+m.er+w.er),g.er+m.er+w.er);b.close()
print('실패',len(bad),bad);raise SystemExit(1 if bad else 0)
