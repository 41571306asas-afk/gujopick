# 고객별 홈페이지(총관리자) 화면 검사: 목록, 찾기, 고객별 화면, 보기 전용 관리 화면에서 무엇을 눌러도 고객 홈페이지가 그대로인지.
# 실행: 시험 서버(qa/maker-server.mjs 4173)를 켜고  GP_PUBLIC=<빌드>/public python3 qa/people.py [그림 폴더]
import json,os,sys,uuid
from playwright.sync_api import sync_playwright
B='http://localhost:4173';shots=sys.argv[1] if len(sys.argv)>1 else '';bad=0
def ok(n,v,x=''):
    global bad;print('PASS' if v else 'FAIL',n,'' if v else str(x)[:400],flush=True);bad+=not v
SHOP=os.environ.get('GP_QA_SHOP');BOOKED=True
PUB=os.environ.get('GP_PUBLIC') # 빌드한 화면으로 보면 관리자 메뉴까지 확인한다
CALL='''async b=>{const r=await fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});return {s:r.status,...await r.json()}}'''
with sync_playwright() as p:
    b=p.chromium.launch()
    def person(who,**k):
        c=b.new_context(**k);c.route('**://images.unsplash.com/**',lambda r:r.fulfill(path='samples/snap/img/hanbok1.webp',content_type='image/webp'));c.route('**/api/account',lambda r:r.fulfill(json={'isOwner':who=='owner'}) if 'getViewerAccess' in (r.request.post_data or '') else r.continue_());PUB and c.route('**/maker-admin.html',lambda r:r.fulfill(path=PUB+'/maker-admin.html',content_type='text/html; charset=utf-8'));g=c.new_page();g.goto(B+'/qa/login?who='+who);g.goto(B+'/order.html');return g
    api=lambda g,**x:g.evaluate(CALL,x)
    info=lambda s:{'shop':s,'owner':'시험대표','registration':str(uuid.uuid4().int)[:10],'phone':'0200000000','address':'서울 중구 세종대로 110','hours':'평일 10시'}
    tag=uuid.uuid4().hex[:5];cu=person('customer');cats=api(cu,action='site.catalog')['templates'];tpl=next(t['id'] for t in cats if t.get('engine')==2 and t.get('kind')!='orig')
    made=[]
    for shop,ind,t in ((f'한강식당{tag}','식당','restaurant'),(f'바른전자{tag}','중고노트북 매입',tpl),(f'작성중{tag}','카페','cafe')):
        r=api(cu,action='site.create',template=t,industry=ind,info=info(shop));ok(shop+' 만들기',r['s']==200,r);made.append(r.get('id'))
    for i in made[:2]:
        o=api(cu,action='site.open',id=i);r=api(cu,action='site.publish',id=i,rev=o['rev'],consent=True,facts=True);ok('게시',r['s']==200,r)
    key=api(cu,action='site.open',id=made[0])['site']['order']['key'];r=cu.evaluate('''async k=>{const f=document.createElement('iframe');f.sandbox='allow-scripts';f.srcdoc=`<script>fetch('${location.origin}/api/projects?lead=${k}',{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({name:'비밀손님',phone:'010-1234-9876',item:'x',message:'비밀내용',consent:'on'})}).then(r=>parent.postMessage(r.status,'*'))<\\/script>`;return new Promise(ok=>{addEventListener('message',e=>ok(e.data));document.body.append(f)})}''',key);ok('손님 문의 넣기',r==200,r)
    cu.goto(B+'/qa/book?site='+made[0]);cu.goto(B+'/order.html')
    mail=api(cu,action='site.catalog')['user']['email'];snap=lambda:json.dumps([[{k:v for k,v in api(cu,action='site.open',id=i).items() if k in('rev','draft','live','history','leads','same')} for i in made]],ensure_ascii=False,sort_keys=True);before=snap()
    g=person('customer');g.goto(B+'/maker-admin.html#/people');g.wait_for_selector('main h1');ok('일반 회원은 목록을 볼 수 없음','열 수 없습니다' in g.inner_text('main') and mail not in g.content(),g.inner_text('main'))
    g.goto(B+'/maker.html#/see/'+made[0]);g.wait_for_selector('main h1');ok('일반 회원은 남의 관리 화면을 볼 수 없음','열 수 없습니다' in g.inner_text('main'),g.inner_text('main'))
    for mode,k in (('PC',dict(viewport={'width':1440,'height':900})),('휴대폰',dict(viewport={'width':390,'height':844},is_mobile=True,has_touch=True))):
        g=person('owner',**k);err=[];sent=[];g.on('pageerror',lambda x:err.append(str(x)[:200]));g.on('request',lambda r:sent.append(json.loads(r.post_data)) if r.url.endswith('/api/projects') and r.method=='POST' and r.post_data else None)
        wide=lambda:g.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        g.goto(B+'/maker-admin.html#/people');g.wait_for_selector('.ppl-l li');g.wait_for_timeout(900);n=g.locator('.ppl-l li').count();ok(mode+' 고객 목록',n>=1 and mail in g.inner_text('.ppl-l'),n);ok(mode+' 가로로 넘치지 않음',wide())
        nav=g.evaluate("()=>[...document.querySelector('gp-admin-menu')?.shadowRoot.querySelectorAll('[aria-current]')||[]].map(x=>x.textContent)");PUB and ok(mode+' 메뉴에 고객별 홈페이지 표시','고객별 홈페이지' in ' '.join(nav),nav)
        if shots:g.screenshot(path=f'{shots}/list-{mode}.png')
        g.fill('.tools input','한강식당'+tag);ok(mode+' 업체 이름으로 찾기',g.locator('.ppl-l li a').count()==1);g.fill('.tools input','없는이름zz');ok(mode+' 없으면 알림','찾는 고객이 없습니다' in g.inner_text('.ppl-l'));g.fill('.tools input',mail);g.locator('[data-s=free]').click();ok(mode+' 상태로 고르기',g.locator('.ppl-l li a').count()==1)
        g.locator('.ppl-l li a').first.click();g.wait_for_selector('.ppl-a');g.wait_for_timeout(500);t=g.inner_text('main');ok(mode+' 고객별 화면에 세 곳',all(x+tag in t for x in('한강식당','바른전자','작성중')) and g.locator('.ppl-a').count()==3,t);ok(mode+' 첫 화면에는 손님 정보 없음','비밀' not in t and '9876' not in t);ok(mode+' 문의함 숫자',g.inner_text('.ppl-n em')=='1')
        for tab,want in (('leads',['비밀손님','010-1234-9876','비밀내용','한강식당'+tag]),('orders',['예약 1건','시험 커트','010-2222-3333'] if BOOKED else ['예약 0건']),('money',['고객이 손님에게 판 금액','고객이 구조픽에 낸 돈'])):
            g.locator(f'.ppl-n a[href$="/{tab}"]').click();g.wait_for_selector(f'.ppl-n a[href$="/{tab}"][aria-current]');g.wait_for_function("()=>!/불러오는 중/.test(document.querySelector('.ppl-v').innerText)");g.wait_for_timeout(250);v=g.inner_text('.ppl-v');ok(f'{mode} {tab} 탭 내용',all(x in v for x in want),v)
            if SHOP and tab!='leads':ok(f'{mode} {tab} 탭에 주문 장부',all(x in v for x in (['시험 상품 2개','일부 환불','시험 환불','결제 전'] if tab=='orders' else ['200,000원','50,000원','5,250원','144,750원'])),v)
            if not SHOP and tab!='leads':ok(f'{mode} {tab} 탭은 0원 대신 연결 안 됨 안내','불러오지 못했습니다' in v,v)
            ok(f'{mode} {tab} 탭 가로로 넘치지 않음',wide());shots and g.screenshot(path=f'{shots}/real-{mode}-{tab}.png',full_page=True)
        g.locator('.ppl-n a[href$="/sites"]').click();g.wait_for_selector('.ppl-v .ppl-a');ok(mode+' 연 기록이 보임','문의함' in g.text_content('.ppl-g ul'),g.locator('.ppl-g').count());ok(mode+' 고객별 화면 가로로 넘치지 않음',wide())
        if shots:g.screenshot(path=f'{shots}/person-{mode}.png',full_page=True)
        for i,shop in zip(made,('한강식당','바른전자','작성중')):
            g.goto(B+'/maker.html#/see/'+i);g.wait_for_selector('.ed .frame',timeout=30000);g.wait_for_timeout(2600);sent.clear();N=f'{mode} {shop} '
            ok(N+'고객 이름과 보기 전용 안내',mail in g.inner_text('.trying') and '보기 전용' in (g.inner_text('.bar .st') or g.text_content('.bar .st')),g.inner_text('.trying'));ok(N+'게시 단추 없음',not g.locator('.bar .go[data-a=publish]').is_visible());ok(N+'화면에 업체 이름',shop+tag in (g.frames[-1].content()));ok(N+'가로로 넘치지 않음',wide())
            if shots:g.screenshot(path=f'{shots}/see-{mode}-{shop}.png')
            tabs=g.locator('[data-tab]').evaluate_all('e=>e.map(x=>x.dataset.tab)');ok(N+'고객과 같은 메뉴',{'ops','leads','history'}<=set(tabs),tabs)
            for x in tabs:g.locator(f'[data-tab={x}]').click();g.wait_for_timeout(350);(shots and i==made[0]) and x in('ops','leads','history','info') and g.wait_for_timeout(500) is None and g.screenshot(path=f'{shots}/tab-{mode}-{x}.png')
            g.locator('[data-tab=leads]').click();g.wait_for_timeout(500);t=g.inner_text('.panel');ok(N+'문의함 내용이 보임',('비밀손님' in t and '010-1234-9876' in t and '비밀내용' in t) if shop=='한강식당' else '받은 문의가 없습니다' in t,t);ok(N+'문의 상태는 바꿀 수 없음',not g.locator('[data-ls]').count())
            g.locator('[data-tab=ops]').click();g.wait_for_timeout(700);t=g.inner_text('.panel');ok(N+'운영에 방문 횟수','방문' in t and '오늘' in t and '아직 알림을 켜지' in t,t)
            # 이것저것 고쳐 본다
            g.locator('[data-tab=info]').click();g.wait_for_timeout(300);f=g.locator('.panel [name=shop]').first;f.fill('바꾼이름');f.blur();g.wait_for_timeout(300)
            g.locator('[data-tab=design]').click();g.wait_for_timeout(300);(g.locator('[data-face=serif]') if g.locator('[data-face=serif]').count() else g.locator('.panel [data-c],.panel .sw button,.panel button[style*=background]')).first.click();g.wait_for_timeout(2500);ok(N+'고쳐 보면 화면에만 반영','보기 전용' in g.text_content('.bar .st') and g.locator('[data-a=undo]').first.is_enabled(),g.text_content('.bar .st'))
            g.locator('[data-tab=history]').click();g.wait_for_timeout(300)
            if g.locator('[data-ver=live]').count():
                g.locator('[data-ver=live]').click();g.wait_for_selector('dialog .cmp',timeout=9000);g.wait_for_timeout(600);ok(N+'비교 화면 열림',True)
                if g.locator('dialog [data-back]').count():g.locator('dialog [data-back]').click();g.wait_for_timeout(500);ok(N+'되돌리기는 막힘','보기 전용' in g.inner_text('.toast'),g.inner_text('.toast'))
                else:g.locator('dialog [data-close]').click()
            if mode=='PC':
                g.locator('[data-a=preview]').first.click();g.wait_for_selector('dialog .pv');ok(N+'미리보기에 게시 단추 없음',not g.locator('dialog [data-p]').count());g.locator('dialog [data-close]').click()
            if g.locator('.bar .left').is_visible():g.locator('.bar .left').click();g.wait_for_timeout(400);ok(N+'남은 시간 단추도 막힘','보기 전용' in g.inner_text('.toast'))
            acts={(x.get('action'),x.get('do')) for x in sent};ok(N+'서버에는 읽기만 부탁함',acts<={('own.leads',None),('own.see','version'),('own.see','stats'),('own.see','qr'),('site.template',None),('site.catalog',None)},acts);ok(N+'이 기기에 고객 내용을 남기지 않음',not g.evaluate("Object.keys(localStorage).filter(k=>/see-/.test(k)).length"))
            g.locator('.bar a.ic').click();g.wait_for_selector('.ppl-a');ok(N+'뒤로 누르면 고객별 화면','#/person/' in g.url,g.url)
        ok(mode+' 화면 오류 없음',not err,err)
        # 견본 관리와 내 홈페이지 화면은 그대로
        g.goto(B+'/maker-admin.html');g.wait_for_selector('.adm-r');ok(mode+' 견본 관리 그대로',g.locator('.adm-r').count()>50);g.goto(B+'/maker.html');g.wait_for_selector('main h1');ok(mode+' 내 홈페이지에 바로가기',g.locator('a[href="/maker-admin.html#/people"]').count()==1)
    ok('고객 홈페이지가 하나도 바뀌지 않음',snap()==before);ok('고객은 계속 수정할 수 있음',api(cu,action='site.save',id=made[0],**{k:v for k,v in {'rev':api(cu,action='site.open',id=made[0])['rev'],'doc':api(cu,action='site.open',id=made[0])['draft']}.items()})['s']==200)
    b.close()
print('실패',bad);sys.exit(bool(bad))
