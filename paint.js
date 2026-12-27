// 견본 배경색 고르기: 미리보기와 신청서에서 고른 색을 기억하고, 모든 견본의 단색 배경에 입혀 보여 준다.
(()=>{
const standalone=document.body?.dataset.gpSample
if(standalone&&window!==window.top)return
const KEY='gp-bg',ok=c=>/^#[0-9a-f]{6}$/i.test(c||''),read=()=>{try{const c=localStorage.getItem(KEY);return ok(c)?c:''}catch{return''}},write=c=>{try{c?localStorage.setItem(KEY,c):localStorage.removeItem(KEY)}catch{}}
const SW=[['흰색','#ffffff'],['아이보리','#f7f3ea'],['연회색','#f1f2f4'],['연분홍','#fbeeee'],['하늘','#e9f1fa'],['연두','#edf4e8'],['노랑','#ffd83d'],['베이지','#e8dccb'],['남색','#17223a'],['진녹색','#1f3a30'],['먹색','#1b1d21']]
const cv=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true}),memo=new Map
// rgb, lab, oklch 등 어떤 표기든 실제 색으로 읽는다
const parse=s=>{if(!s)return null;if(memo.has(s))return memo.get(s);cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=s;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data,v={c:[d[0],d[1],d[2]],a:d[3]/255};memo.set(s,v);return v}
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),css=a=>'rgb('+a.map(v=>Math.max(0,Math.min(255,Math.round(v)))).join(',')+')'
const lum=a=>{const[r,g,b]=a.map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b},con=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)},dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const undo=[];let base=null,seen=new WeakSet(),watch=null,color='',where=''
const put=(e,p,v)=>{undo.push([e,p,e.style.getPropertyValue(p),e.style.getPropertyPriority(p)]);e.style.setProperty(p,v,'important')}
const restore=()=>{while(undo.length){const[e,p,v,i]=undo.pop();v?e.style.setProperty(p,v,i):e.style.removeProperty(p)}base=null;seen=new WeakSet()}
const plain=cs=>{if(cs.backgroundImage!=='none')return null;const p=parse(cs.backgroundColor);return p&&p.a>.9?p.c:null}
// 단추, 입력칸, 작은 꼬리표는 원래 색을 지킨다
const small=e=>{if(/^(HTML|BODY|MAIN|SECTION|HEADER|FOOTER)$/.test(e.tagName))return false;const r=e.getBoundingClientRect();return/^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.tagName)||e.tagName==='A'&&r.height<90||r.width>0&&r.width<130&&r.height<70}
function paint(root){
 const doc=root.ownerDocument,view=doc.defaultView,skip=root===doc.body&&doc!==document?null:back()?.closest('.fixed'),all=[root,...root.querySelectorAll('*')].filter(e=>!skip?.contains(e)&&!e.closest('.gp-bgp,.gp-apply-pop,gp-quick,gp-header')).slice(0,9000)
 if(root===doc.body)all.unshift(doc.documentElement)
 if(!base){
  const W=view.innerWidth,sum=new Map
  for(const e of all){const c=plain(view.getComputedStyle(e));if(!c)continue;const r=e.getBoundingClientRect();if(r.width<W*.7||r.height<60)continue;const k=c.join();sum.set(k,(sum.get(k)||0)+r.width*Math.min(r.height,2400)*(e===doc.body||e===root||e===doc.documentElement?.6:1))}
  const best=[...sum].sort((a,b)=>b[1]-a[1])[0];base=best?best[0].split(',').map(Number):[255,255,255]
 }
 const to=hex(color),dark=lum(to)<.18;
 const ink=dark?[246,245,241]:[23,23,26],todo=[]
 const media=[...root.querySelectorAll('img,video,canvas,picture')].map(el=>({el,r:el.getBoundingClientRect()})).filter(({r})=>r.width>120&&r.height>90)
 // 읽기를 먼저 끝내고 한꺼번에 칠한다
 const info=new Map
 for(const e of all){if(seen.has(e))continue;const cs=view.getComputedStyle(e),c=plain(cs);info.set(e,{c,img:cs.backgroundImage!=='none',fg:parse(cs.color)?.c})}
 for(const[e,i]of info){if(i.c&&dist(i.c,base)<=46&&!small(e)){const d=Math.min(.09,dist(i.c,base)/400);i.to=mix(to,ink,d);todo.push([e,'background-color',css(i.to)])}}
 if(root===doc.body&&!info.get(doc.body)?.c&&!info.get(doc.documentElement)?.c&&!seen.has(doc.body))todo.push([doc.body,'background-color',color])
 for(const[e,i]of info){
  if(!i.fg||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&!/^(INPUT|TEXTAREA|SELECT|svg)$/.test(e.tagName))continue
  let p=e,bg=null;while(p&&(bg=info.get(p))&&!bg.c&&!bg.img)p=p.parentElement
  if(!bg?.to||bg.img)continue
  if(con(i.fg,bg.to)>=4.5)continue
  const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(media.some(({el,r:m})=>p.contains(el)&&x>m.x&&x<m.right&&y>m.y&&y<m.bottom))continue
  const need=Math.max(4.6,Math.min(con(i.fg,bg.c)*.85,con(ink,bg.to)*.92));let t=0,f=i.fg;while(t<1&&con(f,bg.to)<need){t+=.1;f=mix(i.fg,ink,t)}
  todo.push([e,'color',css(f)])
 }
 for(const e of info.keys())seen.add(e)
 for(const x of todo)put(...x)
}
// 지금 열린 미리보기를 찾는다
const back=()=>document.querySelector('button[aria-label="견본 목록으로 돌아가기"]')
const target=()=>{const b=back();if(!b)return null;if(standalone)return{key:location.pathname,root:document.body,win:window};const bar=b.closest('.fixed'),main=bar?.parentElement?.querySelector('main')||bar?.parentElement;if(!main)return null;const f=main.querySelector('iframe');if(!f)return{key:location.search+main.innerText.slice(0,40),root:bar.parentElement};try{const d=f.contentDocument;if(!d||d.readyState==='loading'||!d.body||d.URL==='about:blank')return{key:f.src,wait:f};return{key:d.URL,root:d.body,win:f.contentWindow,frame:f}}catch{return null}}
let timer
function apply(){
 const t=target();globalThis.GPBG=color||undefined
 if(!t){if(where){watch?.disconnect();restore();where=''}return}
 if(t.wait){t.wait.addEventListener('load',()=>setTimeout(apply,60),{once:true});return}
 if(t.key!==where){watch?.disconnect();undo.length=0;restore();where=t.key;if(!t.win?.GPT){watch=new MutationObserver(()=>{if(!color)return;clearTimeout(timer);timer=setTimeout(()=>{const n=target();if(n?.root&&color){watch.disconnect();paint(n.root);look(n.root)}},160)});look(t.root)}}
 if(t.win?.GPT)return t.win.GPT.set(color)
 watch.disconnect();restore();if(color)paint(t.root);look(t.root)
}
const look=r=>watch?.observe(r,{childList:true,subtree:true})
const choose=c=>{color=ok(c)?c.toLowerCase():'';write(color);apply();sync()}
color=read()
const style=document.createElement('style');style.textContent=`.gp-preview gp-header,.gp-preview gp-quick{display:none!important}.gp-bgb{pointer-events:auto;display:flex;align-items:center;gap:7px;height:38px;padding:0 14px 0 10px;border-radius:99px;background:#fff;color:#10151d;font-weight:800;font-size:14px;box-shadow:0 4px 14px #0003;white-space:nowrap}.gp-bgb i{width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 1px #0003}.gp-bgn{background:conic-gradient(#ff8a80,#ffe57f,#a7ffb0,#80d8ff,#c5a3ff,#ff8a80)}
.gp-bgp{position:fixed;z-index:60;top:66px;left:50%;translate:-50% 0;width:min(360px,calc(100vw - 24px));background:#fff;color:#191f28;border-radius:22px;padding:18px;box-shadow:0 14px 50px #0f172a40;letter-spacing:-.025em}.gp-bgp b{font-size:17px}.gp-bgp a{display:block;margin-top:14px;min-height:50px;line-height:50px;text-align:center;border-radius:14px;background:#2064e8;color:#fff;font-weight:750;font-size:16px}
.gp-sw{display:grid;grid-template-columns:repeat(6,1fr);gap:9px;margin-top:12px}.gp-sw>*{aspect-ratio:1;border-radius:12px!important;box-shadow:inset 0 0 0 1px #0f172a2b;position:relative;cursor:pointer;min-width:0}.gp-sw [aria-pressed=true]{outline:3px solid #2064e8;outline-offset:2px}.gp-sw input{position:absolute;inset:0;width:100%!important;height:100%!important;min-height:0!important;opacity:0;cursor:pointer;padding:0!important}.gp-bgr{margin-top:10px;min-height:44px;font-size:14px;font-weight:650;color:#4e5968;text-decoration:underline;text-underline-offset:3px}.gp-bgp p,.gp-bgf p{font-size:14px;color:#5b6675;margin-top:10px;line-height:1.5}
.gp-bgf{background:#f7f9fc;border-radius:18px;padding:18px;margin-top:18px}.gp-bgf>b{font-size:16px}@media(max-width:389px){.gp-bgb{padding:0 9px}.gp-bgb span{display:none}}`;document.head.append(style)
const swatches=()=>`<div class="gp-sw" role="group" aria-label="배경색">${SW.map(([n,c])=>`<button type="button" data-gpc="${c}" style="background:${c}" aria-label="${n}" aria-pressed="${c===color}"></button>`).join('')}<label class="gp-bgn" aria-label="다른 색 직접 고르기"><input type="color" value="${color||'#ffffff'}"></label></div><button type="button" class="gp-bgr" data-gpc="">견본 색 그대로 쓰기</button>`
const wire=(e,after)=>{e.addEventListener('click',x=>{const b=x.target.closest('[data-gpc]');if(b){x.preventDefault();x.stopPropagation();choose(b.dataset.gpc);after()}});e.addEventListener('input',x=>{if(x.target.type==='color'){x.stopPropagation();choose(x.target.value)}})}
let pop
const EDIT={'/wear/mono':'mono','/wear/hood':'hood','/wear/knit':'knit','/wear/tailor':'tailor','/wear/used':'used','/wear/denim':'denim'}
const industryEditor=standalone&&location.pathname.startsWith('/sites/')?'/maker.html#/sample/'+encodeURIComponent(standalone):''
const show=()=>{if(pop){pop.remove();pop=null;return}pop=document.createElement('div');pop.className='gp-bgp';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','배경색 고르기');const src=(standalone?location.pathname:back()?.closest('.fixed')?.parentElement?.querySelector('main iframe')?.getAttribute('src')||'').replace(/\.html.*/,''),ed=EDIT[src]
 const fill=()=>{pop.innerHTML=`<b>배경색 고르기</b>${swatches()}<p>고른 색은 신청서에 함께 적힙니다. 사진과 영상은 바뀌지 않아요.</p>${industryEditor?`<a class="gp-industry" href="${industryEditor}">직접 만들기</a>`:""}${ed?`<a href="/wear/edit.html?s=${ed}${color?'&bg='+color.slice(1):''}">글자, 상품, 사진도 직접 꾸미기</a>`:''}`};fill();wire(pop,fill);document.body.append(pop)}
