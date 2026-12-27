# 묶음형 견본을 실제로 띄워 화면 구역과, 편집 자리가 어느 구역에 나오는지 적어 둔다. 시험 서버(4300)가 켜져 있어야 한다.
import asyncio,json,sys,os
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.abspath(__file__));D=R+'/dist/'
JS=r'''async tpl=>{
 const wait=t=>new Promise(r=>setTimeout(r,t));for(let y=0;y<document.documentElement.scrollHeight&&y<30000;y+=500){scrollTo(0,y);await wait(30)}
 const root=document.querySelector('[data-root]'),path=e=>{const p=[];for(let x=e;x!==root;x=x.parentElement)p.unshift(x.tagName.toLowerCase()+':nth-child('+([...x.parentElement.children].indexOf(x)+1)+')');return '[data-root]>'+p.join('>')}
 const Z=[];(function go(n,d){for(const e of n.children){if(/^(SECTION|HEADER|FOOTER|NAV|ASIDE)$/.test(e.tagName)||d>1&&e.tagName==='DIV'&&e.innerText?.trim()&&n.tagName==='MAIN')Z.push(e);else if(d<4)go(e,d+1)}})(root,0)
 const T=e=>(e.innerText||'').replace(/\s+/g,' ').trim(),head=e=>{const h=e.querySelector('h1,h2,h3');return (h&&T(h)||e.getAttribute('aria-label')||T(e)).slice(0,24)}
 const s=Z.map(e=>({id:e.id||'',label:(e.tagName==='HEADER'?'맨 위 · ':e.tagName==='FOOTER'?'맨 아래 · ':'')+head(e),path:path(e),...(/^(HEADER|NAV)$/.test(e.tagName)?{lock:true}:{})}))
 const txt=Z.map(e=>(e.textContent||'').replace(/\s+/g,'')),src=Z.map(e=>[...e.querySelectorAll('img')].map(i=>i.getAttribute('src')).join(' ')+e.innerHTML.match(/url\([^)]*\)/g)),at={},find=v=>{const t=String(v||'').replace(/\{[^}]*\}/g,'').replace(/\s+/g,'');return t.length>1?txt.findIndex(x=>x.includes(t)):-1}
 for(const [k,v] of Object.entries(tpl.t))at[k]=find(v.o??v.v);for(const [k,v] of Object.entries(tpl.i))at[k]=src.findIndex(x=>x.includes(v.v))
 for(const [k,L] of Object.entries(tpl.l)){const c=L.rows.slice(0,3).flatMap(r=>Object.values(r).filter(x=>typeof x==='string'&&/[가-힣]/.test(x))).map(find).filter(x=>x>=0);if(c.length)at[k]=c.sort((a,b)=>c.filter(x=>x===b).length-c.filter(x=>x===a).length)[0]}
 for(const k in at)if(at[k]<0)delete at[k];return {s,seen:[...$gp.seen],at}}'''
# 원본 화면형: 모든 글자를 바꿔 띄운 뒤, 바꾼 글자가 화면 어디에도 없는 자리를 찾는다.
DEAD=r"""tpl=>{const n=s=>s.replace(/\s+/g,''),c=document.body.cloneNode(true);c.querySelectorAll('script,style').forEach(e=>e.remove());const all=n(c.textContent);return Object.entries(tpl.t).filter(([,s])=>!s.j&&!s.a&&!s.off&&!s.g&&!s.tiny&&s.v&&!s.v.includes('{')&&!all.includes(n('가'+s.v))).map(([,s])=>s.v)}"""
async def go():
 ids=sys.argv[1:] or [f[:-5] for f in os.listdir(D) if f[0]!='_']
 async with async_playwright() as p:
  br=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']);b=await br.new_context(viewport={'width':1360,'height':860},reduced_motion='reduce')
  async def rt(r):
   await (r.continue_() if 'localhost' in r.request.url else r.abort())
  await b.route('**/*',rt)
  for id in sorted(ids):
   tpl=json.load(open(D+id+'.json',encoding='utf8'))
   if '/originals/order-' not in json.dumps(tpl['parts']):
    pg=await b.new_page();await pg.goto('http://localhost:4300/t/'+id+'?m=text');await pg.wait_for_timeout(1500);H=await pg.evaluate('document.documentElement.scrollHeight')
    for y in range(0,min(H,20000),500):await pg.evaluate(f'scrollTo(0,{y})');await pg.wait_for_timeout(40)
    dead=await pg.evaluate(DEAD,tpl);f=R+'/trace/'+id+'.json'
    if dead:json.dump({'dead':sorted(set(dead))},open(f,'w',encoding='utf8'),ensure_ascii=False)
    elif os.path.exists(f):os.remove(f)
    print(id,'덮어쓰는 자리',dead);await pg.close();continue
   pg=await b.new_page();await pg.goto('http://localhost:4300/t/'+id);await pg.wait_for_timeout(700)
   r=await pg.evaluate(JS,json.load(open(D+id+'.json',encoding='utf8')));json.dump(r,open(R+'/trace/'+id+'.json','w',encoding='utf8'),ensure_ascii=False,indent=0);print(id,len(r['s']),'구역',len(r['seen']),'자리',' | '.join(x['id']+':'+x['label'] for x in r['s']));await pg.close()
  await br.close()
asyncio.run(go())
