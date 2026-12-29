# 크기 조절 검사. 견본마다 글자, 사진, 배경을 눌러 줄이고, 그대로 게시 화면(미리보기)에도 같은 크기로 나오는지 본다.
# 실행: 시험 서버(qa/maker-server.mjs 4173)를 켜고  python3 qa/size.py <결과.json> pc|m 견본,견본 [그림 폴더]
import json,re,sys
from playwright.sync_api import sync_playwright
out,mode,ids=sys.argv[1],sys.argv[2],sys.argv[3].split(',');shots=sys.argv[4] if len(sys.argv)>4 else ''
w,h,m=(1440,900,False) if mode=='pc' else (390,844,True)
SPOTS='''()=>{const vis=e=>{let o=1;for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);if(s.visibility==='hidden'||s.display==='none')return false;o*=+s.opacity}return o>.35},T=[],P=[],Z=[],H=innerHeight-150,top=(e,q)=>{if(getComputedStyle(e).pointerEvents==='none')return true;const L=document.elementsFromPoint(q.left+q.width/2,q.top+q.height/2),j=L.findIndex(x=>x===e||e.contains(x));return j>=0&&!L.slice(0,j).some(x=>/IMG|CANVAS|VIDEO/.test(x.tagName)||getComputedStyle(x).backgroundImage!=='none'||!/, 0\)$|transparent/.test(getComputedStyle(x).backgroundColor))},open=(e,q)=>{for(let p=e;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);if(s.overflowX==='visible'&&s.overflowY==='visible')continue;const r=p.getBoundingClientRect(),x=q.left+q.width/2,y=q.top+q.height/2;if(x<r.left||x>r.right||y<r.top||y>r.bottom)return false}return true},box=r=>r.left>=0&&r.right<=innerWidth+2&&r.top>=(scrollY>60?90:4)&&r.bottom<=H
const t=document.createTreeWalker(document.body,4);let n;while(n=t.nextNode()){const v=n.data.trim(),e=n.parentElement;if(!v||v==='\\u200b'||/^(SCRIPT|STYLE|OPTION|NOSCRIPT)$/.test(e.tagName)||e.closest('#gp-hint,#gp-law,svg,[data-add],.is-empty,.tile'))continue;const r=document.createRange();r.selectNodeContents(n);const q=[...r.getClientRects()].find(q=>q.width>6&&q.height>7&&box(q));if(q&&vis(e)&&open(e,q)&&top(e,q))T.push([v.slice(0,30),q.left+q.width/2,q.top+q.height/2])}
for(const e of document.querySelectorAll('img')){const r=e.getBoundingClientRect();if(r.width>30&&r.height>30&&r.bottom>150&&r.top<H-20&&vis(e))P.push([(e.currentSrc||'').slice(-24),Math.min(innerWidth-4,Math.max(4,r.left+r.width/2)),Math.min(H,Math.max(110,r.top+r.height/2))])}
for(let y=130;y<H;y+=60)Z.push(['빈 곳',6,y]);return {T,P,Z}}'''
CSS='()=>document.getElementById("gp-size")?.textContent||""'
# 바꾼 자리의 지금 크기. 글자는 실제 글자 크기, 사진과 구역은 상자 크기.
SEE='''q=>{const L=[...document.querySelectorAll(q)];if(!L.length)return null;const e=L[0],r=e.getBoundingClientRect(),s=getComputedStyle(e);return {n:L.length,t:(e.textContent||'').replace(/\\s+/g,' ').trim().slice(0,60),tag:e.tagName,z:s.zoom,w:Math.round(r.width),h:Math.round(r.height),ow:e.offsetWidth||0,W:innerWidth}}'''
word=lambda t:re.sub(r'[\d\s.,:/%°\u200b]+','',t)[:12] # 돌아가는 숫자는 견주지 않는다
def rules(css):
    return dict(re.findall(r'(?<![^{}])((?:#|body)[^{}@]*?)\{([^{}]*)\}',css.replace('@media(min-width:901px){','').replace('@media(max-width:900px){','')))
