"""만들기 첫 화면의 운영자 기능(휴대폰 네 자리, HOT 다섯 자리, 디자인 순서)과 권한을 눌러 본다. 먼저 node --no-warnings qa/maker-server.mjs 4173 을 새로 띄운다."""
import os
os.makedirs("/tmp/w",exist_ok=True)
import sys
from playwright.sync_api import sync_playwright
B='http://localhost:4173';bad=[]
def ok(n,v,m=''):
 print(('PASS ' if v else 'FAIL ')+n,m);v or bad.append(n)
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'])
 c=b.new_context(viewport={'width':1440,'height':900},locale='ko-KR');g=c.new_page();er=[]
 g.on('pageerror',lambda e:er.append('PE '+str(e)[:200]));g.on('response',lambda r:er.append(str(r.status)+' '+r.url[:100]) if r.status>=400 and 'unsplash' not in r.url else None)
 srv=lambda q='edit':g.evaluate("q=>fetch('/api/projects?hot='+q,{cache:'no-store'}).then(r=>r.json())",q)
 g.goto(B+'/qa/login?who=owner');g.goto(B+'/maker.html#/new');g.wait_for_selector('.own');g.wait_for_timeout(800);g.screenshot(path='/tmp/w/own.png',full_page=True)
 N=g.locator('.dc').count();ok('교체 단추 수',g.locator('.ph1 .swap').count()==4 and g.locator('.hc .swap').count()==5 and g.locator('.mv').count()==g.locator('.dc').count()>=41)
 # 휴대폰 교체
 g.click('[data-phone="1"]');g.wait_for_selector('.pk');ok('휴대폰 창 개수',g.locator('.pk-l [data-id]').count()==N+4);g.wait_for_timeout(700);g.screenshot(path='/tmp/w/pick.png');g.click('.pk [data-g=swapped]');ok('업종 바꾼 화면 묶음',g.locator('.pk-l [data-id]:visible').count()==4);g.click('.pk [data-g=""]');g.click('.pk-l [data-id=gym]');g.wait_for_function("document.querySelector('[data-say=phones]').innerText.includes('바꿨어요')");v=srv();ok('휴대폰 저장',v['phones'][1]=={'id':'gym','label':'헬스장'},v['phones'])
 g.click('[data-phone="0"]');g.click('.pk-l [data-id=gym]');g.wait_for_timeout(500);v=srv();ok('이미 있는 화면은 자리 바꿈',[x['id'] for x in v['phones']][:2]==['gym','trade-fish'])
 g.click('[data-undo=phones]');g.wait_for_timeout(500);v=srv();ok('되돌리기',[x['id'] for x in v['phones']][:2]==['trade-fish','gym'])
 g.fill('[data-name="2"]','헤어샵');g.press('[data-name="2"]','Enter');g.wait_for_timeout(500);ok('업종 이름',srv()['phones'][2]['label']=='헤어샵')
 g.fill('[data-name="2"]','   ');g.press('[data-name="2"]','Enter');g.wait_for_timeout(300);ok('빈 이름은 되돌림',g.input_value('[data-name="2"]')=='헤어샵' and srv()['phones'][2]['label']=='헤어샵')
 # HOT
 h0=srv()['ids'];g.click('[data-hot="0"]');g.click('.pk-l [data-id=bike]');g.wait_for_timeout(500);ok('HOT 저장',srv()['ids'][0]=='bike');g.click('[data-hot="4"]');g.click('.pk-l [data-id=bike]');g.wait_for_timeout(500);v=srv()['ids'];ok('HOT 자리 바꿈',v[4]=='bike' and v[0]==h0[4],v)
 # 순서
 o=srv()['order'];g.click(f'.dc[data-id={o[0]}] [data-mv="1"]');g.wait_for_timeout(500);v=srv()['order'];ok('화살표',v[:2]==[o[1],o[0]])
 g.fill(f'.dc[data-id={o[0]}] .mv input','99');g.press(f'.dc[data-id={o[0]}] .mv input','Enter');g.wait_for_timeout(500);ok('번호 99는 맨 뒤',srv()['order'][-1]==o[0])
 g.fill(f'.dc[data-id={o[0]}] .mv input','1');g.press(f'.dc[data-id={o[0]}] .mv input','Enter');g.wait_for_timeout(500);ok('번호 1',srv()['order']==o)
 g.fill(f'.dc[data-id={o[0]}] .mv input','abc');g.press(f'.dc[data-id={o[0]}] .mv input','Enter');g.wait_for_timeout(300);ok('글자는 무시',g.input_value(f'.dc[data-id={o[0]}] .mv input')=='1' and srv()['order']==o)
 g.click('[data-cat=food]');g.wait_for_timeout(200);L=g.eval_on_selector_all('.dc','x=>x.map(e=>e.dataset.id)');g.click(f'.dc[data-id={L[0]}] [data-mv="1"]');g.wait_for_timeout(500);L2=g.eval_on_selector_all('.dc','x=>x.map(e=>e.dataset.id)');ok('분류 안에서 옮기기',L2[:2]==[L[1],L[0]],L2);g.click('[data-undo=order]');g.wait_for_timeout(500);ok('순서 되돌리기',srv()['order']==o);g.click('[data-cat=""]')
 g.locator(f'.dc[data-id={o[4]}]').scroll_into_view_if_needed();g.drag_and_drop(f'.dc[data-id={o[4]}] h3',f'.dc[data-id={o[1]}] h3');g.wait_for_timeout(600);v=srv()['order'];ok('끌어서 옮기기',v[1]==o[4],v[:5])
 # 빠르게 여러 번
 for _ in range(6):g.click(f'.dc[data-id={o[4]}] [data-mv="1"]',no_wait_after=True)
 g.wait_for_timeout(1200);v=srv()['order'];ok('빠르게 여섯 번',v.index(o[4])==7,v.index(o[4]))
 # 고객 화면으로 보기
 g.click('[data-peek]');ok('고객 화면으로 보기',g.locator('.swap,.mv,.say').count()==0);g.click('[data-peek]');ok('다시 관리자',g.locator('.swap').count()==9)
 # 저장 실패
 g.route('**/api/projects',lambda r:r.fulfill(status=503,content_type='application/json',body='{"error":"처리 결과를 확인하지 못했습니다."}') if r.request.method=='POST' else r.continue_());keep=g.eval_on_selector_all('.dc','x=>x.map(e=>e.dataset.id)');g.click(f'.dc[data-id={keep[0]}] [data-mv="1"]');g.wait_for_timeout(500);ok('실패하면 원래대로',g.eval_on_selector_all('.dc','x=>x.map(e=>e.dataset.id)')==keep and '확인하지 못했' in g.inner_text('[data-say=order]'));g.unroute('**/api/projects')
 last=srv();c.close()
 # 손님
 c=b.new_context(viewport={'width':1440,'height':900});g=c.new_page();g.goto(B+'/maker.html#/new');g.wait_for_selector('.dc');g.wait_for_timeout(700)
 ok('손님 화면에 반영',g.eval_on_selector_all('.dc','x=>x.map(e=>e.dataset.id)')==last['order'] and g.eval_on_selector_all('.ph1 figcaption b','x=>x.map(e=>e.innerText)')==[x['label'] for x in last['phones']]);ok('손님에게 관리자 단추 없음',g.locator('.swap,.mv,.say,.own').count()==0)
 r=g.evaluate("""async()=>{const p=(b)=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.status);return [await fetch('/api/projects?hot=edit').then(r=>r.status),await p({action:'hot.order',ids:['gym']}),await p({action:'hot.phones',phones:[]})]}""");ok('로그인 없이 바꾸기 차단',r==[403,401,401],r)
 g.goto(B+'/qa/login?who=customer');r=g.evaluate("""async()=>{const p=(b)=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.status);return [await fetch('/api/projects?hot=edit').then(r=>r.status),await p({action:'hot.order',ids:['gym']}),await p({action:'hot.phones',phones:[]}),await p({action:'hot.save',ids:[]})]}""");ok('일반 회원 차단',r==[403]*4,r)
 print(set(er));b.close();print('실패',bad)
sys.exit(bool(bad))
