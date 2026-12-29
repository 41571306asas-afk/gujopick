// 편집 화면(격리된 창) 안에서만 실행된다. 누른 글자와 사진이 무엇인지 편집기에 알리고, 편집기가 보낸 값을 화면에 바로 반영한다.
export function bridge(sizer,sizeCss,grow,sz,ordCss){
 const w=window,d=document,gp=w.$gp,Z=gp.D.z||[];let mode='edit',box=null
 const send=(k,v)=>parent.postMessage({gp:k,...v},'*')
 const comment=k=>{const t=d.createTreeWalker(d.body,128),out=[];let n;while(n=t.nextNode())if(n.data==='gp:'+k)out.push(n);return out}
 const put=(k,v)=>{for(const c of comment(k)){while(c.nextSibling&&!(c.nextSibling.nodeType===8&&c.nextSibling.data==='/gp'))c.nextSibling.remove();const f=d.createDocumentFragment();String(v||'\u200b').split('\n').forEach((x,i)=>{if(i)f.append(d.createElement('br'));f.append(x)});c.after(f)}}
 const swap=(a,b)=>{if(!a||a===b)return;const t=d.createTreeWalker(d.body,4,{acceptNode:n=>/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName)?2:1}),A=a.replace(/\s+/g,' ').trim();let n;const all=[];while(n=t.nextNode())all.push(n);for(const n of all){if(n.data.replace(/\s+/g,' ').trim()===A)n.data=b;else if(a.length>3&&n.data.includes(a))n.data=n.data.split(a).join(b)}}
 // 누른 자리의 글자. 겹친 장식 아래 있는 글자도 찾는다.
 const textAt=(x,y,stack)=>{for(const e of stack)for(const n of e.childNodes)if(n.nodeType===3&&n.data.trim()&&n.data!=='\u200b'){const r=d.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())if(x>=q.left-3&&x<=q.right+3&&y>=q.top-3&&y<=q.bottom+3)return n}return null}
 const keyOf=n=>{for(let p=n.previousSibling;p;p=p.previousSibling)if(p.nodeType===8){if(p.data==='/gp')return null;const m=/^gp:(.+)$/.exec(p.data);if(m)return m[1]}return null}
 const zoneOf=e=>{for(let p=e;p&&p!==d.body;p=p.parentElement){if(p.dataset?.gps!==undefined)return +p.dataset.gps;for(let i=0;i<Z.length;i++)if(Z[i]&&p.matches(Z[i]))return i}return -1}
 const back=e=>{const m=/url\(["']?([^"')]+)/.exec(getComputedStyle(e).backgroundImage||'');return m?m[1]:null}
 // 영상이나 3D 위에 얹은 제목은 누르면 아래로 통과하게 만들어져 있다(pointer-events:none). 찾는 동안만 잡히게 하고, 투명해서 안 보이는 것은 뺀다.
 const lift=d.createElement('style');lift.textContent='[data-gpn]{pointer-events:auto!important}';d.head.append(lift);const off=v=>{if(lift.sheet)lift.sheet.disabled=v};off(true)
 let marked=0;const mark=now=>{if(!now&&Date.now()-marked<900)return;for(const e of d.body.getElementsByTagName('*')){const no=getComputedStyle(e).pointerEvents==='none';if(no!==e.hasAttribute('data-gpn'))e.toggleAttribute('data-gpn',no)}marked=Date.now()}
 const clear=e=>{let o=1;for(let p=e;p&&p!==d.documentElement;p=p.parentElement)o*=+getComputedStyle(p).opacity;return o>.05}
 const under=(x,y,now)=>{mark(now);off(false);const L=d.elementsFromPoint(x,y);off(true);return L.filter(e=>!e.closest('#gp-hint,#gp-grab')&&(!e.closest('[data-gpn]')||clear(e)))}
 // 낱말마다 쪼개 움직이는 글이나 계산된 금액은 감싼 글로 찾는다.
 const around=n=>{const out=[];for(let p=n.parentElement,i=0;p&&p!==d.body&&i<8;p=p.parentElement,i++){const t=(p.textContent||'').replace(/\s+/g,' ').trim();if(t.length>500)break;if(t!==out.at(-1))out.push(t)}return out}
 const look=(x,y,now)=>{
  const stack=under(x,y,now),n=textAt(x,y,stack),pic=stack.find(e=>e.tagName==='IMG'||e.tagName==='VIDEO'||e!==d.body&&e!==d.documentElement&&back(e)),top=n?n.parentElement:pic||stack[0];if(!top)return null
  const card=top.closest('[data-gpr]'),law=top.closest('#gp-law'),r=(n?(()=>{const g=d.createRange();g.selectNodeContents(n.parentElement);return g})():top).getBoundingClientRect()
  return {el:top,data:{x,y,law:!!law,text:n?n.data.replace(/\s+/g,' ').trim():'',full:n?(n.parentElement.innerText||'').trim().slice(0,400):'',up:n&&now?around(n):[],key:n?keyOf(n):null,img:!n&&pic?{tag:pic.tagName,key:pic.dataset.gpi||null,src:pic.tagName==='IMG'?pic.getAttribute('src'):pic.tagName==='VIDEO'?'':back(pic)}:null,under:n&&pic&&pic.tagName==='IMG'?{key:pic.dataset.gpi||null,src:pic.getAttribute('src')}:null,zone:zoneOf(top),card:card?{g:card.dataset.gpr.split('.')[0],i:[...card.parentElement.children].filter(z=>z.dataset?.gpr).indexOf(card)}:null,rect:{l:r.left,t:r.top,w:r.width,h:r.height}}}
 }
 const hint=d.createElement('div');hint.id='gp-hint';hint.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;border:2px dashed #2563eb;border-radius:4px;display:none';d.documentElement.append(hint)
 const frame=r=>{hint.style.display=r?'block':'none';if(r)Object.assign(hint.style,{left:r.l-4+'px',top:r.t-4+'px',width:r.w+8+'px',height:r.h+8+'px'})}
 // 크기 조절. 구역은 견본의 구역 목록에서 찾고, 목록에 없으면 가장 가까운 section 으로 본다.
 const part=e=>{for(let p=e;p&&p!==d.body;p=p.parentElement)if(p.dataset?.gps!==undefined||Z.some(z=>z&&p.matches(z)))return p;return e.closest?.('section,footer,header')||null}
 const S=sizer(w,send,{css:sizeCss,grow,stack:(x,y)=>under(x,y),zone:part,sz})
 w.addEventListener('mousemove',e=>{if(mode!=='edit'||S.grab(e))return;const l=look(e.clientX,e.clientY);frame(l&&(l.data.text||l.data.img)?l.data.rect:null)},true)
 w.addEventListener('scroll',()=>frame(null),true)
 w.addEventListener('click',e=>{
  if(S.grab(e)){e.preventDefault();e.stopImmediatePropagation();return}
  if(mode==='size'){e.preventDefault();e.stopImmediatePropagation();S.pick(e.clientX,e.clientY);return}
  if(mode==='edit'){e.preventDefault();e.stopImmediatePropagation();const l=look(e.clientX,e.clientY,1);if(l)send('pick',{...l.data,W:innerWidth,H:innerHeight});return}
  const a=e.target.closest?.('a[href]');if(!a)return;const u=a.getAttribute('href')
  if(/^#[^/]/.test(u)&&!e.defaultPrevented){setTimeout(()=>{if(e.defaultPrevented)return;d.getElementById(decodeURIComponent(u.slice(1)))?.scrollIntoView({behavior:'smooth'})});e.preventDefault()}else if(!/^#/.test(u))e.preventDefault()
 },true)
 for(const k of ['submit','dblclick'])w.addEventListener(k,e=>{if(mode!=='browse'){e.preventDefault();e.stopImmediatePropagation()}},true)
 for(const k of ['dragstart'])w.addEventListener(k,e=>e.preventDefault(),true)
 w.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&/^[zys]$/i.test(e.key)&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)){e.preventDefault();send('key',{key:e.key.toLowerCase(),shift:e.shiftKey})}})
 w.addEventListener('message',e=>{
  if(e.source!==parent||!e.data?.gp)return;const m=e.data
  if(/^size-/.test(m.gp))return S.on(m)
  if(m.gp==='mode'){mode=m.mode;frame(null)}
  if(m.gp==='text'){if(comment(m.key).length)put(m.key,m.value);else swap(m.old,m.value)}
  if(m.gp==='swap')swap(m.a,m.b)
  if(m.gp==='css'){const s=d.getElementById(m.id)||d.head.appendChild(Object.assign(d.createElement('style'),{id:m.id}));s.textContent=m.css}
  if(m.gp==='order')tellOrder()
  if(m.gp==='child')d.querySelector(m.q)?.children[m.k-1]?.scrollIntoView({block:'start'})
  if(m.gp==='by')scrollBy({top:m.y,behavior:'instant'})
  if(m.gp==='scroll')scrollTo({top:m.y,behavior:'instant'})
  if(m.gp==='zone'){const e=d.querySelector(Z[m.i]||`[data-gps="${m.i}"]`);if(e){e.scrollIntoView({block:'start'});if(m.up)scrollBy(0,-m.up);setTimeout(()=>{const r=e.getBoundingClientRect();frame({l:r.left+6,t:r.top+6,w:r.width-12,h:r.height-12});setTimeout(()=>frame(null),1200)},60)}}
 })
 let t=0;w.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>send('at',{y:scrollY}),80)},{passive:true})
 // 구역 순서. 한 묶음에 나란히 놓인 구역만 옮길 수 있다. 첫 화면, 메뉴, 맨 아래는 그대로 둔다.
 const free=e=>!/^(HEADER|NAV|FOOTER|DIALOG|ASIDE|SCRIPT|STYLE)$/.test(e.tagName)&&e.id!=='gp-law'&&/^(static|relative)$/.test(getComputedStyle(e).position),tall=e=>e.getBoundingClientRect().height
 const order=()=>{
  const was=d.getElementById('gp-ord');if(was)was.media='not all'
  try{
   const zone=new Map();Z.forEach((z,i)=>{const e=d.querySelector(z||`[data-gps="${i}"]`);if(e&&!zone.has(e))zone.set(e,i)})
   const name=e=>((e.querySelector('h1,h2,h3')||{}).innerText||(e.querySelector('img[alt]')||{}).alt||'사진과 글').replace(/\s+/g,' ').trim().slice(0,24)
   // 후보마다 옮길 수 있는 덩어리를 세어 가장 많은 곳을 쓴다. 구역 표시가 없는 큰 덩어리(상품 목록 등)에는 이름을 붙인다.
   const look=P=>{
    if(getComputedStyle(P).display!=='block')return null;const K=[...P.children],flow=K.filter(e=>{const c=getComputedStyle(e);return c.display!=='none'&&/^(static|relative|sticky)$/.test(c.position)})
    const body=flow.filter(e=>e.id!=='gp-law'&&e.tagName!=='FOOTER'),last=P===d.body?body.at(-1):null,lead=flow.find(e=>free(e)&&tall(e)>150),top=lead&&lead.getBoundingClientRect().top+scrollY<innerHeight*.9?lead:null
    const list=K.filter(e=>zone.has(e)).map(e=>({z:zone.get(e),k:K.indexOf(e)+1,m:free(e)&&e!==top,...(getComputedStyle(e).display==='none'?{h:true}:{})})),rest=flow.filter(e=>!zone.has(e)&&free(e)&&tall(e)>150&&e!==top&&e!==last)
    return {P,K,flow,rest,list:[...list,...rest.map(e=>({z:-K.indexOf(e)-1,k:K.indexOf(e)+1,m:true,n:name(e)}))]}
   }
   const all=[...new Set([d.body,...[...zone.keys()].map(e=>e.parentElement)])].map(look).filter(Boolean),deep=all.flatMap(x=>x.rest).map(look).filter(Boolean),many=x=>x.list.filter(y=>y.m&&!y.h).length,best=[...all,...deep].sort((a,b)=>many(b)-many(a))[0];if(!best||many(best)<2)return null
   const {P,K,flow,list}=best,q=S.path(P),o=K.map((_,i)=>i+1),shape=()=>flow.map(e=>{const r=e.getBoundingClientRect();return [r.left,r.width,r.height]}).concat([[0,0,tall(P)]]),a=shape(),st=d.head.appendChild(d.createElement('style'));let b
   try{st.textContent=ordCss({q,o});b=shape()}finally{st.remove()}
   return {q,n:K.length,ok:a.every((v,i)=>v.every((x,j)=>Math.abs(x-b[i][j])<=(i===a.length-1?6:2))),list}
  }finally{if(was)was.media=''}
 }
 const tellOrder=()=>{let o=null;try{o=order()}catch{}send('order',{o})};let ot=0;w.addEventListener('resize',()=>{clearTimeout(ot);ot=setTimeout(tellOrder,300)})
 const ready=()=>setTimeout(()=>send('ready',{h:d.documentElement.scrollHeight}),60);d.readyState==='complete'?ready():w.addEventListener('load',ready);setTimeout(ready,2500)
}