res={};fail=0
with sync_playwright() as p:
    b=p.chromium.launch()
    for i in ids:
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m);c.route('**://images.unsplash.com/**',lambda r:r.fulfill(path='samples/snap/img/hanbok1.webp',content_type='image/webp'));g=c.new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)[:200]));bad=[];none=[];cnt=dict(text=0,photo=0,zone=0,nophoto=0,film=0,none=0);want={}
        try:
            g.goto('http://localhost:4173/maker.html#/try/'+i);g.wait_for_selector('.ed.try .frame',timeout=30000);g.wait_for_timeout(2600);g.locator('[data-xmode=size]').click();g.wait_for_timeout(300)
            f=[x for x in g.frames if x!=g.main_frame][-1];HH=f.evaluate('document.documentElement.scrollHeight');V=f.evaluate('innerHeight');seen=set();y=0;step=max(V*.75,HH/14)
            wide0=f.evaluate('document.documentElement.scrollWidth-innerWidth')
            bar=lambda:g.evaluate('''()=>{const b=document.querySelector('.sizer'),o={};b.querySelectorAll('.sz-n:not(.sz-m)').forEach(n=>{o[n.querySelector('button').dataset.sz[0]]=[n.querySelector('span').textContent,parseInt(n.querySelector('output').textContent)]});return {o,film:/영상이/.test(b.textContent),t:b.textContent.slice(0,60)}}''')
            def tap(X,Y):
                f.evaluate('([x,y])=>{const e=document.elementFromPoint(x,y)||document.body;e.dispatchEvent(new MouseEvent("click",{clientX:x,clientY:y,bubbles:true,cancelable:true,composed:true}))}',[X,Y]);g.wait_for_timeout(70);return bar()
            def press(k,n):
                for _ in range(n):
                    q=g.locator(f'.sizer [data-sz="{k}"]')
                    if q.count():q.click()
                    g.wait_for_timeout(60)
            def one(kind,name,X,Y):
                c0=rules(f.evaluate(CSS));s=tap(X,Y);o=s['o']
                if 'g' in o:
                    if kind=='zone':cnt['none']+=1;return # 하단 사업자 정보나 긴 목록 옆 여백
                    return bad.append([kind,name,'아무것도 안 골라짐'])
                if 'g' not in o and not o and kind=='text':return bad.append([kind,name,'글자가 안 골라짐',s['t']])
                k='c' if 'c' in o else 'b' if 'b' in o else ''
                if kind=='text' and (k!='c' or '크기' not in o['c'][0]):return bad.append([kind,name,'글자가 안 골라짐',s['t']])
                if not k:
                    cnt['film' if s['film'] else 'nophoto']+=1;none.append([kind,name,round(y),round(X),round(Y),s['t'][:24]]);return
                real='zone' if '배경' in o[k][0] else 'photo' if '사진' in o[k][0] else 'text'
                if o[k][1]!=100:return # 이미 바꾼 것
                press(k+'-',4);s1=bar();c1=rules(f.evaluate(CSS));d=[q for q in c1 if c1[q]!=c0.get(q)]
                if not d:
                    if s1['o'].get(k,[0,100])[1]<100:bad.append([kind,name,'숫자만 바뀜'])
                    return
                a=f.evaluate(SEE,d[0]);press(k+'+',4);s2=bar();c2=rules(f.evaluate(CSS));z=f.evaluate(SEE,d[0])
                if s2['o'].get(k,[0,0])[1]!=100 and s1['o'][k][1]==80:bad.append([kind,name,'되돌아오지 않음',s2['o']])
                if real=='text':
                    if abs(float(a['z'])-s1['o'][k][1]/100)>.02:bad.append([kind,name,'글자 배율이 다름',a,s1['o']])
                elif k=='c':
                    if abs(a['w']/max(1,z['w'])-s1['o'][k][1]/100)>.04 or abs(a['h']/max(1,z['h'])-s1['o'][k][1]/100)>.05:bad.append([kind,name,'사진 크기가 다름',a['w'],a['h'],z['w'],z['h'],s1['o'],[(q[-70:],c0.get(q),c1.get(q)) for q in d]])
                elif a['h']>=z['h']:bad.append([kind,name,'높이가 줄지 않음',a,z])
                cnt[real]+=1;press(k+'-',4);want[d[0]]=f.evaluate(SEE,d[0])
            while True:
                f.evaluate(f'scrollTo({{top:{y},behavior:"instant"}})');g.wait_for_timeout(450);S=f.evaluate(SPOTS);j=0
                for kind,L,lim in (('text',S['T'],4),('photo',S['P'],2),('zone',S['Z'],2)):
                    j=0;L=L[::max(1,len(L)//lim)] if kind!='photo' else L
                    for name,X,Y in L:
                        if (kind,name) in seen and kind!='zone' or j>=lim:continue
                        seen.add((kind,name));j+=1;N=[z for z in f.evaluate(SPOTS)[kind[0].upper()] if z[0]==name];
                        if kind!='zone' and not N:continue
                        if N and kind!='zone':_,X,Y=N[0]
                        one(kind,name,X,Y);f.evaluate(f'scrollTo({{top:{y},behavior:"instant"}})')
                y+=step
                if y>HH-V*.3:break
            if f.evaluate('document.documentElement.scrollWidth-innerWidth')>wide0+2:bad.append(['화면','가로로 넘침'])
            for q in list(want):
                x=f.evaluate(SEE,q)
                if x:want[q]=x
            if shots:f.evaluate('scrollTo({top:0,behavior:"instant"})');g.wait_for_timeout(300);g.screenshot(path=f'{shots}/{mode}-{i}.png')
            # 게시 화면과 견준다
            g.wait_for_timeout(1500);doc=g.evaluate('id=>JSON.parse(localStorage.getItem("gp-try-"+id)||"null")?.doc?.sz',i)or{};kept=doc.get('p' if mode=='pc' else 'm',{})
            lost=[q for q in rules(f.evaluate(CSS)) if q not in kept and not q.endswith('[data-gpz]')]
            if lost:bad.append(['저장','저장에서 빠짐',lost[:3]])
            pg=c.new_page();html=g.evaluate('''async id=>{const {pageOf}=await import('/maker/app/kit.mjs'),{pkg}=await fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'site.template',template:id})}).then(r=>r.json()),doc=JSON.parse(localStorage.getItem('gp-try-'+id)).doc;return await pageOf(doc,{tpl:doc.kind==='orig'?pkg:undefined})}''',i) if doc else ''
            if html:
                W=want and list(want.values())[0]['W'] or 1360;pg.set_viewport_size({'width':W,'height':int(V)});pg.route('**/qa-size.html',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'));pg.goto('http://localhost:4173/qa-size.html');pg.wait_for_timeout(2500);miss=[]
                H2=pg.evaluate('document.documentElement.scrollHeight')
                for k in range(0,min(H2,30000),900):pg.evaluate(f'scrollTo(0,{k})');pg.wait_for_timeout(40)
                for q,x in want.items():
                    if q not in kept:continue
                    a=pg.evaluate(SEE,q)
                    if not a and q[0]=='#' and not pg.evaluate('q=>document.querySelector(q)',q.split(' ')[0]):continue # 비어 있어 게시하지 않는 구역
                    if not a:miss.append([q[-60:],'게시 화면에 없음',x['t'][:20]]);continue
                    if 'form' in q and a['tag']=='BUTTON':continue # 미리보기에서는 보내기 단추 글이 다르다
                    if a['tag']!=x['tag'] or len(x['t'])<60 and word(x['t']) and word(a['t'])!=word(x['t']):miss.append([q[-60:],'다른 자리',x['t'][:20],a['t'][:20]])
                    elif abs(float(a['z'])-float(x['z']))>.01:miss.append([q[-60:],'배율이 다름',x['z'],a['z']])
                    elif not x['t'] and x.get('ow') and abs(a['ow']-x['ow'])>max(6,x['ow']*.04):miss.append([q[-60:],'너비가 다름',x,a])
                if miss:bad.append(['게시',len(miss),miss[:6]])
                if shots:pg.evaluate('scrollTo(0,0)');pg.wait_for_timeout(200);pg.screenshot(path=f'{shots}/{mode}-{i}-pub.png')
            pg.close()
        except Exception as x:bad.append(['오류',str(x)[:300]])
        if e:bad.append(['화면 오류',e[:3]])
        res[i]=dict(cnt=cnt,none=none,bad=bad,n=len(want));fail+=len(bad);json.dump(res,open(out,'w'),ensure_ascii=False,indent=1);print('FAIL' if bad else 'PASS',mode,i,cnt,'게시 확인',len(want),json.dumps(bad,ensure_ascii=False)[:900],flush=True);c.close()
print('실패',fail);sys.exit(bool(fail))
