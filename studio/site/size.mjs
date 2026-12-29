// 고객이 끌어서 바꾼 크기. 견본의 코드와 모양은 그대로 두고, 바꾼 자리만 맨 뒤 스타일로 덮는다.
// 문서에는 sz:{p:{자리:값},m:{자리:값},g:{p,m}} 로 남긴다. p 는 PC(901px 이상), m 은 모바일, g 는 전체 글자 배율이다.
// 값: z 배율(글자, 단추, 크기가 정해진 사진) · w 너비% r 가로세로비 f 가로로 나란한 자리 s 늘어나지 않게 o 잘라 채우기(사진) · a b 위아래 여백px v 최소 높이vh(배경 구역) · x y 옮긴 거리 i 겹칠 때 순서 t 순서를 매길 수 있게(글자, 사진)
const NODE='[a-z][a-z0-9]{0,20}(?:\\.[A-Za-z_][\\w-]{0,50})?(?::nth-(?:last-)?of-type\\(\\d{1,3}\\))?',ID='#[A-Za-z_가-힣][\\w가-힣-]{0,60}'
export const SPOT=new RegExp(`^(?:${ID}|body)(?: > ${NODE}){0,24}$`)
const LIM={z:[.4,3],w:[10,100],r:[.15,12],a:[0,600],b:[0,600],v:[5,300],x:[-1600,1600],y:[-2500,2500],i:[1,3]}
const num=(v,[a,b])=>{const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?Math.round(Math.min(b,Math.max(a,n))*1000)/1000:undefined}
// 저장하기 전에 항상 거친다. 모르는 자리 이름이나 값은 버리므로 스타일에 다른 코드가 섞일 수 없다.
export function cleanSize(raw,ok=()=>true){
 const out={};if(!raw||typeof raw!=='object')return {}
 for(const k of ['p','m']){
  const o={};let n=0
  for(const [q,x] of Object.entries(raw[k]&&typeof raw[k]==='object'?raw[k]:{})){
   if(n>=150||q.length>400||!SPOT.test(q)||!x||typeof x!=='object'||!ok(q))continue
   const v={};for(const c in LIM){const y=num(x[c],LIM[c]);if(y!==undefined)v[c]=y}
   for(const c of ['f','o','s'])if(x[c]===1&&(v.w!==undefined||v.r!==undefined||v.z!==undefined))v[c]=1
   if(v.x===undefined&&v.y===undefined)delete v.i;else if(x.t===1)v.t=1
   if(Object.keys(v).length){o[q]=v;n++}
  }
  if(n)out[k]=o
 }
 const g={};for(const k of ['p','m']){const v=num(raw.g?.[k],[.8,1.3]);if(v!==undefined&&v!==1)g[k]=v}
 if(Object.keys(g).length)out.g=g
 return Object.keys(out).length?{sz:out}:{}
}
// 섹션 모양을 바꾸거나 섹션을 지우면 그 안에서 바꾼 크기는 자리가 달라지므로 함께 버린다.
export const dropSize=(sz,id)=>{if(!sz)return sz;const o={...sz};for(const k of ['p','m'])if(o[k])o[k]=Object.fromEntries(Object.entries(o[k]).filter(([q])=>q!=='#'+id&&!q.startsWith('#'+id+' ')));return o}
// 아래 세 함수는 글자로 바꿔 화면 안에 넣어 실행하므로 바깥 것을 쓰지 않는다.
export function sizeCss(sz){
 if(!sz)return ''
 const one=(q,x,g,u)=>{
  const a=[]
  if(x.z!==undefined)a.push('zoom:'+x.z+'!important','overflow-wrap:break-word','--gpz:'+x.z)
  // 자리 옮기기. 화면이 좁아지면 옮긴 거리도 함께 줄고, 글자를 키워도 옮긴 거리는 그대로다.
  if(x.x!==undefined||x.y!==undefined){const l=v=>v?'calc('+v+'*'+u+'/var(--gpz,1))':'0px';a.push('translate:'+l(x.x)+' '+l(x.y)+'!important','z-index:'+(x.i||2)+'!important');if(x.t)a.push('position:relative!important')}
  if(x.w!==undefined)a.push('width:'+x.w+'%!important','max-width:none!important','margin-inline:auto!important','justify-self:center!important');if(x.f)a.push('flex:0 0 auto!important');if(x.s)a.push('align-self:center!important')
  if(x.r!==undefined)a.push('aspect-ratio:'+x.r+'!important','height:auto!important','min-height:0!important','max-height:none!important');if(x.o)a.push('object-fit:cover!important')
  if(x.a!==undefined)a.push('padding-top:'+x.a+'px!important');if(x.b!==undefined)a.push('padding-bottom:'+x.b+'px!important')
  if(x.v!==undefined)a.push('min-height:'+x.v+'vh!important','height:auto!important','max-height:none!important')
  return q+'{'+a.join(';')+'}'+(x.z!==undefined&&g?q+'[data-gpz]{zoom:'+Math.round(x.z*g*1000)/1000+'!important;--gpz:'+Math.round(x.z*g*1000)/1000+'}':'')
 }
 const set=(k,u)=>{const g=sz.g&&sz.g[k],L=Object.entries(sz[k]||{});return (L.some(([,x])=>x.x)?'html{overflow-x:hidden!important}body{overflow-x:clip!important}':'')+(g?':where([data-gpz]){zoom:'+g+'!important;--gpz:'+g+'}':'')+L.map(([q,x])=>one(q,x,g,u)).join('')}
 const p=set('p','min(1px,.069444vw)'),m=set('m','min(1.1px,.25641vw)')
 return (p?'@media(min-width:901px){'+p+'}':'')+(m?'@media(max-width:900px){'+m+'}':'')
}
// 옮긴 것이 다른 폭의 화면에서 밖으로 나가면 안으로 당긴다. 자리를 옮긴 홈페이지의 손님 화면에서만 실행한다.
export function hem(d,K){
 const W=d.defaultView,done=[],ink=e=>{if(/^(IMG|VIDEO)$/.test(e.tagName)||e.querySelector('img'))return e.getBoundingClientRect();const g=d.createRange();g.selectNodeContents(e);return g.getBoundingClientRect()}
 const go=()=>{
  const w=d.documentElement.clientWidth,set=(e,v)=>v?e.style.setProperty('translate',v,'important'):e.style.removeProperty('translate');for(const e of done.splice(0))set(e)
  for(const q of K[W.innerWidth>900?'p':'m']||[])for(const e of d.querySelectorAll(q)){
   const was=e.style.transition;e.style.setProperty('transition','none','important');const t=(W.getComputedStyle(e).translate||'').split(' '),x=parseFloat(t[0]),a=ink(e);set(e,'0px '+(t[1]||'0px'));const h=ink(e),m=a.left-h.left,out=a.width&&h.left>=-1&&h.right<=w+1?a.right>w+1?Math.max(0,w-Math.min(16,w-h.right)-h.right):a.left<-1?Math.min(0,Math.min(16,h.left)-h.left):null:null
   set(e);if(x&&m&&out!==null){set(e,x*out/m+'px '+(t[1]||'0px'));done.push(e)}
   e.getBoundingClientRect();e.style.transition=was
  }
 }
 let n=0;W.addEventListener('resize',()=>{clearTimeout(n);n=setTimeout(go,120)});W.addEventListener('load',go);go()
}
export const hemRun=(sz,nonce)=>{const K={};for(const k of ['p','m']){const L=Object.entries(sz?.[k]||{}).filter(([,v])=>v.x).map(([q])=>q);if(L.length)K[k]=L}return Object.keys(K).length?`<script${nonce}>(${hem.toString().replaceAll('</','<\\/')})(document,${JSON.stringify(K).replaceAll('<','\\u003c')})</script>`:''}
// 전체 글자 배율을 쓸 때만 실행한다. 글자를 직접 가진 가장 바깥 요소에 표시를 붙이고, 나중에 그려지는 글자도 따라가며 붙인다.
export function grow(d){
 if(d.gpGrow)return;d.gpGrow=1
 const W=d.defaultView,skip=/^(SCRIPT|STYLE|NOSCRIPT|SVG|CANVAS|IFRAME|TEMPLATE|VIDEO|BR)$/i
 const has=e=>{if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName))return true;for(const n of e.childNodes)if(n.nodeType===3&&n.data.trim()&&n.data!=='\u200b')return true;return false}
 const flat=e=>{for(const c of e.children)if(!skip.test(c.tagName)&&(!/^(inline|none|contents)/.test(W.getComputedStyle(c).display)||!flat(c)))return false;return true}
 const go=e=>{if(e.nodeType!==1||skip.test(e.tagName)||/^gp-/.test(e.id)||e.hasAttribute('data-gpz'))return;if(has(e)&&flat(e)){e.setAttribute('data-gpz','');return}for(const c of e.children)go(c)}
 go(d.body)
 new W.MutationObserver(L=>{for(const m of L)for(const n of m.addedNodes){const e=n.nodeType===1?n:n.nodeType===3&&n.data.trim()?n.parentElement:null;if(e&&e.isConnected&&!(e.parentElement&&e.parentElement.closest('[data-gpz],#gp-law')))go(e)}}).observe(d.body,{childList:true,subtree:true})
}
// 편집 화면 안에서 고르고 끄는 도구. say(이름,값)으로 편집기에 알리고, on(말)으로 편집기의 말을 듣는다.
// o: css=sizeCss, grow, stack(x,y) 누른 자리에 겹친 요소, zone(요소) 구역 요소, cls 견본을 우리가 그린 경우(이름표로 자리를 적는다)
export function sizer(w,say,o){
 const d=w.document,R=v=>Math.round(v*1000)/1000,G=e=>w.getComputedStyle(e),touch=!w.matchMedia('(hover:hover)').matches
 let sz=o.sz?JSON.parse(JSON.stringify(o.sz)):{},mode='edit',pad=0,cur=null,drag=null,over=null,raf=0,hold=null,hush=0
 // ---- 틀과 손잡이. 견본의 모양이 섞이지 않게 따로 떼어 그린다.
 const host=d.createElement('div');host.id='gp-grab';host.style.cssText='all:initial;position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647'
 const S=host.attachShadow({mode:'open'});S.innerHTML='<style>*{box-sizing:border-box}[hidden]{display:none!important}.f{position:fixed;pointer-events:none;border:2px solid #2563eb;border-radius:3px;box-shadow:0 0 0 1px #ffffffb0}.f.z{border-style:dashed}.g{position:fixed;pointer-events:none;background:#ff2d78}.gx{width:1px;top:0;bottom:0}.gy{height:1px;left:0;right:0}.t{position:fixed;pointer-events:none;background:#2563eb;color:#fff;font:700 15px/1 system-ui,sans-serif;padding:8px 11px;border-radius:9px;white-space:nowrap}button{all:unset;box-sizing:border-box;position:fixed;touch-action:none;cursor:nwse-resize!important;background:#2563eb;border:3px solid #fff;box-shadow:0 2px 9px #0008;-webkit-user-select:none;user-select:none}button::after{content:"";position:absolute;inset:-13px}.c{width:24px;height:24px;margin:-12px;border-radius:50%}.b{width:58px;height:18px;margin:-9px -29px;border-radius:9px;cursor:ns-resize!important}.dot{width:18px;height:18px;margin:-9px}.dot::after{inset:-7px}button.m{background:none;border:0;box-shadow:none;cursor:move!important}button.m::after{content:none}button.p{width:32px;height:32px;margin:-16px;border-radius:50%;cursor:move!important;display:grid;place-items:center;color:#fff}button.p::after{inset:-7px}button.p svg{width:18px;height:18px;pointer-events:none}button:focus-visible{outline:3px solid #ffd43b}</style><button class="m" type="button" tabindex="-1" aria-hidden="true" hidden></button><div class="g gx" hidden></div><div class="g gy" hidden></div><div class="f" hidden></div><div class="t" hidden></div><button class="c" type="button" aria-label="크기 끌어서 바꾸기" hidden></button><button class="b" type="button" aria-label="높이 끌어서 바꾸기" hidden></button><button class="c dot" type="button" tabindex="-1" aria-label="크기 끌어서 바꾸기" hidden></button><button class="p" type="button" aria-label="끌어서 자리 옮기기" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg></button>'
 d.documentElement.append(host)
 const [GX,GY,F,T]=S.querySelectorAll('div'),[M,C,B,D,P]=S.querySelectorAll('button'),style=d.createElement('style'),calm=d.createElement('style'),room=d.createElement('style');style.id='gp-size';calm.textContent='*,*::before,*::after{transition:none!important;scroll-behavior:auto!important}'
 d.getElementById('gp-size')?.remove();d.documentElement.append(style);if(o.sz){if(sz.g)o.grow(d);style.textContent=o.css(sz)}
 const dev=()=>w.innerWidth>900?'p':'m',paint=()=>{if(sz.g)o.grow(d);style.textContent=o.css(sz)},raw=q=>sz[dev()]?.[q]
 // 한 자리에 크기와 옮긴 거리가 함께 적힌다. ent 는 크기만, mov 는 거리만 읽는다.
 const ent=q=>{const {x,y,i,t,...v}=raw(q)||{};return Object.keys(v).length?v:undefined},mov=q=>{const v=raw(q);return v&&(v.x!==undefined||v.y!==undefined)?{x:v.x||0,y:v.y||0,i:v.i||2,...(v.t?{t:1}:{})}:undefined}
 const lay=(q,v)=>{const k=dev();sz={...sz,[k]:{...sz[k]}};if(v&&Object.keys(v).length)sz[k][q]=v;else delete sz[k][q]},put=(q,v)=>lay(q,{...v,...mov(q)}),slide=(q,v)=>lay(q,{...ent(q),...v})
 const still=fn=>{const mine=!calm.isConnected;if(mine)d.documentElement.append(calm);try{return fn()}finally{if(mine&&!drag&&mode!=='size')calm.remove()}}
 // ---- 자리 이름: 구역 이름표나 몸통에서 내려오는 순서로 적는다. any 는 같은 모양으로 되풀이되는 것을 모두 가리킨다.
 const FLUX=/^(is-|has-|js-|in$|on$|out$|off$|sel$|hid$|flat$|plain$|blank|active|show|open|visible|current|selected|reveal|animat|gp)/,NAME=/^[A-Za-z_][\w-]{0,50}$/
 const names=e=>[...e.classList].filter(c=>NAME.test(c)&&!FLUX.test(c)),kin=e=>e.parentElement?[...e.parentElement.children].filter(x=>x.tagName===e.tagName):[e],sign=e=>names(e).join('.')
 const twins=e=>{const s=sign(e);return kin(e).filter(x=>sign(x)===s)}
 const step=(e,any)=>{
  const t=e.tagName.toLowerCase(),L=kin(e);if(L.length<2)return t
  if(any&&twins(e).length>1){const c=names(e).find(c=>L.every(x=>x.classList.contains(c)===(sign(x)===sign(e))))||names(e)[0];return L.length===twins(e).length||!c?t:t+'.'+c}
  if(o.cls){const c=names(e).find(c=>L.filter(x=>x.classList.contains(c)).length===1);if(c)return t+'.'+c}
  // 비어 있는 칸은 편집 화면에만 있다. 그 뒤에 있는 것은 끝에서부터 센다.
  const i=L.indexOf(e),gap=x=>x.matches('.blank-t,.is-empty,[data-gpx]');if(o.cls&&L.slice(0,i).some(gap)&&!L.slice(i).some(gap))return t+':nth-last-of-type('+(L.length-i)+')'
  return t+':nth-of-type('+(i+1)+')'
 }
 const own=p=>p.id&&/^[A-Za-z_가-힣][\w가-힣-]{0,60}$/.test(p.id)&&d.querySelectorAll('#'+p.id).length===1
 // top: 되풀이되는 묶음 가운데 하나. 주면 그 안에서는 순서를 적지 않아 같은 모양을 모두 가리킨다.
 const path=(e,top)=>{
  const out=[];let low=!!top;for(let p=e;p&&p!==d.body;p=p.parentElement){if(!low&&own(p)){out.unshift('#'+p.id);return out.join(' > ')}out.unshift(step(p,low));if(p===top)low=false}
  return ['body',...out].join(' > ')
 }
 const tops=e=>{const out=[];for(let p=e;p&&p!==d.body;p=p.parentElement){if(zone(p)===p||/^(SECTION|HEADER|FOOTER|MAIN)$/.test(p.tagName))break;if(twins(p).length>1)out.unshift(p)}return out}
 const all=q=>{try{return [...d.querySelectorAll(q)]}catch{return []}}
 // ---- 누른 자리에서 무엇을 고를지
 const bare=n=>n.data.trim()&&n.data!=='\u200b'
 const textAt=(x,y,L)=>{for(const e of L)for(const n of e.childNodes)if(n.nodeType===3&&bare(n)){const r=d.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())if(x>=q.left-3&&x<=q.right+3&&y>=q.top-3&&y<=q.bottom+3)return n}return null}
 const back=e=>/url\(/.test(G(e).backgroundImage||''),solid=e=>{const m=/^rgba?\(([^)]+)\)/.exec(G(e).backgroundColor),a=m?m[1].split(/[ ,/]+/):[];return m&&(a.length<4||+a[3]>.9)}
 const line=e=>/^inline/.test(G(e).display),flat=e=>[...e.children].every(c=>/^(BR|svg|IMG|I)$/i.test(c.tagName)||line(c)&&flat(c)),long=e=>(e.textContent||'').trim().length
 const boxy=e=>{const s=G(e);return e.tagName==='BUTTON'||e.tagName==='A'&&(parseFloat(s.paddingTop)+parseFloat(s.paddingBottom)>=8&&(solid(e)||parseFloat(s.borderTopWidth)>0||s.backgroundImage!=='none'))}
 const wordOf=e=>{
  const b=e.closest('button,a');if(b&&long(b)<=40&&boxy(b)&&b!==d.body)return [b,'단추']
  const t=e.closest('h1,h2,h3,h4,h5,h6,p');if(t&&long(t)<=900)return [t,'글자']
  let r=e;while(line(r)&&!/^(A|LABEL|BUTTON)$/.test(r.tagName)&&r.parentElement&&r.parentElement!==d.body&&flat(r.parentElement))r=r.parentElement
  return [r,'글자']
 }
 // 구역 밖 여백을 누르면 같은 높이에 있는 구역을 고른다.
 const level=y=>{let e=d.body;for(let i=0;i<8&&e;i++){const K=[...e.children].filter(c=>{const r=rect(c),p=G(c).position;return r.top<=y&&r.bottom>=y&&r.width>=w.innerWidth*.5&&!/fixed|absolute/.test(p)&&c!==host});const z=K.find(c=>zone(c)===c);if(z)return z;if(!K[0]&&i){const far=c=>{const r=rect(c);return Math.max(r.top-y,y-r.bottom)};return [...e.children].filter(c=>zone(c)===c&&far(c)<240).sort((a,b)=>far(a)-far(b))[0]||(zone(e)===e?e:null)}e=K[0]}return null}
 const at=(x,y)=>{
  const L=o.stack(x,y).filter(e=>e!==host);if(!L.length)return null;if(L[0].closest('#gp-law'))return {law:1}
  const n=textAt(x,y,L);if(n&&!n.parentElement.closest('svg,[data-add],.is-empty,.none,[data-gpx]')&&!(o.cls&&n.parentElement.closest('.tile'))){const [e,name]=wordOf(n.parentElement);return {kind:'text',el:e,name}}
  for(const e of L){if(e===d.body||e===d.documentElement)break;if(e.tagName==='IMG'||back(e)&&zone(e)!==e)return {kind:'photo',el:e,name:'사진'};if(solid(e))break}
  const z=(L[0]===d.body||L[0]===d.documentElement?null:zone(L[0]))||level(y);return z?{kind:'zone',el:z,name:'배경'}:null
 }
 // ---- 재기
 // 구역. 견본에 구역 표시가 없으면 화면 폭을 채우는 가장 바깥 묶음을 구역으로 본다.
 const fits=e=>{const r=rect(e);return r.height<=w.innerHeight*2.2&&r.height>20&&r.width>=w.innerWidth*.6}
 const zone=e=>{const z=o.zone(e);if(z)return z;let b=null;for(let p=e;p&&p!==d.body&&p!==d.documentElement;p=p.parentElement)if(fits(p))b=p;return b}
 const rect=e=>e.getBoundingClientRect(),near=(a,b,t=3)=>Math.abs(a-b)<=t
 const area=()=>{if(!cur)return null;if(cur.kind==='text'&&cur.name==='글자'){const r=d.createRange();r.selectNodeContents(cur.el);const q=r.getBoundingClientRect();if(q.width)return q}return rect(cur.el)}
 const test=(q,v,fn,how=put)=>{const keep=sz;how(q,v);paint();try{return fn()}finally{sz=keep;paint()}}
 const without=(Q,fn)=>{const keep=sz;for(const q of Q)if(ent(q))put(q,null);paint();try{return fn()}finally{sz=keep;paint()}} // 이 자리에 걸어 둔 크기만 빼고 잰다
 // 사진: 틀이 되는 요소를 바깥부터 찾아 실제로 크기를 바꿔 보고, 화면이 뜻대로 바뀌는 방법만 쓴다.
 const frames=img=>{const out=[img];let r=rect(img);for(let p=img.parentElement,i=0;p&&p!==d.body&&i<5&&!/^(SECTION|MAIN|HEADER|FOOTER|ARTICLE|UL|OL|NAV)$/.test(p.tagName);p=p.parentElement,i++){const q=rect(p),clip=/hidden|clip/.test(G(p).overflow)&&q.width<=r.width+2&&q.height<=r.height+2;if(!clip&&!(near(q.width,r.width,6)&&near(q.height,r.height,6))||zone(p)===p)break;out.push(p);r=q}return out.reverse()}
 const probePhoto=img=>{
  let best=null;const iw=rect(img).width,ih=rect(img).height
  for(const e of frames(img)){
   const q=path(e),r=rect(e),W=r.width,H=r.height,can={};if(W<16||H<16)continue
   const box=G(e.parentElement),f=/flex/.test(box.display)&&/^row/.test(box.flexDirection)?{f:1}:{},fit=e.tagName==='IMG'&&G(e).objectFit==='fill'?{o:1}:{},clip=e!==img&&/hidden|clip/.test(G(e).overflow)
   const wide=k=>near(rect(e).width,W*k,4)&&near(rect(img).width,iw*k,5),high=k=>near(rect(e).height,H*k,5)&&(near(rect(img).height,ih*k,6)||clip&&rect(img).height>=H*k-4)
   for(const v of [{},{s:1}]){ // 옆 칸 높이에 맞춰 늘어나는 자리는 늘어나지 않게 하고 다시 본다
    if(!can.c&&test(q,{z:.8,...v},()=>wide(.8)&&high(.8)))Object.assign(can,{c:'z',x:v})
    if(!can.c&&test(q,{z:.8,r:R(W/H),...fit,...v},()=>wide(.8)&&high(.8)))Object.assign(can,{c:'z',keep:1,x:{...fit,...v}}) // 높이만 화면에 묶인 자리
    if(!can.c){const pw=rect(e.parentElement).width,full=test(q,{w:100,r:R(W/H),...f,...fit,...v},()=>rect(e).width),w0=W/full*100;if(w0<=102&&w0>8&&test(q,{w:Math.min(100,w0)*.8,r:R(W/H),...f,...fit,...v},()=>wide(.8)&&high(.8)&&near(rect(e.parentElement).width,pw,2)))Object.assign(can,{c:'w',x:{...f,...fit,...v}})}
    const x=can.x||v,tall=k=>test(q,{r:R(W/H/k),...fit,...x},()=>near(rect(e).width,W,4)&&high(k));if(!can.b&&tall(.8)&&tall(1.2)){can.b='r';can.x={...x,...fit}}
   }
   const n=!!can.c+!!can.b;if(n&&(!best||n>best.n))best={n,el:e,can};if(n===2)break
  }
  return best
 }
 // 배경 구역: 높이가 정해진 첫 화면은 높이를, 나머지는 위아래 여백을 바꾼다. 화면을 붙잡아 두고 움직이는 영상 구역은 건드리지 않는다.
 const chain=z=>{const out=[];let e=z;for(let i=0;i<4&&e;i++){out.push(e);const K=[...e.children].filter(x=>{const y=G(x);return y.display!=='none'&&!/absolute|fixed/.test(y.position)&&!/^(STYLE|SCRIPT)$/.test(x.tagName)});e=K.length===1?K[0]:null}return out}
 const probeZone=z=>{
  const s=G(z),H=rect(z).height,out={W:rect(z).width,H,el:z,can:{}};if(/^(NAV|DIALOG)$/.test(z.tagName)||/fixed|absolute|sticky/.test(s.position)||H<20)return out
  let film=false;for(const e of [...z.querySelectorAll('*')].slice(0,600)){if(G(e).position==='sticky'&&rect(e).height>w.innerHeight*.6||e.tagName==='CANVAS'&&rect(e).height>w.innerHeight*.6&&H>w.innerHeight*1.6){film=true;break}}
  if(film||H>w.innerHeight*6&&z.querySelector('canvas,video'))return {...out,film:1}
  const q=path(z),nat=test(q,{v:5},()=>rect(z).height)
  if(H-nat>10&&test(q,{v:H*1.1/w.innerHeight*100},()=>near(rect(z).height,H*1.1,4)))return {...out,can:{b:'v'},nat,pt:parseFloat(s.paddingTop),pb:parseFloat(s.paddingBottom)}
  // 여백을 가진 요소: 구역 자신이나 그 안에 하나뿐인 묶음
  let best=null;for(const e of chain(z)){const c=G(e),a=parseFloat(c.paddingTop),b=parseFloat(c.paddingBottom);if(!best||a+b>best.a+best.b+8)best={el:e,a,b}}
  const qb=path(best.el);if(test(qb,{a:best.a+20,b:best.b+20},()=>near(rect(z).height,H+40,4)))return {...out,el:best.el,can:{b:'p'},pt:best.a,pb:best.b}
  return out
 }
 // ---- 고르기
 const kept=(E,has=ent)=>Object.keys(sz[dev()]||{}).filter(q=>{if(!has(q))return false;const L=all(q);return E.some(e=>L.includes(e))}),held=E=>kept(E) // 이 요소에 이미 걸린 크기
 const spots=t=>held(t.kind==='photo'?frames(t.el):t.kind==='zone'?chain(t.el):[t.el])
 const choose=(t,quiet)=>still(()=>{
  drop(1);if(!t||t.law){if(t)say('size-note',{text:'사업자 정보는 읽을 수 있어야 해서 크기를 바꾸지 않습니다.'});return tell()}
  const z=t.kind==='zone'?null:zone(t.el)
  if(t.kind==='photo'){
   const big=z&&rect(t.el).width>=rect(z).width*.92&&rect(t.el).height>=rect(z).height*.92,p=big&&long(z)>1&&without(spots({kind:'zone',el:z}),()=>probeZone(z)).can.b?null:without(spots(t),()=>probePhoto(t.el)) // 구역을 가득 채운 배경 사진은 구역 높이로 다룬다
   const free=!p&&!big&&z&&mover('photo',t.el)
   if(p)cur={...t,el:p.el,can:p.can,back:z,pic:t.el};else if(free)cur={...t,can:{},back:z,pic:t.el};else if(z)t={kind:'zone',el:z,name:'배경',pic:t.el};else return tell()
  }
  if(t.kind==='text')cur={...t,can:{c:'z'},back:z}
  if(t.kind==='zone')cur={...t,back:null,...without(spots(t),()=>probeZone(t.el)),box:t.el}
  cur.q=path(cur.el);cur.any='';cur.n=1;const has=held([cur.el]),one=has.find(q=>all(q).length===1),near0=cur.kind==='zone'?[]:[...has.filter(q=>all(q).length>1).reverse(),...tops(cur.el).map(p=>path(cur.el,p))];if(one)cur.q=one
  // 같은 글자, 같은 사진: 되풀이되는 자리 가운데 지금 크기까지 같은 것만 묶는다.
  if(cur.kind!=='zone'){const r0=rect(cur.el),size=e=>G(e).fontSize+G(e).fontWeight,like=cur.kind==='text'?e=>size(e)===size(cur.el):e=>{const r=rect(e);return near(r.width,r0.width,r0.width*.04+1)&&near(r.height,r0.height,r0.height*.04+1)}
   for(const g of near0){const L=all(g);if(L.length>1&&L.includes(cur.el)&&(ent(g)||L.every(like))){cur.any=g;cur.n=L.length;break}}}
  cur.mv=null;if(cur.kind!=='zone'){const m=mover(cur.kind,cur.kind==='photo'?cur.pic:cur.el);if(m){const one=kept([m.el],mov).find(q=>all(q).length===1);cur.mv={...m,q:one||m.q,any:cur.any&&tops(m.el).map(p=>path(m.el,p)).find(g=>{const L=all(g);return L.length===cur.n&&L.includes(m.el)})||'',i:cur.kind==='text'?3:2}}}
  const alone=ent(cur.q)||cur.mv&&mov(cur.mv.q);cur.wide=!!cur.any&&!alone&&(!!ent(cur.any)||!!(cur.mv?.any&&mov(cur.mv.any))||cur.n>2);base();tell(quiet)
 })
 // ---- 자리 옮기기. 옮길 요소를 바깥부터 찾아 실제로 옮겨 보고, 뜻대로 움직이는 것만 쓴다.
 const ink=(e,kind)=>{if(kind==='text'&&!boxy(e)){const g=d.createRange();g.selectNodeContents(e);const q=g.getBoundingClientRect();if(q.width)return q}return rect(e)}
 // 움직일 수 있는 거리: 구역 안, 화면 안, 잘리는 칸 안
 const reach=(e,r)=>{
  const z=zone(e),q=z?rect(z):{top:0,bottom:w.innerHeight};let l=0,R=w.innerWidth,t=q.top,b=q.bottom
  for(let p=e.parentElement;p&&p!==d.body&&p!==d.documentElement;p=p.parentElement){const s=G(p),c=/paint|strict|content/.test(s.contain)||s.clipPath!=='none',k=rect(p);if(c||s.overflowX!=='visible'){l=Math.max(l,k.left);R=Math.min(R,k.right)}if(c||s.overflowY!=='visible'){t=Math.max(t,k.top);b=Math.min(b,k.bottom)}}
  return {x0:Math.min(0,l-r.left,R-r.right),x1:Math.max(0,l-r.left,R-r.right),y0:Math.min(0,t-r.top,b-r.bottom),y1:Math.max(0,t-r.top,b-r.bottom)} // 칸보다 큰 사진은 칸이 비지 않는 만큼만
 }
 const spot=e=>{const r=rect(e);return [r.left,r.top]}
 const mover=(kind,e0)=>{
  const L=kind==='photo'?frames(e0):[e0],same=p=>long(p)===long(L[0])&&p.getElementsByTagName('img').length===L[0].getElementsByTagName('img').length
  for(let p=L[0].parentElement,i=0;p&&p!==d.body&&i<4&&zone(p)!==p&&!/^(SECTION|MAIN|HEADER|FOOTER)$/.test(p.tagName)&&(same(p)||kind==='photo'&&i<1&&p.children.length===1);p=p.parentElement,i++)L.push(p)
  for(const e of L){
   const s=G(e);if(s.display==='inline'&&!/^(IMG|VIDEO|CANVAS)$/.test(e.tagName)||s.display==='contents')continue
   const had=kept([e],mov);if(!had.length&&s.translate&&s.translate!=='none')continue
   const q=path(e),t=had.some(k=>mov(k).t)||s.position==='static'?1:0,i=kind==='text'?3:2,go=(x,y)=>test(q,{x,y,i,...(t?{t}:{})},()=>spot(e),slide)
   const r=test(q,{x:0,y:0,i,...(t?{t}:{})},()=>ink(e,kind),slide),m=reach(e,r)
   if(m.x1-m.x0<24&&m.y1-m.y0<24){ // 칸을 꽉 채운 사진은 칸을 통째로 옮긴다
    let p=e.parentElement;while(p&&p!==d.body&&G(p).overflowX==='visible'&&G(p).clipPath==='none')p=p.parentElement
    if(p&&p!==d.body&&L.length<8&&!L.includes(p)&&zone(p)!==p&&!/^(SECTION|MAIN|HEADER|FOOTER)$/.test(p.tagName)&&rect(p).width<r.width*1.12+8&&rect(p).height<r.height*1.12+8)L.push(p);continue
   }
   // 안에 띄워 둔 것이 자리를 잃으면 한 겹 바깥을 옮긴다.
   const float=had.length?[]:[...e.getElementsByTagName('*')].slice(0,60).filter(c=>/absolute|fixed/.test(G(c).position)),was=float.map(spot);if(float.length&&test(q,{x:0,y:0,i,...(t?{t}:{})},()=>float.some((c,j)=>spot(c).some((v,k)=>!near(v,was[j][k],2))),slide))continue
   const o=go(0,0),a=go(100,0),b=go(0,100),J=[a[0]-o[0],a[1]-o[1],b[0]-o[0],b[1]-o[1]].map(v=>v/100),D=J[0]*J[3]-J[1]*J[2];if(Math.abs(D)<.02)continue
   return {el:e,q,J,D,t}
  }
  return null
 }
 const mkey=()=>cur.wide&&cur.mv.any?cur.mv.any:cur.mv.q
 const gone=()=>{const m=cur?.mv;if(!m)return {x:0,y:0};return mov(mkey())||kept([m.el],mov).map(mov).at(-1)||{x:0,y:0}}
 const moveTo=(x,y)=>{
  const m=cur.mv,q=mkey();if(q===m.any)for(const k of Object.keys(sz[dev()]||{}))if(k!==q&&mov(k)&&all(k).length&&all(k).every(e=>all(m.any).includes(e)))slide(k,null)
  slide(q,null);const rest=kept([m.el],mov).length,v={x:R(x),y:R(y),i:m.i,...(m.t?{t:1}:{})};if(!v.x&&!v.y&&!rest)v.x=undefined;if(v.x!==undefined)slide(q,v);paint()
 }
 // 끌기 시작할 때 처음 자리, 갈 수 있는 거리, 맞출 줄을 재 둔다.
 const plan=()=>{
  const m=cur.mv,off=gone(),[a,b,c,e]=m.J,at0={x:off.x*a+off.y*c,y:off.x*b+off.y*e},keep=sz,zero={x:0,y:0,i:m.i,...(m.t?{t:1}:{})};let home,lim,X=[],Y=[]
  slide(mkey(),zero);if(mkey()!==m.q&&mov(m.q))slide(m.q,null);paint()
  try{
   home=ink(m.el,cur.kind);lim=reach(m.el,home)
   if(mkey()===m.any)for(const e of all(m.any).slice(0,40)){const r=ink(e,cur.kind);if(e===m.el||!r.width||r.left<-1||r.right>w.innerWidth+1)continue;const k=reach(e,r);lim={x0:Math.max(lim.x0,k.x0),x1:Math.min(lim.x1,k.x1),y0:Math.max(lim.y0,k.y0),y1:Math.min(lim.y1,k.y1)}}
   const z=zone(m.el),zr=z?rect(z):{left:0,width:w.innerWidth},mid=r=>r.left+r.width/2,cy=r=>r.top+r.height/2;X.push([0],[zr.left+zr.width/2-mid(home),zr.left+zr.width/2]);Y.push([0])
   for(const e of z?[...z.querySelectorAll('h1,h2,h3,h4,p,img,button,a')].slice(0,80):[]){if(m.el.contains(e)||e.contains(m.el)||cur.wide&&m.any&&all(m.any).some(k=>k.contains(e)))continue;const r=ink(e,e.tagName==='IMG'?'photo':'text');if(r.width<20||r.height<8||r.right<0||r.left>w.innerWidth||r.width>w.innerWidth*.98)continue
    X.push([r.left-home.left,r.left],[r.right-home.right,r.right],[mid(r)-mid(home),mid(r)]);Y.push([r.top-home.top,r.top],[r.bottom-home.bottom,r.bottom],[cy(r)-cy(home),cy(r)])}
  }finally{sz=keep;paint()}
  return {at0,lim,X,Y,sy:w.scrollY}
 }
 const shift=(g,dx,dy,snap)=>{
  const [a,b,c,e]=cur.mv.J,D=cur.mv.D,cut=(v,p,q)=>Math.min(q,Math.max(p,v)),u=g.at0.x+dx,v=g.at0.y+dy;let x=cut(u,g.lim.x0,g.lim.x1),y=cut(v,g.lim.y0,g.lim.y1);cur.edge=Math.abs(u-x)>60||Math.abs(v-y)>60
  const fit=(L,v,p,q)=>{let k=null;if(snap)for(const o of L)if(Math.abs(o[0]-v)<=snap&&o[0]>=p-.5&&o[0]<=q+.5&&(!k||Math.abs(o[0]-v)<Math.abs(k[0]-v)))k=o;return k}
  const kx=fit(g.X,x,g.lim.x0,g.lim.x1),ky=fit(g.Y,y,g.lim.y0,g.lim.y1);if(kx)x=kx[0];if(ky)y=ky[0];g.gx=kx&&kx[1];g.gy=ky&&ky[1]
  cur.dx=Math.round(x);cur.dy=Math.round(y);moveTo((x*e-y*c)/D,(y*a-x*b)/D)
 }
 const hop=(x,y)=>{if(!cur?.mv)return;const a=gone();still(()=>shift(plan(),x,y,0));const b=gone();if(a.x===b.x&&a.y===b.y)edgeNote();save();tell()},edgeNote=()=>say('size-note',{text:'이 구역 안에서만 옮길 수 있습니다. 구역 순서는 문구 메뉴에서 바꿉니다.'})
 // 처음 크기를 재 둔다. 지금 값은 처음 크기의 몇 배인지로 다룬다.
 const base=()=>without(held([cur.el]),()=>{
  const r=rect(cur.kind==='zone'?cur.box:cur.el);cur.W0=r.width;cur.H0=r.height;cur.sp0=[spill(0),spill(1)]
  if(cur.kind==='text'){const n=[...cur.el.querySelectorAll('*'),cur.el].find(e=>[...e.childNodes].some(x=>x.nodeType===3&&bare(x)))||cur.el;cur.fs=parseFloat(G(n).fontSize)||16}
  if(cur.kind==='photo'&&cur.can.c==='w')cur.w0=Math.min(100,r.width/test(cur.q,{w:100,r:R(r.width/r.height),...cur.can.x},()=>rect(cur.el).width)*100)
  if(cur.kind==='zone'&&cur.can.b){const s=G(cur.el);cur.pt=parseFloat(s.paddingTop);cur.pb=parseFloat(s.paddingBottom);if(cur.can.b==='v')cur.nat=test(cur.q,{v:5},()=>rect(cur.box).height)}
 })
 const now=()=>{
  if(!cur)return {c:1,b:1};const x=ent(cur.wide?cur.any:cur.q)||cur.any&&ent(cur.any)||{};if(cur.kind==='text')return {c:x.z||1,b:1}
  if(cur.kind==='photo'){const c=cur.can.c==='z'?x.z||1:x.w?x.w/cur.w0:1;return {c,b:x.r?cur.W0/cur.H0/x.r:1}}
  return {c:1,b:ent(cur.q)?rect(cur.box).height/cur.H0:1}
 }
 // 배율 → 저장할 값
 const make=(c,b)=>{
  const one=v=>Math.abs(v-1)<.004
  if(cur.kind==='text')return one(c)?null:{z:R(c)}
  if(cur.kind==='photo'){const v={};if(!one(c))v[cur.can.c]=R(cur.can.c==='w'?cur.w0*c:c);if(!one(b)||v.w||v.z&&cur.can.keep)v.r=R(cur.W0/cur.H0/b);return Object.keys(v).length?{...v,...cur.can.x}:null}
  if(one(b))return null;const H=cur.H0*b
  const pads=less=>{const s=cur.pt+cur.pb,k=s?Math.max(0,(s-less)/s):0;return {a:R(cur.pt*k),b:R(cur.pb*k)}}
  if(cur.can.b==='v')return H>=cur.nat?{v:R(H/w.innerHeight*100)}:{v:5,...pads(cur.nat-H)}
  const more=H-cur.H0;return more>=0?{a:R(cur.pt+more/2),b:R(cur.pb+more/2)}:pads(-more)
 }
 const LIMIT=()=>cur.kind==='text'?{c:[Math.min(1,Math.max(.4,10/cur.fs)),3]}:cur.kind==='photo'?{c:[Math.max(.2,24/cur.W0),cur.can.c==='w'?100/cur.w0:3],b:[.4,2.5]}:{b:[.2,Math.max(2,1200/cur.H0)]}
 // 화면 밖으로 넘치거나 칸에 잘리면 더 키우지 않는다.
 const spill=(wide=cur?.wide)=>{
  let n=Math.max(0,d.documentElement.scrollWidth-w.innerWidth);if(cur&&cur.kind!=='zone')for(const e of (wide&&cur.any?all(cur.any).slice(0,12):[cur.el])){
   const r=(()=>{if(cur.kind!=='text')return rect(e);const g=d.createRange();g.selectNodeContents(e);return g.getBoundingClientRect()})(),K=rect(e);if(!r.width)continue
   if(cur.kind==='text')n=Math.max(n,r.right-w.innerWidth,-r.left,Math.min(r.width-K.width,60))
   for(let p=e.parentElement;p&&p!==d.body;p=p.parentElement){const s=G(p);if(s.overflowX==='visible'&&s.overflowY==='visible'||/auto|scroll/.test(s.overflowX+s.overflowY))continue;const q=rect(p);n=Math.max(n,r.right-q.right,q.left-r.left,cur.kind==='text'?Math.max(r.bottom-q.bottom,q.top-r.top):0);break}
  }return n
 }
 const first=()=>cur.kind==='photo'?{...(cur.can.c==='w'?{w:R(cur.w0)}:{z:1}),r:R(cur.W0/cur.H0),...cur.can.x}:{z:1} // 묶음은 바꿨지만 이것만 처음 크기로 둘 때
 const setTo=(which,f)=>{
  const [lo,hi]=LIMIT()[which]||[1,1],v0=now(),q=cur.wide?cur.any:cur.q;f=Math.min(hi,Math.max(lo,f));if(Math.abs(f-1)<.02)f=1
  const go=x=>{const v={...v0,[which]:x};put(q,make(v.c,v.b)||(!cur.wide&&cur.any&&ent(cur.any)?first():null));paint()}
  if(cur.wide)for(const k of Object.keys(sz[dev()]||{}))if(k!==q&&all(k).length&&all(k).every(e=>all(cur.any).includes(e)))put(k,null)
  const was=Math.max(spill(),cur.sp0[+!!cur.wide]);go(f);cur.stuck=false
  if(f>1&&f>v0[which]&&spill()>was+2&&cur.kind!=='zone'){let a=Math.max(1,v0[which]),b=f;for(let i=0;i<6;i++){const m=(a+b)/2;go(m);if(spill()>was+2)b=m;else a=m}go(Math.floor(a*100)/100);cur.stuck=true}
  if(cur.kind==='zone'&&f<v0.b){const h=rect(cur.box).height/cur.H0;if(h>f+.02)cur.stuck=true} // 내용보다 낮게는 줄지 않는다
 }
 const shot=e=>e?{key:e.dataset.gpi||'',src:e.tagName==='IMG'?e.getAttribute('src')||'':(/url\(["']?([^"')]+)/.exec(G(e).backgroundImage||'')||[])[1]||'',i:e.closest('[data-i]')?.dataset.i||'',W:Math.round(rect(e).width),H:Math.round(rect(e).height)}:null
 const tell=quiet=>{const v=cur?now():{},g=sz.g?.[dev()]||1;say('sized',{quiet:!!quiet,kind:cur?.kind||'',name:cur?.name||'',q:cur?.q||'',c:cur?.can?.c?Math.round(v.c*100):0,b:cur?.can?.b?Math.round(v.b*100):0,n:cur?.n||1,wide:!!cur?.wide,film:!!cur?.film,stuck:!!cur?.stuck,mv:!!cur?.mv,moved:!!(cur?.mv&&(gone().x||gone().y)),back:!!cur?.back,pic:shot(cur?.pic),g:Math.round(g*100),any:Object.keys(sz[dev()]||{}).length>0||!!sz.g?.[dev()]});place()}
 const save=()=>say('size',{sz})
 // ---- 그리기
 const place=()=>{
  const L=innerBox();F.hidden=C.hidden=B.hidden=P.hidden=M.hidden=!L;GX.hidden=!(L&&drag?.gx!=null&&drag.gx!==false);GY.hidden=!(L&&drag?.gy!=null&&drag.gy!==false);if(!L)T.hidden=true
  if(L){const W=w.innerWidth,H=w.innerHeight,hold=(v,a,b)=>Math.min(b,Math.max(a,v)),z=cur.kind==='zone';F.className=z?'f z':'f'
   Object.assign(F.style,{left:L.left-(z?0:5)+'px',top:L.top-(z?0:5)+'px',width:L.width+(z?0:10)+'px',height:L.height+(z?0:10)+'px'})
   const seen=L.bottom>0&&L.top<H;C.hidden=!cur.can?.c||!seen&&!drag;B.hidden=!cur.can?.b||!seen&&!drag
   Object.assign(C.style,{left:hold(L.right+5,16,W-16)+'px',top:hold(L.bottom+5,16,H-pad-16)+'px'});Object.assign(B.style,{left:hold(L.left+L.width/2,34,W-34)+'px',top:hold(L.bottom+(z?-6:5),14,H-pad-(z?24:14))+'px'})
   // 고른 것 위를 끌면 옮겨진다. 휴대폰에서 화면을 거의 채우는 큰 사진은 화면을 넘길 수 있게 손잡이로만 옮긴다.
   M.hidden=mode!=='size'||!cur.mv||touch&&!drag&&L.height>H-pad&&L.width>W*.8;P.hidden=!cur.mv||!seen&&!drag;Object.assign(M.style,{left:L.left-5+'px',top:L.top-5+'px',width:L.width+10+'px',height:L.height+10+'px'})
   Object.assign(P.style,{left:hold(L.left+9,20,W-20)+'px',top:hold(L.top-(L.height>90&&cur.kind==='photo'?5:21),20,H-pad-20)+'px'});if(!GX.hidden)GX.style.left=drag.gx+'px';if(!GY.hidden)GY.style.top=drag.gy+drag.sy-w.scrollY+'px'
   if(drag?.which==='m'){T.hidden=false;T.textContent=cur.dx||cur.dy?'가로 '+(cur.dx>0?'+':'')+cur.dx+' · 세로 '+(cur.dy>0?'+':'')+cur.dy:'원래 자리';Object.assign(T.style,{left:hold(L.left+32,8,W-190)+'px',top:hold(L.top-44,8,H-50)+'px'})}
   else if(drag){T.hidden=false;const v=now();T.textContent=(drag.which==='c'?(cur.kind==='photo'?'크기 ':'글자 ')+Math.round(v.c*100):'높이 '+Math.round(v.b*100))+'%';Object.assign(T.style,{left:hold(L.left,8,W-120)+'px',top:hold(L.top-44,8,H-50)+'px'})}else T.hidden=true}
 }
 const innerBox=()=>{if(!cur)return null;const e=cur.kind==='zone'?cur.box:cur.el;if(!e.isConnected)return null;const r=cur.kind==='zone'?rect(e):area();return r&&r.width?r:null}
 const loop=()=>{raf=0
  if(drag?.which==='m'&&drag.last){const y=drag.last.y,H=w.innerHeight-pad,v=y<44?y-44:y>H-44?y-H+44:0;if(v&&!cur.edge){const s=w.scrollY;w.scrollBy({top:Math.max(-14,Math.min(14,v/3)),behavior:'instant'});if(w.scrollY!==s)drag.next=drag.next||drag.last}} // 화면 끝까지 끌면 화면도 따라 넘어간다
  if(drag&&drag.next){const m=drag.next;drag.last=m;drag.next=null;move(m);if(drag.which==='m'){place();raf=w.requestAnimationFrame(loop);return}const v=now();say('size-live',{c:Math.round(v.c*100),b:Math.round(v.b*100)})}if(cur){place();raf=w.requestAnimationFrame(loop)}}
 const wake=()=>{if(!raf)raf=w.requestAnimationFrame(loop)}
 const drop=quiet=>{cur=null;drag=null;hold=null;F.hidden=C.hidden=B.hidden=T.hidden=P.hidden=M.hidden=GX.hidden=GY.hidden=true;if(!quiet)tell()}
 // ---- 끌기
 const move=e=>{const g=drag;if(g.which==='m')return still(()=>shift(g,e.x-g.x,e.y-g.y+w.scrollY-g.sy,e.alt?0:5));const x=(e.x-g.x)/Math.max(g.W,140),y=(e.y-g.y)/Math.max(g.H,g.kind==='text'?56:60);still(()=>setTo(g.which,g.which==='c'?g.f*(1+(Math.abs(x)>Math.abs(y)?x:y)):g.f+(e.y-g.y)/cur.H0))}
 const down=(k,b)=>e=>{let which=k
  if(e.button)return;e.preventDefault();e.stopPropagation();if(b===D){choose(over);if(!cur?.can?.c){if(cur?.can?.b)which='b';else{say('size-note',{text:'이 자리는 크기가 정해져 있습니다.'});return drop()}}}
  if(!cur)return;const r=area();d.documentElement.append(calm);drag={which,x:e.clientX,y:e.clientY,f:now()[which],W:r.width,H:r.height,kind:cur.kind,b};D.style.opacity=b===D?'0':'';try{b.setPointerCapture(e.pointerId)}catch{}wake()
 }
 const up=e=>{if(!drag)return;if(drag.next){move(drag.next)}const slid=drag.which==='m';drag=null;hush=Date.now();if(mode!=='size')calm.remove();D.hidden=true;D.style.opacity='';if(slid){if(cur?.edge)edgeNote()}else if(cur?.stuck)say('size-note',{text:cur.kind==='zone'?'안에 든 내용보다 낮게는 줄일 수 없습니다.':'이 자리에서는 여기까지만 커집니다.'});save();tell()}
 for(const [b,k] of [[C,'c'],[B,'b'],[D,'c']]){
  b.addEventListener('pointerdown',down(k,b));b.addEventListener('pointermove',e=>{if(drag)drag.next={x:e.clientX,y:e.clientY}});b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up)
  b.addEventListener('keydown',e=>{const s={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];if(!s||!cur)return;e.preventDefault();e.stopPropagation();nudge(k,k==='c'&&e.key==='ArrowUp'?1:k==='c'&&e.key==='ArrowDown'?-1:s)})
 }
 // 옮기기: 고른 것 위나 손잡이를 누른 채 조금 움직이면 시작한다. 움직이지 않고 떼면 그 자리를 다시 고른다.
 const lift=(b,id)=>{const h=hold;hold=null;d.documentElement.append(calm);drag={which:'m',x:h.x,y:h.y,b,...still(plan)};cur.edge=false;place();try{b.setPointerCapture(id)}catch{}wake()}
 for(const b of [M,P]){
  b.addEventListener('pointerdown',e=>{if(e.button||!cur?.mv)return;e.preventDefault();e.stopPropagation();hold={x:e.clientX,y:e.clientY,b};try{b.setPointerCapture(e.pointerId)}catch{}})
  b.addEventListener('pointermove',e=>{if(hold?.b===b&&!drag&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>(e.pointerType==='mouse'?3:6))lift(b,e.pointerId);if(drag)drag.next={x:e.clientX,y:e.clientY,alt:e.altKey}})
  b.addEventListener('pointerup',e=>{if(drag)return up(e);const h=hold;hold=null;if(h&&b===M){api.pick(e.clientX,e.clientY);hush=Date.now()}});b.addEventListener('pointercancel',e=>{hold=null;up(e)})
 }
 P.addEventListener('keydown',e=>{const s={ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0]}[e.key];if(!s)return;e.preventDefault();e.stopPropagation();const n=e.shiftKey?20:4;hop(s[0]*n,s[1]*n)})
 // PC: 아직 고르지 않은 것도 누른 채 끌면 바로 옮겨진다.
 const mine=e=>e.composedPath().includes(host)
 w.addEventListener('pointerdown',e=>{if(mode!=='size'||e.pointerType!=='mouse'||e.button||mine(e))return;const t=at(e.clientX,e.clientY);if(!t||t.law||t.kind==='zone')return;e.stopPropagation();hold={x:e.clientX,y:e.clientY,t}},true)
 w.addEventListener('pointermove',e=>{if(!hold?.t||drag||Math.hypot(e.clientX-hold.x,e.clientY-hold.y)<4)return;const h=hold;hold=null;choose(h.t);if(cur?.mv){hold=h;M.hidden=false;lift(M,e.pointerId);drag.next={x:e.clientX,y:e.clientY}}else hush=Date.now()},true)
 w.addEventListener('pointerup',()=>{if(hold?.t)hold=null},true)
 for(const k of ['mousedown','dragstart','selectstart'])w.addEventListener(k,e=>{if(mode==='size'&&!mine(e)){e.preventDefault();e.stopPropagation()}},true)
 const nudge=(k,s)=>{if(!cur?.can?.[k])return;still(()=>setTo(k,Math.round((now()[k]+s*.05)*100)/100));if(cur.stuck)say('size-note',{text:cur.kind==='zone'?'안에 든 내용보다 낮게는 줄일 수 없습니다.':'이 자리에서는 여기까지만 커집니다.'});save();tell()}
 const again=()=>{if(!cur)return;const q=cur.q,wide=cur.wide,e=all(q)[0],k=cur.kind,box=cur.kind==='zone'?(cur.box?.isConnected?cur.box:null):null;if(k==='zone'?!box&&!e:!e)return drop();choose({kind:k,el:k==='zone'?box||zone(e)||e:e,name:cur.name},true);if(cur&&cur.any)cur.wide=wide;tell(true)}
 // PC: 고치기 화면에서도 마우스를 올리면 모서리에 작은 점이 떠서 바로 끌 수 있다.
 w.addEventListener('mousemove',e=>{
  if(drag||touch||e.composedPath()[0]===D)return;if(mode==='browse'){D.hidden=true;return}
  const t=at(e.clientX,e.clientY),u=over?.r;if(u&&!D.hidden&&(!t||t.law||t.kind==='zone'||t.el===over.el)&&e.clientX>u.left-6&&e.clientX<u.right+18&&e.clientY>u.top-6&&e.clientY<u.bottom+18)return // 점까지 가는 길에 사라지지 않게 한다
  if(!t||t.law||t.kind==='zone'||cur&&t.el===cur.el||d.activeElement?.isContentEditable){D.hidden=true;over=null;return}
  over=t;let r=rect(t.el);if(t.kind==='text'&&t.name==='글자'){const g=d.createRange();g.selectNodeContents(t.el);r=g.getBoundingClientRect()}
  over.r=r;D.hidden=!r.width||r.bottom>w.innerHeight+4;Object.assign(D.style,{left:Math.min(w.innerWidth-10,r.right+3)+'px',top:Math.min(w.innerHeight-10,r.bottom+3)+'px'})
 },{passive:true})
 w.addEventListener('scroll',()=>{D.hidden=true;over=null;wake()},true);d.documentElement.addEventListener('mouseleave',()=>{if(!drag)D.hidden=true})
 let wt=0;w.addEventListener('resize',()=>{clearTimeout(wt);wt=setTimeout(()=>{cur?again():tell(true)},120)})
 const api={
  host,at,path,grab:e=>!!e.composedPath().includes?.(host),
  pick(x,y){if(Date.now()-hush<150)return;const t=at(x,y);D.hidden=true;over=null;choose(t);wake()},
  on(m){
   if(m.gp==='size-data'){if(!m.fresh&&!m.keep&&JSON.stringify(m.sz||{})===JSON.stringify(sz))return;sz=m.sz?JSON.parse(JSON.stringify(m.sz)):{};still(paint);if(m.keep){const e=all(m.keep.q)[0];if(e)choose({kind:m.keep.kind,el:m.keep.kind==='zone'?zone(e)||e:e,name:m.keep.name},true)}else if(cur&&!drag)again();if(cur)wake()}
   if(m.gp==='size-mode'){mode=m.mode;D.hidden=true;if(mode!=='size'){drop(1);calm.remove()}else d.documentElement.append(calm);tell(true)}
   if(m.gp==='size-pad'){ // 아래쪽 막대가 가리는 높이. 고른 것의 손잡이가 막대에 가리면 화면을 올린다.
    pad=Math.max(0,+m.y||0);room.textContent=pad?'html{padding-bottom:'+Math.round(pad)+'px!important}':'';if(pad&&!room.isConnected)d.documentElement.append(room)
    const r=cur&&cur.kind!=='zone'&&!drag&&!cur.shown&&innerBox();if(r){cur.shown=1;const over=r.bottom+30-(w.innerHeight-pad);if(over>0&&r.top>60)w.scrollBy({top:Math.min(over,r.top-60),behavior:'instant'})}
   }
   if(m.gp==='size-pick'){this.pick(m.x,m.y)}
   if(m.gp==='size-drop')drop()
   if(m.gp!=='size-do')return
   const a=m.act
   if(/^[cb][+-]$/.test(a))return nudge(a[0],a[1]==='+'?1:-1)
   if(/^[xy][+-]$/.test(a)){const n=(a[1]==='+'?1:-1)*4;return hop(a[0]==='x'?n:0,a[0]==='y'?n:0)}
   if(a==='back'&&cur?.back)return void (choose({kind:'zone',el:cur.back,name:'배경'}),wake())
   if(a==='reset'&&cur?.mv){const m=cur.mv,L=m.any?all(m.any):[m.el];for(const k of Object.keys(sz[dev()]||{}))if(mov(k)&&all(k).length&&all(k).every(e=>L.includes(e))&&(k===m.q||k===m.any||cur.wide))slide(k,null)}
   if(a==='reset'&&cur){const G=cur.any&&cur.wide?all(cur.any):[];put(cur.q,null);if(cur.any)put(cur.any,null);if(G.length)for(const k of Object.keys(sz[dev()]||{}))if(all(k).length&&all(k).every(e=>G.includes(e)))put(k,null);cur.stuck=false;still(paint)}
   if(a==='wide'&&cur?.mv?.any){const m=cur.mv,from=cur.wide?m.any:m.q,to=cur.wide?m.q:m.any,v=mov(from);slide(from,null);if(v)slide(to,v)}
   if(a==='wide'&&cur?.any){const from=cur.wide?cur.any:cur.q,to=cur.wide?cur.q:cur.any,v=ent(from);put(from,null);cur.wide=!cur.wide;put(to,v||null);still(paint)}
   if(/^g/.test(a)){const k=dev(),g0=sz.g?.[k]||1,wide=()=>Math.max(0,d.documentElement.scrollWidth-w.innerWidth),was=wide();let g=a==='g0'?1:Math.min(1.3,Math.max(.8,Math.round((g0+(a==='g+'?.05:-.05))*100)/100));const set=v=>{sz={...sz,g:{...sz.g,[k]:v}};if(v===1)delete sz.g[k];if(!Object.keys(sz.g).length)delete sz.g;still(paint)};set(g);if(g>g0&&wide()>was+2){set(g0);say('size-note',{text:'화면 밖으로 넘쳐서 더 키울 수 없습니다.'})}if(cur)base()}
   if(a==='none'){const k=dev();sz={...sz};delete sz[k];if(sz.g){sz.g={...sz.g};delete sz.g[k]}still(paint);if(cur){base();cur.wide=cur.any?cur.n>2:false}}
   save();tell()
  }
 }
 return api
}
