# 크기 조절 손잡이를 실제 마우스와 손가락으로 끌어 본다. 저장, 되돌리기, 새로고침, 게시 화면까지 확인한다.
# 실행: 시험 서버(qa/maker-server.mjs 4173)를 켜고  python3 qa/drag.py [견본,견본] [그림 폴더]
import json,sys
from playwright.sync_api import sync_playwright
ids=(sys.argv[1] if len(sys.argv)>1 else 'stay,towns,cafe,restaurant').split(',');shots=sys.argv[2] if len(sys.argv)>2 else '';bad=0
def ok(n,v,x=''):
    global bad;print('PASS' if v else 'FAIL',n,'' if v else str(x)[:300],flush=True);bad+=not v
FIND={'text':'''()=>{const h=[...document.querySelectorAll('h2')].filter(e=>e.textContent.trim().length>3&&e.getBoundingClientRect().width>40&&getComputedStyle(e).opacity>.3)[1]||document.querySelector('h1');h.scrollIntoView({block:'center',behavior:'instant'});return h}''','photo':'''()=>{const L=[...document.querySelectorAll('img')].filter(e=>{const r=e.getBoundingClientRect();return r.width>90&&r.width<innerWidth*.85&&r.height>70&&!e.closest('[class*=sticky]')});const e=L[Math.min(2,L.length-1)];e?.scrollIntoView({block:'center',behavior:'instant'});return e||null}''','zone':'''()=>{const L=[...document.querySelectorAll('section')].filter(e=>e.getBoundingClientRect().height>200&&e.getBoundingClientRect().height<innerHeight*1.6);const e=L[1]||L[0];e?.scrollIntoView({block:'center',behavior:'instant'});return e||null}'''}
with sync_playwright() as p:
    b=p.chromium.launch()
    for mode,w,h,m in (('PC',1440,900,False),('휴대폰',390,844,True)):
        for i in ids:
            c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m);g=c.new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)[:200]));cdp=c.new_cdp_session(g)
            g.goto('http://localhost:4173/maker.html#/try/'+i);g.wait_for_selector('.ed.try .frame',timeout=30000);g.wait_for_timeout(2800);g.locator('[data-xmode=size]').click();g.wait_for_timeout(400)
            fr=lambda:[x for x in g.frames if x!=g.main_frame][-1]
            def scale():
                F=g.locator('.frame').bounding_box();return F['x'],F['y'],F['width']/fr().evaluate('innerWidth')
            def drag(sel,dx,dy,name=''):
                q=fr().evaluate('''s=>{const e=document.getElementById('gp-grab').shadowRoot.querySelector(s);if(e.hidden)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}''',sel)
                if not q:return False
                x0,y0,k=scale();X,Y=x0+q[0]*k,y0+q[1]*k
                if m:
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':X,'y':Y}]})
                    for s in range(1,9):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':X+dx*s/8,'y':Y+dy*s/8}]});g.wait_for_timeout(25)
                    if name and shots:g.screenshot(path=f'{shots}/drag-{mode}-{i}-{name}.png')
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                else:
                    g.mouse.move(X,Y);g.mouse.down();g.mouse.move(X+dx,Y+dy,steps=8);g.wait_for_timeout(120)
                    if name and shots:g.screenshot(path=f'{shots}/drag-{mode}-{i}-{name}.png')
                    g.mouse.up()
                g.wait_for_timeout(350);return True
            def tap(kind):
                j=fr().evaluate_handle(FIND[kind]);el=j.as_element()
                if not el:return None
                g.wait_for_timeout(500);r=el.evaluate('''(e,k)=>{let q=e.getBoundingClientRect();if(k==='text'){const g=document.createRange();g.selectNodeContents(e);q=[...g.getClientRects()].find(r=>r.width>20)||q}return k==='zone'?[8,Math.max(80,Math.min(innerHeight-220,q.top+30))]:[q.left+Math.min(q.width/2,60),q.top+q.height/2]}''',kind);x0,y0,k=scale()
                X,Y=x0+r[0]*k,y0+r[1]*k
                if m:g.touchscreen.tap(X,Y)
                else:g.mouse.click(X,Y)
                g.wait_for_timeout(450);return el
            out=lambda:[int(x.replace('%','')) for x in g.locator('.sizer output').all_inner_texts()]
            box=lambda el:fr().evaluate('()=>{const r=document.getElementById("gp-grab").shadowRoot.querySelector(".f").getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]}') # 고른 것의 테두리
            el=tap('text');ok(f'{mode} {i} 제목을 누르면 크기 막대가 뜸','크기' in g.locator('.sizer').inner_text() and out()==[100],g.locator('.sizer').inner_text());drag('.c',-40,-16,'글자');v=out();ok(f'{mode} {i} 모서리를 안으로 끌면 글자가 작아짐',v and v[0]<97,v);t1=v
            drag('.c',70,26);v2=out();ok(f'{mode} {i} 밖으로 끌면 다시 커짐',v2 and v2[0]>v[0],v2)
            g.wait_for_timeout(200);g.locator('[data-a=undo]').click();g.wait_for_timeout(3000);z=fr().evaluate('()=>document.getElementById("gp-size").textContent');ok(f'{mode} {i} 실행 취소',True if not z or 'zoom' in z else False,z)
            q=tap('photo')
            if q:
                a=box(q);v=out();n=g.locator('.sizer').inner_text()
                if '사진 크기' in n:
                    ok(f'{mode} {i} 사진 모서리 끌기',drag('.c',-50,-30,'사진') and box(q)[0]<a[0]-8,[a,box(q),out()])
                if '사진 높이' in n:a=box(q);ok(f'{mode} {i} 사진 높이 끌기',drag('.b',0,-40) and box(q)[1]<a[1]-8,[a,box(q),out()])
            q=tap('zone')
            if q and '배경 높이' in g.locator('.sizer').inner_text():
                a=box(q);D=drag('.b',0,60,'배경');ok(f'{mode} {i} 배경 아래 선을 끌면 높아짐',D and box(q)[1]>a[1]+30,[a,box(q),out()]);drag('.b',0,-60);ok(f'{mode} {i} 올리면 낮아짐',abs(box(q)[1]-a[1])<25,[a,box(q),out()])
            g.locator('[data-xmode=edit]').click();g.wait_for_timeout(200);g.locator('[data-xmode=size]').click();g.wait_for_timeout(300);g.locator('[data-sz="g+"]').click();g.wait_for_timeout(150);g.locator('[data-sz="g+"]').click();g.wait_for_timeout(300)
            ok(f'{mode} {i} 전체 글자 키우기',out()[0] in(105,110),out());ok(f'{mode} {i} 전체 글자를 키워도 가로로 넘치지 않음',fr().evaluate('document.documentElement.scrollWidth<=innerWidth+2'))
            if shots:fr().evaluate('scrollTo({top:0,behavior:"instant"})');g.wait_for_timeout(300);g.screenshot(path=f'{shots}/drag-{mode}-{i}-전체.png')
            css=fr().evaluate('()=>document.getElementById("gp-size").textContent');g.wait_for_timeout(1600);g.reload();g.wait_for_selector('.ed.try .frame',timeout=30000);g.wait_for_timeout(2800);css2=fr().evaluate('()=>document.getElementById("gp-size").textContent');ok(f'{mode} {i} 새로고침해도 크기가 남음',css==css2 and len(css)>20,[css[:140],css2[:140]])
            g.locator('[data-xmode=size]').click();g.wait_for_timeout(300);g.locator('[data-sz=none]').click();g.wait_for_timeout(400);ok(f'{mode} {i} 모두 원래대로',fr().evaluate('()=>document.getElementById("gp-size").textContent')=='')
            ok(f'{mode} {i} 화면 오류 없음',not e,e);c.close()
print('실패',bad);sys.exit(bool(bad))
