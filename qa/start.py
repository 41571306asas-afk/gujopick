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
 N=int(g.inner_text('[data-cat=""]').split()[-1]);ok('관리자 목록도 접혀 있음',g.locator('.designs .dc').count()==16 and g.locator('[data-all]').inner_text()==f'{N-12}종 더 보기')
 g.locator('[data-all]').click();g.wait_for_timeout(1300);ok('더 보기로 모두 펼침',g.locator('.dc').count()==N and g.locator('.veil,.peek').count()==0 and g.locator('[data-fold]').count()==1)
 ok('교체 단추 수',g.locator('.ph1 .swap').count()==4 and g.locator('.hc .swap').count()==5 and g.locator('.mv').count()==g.locator('.dc').count()>=41)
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
 c=b.new_context(viewport={'width':1440,'height':900});g=c.new_page();g.goto(B+'/maker.html#/new');g.wait_for_selector('.dc');g.wait_for_timeout(700);g.click('[data-all]')
 ok('손님 화면에 반영',g.eval_on_selector_all('.dc','x=>x.map(e=>e.dataset.id)')==last['order'] and g.eval_on_selector_all('.ph1 figcaption b','x=>x.map(e=>e.innerText)')==[x['label'] for x in last['phones']]);ok('손님에게 관리자 단추 없음',g.locator('.swap,.mv,.say,.own').count()==0)
 r=g.evaluate("""async()=>{const p=(b)=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.status);return [await fetch('/api/projects?hot=edit').then(r=>r.status),await p({action:'hot.order',ids:['gym']}),await p({action:'hot.phones',phones:[]})]}""");ok('로그인 없이 바꾸기 차단',r==[403,401,401],r)
 g.goto(B+'/qa/login?who=customer');r=g.evaluate("""async()=>{const p=(b)=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.status);return [await fetch('/api/projects?hot=edit').then(r=>r.status),await p({action:'hot.order',ids:['gym']}),await p({action:'hot.phones',phones:[]}),await p({action:'hot.save',ids:[]})]}""");ok('일반 회원 차단',r==[403]*4,r)
 c.close()
 # 목록 접기: 화면마다 보이는 줄 수, 흐린 줄에는 초점이 가지 않음, 펼치기, 접기, 분류, 화면 돌리기, 움직임 줄이기
 for tag,W,H,few,k,calm in [('PC',1440,900,12,4,0),('태블릿',820,1100,9,3,0),('휴대폰',390,844,8,2,0),('움직임 줄이기',390,844,8,2,1)]:
  c=b.new_context(viewport={'width':W,'height':H},is_mobile=W<600,has_touch=W<600,reduced_motion='reduce' if calm else 'no-preference');g=c.new_page();g.on('pageerror',lambda e:er.append('PE '+str(e)[:200]));g.goto(B+'/maker.html#/new');g.wait_for_selector('.dc');g.wait_for_timeout(600)
  ids=lambda s='.designs .dc':g.eval_on_selector_all(s,'x=>x.map(e=>e.dataset.id)');wide=lambda:g.evaluate('document.documentElement.scrollWidth')<=W;H0=g.evaluate('document.documentElement.scrollHeight')
  ok(tag+' 접힌 목록',len(ids())==few+k and len(ids('.peek .dc'))==k and g.inner_text('[data-all]')==f'{N-few}종 더 보기' and wide(),g.inner_text('[data-all]'))
  ok(tag+' 흐린 줄은 초점 없음',g.evaluate("()=>{const a=document.querySelector('.peek .dc a');a.focus();return document.activeElement!==a}"));first=ids('.peek .dc')
  g.locator('.veil').scroll_into_view_if_needed();y=g.evaluate('scrollY');box=g.locator('.veil').bounding_box();at=g.evaluate("([x,y])=>!!document.elementFromPoint(x,y)?.closest('[data-all]')",[W/2,max(box['y']+30,5)]);ok(tag+' 흐린 곳 어디를 눌러도 펼침',at)
  g.locator('[data-all]').focus();g.keyboard.press('Enter');g.wait_for_timeout(1900);L=ids()
  ok(tag+' 펼침',len(L)==N==len(set(L)) and L[few:few+k]==first and g.locator('.veil,.peek,.dcrise,.dcnew').count()==0 and g.evaluate("document.querySelector('.list').style.overflowY")=='' and wide());ok(tag+' 보던 자리 그대로',abs(g.evaluate('scrollY')-y)<2);ok(tag+' 초점은 새 첫 디자인',g.evaluate("document.activeElement.closest('.dc')?.dataset.id")==first[0])
  g.locator('[data-fold]').scroll_into_view_if_needed();g.locator('[data-fold]').click();g.wait_for_timeout(700);r=g.locator('[data-all]').bounding_box();ok(tag+' 접으면 더 보기 자리로',len(ids())==few+k and 0<r['y']<H and abs(g.evaluate('document.documentElement.scrollHeight')-H0)<3,r)
  g.click('[data-cat=food]');n=int(g.inner_text('[data-cat=food]').split()[-1]);ok(tag+' 짧은 분류는 그대로 다 보임',len(ids())==n and g.locator('.veil,[data-fold]').count()==0)
  big=max(g.eval_on_selector_all('[data-cat]','x=>x.slice(1).map(e=>[+e.innerText.split(" ").pop(),e.dataset.cat])'));g.click(f'[data-cat={big[1]}]');ok(tag+' 긴 분류도 접힘',len(ids())==few+k and g.inner_text('[data-all]')==f'{big[0]-few}종 더 보기');g.click('[data-all]');g.wait_for_timeout(1200);ok(tag+' 긴 분류 펼침',len(ids())==big[0]);g.click('[data-cat=""]');ok(tag+' 분류를 바꾸면 다시 접힘',len(ids())==few+k)
  if tag=='태블릿':g.set_viewport_size({'width':1100,'height':820});g.wait_for_timeout(300);ok('화면을 돌리면 줄 수를 다시 맞춤',len(ids())==16 and len(ids('.peek .dc'))==4)
  c.close()
 # 관리자: 보이는 끝에서 뒤로 옮기면 따라가며 펼쳐지고, 번호로 멀리 보내면 알려 준다
 c=b.new_context(viewport={'width':1440,'height':900});g=c.new_page();g.on('pageerror',lambda e:er.append('PE '+str(e)[:200]));g.goto(B+'/qa/login?who=owner');g.goto(B+'/maker.html#/new');g.wait_for_selector('.mv');g.wait_for_timeout(700);o=srv()['order']
 g.fill(f'.dc[data-id={o[2]}] .mv input','50');g.press(f'.dc[data-id={o[2]}] .mv input','Enter');g.wait_for_timeout(500);ok('접힌 채 뒤로 보내기',srv()['order'][49]==o[2] and g.locator('.peek').count()==1 and '더 보기' in g.inner_text('body') and g.locator('text=뒤쪽으로 옮겼어요').count()==1);g.click('[data-undo=order]');g.wait_for_timeout(500);ok('뒤로 보낸 것 되돌리기',srv()['order']==o)
 g.click(f'.dc[data-id={o[11]}] [data-mv="1"]');g.wait_for_timeout(500);ok('끝에서 뒤로 옮기면 펼쳐짐',srv()['order'][12]==o[11] and g.locator('.peek').count()==0 and g.locator('.designs .dc').count()==N);c.close()
 print(set(er));b.close();print('실패',bad)
sys.exit(bool(bad))
