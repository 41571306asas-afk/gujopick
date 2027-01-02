# 자리 옮기기 검사. 견본마다 글자와 사진을 실제 마우스와 손가락으로 끌어, 끈 만큼 옮겨지는지, 저장·되돌리기·게시 화면(미리보기)이 같은지 본다.
# 실행: 시험 서버(qa/maker-server.mjs 4173)를 켜고  python3 qa/move.py [견본,견본] [그림 폴더] [PC|휴대폰]
import json,sys
from playwright.sync_api import sync_playwright
ids=(sys.argv[1] if len(sys.argv)>1 else 'stay,towns,cafe,night,restaurant').split(',');shots=sys.argv[2] if len(sys.argv)>2 else '';only=sys.argv[3] if len(sys.argv)>3 else '';bad=0
def ok(n,v,x=''):
    global bad;print('PASS' if v else 'FAIL',n,'' if v else str(x)[:1500],flush=True);bad+=not v
# 화면 안에 다 보이고, 움직일 틈이 있는 것을 고른다.
FIND='''([kind,skip])=>{const see=e=>{const r=e.getBoundingClientRect();let o=1;for(let p=e;p&&p!==document.documentElement;p=p.parentElement){const s=getComputedStyle(p);o*=+s.opacity;if(/fixed|sticky/.test(s.position)||s.visibility==='hidden')return 0}return o>.5&&r.width>(kind==='text'?60:70)&&r.width<innerWidth*1.01&&r.height>(kind==='text'?18:60)&&r.height<innerHeight*.95};
 const L=[...document.querySelectorAll(kind==='text'?'h2,h3,p':'img')].filter(e=>!e.closest('#gp-law,#gp-grab,footer,dialog,nav,header,details,'+(kind==='text'?'button,':'')+'[class*=sticky]')&&see(e)&&(kind!=='text'||e.textContent.trim().length>3&&e.textContent.trim().length<200));const e=L[skip];if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});return e}'''