addEventListener('keydown',e=>{if(e.key==='Escape'&&pop){pop.remove();pop=null;document.querySelector('.gp-bgb')?.focus()}})
addEventListener('pointerdown',e=>{if(pop&&!e.target.closest?.('.gp-bgp,.gp-bgb')){pop.remove();pop=null}},true)
const dot=()=>color?`style="background:${color}"`:'class="gp-bgn"'
function direct(q){
 const id=standalone||document.body.dataset.gpDemo
 if(!id||window!==window.top||q.parentElement.querySelector('.gp-direct'))return
 const button=document.createElement('button')
 button.type='button'
 button.className='gp-direct'
 button.textContent='직접 만들기'
 button.onclick=()=>{
  const shop=EDIT[location.pathname.replace(/\.html$/,'')]
  if(shop)return location.assign('/wear/edit.html?s='+shop+(color?'&bg='+color.slice(1):''))
  if(industryEditor)return location.assign(industryEditor)
  location.assign('/projects.html?sample='+encodeURIComponent(id))
 }
 q.after(button)
}
function sync(){
 const b=back()
 document.documentElement.classList.toggle('gp-preview',!!b)
 if(!b){pop?.remove();pop=null}
 else{b.closest('.fixed')?.classList.add('gp-tools');let q=b.parentElement.querySelector('.gp-bgb');if(!q){q=document.createElement('button');q.type='button';q.className='gp-bgb';q.onclick=show;b.parentElement.lastElementChild.before(q)}direct(q);const h=`<i ${dot()}></i><span>배경색 변경</span>`;if(q.dataset.c!==color+'.'){q.dataset.c=color+'.';q.innerHTML=h;q.setAttribute('aria-label','배경색 변경')}}
 // 신청서 첫 단계
 if(standalone)return
 const form=document.querySelector('#apply form');if(form){let f=form.querySelector(':scope>.gp-bgf');if(!f){f=document.createElement('div');f.className='gp-bgf';f.dataset.gpStep='0';let d;try{d=JSON.parse(localStorage.getItem('gp-design')||'null')}catch{}f.dataset.note=d?.text&&new URLSearchParams(location.search).get('sample')===d.sample?'직접 꾸민 내용이 이 신청에 함께 담깁니다.':'';wire(f,()=>{});const s=[...form.children].find(c=>/어떤 구조로 만들어/.test(c.textContent))||form.querySelector('.gp-stepnav');s?form.insertBefore(f,s):form.append(f)}if(f.dataset.c!==color+'.'){f.dataset.c=color+'.';f.innerHTML=`<b>홈페이지 배경색${color?' '+color:''}</b>${swatches()}${f.dataset.note?`<p>${f.dataset.note}</p>`:'<p>제작 중에도 바꿀 수 있어요.</p>'}`}}
}
let q=false;const tick=()=>{if(q)return;q=true;requestAnimationFrame(()=>{q=false;sync();const t=target();if(!t&&where||t&&t.key!==where)apply()})}
new MutationObserver(tick).observe(document.documentElement,{childList:true,subtree:true});tick()
globalThis.gpBackground=()=>color
})()
