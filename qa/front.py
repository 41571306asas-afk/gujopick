"""메인 첫 화면(업종마다 디자인 세 가지)과 대표 견본 교체를 눌러 본다.
먼저 node --no-warnings qa/front-page.mjs /tmp/front, 그다음 GP_PUBLIC=/tmp/front node --no-warnings qa/maker-server.mjs 4173 을 새로 띄운다."""
import os,sys
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
B='http://localhost:4173';bad=[];exe=os.environ.get('CHROME')
def ok(n,v,m=''):
 print(('PASS ' if v else 'FAIL ')+n,m if not v else '');v or bad.append(n)
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':exe} if exe else {}));er=[]
 def new(**k):
  c=b.new_context(**{'viewport':{'width':1440,'height':900},'locale':'ko-KR',**k});g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)[:300]));return c,g
 ids=lambda g:[unquote(h).split('/')[4] for h in g.eval_on_selector_all('.m1-k a','x=>x.map(a=>a.getAttribute("href")||"")') if h]
 trade=lambda g:[unquote(h).split('/')[5] for h in g.eval_on_selector_all('.m1-k a','x=>x.map(a=>a.getAttribute("href")||"")') if h]
 srv=lambda g,q='front':{x['word']:[c['id'] for c in x['cards']] for x in g.evaluate("q=>fetch('/api/projects?hot='+q,{cache:'no-store'}).then(r=>r.json())",q)['front']}
 for tag,W,H,m in [('PC',1440,900,0),('태블릿',820,1100,0),('휴대폰',390,844,1),('작은 휴대폰',360,640,1)]:
  c,g=new(viewport={'width':W,'height':H},is_mobile=bool(m),has_touch=bool(m));g.goto(B+'/');g.wait_for_selector('.m1-k:nth-child(3) .pane.on');g.wait_for_timeout(1300)
  L=srv(g);ok(tag+' 세 가지가 보임',ids(g)==L['밥집'] and trade(g)==['밥집']*3,ids(g));ok(tag+' 넘치지 않음',g.evaluate('document.documentElement.scrollWidth')<=W)
  ok(tag+' 제목',g.inner_text('.m1-2').replace('\n',' ').replace('  ',' ')=='그럼 이 중에 골라 보세요',repr(g.inner_text('.m1-2')));ok(tag+' 개수',g.inner_text('.m1-at')==('1' if m else '3') and '93종 보기' in g.inner_text('.m1-go'))
  ok(tag+' 관리자 단추 없음',g.locator('.m1-sw,.m1-own').count()==0)
  g.click('.m1-t button:nth-child(4)');g.wait_for_timeout(2600);ok(tag+' 업종 바꾸기',ids(g)==L['헬스장'] and g.input_value('.m1 input')=='헬스장' and g.inner_text('.m1-go').startswith('헬스장') and g.inner_text('.m1-h b')=='헬스장에 어울리는 디자인',ids(g))
  ok(tag+' 지난 그림을 치움',g.locator('.m1-d .pane').count()==3,g.locator('.m1-d .pane').count())
  if m:
   g.evaluate("document.querySelector('.m1-s').scrollTo({left:9999,behavior:'instant'})");g.wait_for_timeout(400);ok(tag+' 넘기면 세 번째',g.inner_text('.m1-at')=='3')
   ok(tag+' 누르는 자리 44px',g.evaluate("[...document.querySelectorAll('.m1 button,.m1-k a')].every(e=>e.getBoundingClientRect().height>=44)"))
  g.wait_for_timeout(5200);ok(tag+' 손댄 뒤에는 저절로 안 바뀜',g.input_value('.m1 input')=='헬스장');c.close()
 # 저절로 한 바퀴
 c,g=new();g.goto(B+'/');g.wait_for_timeout(6800);ok('저절로 다음 업종',ids(g)==srv(g)['카페'] and trade(g)[0]=='카페',ids(g));c.close()
 c,g=new(reduced_motion='reduce');g.goto(B+'/');g.wait_for_timeout(6500);ok('움직임 줄이기면 그대로',ids(g)==srv(g)['밥집']);c.close()
 # 목록에 없는 업종을 적으면 그 업종으로 세 가지를 만든다
 c,g=new();g.goto(B+'/');g.wait_for_selector('.pane.on');g.fill('.m1 input','횟집');g.press('.m1 input','Enter');g.wait_for_function("document.querySelector('.m1-h b').textContent.includes('횟집으로')",timeout=30000);g.wait_for_function("document.querySelector('.m1-say').textContent===''&&!document.querySelector('.busy')",timeout=40000);g.wait_for_timeout(1500)
 a=ids(g);ok('횟집으로 세 가지',len(set(a))==3 and trade(g)==['횟집']*3 and g.locator('.m1-d iframe').count()==3,a);print('   횟집:',a)
 pics=g.evaluate("async()=>{const m=await import('/maker/app/home-live.mjs'),out={};for(const w of ['횟집','인테리어','치과','애견미용','학원','빵집','변호사','미용실']){const L=await m.designs(w,3);out[w]=[new Set(L.map(d=>d.id)).size,new Set(L.map(d=>d.pic)).size]}return out}");ok('업종마다 디자인도 첫 사진도 세 가지',all(v==[3,3] for v in pics.values()),pics)
 ok('다른 업종 이름이 섞이지 않음',not any('펜션' in x or '빵' in x for x in g.eval_on_selector_all('.m1-k p b','x=>x.map(e=>e.innerText)')),g.eval_on_selector_all('.m1-k p b','x=>x.map(e=>e.innerText)'))
 ok('횟집 단추',g.inner_text('.m1-go')=='횟집 디자인 93종 보기',g.inner_text('.m1-go'))
 g.click('.m1-go');g.wait_for_url('**/maker.html**');g.wait_for_selector('.tpl');ok('단추는 디자인 고르기로','횟집' in g.inner_text('h1') and '2단계' in g.inner_text('.pill'),g.inner_text('h1'))
 g.goto(B+'/');g.wait_for_selector('.m1-k:nth-child(3) .pane.on');g.wait_for_timeout(400);k=ids(g)[1];g.click('.m1-k:nth-child(2) a');g.wait_for_url('**/maker.html**');g.wait_for_selector('h1');g.wait_for_timeout(1500);ok('견본을 누르면 가게 이름 단계로','3단계' in g.inner_text('.pill'),g.inner_text('body')[:80])
 g.click('text=다른 디자인 고르기');g.wait_for_selector('.tpl');ok('다시 고르기로 돌아감','2단계' in g.inner_text('.pill') and g.locator('.tpl').first.get_attribute('data-t')==k)
 g.goto(B+'/');g.wait_for_selector('.pane.on');g.fill('.m1 input','ㅁㄴㅇㄹ');g.press('.m1 input','Enter');g.wait_for_timeout(2500);ok('알 수 없는 업종은 되묻기','조금만 더' in g.inner_text('.m1-say') and g.locator('.busy').count()==0,g.inner_text('.m1-say'))
 g.fill('.m1 input','');g.press('.m1 input','Enter');g.wait_for_timeout(200);ok('빈칸 안내','적어 주세요' in g.inner_text('.m1-say'))
 # 만드는 동안 다른 업종으로 바꿔도 먼저 만든 것이 덮어쓰지 않는다
 g.fill('.m1 input','꽃집');g.press('.m1 input','Enter');g.wait_for_timeout(60);g.click('.m1-t button:nth-child(2)');g.wait_for_timeout(6000);ok('늦게 온 시안이 덮어쓰지 않음',ids(g)==srv(g)['카페'] and g.locator('.m1-d iframe').count()==0 and g.locator('.m1-d .pane').count()==3 and g.locator('.busy').count()==0,ids(g));c.close()
 # 대표: 노출 교체
 c,g=new();g.goto(B+'/qa/login?who=owner');g.goto(B+'/');g.wait_for_selector('.m1-own');g.wait_for_timeout(900);ok('대표에게만 단추 셋',g.locator('.m1-sw:visible').count()==3 and '밥집' in g.inner_text('.m1-own'));old=srv(g,'front-edit')
 g.click('.m1-k:nth-child(2) .m1-sw');g.wait_for_selector('.m1-pk');ok('고르는 창에 모든 견본',g.locator('.m1-pk [data-id]').count()==93 and g.locator('.m1-pk .l em').count()==3);g.wait_for_timeout(600);g.screenshot(path='/tmp/front-pick.png')
 g.click('.m1-pk [data-g=food]');n=g.locator('.m1-pk [data-id]:visible').count();ok('종류로 좁히기',0<n<93,n);g.click('.m1-pk [data-id=cinematic]');g.wait_for_function("document.querySelector('.m1-own').innerText.includes('바꿨어요')");g.wait_for_timeout(1500)
 want=[old['밥집'][0],'cinematic',old['밥집'][2]];ok('저장되고 바로 보임',srv(g,'front-edit')['밥집']==want==ids(g),(srv(g,'front-edit')['밥집'],ids(g)));ok('다른 업종은 그대로',srv(g,'front-edit')['카페']==old['카페']);g.screenshot(path='/tmp/front-own.png')
 g.click('.m1-k:nth-child(1) .m1-sw');g.click('.m1-pk [data-id=cinematic]');g.wait_for_timeout(900);ok('이미 있는 견본은 자리 바꿈',srv(g,'front-edit')['밥집']==['cinematic',want[0],want[2]],srv(g,'front-edit')['밥집'])
 g.click('.m1-own button');g.wait_for_timeout(900);ok('되돌리기',srv(g,'front-edit')['밥집']==want and '되돌렸어요' in g.inner_text('.m1-own'))
 g.click('.m1-t button:nth-child(5)');g.wait_for_timeout(1800);ok('업종을 옮기면 안내도 바뀜','네일샵’을' in g.inner_text('.m1-own'),g.inner_text('.m1-own'));g.click('.m1-k:nth-child(3) .m1-sw');g.keyboard.press('Escape');g.wait_for_timeout(200);ok('Esc로 닫기',g.locator('.m1-pk').count()==0 and srv(g,'front-edit')['네일샵']==old['네일샵'])
 g.click('.m1-k:nth-child(3) .m1-sw');g.click('.m1-pk [data-id=bike]');g.wait_for_timeout(900);ok('다른 업종 견본도 가능',srv(g,'front-edit')['네일샵'][2]=='bike' and srv(g,'front-edit')['밥집']==want)
 g.route('**/api/projects',lambda r:r.fulfill(status=503,content_type='application/json',body='{"error":"처리 결과를 확인하지 못했습니다."}') if r.request.method=='POST' else r.continue_());k=ids(g);g.click('.m1-k:nth-child(1) .m1-sw');g.click('.m1-pk [data-id=gym]');g.wait_for_timeout(2000);ok('실패하면 원래대로',ids(g)==k and '확인하지 못했' in g.inner_text('.m1-own'),(ids(g),k));g.unroute('**/api/projects')
 g.fill('.m1 input','꽃집');g.press('.m1 input','Enter');g.wait_for_timeout(700);ok('직접 적은 업종은 단추 숨김',g.locator('.m1-sw:visible').count()==0 and '자동으로' in g.inner_text('.m1-own'))
 g.evaluate("window.gpRole='guest';dispatchEvent(new Event('gp-role'))");g.wait_for_timeout(200);ok('로그아웃하면 도구를 치움',g.locator('.m1-sw,.m1-own').count()==0);c.close()
 c,g=new(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);g.goto(B+'/qa/login?who=owner');g.goto(B+'/');g.wait_for_selector('.m1-own');g.wait_for_timeout(900);g.tap('.m1-k:nth-child(1) .m1-sw');g.wait_for_selector('.m1-pk');g.wait_for_timeout(500);g.screenshot(path='/tmp/front-pick-m.png');g.tap('.m1-pk [data-id=bakery]');g.wait_for_timeout(1500);ok('휴대폰에서도 교체',srv(g,'front-edit')['밥집'][0]=='bakery' and g.evaluate('document.documentElement.scrollWidth')<=390);g.screenshot(path='/tmp/front-own-m.png');last=srv(g,'front-edit');c.close()
 # 손님과 일반 회원
 c,g=new();g.goto(B+'/');g.wait_for_selector('.m1-k:nth-child(3) .pane.on');g.wait_for_timeout(700);ok('손님 화면에 반영',ids(g)==last['밥집'] and g.locator('.m1-sw,.m1-own').count()==0,ids(g))
 post="b=>fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.status)";x={'action':'hot.front','word':'밥집','ids':['gym','hair','nail']};edit="fetch('/api/projects?hot=front-edit').then(r=>r.status)"
 ok('손님은 못 바꿈',[g.evaluate(post,x),g.evaluate(edit)]==[401,403]);g.goto(B+'/qa/login?who=customer');g.goto(B+'/');g.wait_for_timeout(1500);ok('일반 회원도 못 바꿈',[g.evaluate(post,x),g.evaluate(edit)]==[403,403] and g.locator('.m1-sw,.m1-own').count()==0 and srv(g)==last);c.close()
 # 서버가 답하지 않아도 기본 견본은 나온다
 c,g=new();g.route('**/api/projects?hot=front',lambda r:r.abort());g.goto(B+'/');g.wait_for_selector('.m1-k:nth-child(3) .pane.on');ok('서버가 멈춰도 기본 견본',len(ids(g))==3);c.close()
 print('오류',set(er));b.close();print('실패',bad)
sys.exit(bool(bad or er))