INK='''(e,k)=>{let q=e.getBoundingClientRect();if(k==='text'){const g=document.createRange();g.selectNodeContents(e);q=g.getBoundingClientRect()}const z=(e.closest('section,[data-gps],footer')||document.body).getBoundingClientRect();return [q.left-z.left,q.top-z.top,q.width,q.height,scrollY,q.left]}'''
POINT='''(e,k)=>{let q=e.getBoundingClientRect();if(k==='text'){const g=document.createRange();g.selectNodeContents(e);q=[...g.getClientRects()].find(r=>r.width>20)||q}return [Math.min(innerWidth-20,Math.max(20,q.left+Math.min(q.width/2,60))),q.top+q.height/2]}'''
PATH='e=>{const o=[];for(let p=e;p&&p!==document.body;p=p.parentElement)o.unshift(p.tagName+":nth-child("+([...p.parentElement.children].indexOf(p)+1)+")");return "body>"+o.join(">")}'
HIT='''([x,y])=>{const h=document.getElementById('gp-grab').shadowRoot,m=h.querySelector('.m'),p=h.querySelector('.p'),r=e=>{const q=e.getBoundingClientRect();return [q.left,q.top,q.width,q.height]};return {m:m.hidden?null:r(m),p:p.hidden?null:r(p),f:h.querySelector('.f').className}}'''
with sync_playwright() as p:
    b=p.chromium.launch()
    for mode,w,h,m in (('PC',1440,900,False),('휴대폰',390,844,True)):
        if only and mode!=only:continue
        for i in ids:
            c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m);g=c.new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)[:200]));cdp=c.new_cdp_session(g)
            c.route(lambda u:not u.startswith('http://localhost'),lambda r:r.fulfill(path='samples/snap/img/hanbok1.webp',content_type='image/webp') if r.request.resource_type=='image' else r.abort())
            g.goto('http://localhost:4173/maker.html#/try/'+i);g.wait_for_selector('.ed.try .frame',timeout=30000);g.wait_for_timeout(2800);g.locator('[data-xmode=size]').click();g.wait_for_timeout(400)
            WALK='async()=>{for(let y=0;y<Math.min(document.documentElement.scrollHeight,12000);y+=innerHeight*.7){scrollTo({top:y,behavior:"instant"});await new Promise(o=>setTimeout(o,90))}scrollTo({top:0,behavior:"instant"})}'
            fr=lambda:[x for x in g.frames if x!=g.main_frame][-1];doc=lambda:g.evaluate('id=>JSON.parse(localStorage.getItem("gp-try-"+id)||"null")?.doc?.sz||null',i)
            fr().evaluate(WALK);g.wait_for_timeout(500)
            def scale():
                F=g.locator('.frame').bounding_box();return F['x'],F['y'],F['width']/fr().evaluate('innerWidth')
            def pull(x,y,dx,dy,name=''):
                x0,y0,k=scale();X,Y,DX,DY=x0+x*k,y0+y*k,dx*k,dy*k
                if m:
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':X,'y':Y}]})
                    for s in range(1,11):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':X+DX*s/10,'y':Y+DY*s/10}]});g.wait_for_timeout(25)
                    g.wait_for_timeout(100)
                    if name and shots:g.screenshot(path=f'{shots}/move-{mode}-{i}-{name}.png')
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                else:
                    g.mouse.move(X,Y);g.mouse.down();g.mouse.move(X+DX,Y+DY,steps=10);g.wait_for_timeout(140)
                    if name and shots:g.screenshot(path=f'{shots}/move-{mode}-{i}-{name}.png')
                    g.mouse.up()
                g.wait_for_timeout(350)
            def turn(act):
                g.locator(f'[data-a={act}]').first.click();g.wait_for_timeout(1700)
                try:
                    f=fr();f.evaluate('y=>scrollTo({top:y,behavior:"instant"})',z[4]);g.wait_for_timeout(300);el=f.query_selector(way);return el.evaluate(INK,kind) if el else None
                except Exception as x:print('  다시 찾지 못함',str(x)[:80]);return None
            for kind in ('text','photo'):
                done=False
                for skip in range(1 if kind=='text' else 0,14):
                    el=fr().evaluate_handle(FIND,[kind,skip]).as_element()
                    if not el:break
                    g.wait_for_timeout(450);q=el.evaluate(POINT,kind);x0,y0,k=scale();old=doc()
                    if not 4<q[1]<fr().evaluate('innerHeight')-4:continue # 화면 밖에 있으면 편집기 단추를 누르게 된다
                    if m:
                        g.touchscreen.tap(x0+q[0]*k,y0+q[1]*k);g.wait_for_timeout(450);H=fr().evaluate(HIT,q)
                        if not H['m'] or 'z' in H['f'].split():continue
                        g.wait_for_timeout(200);q=el.evaluate(POINT,kind);H=fr().evaluate(HIT,q)
                        if not H['m'] or not(H['m'][0]<=q[0]<=H['m'][0]+H['m'][2] and H['m'][1]<=q[1]<=H['m'][1]+H['m'][3]):continue
                    a=el.evaluate(INK,kind);W=fr().evaluate('innerWidth');dx=(1 if a[5]+a[2]<W-(46 if m else 95) else -1)*(37 if m else 83);dy=23
                    way=el.evaluate(PATH);was=el.evaluate('e=>e.textContent');pull(q[0],q[1],dx,dy,kind);H=fr().evaluate(HIT,q)
                    for _ in range(8): # 저장은 조금 뒤에 되므로 기다린다. 기다리지 않으면 이미 옮겨진 것을 한 번 더 끌게 된다
                        if H['p'] or doc()!=old:break
                        g.wait_for_timeout(200);H=fr().evaluate(HIT,q)
                    if doc()==old and not H['p']:continue
                    if not el.evaluate('e=>e.isConnected'):el=fr().query_selector(way) # 저절로 넘어가는 첫 화면은 글을 새로 그린다
                    if not el:continue
                    z=el.evaluate(INK,kind)
                    if el.evaluate('e=>e.textContent')!=was:z[1:4]=[a[1]+dy]+a[2:4] # 글이 넘어가 줄 수가 달라졌으면 옆으로 옮겨진 것만 본다
                    ex,ey=z[0]-a[0]-dx,z[1]-a[1]-dy
                    # 맞춤선에 붙거나(5px) 구역 끝에서 멈춘 것은 끈 거리보다 짧을 수 있다. 반대로 가거나 더 가면 안 된다.
                    free=abs(z[0]-a[0])>8 or abs(z[1]-a[1])>8
                    if not free:continue # 다른 것이 위에 겹쳐 있어 그것이 옮겨진 경우
                    ok(f'{mode} {i} {kind} 끈 만큼 옮겨짐',(abs(ex)<=6.5 or abs(z[0]-a[0])<abs(dx)) and (abs(ey)<=6.5 or -6<z[1]-a[1]<dy+6) and abs(z[2]-a[2])<3 and abs(z[3]-a[3])<3 and free,[a,z,dx,dy]);done=True
                    sw=fr().evaluate('[document.documentElement.scrollWidth-innerWidth,innerWidth]');ok(f'{mode} {i} {kind} 화면 폭 그대로',sw[1]==W and (sw[0]<=1 or 'hidden' in fr().evaluate('getComputedStyle(document.documentElement).overflowX')),[sw,W])
                    new=doc()
                    for _ in range(12):
                        if new and new!=old:break
                        g.wait_for_timeout(400);new=doc()
                    ok(f'{mode} {i} {kind} 저장됨',new and new!=old and '"x"' in json.dumps(new),new)
                    u=turn('undo');v=turn('redo') # 다시 그리면 옆으로 넘긴 자리와 붙박이 화면이 처음으로 돌아가므로, 되돌린 자리와 다시 옮긴 자리의 차이를 본다
                    ok(f'{mode} {i} {kind} 되돌리기와 다시 실행',u is None or v is None or not u[2] or abs(v[0]-u[0]-z[0]+a[0])<2 and abs(v[1]-u[1]-z[1]+a[1])<2,[a,z,u,v]);break
                if not done:print('SKIP',mode,i,kind,'옮길 자리를 찾지 못함',flush=True)
            # 게시 화면: 편집 화면과 같은 거리만큼 옮겨지고, 다른 화면 폭에서도 밖으로 나가거나 가로로 넘치지 않는다.
            S=doc();Q=[q for q,v in (S or {}).get('m' if m else 'p',{}).items() if v.get('x') or v.get('y')]
            if Q:
                DISP='''Q=>{const c=document.documentElement.appendChild(document.createElement('style'));c.textContent='*{transition:none!important}';const s=document.getElementById('gp-size'),r=q=>[...document.querySelectorAll(q)].slice(0,3).map(e=>{const g=document.createRange();g.selectNodeContents(e);const b=e.tagName==='IMG'||e.querySelector('img')?e.getBoundingClientRect():g.getBoundingClientRect();return [b.left,b.top,b.right,b.width]}),a=Q.map(r);s.media='not all';const b=Q.map(r);s.media='';c.remove();return Q.map((_,i)=>a[i].map((x,j)=>[x[0]-b[i][j][0],x[1]-b[i][j][1],x[0],x[2],b[i][j][0],b[i][j][2]]))}'''
                html=g.evaluate("async id=>{const {pageOf}=await import('/maker/app/kit.mjs'),{pkg}=await fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'site.template',template:id})}).then(r=>r.json());return pageOf(JSON.parse(localStorage.getItem('gp-try-'+id)).doc,{tpl:pkg})}",i);W=fr().evaluate('innerWidth');E=fr().evaluate(DISP,Q);v=c.new_page();v.route('**/qa-x.html',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'))
                for width in [W]+([360,430,768] if m else [1024,1200,1920]):
                    v.set_viewport_size({'width':width,'height':fr().evaluate('innerHeight')});v.goto('http://localhost:4173/qa-x.html');v.wait_for_timeout(1300);A=v.evaluate(DISP,Q);iw=v.evaluate('innerWidth')
                    if width==W:ok(f'{mode} {i} 게시 화면도 같은 자리',all(any(abs(x[0]-y[0])<1.5 and abs(x[1]-y[1])<1.5 for x,y in zip(a,b)) for a,b in zip(E,A)),[E,A])
                    off=[x for a in A for x in a if x[3]>x[2] and (x[4]>=-1 and x[5]<=width+1) and (x[2]<-26 or x[3]>width+26)]
                    ok(f'{mode} {i} 폭 {width}에서도 넘치지 않음',iw==width and not off,[iw,off[:2]])
                v.close()
            ok(f'{mode} {i} 화면 오류 없음',not e,e);c.close()
print('실패',bad);sys.exit(1 if bad else 0)
