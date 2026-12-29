# 견본 화면에 보이는 글자를 하나씩 눌러 고치는 칸이 열리는지 본다. 영상이나 3D 위에 얹힌 제목, 낱말마다 쪼갠 글, 계산된 금액까지 확인한다.
# 실행: 시험 서버(qa/maker-server.mjs 4173)를 켜고  python3 qa/tap.py <결과.json> pc|m 견본,견본
import json,subprocess,sys
from playwright.sync_api import sync_playwright
out,mode,ids=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
w,h,m=(1440,900,False) if mode=='pc' else (390,844,True)
TEXTS='''()=>{const vis=e=>{let o=1;for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);if(s.visibility==='hidden'||s.display==='none')return false;o*=+s.opacity}return o>.35};const t=document.createTreeWalker(document.body,4),out=[];let n;while(n=t.nextNode()){const v=n.data.replace(/\\s+/g,' ').trim(),e=n.parentElement;if(!v||v==='\\u200b'||/^(SCRIPT|STYLE|OPTION|NOSCRIPT)$/.test(e.tagName)||e.closest('#gp-hint,#gp-law'))continue;const r=document.createRange();r.selectNodeContents(n);const q=[...r.getClientRects()].find(q=>q.width>3&&q.height>5&&q.top>=0&&q.bottom<=innerHeight&&q.left>=0&&q.right<=innerWidth+2);if(!q||!vis(e))continue;out.push([v.slice(0,60),q.left+q.width/2,q.top+q.height/2,getComputedStyle(e).pointerEvents])}return out}'''
res={};fail=0
with sync_playwright() as p:
    b=p.chromium.launch()
    for i in ids:
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m);g=c.new_page();R={}
        try:
            g.goto('http://localhost:4173/maker.html#/try/'+i);g.wait_for_selector('.ed.try .frame',timeout=30000);g.wait_for_timeout(3000)
            f=[x for x in g.frames if x!=g.main_frame][-1];H=f.evaluate('document.documentElement.scrollHeight');V=f.evaluate('innerHeight');y=0;step=max(V*.8,H/26)
            orig=g.evaluate('!!document.querySelector("[data-xmode]")')
            while True:
                f.evaluate(f'scrollTo({{top:{y},behavior:"instant"}})');g.wait_for_timeout(700)
                for v,X,Y,pe in f.evaluate(TEXTS):
                    if v in R and R[v][0]!='없음':continue
                    if not orig:
                        k=f.evaluate('([x,y])=>{const e=document.elementFromPoint(x,y);return e?.closest("[data-e]")?"글자":e?.closest("[data-l]")?"버튼":e?.closest("[data-add]")?"추가":e?.closest("[data-u],[data-menu]")?"메뉴":e?.closest("[data-s]")?"구역":"없음"}',[X,Y]);R[v]=[k,pe,round(y)];continue
                    g.evaluate('(t)=>{window.__t=t;document.querySelector(".pop")?.remove();document.querySelectorAll(".toast").forEach(t=>t.remove());document.querySelectorAll("dialog").forEach(d=>d.close());document.querySelector("[data-tab=design]").click()}',v)
                    f.evaluate('([x,y])=>{(document.elementFromPoint(x,y)||document.body).dispatchEvent(new MouseEvent("click",{clientX:x,clientY:y,bubbles:true,cancelable:true,composed:true}))}',[X,Y])
                    k='없음'
                    for _ in range(6):
                        g.wait_for_timeout(15)
                        k=g.evaluate('''()=>{const p=document.querySelector(".pop"),d=document.querySelector("dialog"),t=document.querySelector(".toast:not([hidden])"),a=document.querySelector("[data-tab][aria-selected=true]").dataset.tab;return p?((()=>{if(!p.querySelector("input,textarea,select,[data-photo],[data-lap]"))return "빈 칸:"+p.querySelector("b").textContent;const f=x=>x.replace(/[\\s,!]+/g,""),T=f(window.__t),V=[...p.querySelectorAll("input,textarea,select")].map(x=>f(x.value));return V.some(v=>v&&(v.includes(T)||T.includes(v)))?"글칸":"짐작:"+p.querySelector("b").textContent.slice(0,30)})()):d?"사진":t?"안내:"+t.textContent.slice(0,40):a!=="design"?a:"없음"}''')
                        if k!='없음':break
                    R[v]=[k,pe,round(y)]
                y+=step
                if y>H-V*.3:break
        except Exception as x:R['!오류']=[str(x)[:200],'',0]
        res[i]=R;c.close();json.dump(res,open(out,'w'),ensure_ascii=False);stuck=[v for v,k in R.items() if v=='!오류' or k[0].startswith('빈 칸') or '영상은 바꿀 수 없' in k[0] or k[0]=='없음' and k[1]=='none'];auto=[v for v,k in R.items() if k[0]=='없음' or k[0].startswith('안내')];fail+=len(stuck);print('FAIL' if stuck else 'PASS',mode,i,'글자',len(R),'자동으로 나오는 글자',len(auto),'못 여는 글자',stuck[:12],flush=True)
print('실패',fail);sys.exit(bool(fail))
