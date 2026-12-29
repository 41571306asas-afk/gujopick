# 운영 기능 검사: 구역 순서, 글꼴, 알림창, 방문 횟수, 새 문의 알림 단추, QR코드.
# 실행: 시험 서버(qa/maker-server.mjs 4173)를 켜고  python3 qa/extra.py [견본,견본] [그림 폴더]
import json,re,sys,base64
from playwright.sync_api import sync_playwright
B='http://localhost:4173';ids=[x for x in (sys.argv[1] if len(sys.argv)>1 else 'stay,cafe,pension-01,towns').split(',') if x];shots=sys.argv[2] if len(sys.argv)>2 else '';bad=0
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36'
def ok(n,v,x=''):
    global bad;print('PASS' if v else 'FAIL',n,'' if v else str(x)[:400],flush=True);bad+=not v
DOC='id=>JSON.parse(localStorage.getItem("gp-try-"+id)||"null")?.doc'
CALL='''async([a,x])=>{const r=await fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:a,...x})});return {s:r.status,...await r.json()}}'''
TOPS='''([Z,Q])=>{const y=e=>{const r=e.getBoundingClientRect();return [Math.round(r.top+scrollY),Math.round(r.height),Math.round(r.left),Math.round(r.width)]};return Z.map((z,i)=>{const e=document.querySelector(z||`[data-gps="${i}"]`);const held=e=>{for(let p=e;p&&p!==document.body;p=p.parentElement)if(/fixed|sticky/.test(getComputedStyle(p).position))return true};return e&&!held(e)?y(e):null}).concat(Q?[...document.querySelector(Q).children].map(e=>/fixed|sticky|absolute/.test(getComputedStyle(e).position)||e.id==='gp-law'?null:y(e)):[])}'''
def ready(g):g.wait_for_selector('.ed .frame',timeout=30000);g.wait_for_timeout(2600)
with sync_playwright() as p:
    b=p.chromium.launch()
    for mode,w,h,m in (('PC',1440,900,False),('휴대폰',390,844,True)):
        for i in ids:
            c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m);g=c.new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)[:200]))
            c.route('**://images.unsplash.com/**',lambda r:r.fulfill(path='samples/snap/img/hanbok1.webp',content_type='image/webp'))
            g.goto(f'{B}/maker.html#/try/{i}');ready(g);fr=lambda:[x for x in g.frames if x!=g.main_frame][-1];orig=g.locator('[data-xmode=browse]').count()
            if orig:
                g.locator('[data-tab=text]').click() if m else None;g.wait_for_timeout(300);G=g.locator('.zs>li>button.grip')
                if G.count()>1:
                    Z=g.evaluate("async id=>{const {pkg}=await fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'site.template',template:id})}).then(r=>r.json());return pkg.s.map(s=>s.path||'')}",i);names=lambda:g.evaluate("[...document.querySelectorAll('.zs>li')].map(l=>(l.querySelector('summary span,.nm')?.textContent||'')+(l.querySelector('button.grip')?'*':''))")
                    a=names();free=[x for x in a if x.endswith('*')];G.first.focus();g.keyboard.press('ArrowDown');g.wait_for_timeout(500);n=names()
                    ok(f'{mode} {i} 구역 순서 목록에서 바뀜',[x for x in n if x.endswith('*')][:2]==free[:2][::-1],[a[:6],n[:6]])
                    # 순서를 바꾼 화면과, 순서 스타일만 잠깐 끈 화면을 견준다
                    CSS='()=>document.getElementById("gp-ord")?.textContent||""';Q=(re.findall(r'^(.*?)\{display:flex',fr().evaluate(CSS)) or [''])[0];SEE=lambda:(fr().evaluate(TOPS,[Z,Q]),fr().evaluate('document.documentElement.scrollHeight'))
                    T1,H1=SEE();fr().evaluate('()=>{const e=document.getElementById("gp-ord");if(e)e.media="not all"}');T0,H0=SEE();fr().evaluate('()=>{const e=document.getElementById("gp-ord");if(e)e.media=""}')
                    moved=sum(1 for x,y in zip(T0,T1) if x and y and abs(x[0]-y[0])>5);side=[(x,y) for x,y in zip(T0,T1) if x and y and (abs(x[2]-y[2])>2 or abs(x[3]-y[3])>2)]
                    ok(f'{mode} {i} 화면에서도 자리가 바뀌고 폭은 그대로',bool(Q) and moved>=2 and not side and abs(H1-H0)<140,[Q,moved,side[:2],H0,H1])
                    ok(f'{mode} {i} 가로로 넘치지 않음',fr().evaluate('document.documentElement.scrollWidth<=innerWidth+2'))
                    G=g.locator('.zs>li>button.grip')
                    if len(free)>2:G.last.focus();g.keyboard.press('ArrowUp');g.wait_for_timeout(400)
                    g.wait_for_timeout(1400);d=g.evaluate(DOC,i);ok(f'{mode} {i} 바꾼 순서가 저장됨',bool(d and d.get('ord',{}).get('o')),d and d.get('ord'))
                    if shots:g.screenshot(path=f'{shots}/ord-{mode}-{i}.png')
                    # 게시 화면
                    html=g.evaluate("async id=>{const {pageOf}=await import('/maker/app/kit.mjs'),{pkg}=await fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'site.template',template:id})}).then(r=>r.json());return pageOf(JSON.parse(localStorage.getItem('gp-try-'+id)).doc,{tpl:pkg})}",i);v=c.new_page();W=fr().evaluate('innerWidth');v.set_viewport_size({'width':W,'height':fr().evaluate('innerHeight')});v.route('**/qa-x.html',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'));v.goto(B+'/qa-x.html');v.wait_for_timeout(1800)
                    rank=lambda T:[k for k,x in sorted(((k,x) for k,x in enumerate(T) if x and x[1]>60),key=lambda q:q[1][0])];A=rank(fr().evaluate(TOPS,[Z,'']));V=rank(v.evaluate(TOPS,[Z,'']));A=[x for x in A if x in V];V=[x for x in V if x in A];ok(f'{mode} {i} 게시 화면도 같은 순서',A==V,[A,V]);v.close()
                else:ok(f'{mode} {i} 순서가 고정된 견본이라고 알림',i in('bike','pension-03') and '고정' in g.locator('.panel').inner_text(),G.count())
                g.locator('[data-tab=design]').click();g.wait_for_timeout(200);g.locator('[data-face=serif]').click();g.wait_for_timeout(400);F=fr().evaluate("()=>{const e=[...document.querySelectorAll('h1,h2,p,a')].filter(e=>e.textContent.trim());return e.length?e.filter(x=>getComputedStyle(x).fontFamily.includes('Noto Serif KR')).length/e.length:0}");ok(f'{mode} {i} 명조로 바꾸면 모든 글자에 적용',F>.98,F);ok(f'{mode} {i} 글꼴을 바꿔도 넘치지 않음',fr().evaluate('document.documentElement.scrollWidth<=innerWidth+2'))
                g.locator('[data-face=jua]').click();g.wait_for_timeout(300);F=fr().evaluate("()=>[[...document.querySelectorAll('h1,h2')].every(x=>getComputedStyle(x).fontFamily.startsWith('Jua')),[...document.querySelectorAll('p')].some(x=>getComputedStyle(x).fontFamily.startsWith('Jua'))]");ok(f'{mode} {i} 제목 글꼴은 제목만 바꿈',F==[True,False],F);g.locator('[data-face=""]').click();g.wait_for_timeout(200)
            # 알림창
            g.locator('[data-tab=ops]').click();g.wait_for_timeout(300);g.locator('[data-popadd=off]').click();g.wait_for_timeout(300);x=g.locator('.pops[open]');x.locator('[data-pop=t]').fill('신정 휴무');x.locator('[data-pop=b]').fill('1월 1일은 쉽니다.\n<b>2일부터</b> 정상 영업합니다.');x.locator('[data-pop=f]').fill('2020-01-01');x.locator('[data-pop=u]').fill('2020-01-02');g.wait_for_timeout(200)
            ok(f'{mode} {i} 지난 날짜는 지난 알림으로 표시','지난 알림' in g.locator('.pops .chip').inner_text());g.locator('[data-popsee]').click();g.wait_for_timeout(200);t=g.evaluate("document.getElementById('gp-pop')?.shadowRoot.querySelector('.box').innerText");ok(f'{mode} {i} 알림창 미리 보기',t and '신정 휴무' in t and '<b>2일부터</b>' in t and '1월 1일' in t,t)
            if shots and i==ids[0]:g.screenshot(path=f'{shots}/pop-{mode}.png')
            g.keyboard.press('Escape');ok(f'{mode} {i} 닫기',g.evaluate("!document.getElementById('gp-pop')"));g.locator('.pops [data-pop=u]').fill('2099-12-31');g.wait_for_timeout(200);ok(f'{mode} {i} 날짜 안이면 보이는 중','보이는 중' in g.locator('.pops .chip').inner_text())
            if shots and i==ids[0]:g.screenshot(path=f'{shots}/ops-{mode}.png')
            g.wait_for_timeout(1300);d=g.evaluate(DOC,i);ok(f'{mode} {i} 알림이 저장됨',d and d.get('pop',[{}])[0].get('t')=='신정 휴무',d and d.get('pop'));ok(f'{mode} {i} 화면 오류 없음',not e,e);c.close()
    # 게시한 홈페이지: 알림창, 방문과 전화 횟수, QR코드
    for t,ind,reg in (('restaurant','한식당','1234567893'),('towns','헤어샵','1234567894')):
        c=b.new_context(viewport={'width':1440,'height':900},user_agent=UA);c.add_init_script("Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false})");g=c.new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)[:200]));g.goto(B+'/maker.html');g.evaluate("fetch('/qa/login?who=customer').then(r=>r.json())")
        s=g.evaluate(CALL,['site.create',{'way':'sample','asis':True,'template':t,'industry':ind,'info':{'shop':'시험가게','phone':'032-555-0101','owner':'홍길동','address':'인천 부평구 1','registration':reg}}])['id'];o=g.evaluate(CALL,['site.open',{'id':s}]);d=o['draft'];d['pop']=[{'t':'지금 뜨는 알림','b':'내용','f':'2020-01-01','u':'2099-12-31'},{'t':'지난 알림','b':'','f':'2020-01-01','u':'2020-01-02'},{'t':'나중 알림','b':'','f':'2098-01-01','u':'2099-01-02'}]
        for x in d.get('sections',[]):
            if x['type']=='reviews':x['hide']=True
        r=g.evaluate(CALL,['site.save',{'id':s,'rev':o['rev'],'doc':d}]);ok(f'{t} 게시 전에는 QR코드를 만들지 않음',g.evaluate(CALL,['site.qr',{'id':s}])['s']==409);x=g.evaluate(CALL,['site.publish',{'id':s,'rev':r['rev'],'consent':True,'facts':True,'prices':True}]);key=x['order'].get('publicKey') or x['order']['key']
        v=c.new_page();ve=[];v.on('console',lambda m:ve.append(m.text[:200]) if 'Content Security' in m.text else None);v.goto(f'{B}/site/{key}');v.wait_for_timeout(2600);T=v.evaluate("document.getElementById('gp-pop')?.shadowRoot.querySelector('.box').innerText");ok(f'{t} 게시 화면에 오늘 알림만 뜸',T and '지금 뜨는 알림' in T and '지난' not in T and '나중' not in T,T);ok(f'{t} 지난 알림은 싣지 않음','지난 알림' not in v.content(),'');ok(f'{t} 보안 규칙에 막히지 않음',not ve,ve)
        v.evaluate("document.getElementById('gp-pop').shadowRoot.querySelector('button').click()");v.reload();v.wait_for_timeout(2200);v.evaluate("document.getElementById('gp-pop')?.remove();const a=document.querySelector('a[href^=\"tel:\"]');addEventListener('click',e=>e.preventDefault());a.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,composed:true}))");v.wait_for_timeout(500);v.close();v=c.new_page();v.goto(f'{B}/site/{key}?from=qr');v.wait_for_timeout(2300);v.close()
        S=g.evaluate(CALL,['site.stats',{'id':s}])['days'][-1];ok(f'{t} 방문 1, QR 1, 전화 1 (새로고침은 세지 않음)',(S['v'],S['q'],S['c'])==(1,1,1),S)
        q=g.evaluate(CALL,['site.qr',{'id':s}]);import cv2,numpy as np
        if 'src' not in q: # QR 묶음이 설치되지 않은 곳에서는 같은 주소로 만든 그림을 대신 넣어 화면만 본다. 실제 묶음은 시험 주소에서 확인한다.
            print('SKIP',t,'QR 묶음 없음');U='https://gujo.me/site/'+key;I=cv2.copyMakeBorder(cv2.resize(cv2.QRCodeEncoder.create().encode(U+'?from=qr'),None,fx=24,fy=24,interpolation=cv2.INTER_NEAREST),48,48,48,48,cv2.BORDER_CONSTANT,value=255);q={'url':U,'paid':False,'src':'data:image/png;base64,'+base64.b64encode(cv2.imencode('.png',I)[1]).decode()}
            c.route('**/api/projects',(lambda Q:lambda r:r.fulfill(json=Q) if '"site.qr"' in (r.request.post_data or '') else r.continue_())(q))
        img=cv2.imdecode(np.frombuffer(base64.b64decode(q['src'].split(',')[1]),np.uint8),1);ok(f'{t} QR코드를 읽으면 내 주소',cv2.QRCodeDetector().detectAndDecode(img)[0]==q['url']+'?from=qr' and key in q['url'],q['url'])
        g.goto('about:blank');g.goto(f'{B}/maker.html#/edit/{s}');ready(g);g.locator('[data-tab=ops]').click();g.wait_for_timeout(900);T=g.locator('.panel').inner_text();ok(f'{t} 운영 메뉴에 횟수가 보임',re.search(r'방문\s+2\s+2\s+2',T) and re.search(r'전화 누름\s+1',T),T[-600:]);g.locator('[data-qrmake]').click();g.wait_for_selector('.qr img')
        with g.expect_download() as D:g.locator('[data-qrd=card]').click()
        f=D.value;f.save_as('/tmp/qr-card.png');img=cv2.imread('/tmp/qr-card.png');ok(f'{t} 매장 안내물을 내려받아 읽힘',img is not None and cv2.QRCodeDetector().detectAndDecode(img)[0]==q['url']+'?from=qr',f.suggested_filename)
        if shots:
            g.locator('.panel').evaluate('e=>e.scrollTop=e.scrollHeight');g.wait_for_timeout(200);g.screenshot(path=f'{shots}/ops-live-{t}.png')
        # 문의가 와도 접수가 정상으로 끝난다
        L=g.evaluate("k=>fetch('/api/projects?lead='+k,{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({name:'손님',phone:'010-0000-0001',message:'시험',consent:true})}).then(r=>r.json())",key);ok(f'{t} 문의 접수',L.get('ok'),L);g.goto('about:blank');g.goto(f'{B}/maker.html#/edit/{s}/leads');ready(g);T=g.locator('.panel').inner_text();ok(f'{t} 알림을 누르면 문의함이 열림','문의함' in T and '손님' in T and '알림' in T,T[:200]);ok(f'{t} 오류 없음',not e,e);c.close()
print('실패',bad);sys.exit(bool(bad))
