# 고객별 홈페이지(총관리자) 화면 검사: 목록, 찾기, 고객별 화면, 보기 전용 관리 화면에서 무엇을 눌러도 고객 홈페이지가 그대로인지.
# 실행: 시험 서버(qa/maker-server.mjs 4173)를 켜고  GP_PUBLIC=<빌드>/public python3 qa/people.py [그림 폴더]
import json,os,sys,uuid
from playwright.sync_api import sync_playwright
B='http://localhost:4173';shots=sys.argv[1] if len(sys.argv)>1 else '';bad=0
def ok(n,v,x=''):
    global bad;print('PASS' if v else 'FAIL',n,'' if v else str(x)[:400],flush=True);bad+=not v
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
    # 옷가게 하나를 더 만들어 주문 두 건을 모의 결제하고, 한 건은 일부 환불, 한 건은 취소 요청으로 둔다
    r=api(cu,action='site.create',way='sample',asis=True,template='fashion',industry='의류 쇼핑몰',info=info('옷가게'+tag));made.append(r['id']);o=api(cu,action='site.open',id=made[3]);sk=api(cu,action='site.publish',id=made[3],rev=o['rev'],consent=True,facts=True,prices=True)['order']['key']
    won=cu.evaluate('''async([key,site])=>{const f=async(u,b)=>{const r=await fetch(u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});const v=await r.json();if(!r.ok)throw Error(JSON.stringify(v));return v},{goods}=await import('/maker/pay-offers.mjs'),{draft}=await f('/api/projects',{action:'site.open',id:site}),{pkg}=await f('/api/projects',{action:'site.template',template:'fashion'}),x=goods(pkg,draft)[0],g=[[x.n,'검정, L',1,x.p]],out=[]
      for(let i=0;i<2;i++){const q=await f('/api/shop',{op:'quote',key,g}),r=await f('/api/shop',{op:'place',key,g,to:{zip:'06236',a:'비밀주소 1',d:'1호'},total:q.total,buyer:{n:'주문손님',p:'010-3333-4444'},agree:true,method:'card'});await fetch(r.pay.mock,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'choice=ok'});out.push(r);var total=q.total}
      await f('/api/shop',{op:'do',site,id:out[0].id,act:'ready'});await f('/api/shop',{op:'act',id:out[0].id,token:out[0].token,act:'cancel',reason:'하자가 있어요'});await f('/api/shop',{op:'do',site,id:out[1].id,act:'refund',amount:1000,reason:'덜 보냄'});return total}''',[sk,made[3]]);ok('주문 두 건 모의 결제',won>1000,won);W=lambda n:f'{n:,}'
    cu.goto(B+'/qa/book?site='+made[0]);cu.goto(B+'/order.html')
    mail=api(cu,action='site.catalog')['user']['email'];snap=lambda:json.dumps([[{k:v for k,v in api(cu,action='site.open',id=i).items() if k in('rev','draft','live','history','leads','same')} for i in made]],ensure_ascii=False,sort_keys=True);before=snap();shopsnap=lambda:json.dumps(cu.evaluate('async s=>(await fetch("/api/shop",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({op:"board",site:s})})).json()',made[3]),sort_keys=True);shopwas=shopsnap()
    g=person('customer');g.goto(B+'/maker-admin.html#/people');g.wait_for_selector('main h1');ok('일반 회원은 목록을 볼 수 없음','열 수 없습니다' in g.inner_text('main') and mail not in g.content(),g.inner_text('main'))
    g.goto(B+'/maker.html#/see/'+made[0]);g.wait_for_selector('main h1');ok('일반 회원은 남의 관리 화면을 볼 수 없음','열 수 없습니다' in g.inner_text('main'),g.inner_text('main'))
    for mode,k in (('PC',dict(viewport={'width':1440,'height':900})),('휴대폰',dict(viewport={'width':390,'height':844},is_mobile=True,has_touch=True))):
        g=person('owner',**k);err=[];sent=[];g.on('pageerror',lambda x:err.append(str(x)[:200]));g.on('request',lambda r:sent.append(json.loads(r.post_data)) if r.url.endswith('/api/projects') and r.method=='POST' and r.post_data else None)
        wide=lambda:g.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        g.goto(B+'/maker-admin.html#/people');g.wait_for_selector('.ppl-l li');g.wait_for_timeout(900);n=g.locator('.ppl-l li').count();ok(mode+' 고객 목록',n>=1 and mail in g.inner_text('.ppl-l'),n);ok(mode+' 가로로 넘치지 않음',wide())
        nav=g.evaluate("()=>[...document.querySelector('gp-admin-menu')?.shadowRoot.querySelectorAll('[aria-current]')||[]].map(x=>x.textContent)");PUB and ok(mode+' 메뉴에 고객별 홈페이지 표시','고객별 홈페이지' in ' '.join(nav),nav)
        if shots:g.screenshot(path=f'{shots}/list-{mode}.png')
        g.fill('.tools input','한강식당'+tag);ok(mode+' 업체 이름으로 찾기',g.locator('.ppl-l li a').count()==1);g.fill('.tools input','없는이름zz');ok(mode+' 없으면 알림','찾는 고객이 없습니다' in g.inner_text('.ppl-l'));g.fill('.tools input',mail);g.locator('[data-s=free]').click();ok(mode+' 상태로 고르기',g.locator('.ppl-l li a').count()==1)
        g.locator('.ppl-l li a').first.click();g.wait_for_selector('.ppl-a');g.wait_for_timeout(500);t=g.inner_text('main');ok(mode+' 고객별 화면에 모든 홈페이지',all(x+tag in t for x in('한강식당','바른전자','작성중')) and g.locator('.ppl-a').count()==4,t);ok(mode+' 첫 화면에는 손님 정보 없음','비밀' not in t and '9876' not in t);ok(mode+' 문의함 숫자',g.inner_text('.ppl-n em')=='1')
        for tab,want in (('leads',['비밀손님','010-1234-9876','비밀내용','한강식당'+tag]),('orders',['주문 2건','취소 요청','주문손님','환불 1,000원','옷가게'+tag,W(won)+'원','날짜 예약 1건','시험 커트','010-2222-3333']),('money',['고객이 손님에게 판 금액',W(won*2)+'원','1,000원','고객이 구조픽에 낸 돈'])):
            g.locator(f'.ppl-n a[href$="/{tab}"]').click();g.wait_for_selector(f'.ppl-n a[href$="/{tab}"][aria-current]');g.wait_for_function("()=>!/불러오는 중/.test(document.querySelector('.ppl-v').innerText)");g.wait_for_timeout(250);v=g.inner_text('.ppl-v');ok(f'{mode} {tab} 탭 내용',all(x in v for x in want),v)
            if tab=='orders':
                ok(mode+' 연락처는 열기 전에 안 보임','3333-4444' not in v and '비밀주소' not in v);n0=[x for x in range(2) if '취소 요청' in g.locator('.ppl-v .ppl-a').nth(x).inner_text()][0];a=g.locator('.ppl-v .ppl-a').nth(n0);a.locator('summary').click();g.wait_for_function("()=>document.querySelector('.ppl-v details[open]')?.innerText.includes('처리 기록')");v=a.inner_text();ok(mode+' 주문 자세히',all(x in v for x in ('010-3333-4444','하자가 있어요','신용카드')) and '비밀주소' not in v,v)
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
        # 사장님 관리페이지: 고객이 로그인해서 보는 화면과 글자가 같고, 무엇을 눌러도 바뀌지 않는다
        CL=lambda t:[x for x in t.replace('24시간 남음','').replace('23시간 59분 남음','').split('\n') if x.strip() and '남음' not in x]
        cu.set_viewport_size(k['viewport']);cu.goto(B+'/maker.html');cu.wait_for_selector('.sites li');cu.wait_for_selector('[data-shop]:not([hidden])');cu.wait_for_timeout(300);his=CL(cu.inner_text('main'));cu.goto(B+'/maker.html#/shop/'+made[3]);cu.wait_for_selector('.sh-l li');cu.wait_for_timeout(300);hisshop=CL(cu.inner_text('main'))
        g.locator('.ppl-go a').click();g.wait_for_selector('.sites li');g.wait_for_timeout(500);ok(mode+' 사장님 첫 화면이 똑같음',CL(g.inner_text('main'))==his,[CL(g.inner_text('main')),his]);ok(mode+' 누구 화면인지 표시',mail in g.inner_text('.trying'));ok(mode+' 첫 화면 가로로 넘치지 않음',wide());shots and g.screenshot(path=f'{shots}/boss-{mode}.png')
        sent.clear();g.locator('[data-no]').click();g.wait_for_timeout(200);ok(mode+' 새로 만들기는 막힘','보기 전용' in g.inner_text('.toast') and '#/boss/' in g.url,g.url)
        if g.locator('[data-del]').count():g.locator('[data-del]').first.click();g.wait_for_timeout(200);ok(mode+' 삭제도 막힘',not g.locator('dialog[open]').count())
        g.locator('[data-shop]:not([hidden])').first.click();g.wait_for_selector('.sh-l li');g.wait_for_timeout(400);ok(mode+' 주문 관리가 똑같음',CL(g.inner_text('main'))==hisshop,[CL(g.inner_text('main')),hisshop]);ok(mode+' 주문 관리 가로로 넘치지 않음',wide());shots and g.screenshot(path=f'{shots}/boss-shop-{mode}.png')
        g.locator('.sh-l [data-o]',has_text='취소 요청').click();g.wait_for_selector('dialog .sh-d .acts');t=g.inner_text('dialog');ok(mode+' 주문 한 건','하자가 있어요' in t and '비밀주소' in t,t);g.locator('dialog [data-refund]').click();g.wait_for_timeout(200);d=g.locator('dialog').last;d.locator('.go').click();g.wait_for_timeout(500);ok(mode+' 환불은 막힘','보기 전용' in g.inner_text('.toast'),g.inner_text('.toast'))
        g.keyboard.press('Escape');g.wait_for_timeout(150);g.keyboard.press('Escape');g.wait_for_timeout(200)
        g.locator('[data-v=money]').click();g.wait_for_timeout(200);ok(mode+' 정산 화면','정산 기준' in g.inner_text('main'));shots and g.screenshot(path=f'{shots}/boss-money-{mode}.png');g.locator('[data-v=stock]').click();g.wait_for_timeout(200);f=g.locator('.sh-l form').first;f.locator('input').fill('3');f.locator('button').click();g.wait_for_timeout(400);ok(mode+' 재고 바꾸기는 막힘','보기 전용' in g.inner_text('.toast'))
        acts={x.get('action') for x in sent};ok(mode+' 서버에는 읽기만 부탁함',acts<={'own.home','own.board','own.sale','site.catalog'},acts);g.locator('.bar a.ic').click();g.wait_for_selector('.sites li');ok(mode+' 뒤로 누르면 사장님 첫 화면','#/boss/' in g.url);g.locator('.bar a.ic').click();g.wait_for_selector('.ppl-n');ok(mode+' 한 번 더 누르면 고객 화면','#/person/' in g.url)
        ok(mode+' 화면 오류 없음',not err,err)
        # 견본 관리와 내 홈페이지 화면은 그대로
        g.goto(B+'/maker-admin.html');g.wait_for_selector('.adm-r');ok(mode+' 견본 관리 그대로',g.locator('.adm-r').count()>50);g.goto(B+'/maker.html');g.wait_for_selector('main h1');ok(mode+' 내 홈페이지에 바로가기',g.locator('a[href="/maker-admin.html#/people"]').count()==1)
    ok('고객 홈페이지가 하나도 바뀌지 않음',snap()==before);ok('주문과 재고가 하나도 바뀌지 않음',shopsnap()==shopwas);ok('고객은 계속 수정할 수 있음',api(cu,action='site.save',id=made[0],**{k:v for k,v in {'rev':api(cu,action='site.open',id=made[0])['rev'],'doc':api(cu,action='site.open',id=made[0])['draft']}.items()})['s']==200)
    b.close()
print('실패',bad);sys.exit(bool(bad))
