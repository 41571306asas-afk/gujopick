// 첫 화면 손 사진에서 손톱 다섯 개의 자리를 맞춘다. 맞춘 자리에 네일 디자인과 색이 입혀진다.
// 계산은 모두 이 브라우저에서 한다. 비용이 드는 외부 서비스는 쓰지 않는다.
import {$,$$,h,dialog,ic} from './kit.mjs'
import {NAIL} from './nail-find.mjs'
export const FINGERS=['엄지','검지','중지','약지','새끼']
const r4=v=>Math.round(v*1e4)/1e4,lim=(v,a,b)=>Math.min(b,Math.max(a,v)),TIPS=[['-1','각지게'],['0.4','둥글게'],['0.9','뾰족하게']],TILT=.9
// 저장하는 값은 [뿌리 x, y, 끝 x, y, 반너비, 끝 모양]. 모두 사진 너비를 1로 본 길이다.
export const toSeat=o=>[o.x-Math.cos(o.t)*o.h,o.y-Math.sin(o.t)*o.h,o.x+Math.cos(o.t)*o.h,o.y+Math.sin(o.t)*o.h,o.w,o.p].map(r4)
export const toNail=q=>q?.length===6&&q[4]>0?{x:(q[0]+q[2])/2,y:(q[1]+q[3])/2,t:Math.atan2(q[3]-q[1],q[2]-q[0]),h:Math.hypot(q[2]-q[0],q[3]-q[1])/2,w:q[4],p:q[5]}:null
// 찾은 손톱을 손가락에 나눈다. 나란히 놓인 차례를 따르고, 새끼손톱이 가장 작다고 본다. 네 개 이하면 엄지는 비워 둔다.
export function share(L){
 const c=L.reduce((s,o)=>s+Math.cos(o.t),0),s=L.reduce((s,o)=>s+Math.sin(o.t),0),a=Math.atan2(s,c),q=[...L].sort((m,n)=>m.y*Math.cos(a)-m.x*Math.sin(a)-n.y*Math.cos(a)+n.x*Math.sin(a)).slice(0,5),big=o=>o.w*o.h
 if(q.length>1&&big(q[0])<big(q.at(-1)))q.reverse();const out=q.length>4?q:[null,...q];while(out.length<5)out.push(null);return out
}
// 손톱 끝이 각졌는지 뾰족한지 본다. 네모난 끝과 뾰족한 끝 사이의 자리가 손톱 색에 가까우면 각진 끝이다.
export function tipOf(P,L){
 const at=(o,u,v)=>{const x=Math.round((o.x+Math.cos(o.t)*v*o.h-Math.sin(o.t)*u*o.w)*P.W),y=Math.round((o.y+Math.sin(o.t)*v*o.h+Math.cos(o.t)*u*o.w)*P.W),i=(y*P.W+x)*4;return x<0||y<0||x>=P.W||y>=P.H?null:[P.d[i],P.d[i+1],P.d[i+2]]},gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 const R=L.map(o=>{const pick=S=>S.map(([u,v])=>at(o,u,v)).filter(Boolean),nail=pick([[-.25,.55],[.25,.55],[0,.7],[-.2,.82],[.2,.82],[0,.86]]),out=pick([[-1.55,.75],[1.55,.75],[-1.4,1.25],[1.4,1.25],[-.5,1.45],[.5,1.45]]),edge=[[.74,.62],[.74,.76],[.7,.87],[.56,.87]].flatMap(([u,v])=>pick([[u,v],[-u,v]]));if(!nail.length||!out.length||!edge.length)return .5;const near=(c,S)=>Math.min(...S.map(s=>gap(c,s)));return edge.filter(c=>near(c,nail)<near(c,out)).length/edge.length}).sort((a,b)=>a-b)
 const m=R[R.length>>1]??.5;return m>.8?-1:m<.42?.9:.4
}
const photo=src=>new Promise((ok,no)=>{const go=cors=>{const i=new Image();if(cors)i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>cors?go(false):no(Error('사진을 읽지 못했습니다. 다른 사진으로 해 주세요.'));i.src=src};go(!/^data:/.test(src))})
// 결과: 손가락 다섯 개의 자리(안 보이는 손가락은 null). 닫으면 null
export function nailMaker({src,seats=[]}={}){return new Promise(done=>{
 const N=FINGERS.map((_,i)=>toNail(seats[i])),had=N.some(Boolean);let at=Math.max(0,N.findIndex(Boolean)),img=null,px=null,chosen=had,big=null,pen=null,out=null,live=true,tip=N.find(Boolean)?.p??.4
 const d=dialog(`<div class="dlg lap nails"><div class="ph"><h2>손톱 자리 맞추기</h2>${ic('x','닫기','data-close')}</div>
  <p data-say role="status">사진에서 손톱을 찾고 있습니다.</p>
  <div class="seg" data-fs>${FINGERS.map((n,i)=>`<button type="button" data-f="${i}">${n}</button>`).join('')}</div>
  <div class="lapv"><canvas aria-label="손 사진. 손톱의 뿌리에서 끝까지 선을 그으면 그 손톱을 찾습니다"></canvas><canvas class="loupe" width="132" height="132" hidden></canvas><button type="button" class="vz" data-view hidden>사진 전체 보기</button></div>
  <div class="nt"><b>끝 모양</b><div class="seg" data-tips>${TIPS.map(([v,n])=>`<button type="button" data-t="${v}">${n}</button>`).join('')}</div><button type="button" data-turn>손가락 순서 뒤집기</button><button type="button" data-del>지우기</button></div>
  <div class="nr"><label>너비<input type="range" min="50" max="160" data-r="w"></label><label>길이<input type="range" min="50" max="160" data-r="h"></label><label>기울기<input type="range" min="-100" max="100" data-r="t"></label></div>
  <div class="acts stick"><button type="button" data-close>취소</button><button type="button" class="go" data-ok>이 자리로 저장</button></div></div>`,'wide')
 const cv=$('.lapv>canvas',d),x=cv.getContext('2d'),loupe=$('.loupe',d),base=N.map(o=>o&&{...o})
 const say=t=>{$('[data-say]',d).textContent=t}
 const guide=()=>say(N[at]?`${FINGERS[at]} 손톱입니다. 흰 선이 손톱보다 크거나 작으면 아래 너비와 길이로 맞춰 주세요. 손톱을 끌면 자리가 움직입니다.`:`${FINGERS[at]} 손톱의 뿌리에서 끝까지 선을 그어 주세요. 사진에 안 보이면 비워 두면 됩니다.`)
 // V: 지금 보여 주는 곳. 손만 크게 보거나 사진 전체를 본다. 자리는 모두 사진 너비를 1로 본 값이고 S 를 곱하면 화면 자리다
 let V={x:0,y:0,w:1,h:1},hand=null
 const S=()=>cv.width/V.w,shape=(g,o,k,ox=0,oy=0)=>NAIL.path(g,o,(a,b)=>[a*k-ox,b*k-oy])
 const drawTo=(g,k,ox,oy,w)=>{N.forEach((o,i)=>{if(!o)return;shape(g,o,k,ox,oy);g.fillStyle=i===at?'rgba(198,42,72,.5)':'rgba(198,42,72,.24)';g.fill();g.lineWidth=w*(i===at?2.4:1.4);g.strokeStyle='#fff';g.stroke()});if(pen?.line){g.beginPath();g.moveTo(pen.a[0]*k-ox,pen.a[1]*k-oy);g.lineTo(pen.b[0]*k-ox,pen.b[1]*k-oy);g.lineWidth=w*2.6;g.strokeStyle='#ff6a1f';g.stroke()}}
 const paint=()=>{
  if(!img)return;const z=img.naturalWidth;x.drawImage(img,V.x*z,V.y*z,V.w*z,V.h*z,0,0,cv.width,cv.height);const u=cv.width/Math.max(200,cv.clientWidth||600);drawTo(x,S(),V.x*S(),V.y*S(),u)
  x.font=`700 ${13*u}px system-ui`;x.textAlign='center';x.textBaseline='middle';N.forEach((o,i)=>{if(!o)return;const X=(o.x-Math.cos(o.t)*(o.h+o.w*1.3)-V.x)*S(),Y=(o.y-Math.sin(o.t)*(o.h+o.w*1.3)-V.y)*S(),w=x.measureText(FINGERS[i]).width+12*u;x.fillStyle=i===at?'#ff6a1f':'rgba(12,22,38,.78)';x.beginPath();x.roundRect?x.roundRect(X-w/2,Y-10*u,w,20*u,10*u):x.rect(X-w/2,Y-10*u,w,20*u);x.fill();x.fillStyle='#fff';x.fillText(FINGERS[i],X,Y+u)})
  $$('[data-f]',d).forEach((b,i)=>{b.setAttribute('aria-pressed',i===at);b.toggleAttribute('data-on',!!N[i]);b.setAttribute('aria-label',FINGERS[i]+(N[i]?' 맞춤':' 비어 있음'))})
  const o=N[at],b=base[at];$$('[data-r]',d).forEach(r=>{r.disabled=!o;if(document.activeElement!==r||!o)r.value=!o?(r.dataset.r==='t'?0:100):r.dataset.r==='t'?Math.atan2(Math.sin(o.t-b.t),Math.cos(o.t-b.t))/TILT*100:o[r.dataset.r]/b[r.dataset.r]*100})
  $('[data-del]',d).disabled=!o;$('[data-turn]',d).disabled=!N.some(Boolean);$('[data-ok]',d).disabled=!N.some(Boolean)
  const near=TIPS.reduce((m,[v])=>Math.abs(v-tip)<Math.abs(m-tip)?v:m,TIPS[1][0]);$$('[data-t]',d).forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===near))
 }
 // 손가락에 가려지는 자리를 옆에 크게 보여 준다
 const lens=p=>{if(!p){loupe.hidden=true;return}loupe.hidden=false;const g=loupe.getContext('2d'),k=132/(V.w*.2),e=V.w*.1,ox=p[0]*k-66,oy=p[1]*k-66,z=img.naturalWidth;g.fillStyle='#000';g.fillRect(0,0,132,132);g.drawImage(img,(p[0]-e)*z,(p[1]-e)*z,2*e*z,2*e*z,0,0,132,132);drawTo(g,k,ox,oy,1);const far=p[0]>V.x+V.w/2;loupe.style.left=far?'8px':'auto';loupe.style.right=far?'auto':'8px'}
 const put=(i,o)=>{N[i]=o&&{...o,p:tip};base[i]=N[i]&&{...N[i]}},guess=()=>{if(chosen||!px)return;const L=N.filter(Boolean);if(L.length)tip=tipOf(px,L);N.forEach((o,i)=>{if(o)o.p=base[i].p=tip})}
 let auto=false,flip=false;const sort=()=>{const L=share(N.filter(Boolean));if(flip){const k=L.filter(Boolean).reverse();L.forEach((o,i)=>{if(o)L[i]=k.shift()})}L.forEach((o,i)=>{N[i]=o;base[i]=o&&{...o}})}
 const spot=e=>{const r=cv.getBoundingClientRect();return [V.x+(e.clientX-r.left)/r.width*V.w,V.y+(e.clientY-r.top)/r.width*V.w]}
 const see=v=>{V=v;cv.width=Math.round(Math.min(1200,Math.max(700,V.w*img.naturalWidth)));cv.height=Math.round(cv.width*V.h/V.w);const b=$('[data-view]',d);b.hidden=!hand;b.textContent=V===hand?'사진 전체 보기':'손만 크게 보기';paint()}
 $('[data-view]',d).onclick=()=>see(V===hand?{x:0,y:0,w:1,h:img.naturalHeight/img.naturalWidth}:hand)
 const next=()=>{const i=[1,2,3,4].map(k=>(at+k)%5).find(k=>!N[k]);if(i!==undefined&&i>at)at=i}
 cv.onpointerdown=e=>{if(!img||pen)return;e.preventDefault();cv.setPointerCapture(e.pointerId);const p=spot(e),on=N.findIndex(o=>o&&NAIL.hit(o,p[0],p[1],1.12));pen={a:p,b:p,id:e.pointerId,on,o:on>=0?{...N[on]}:null,line:false};if(on>=0){at=on;guide();paint()}}
 cv.onpointermove=e=>{if(!pen||e.pointerId!==pen.id)return;pen.b=spot(e);const far=Math.hypot(pen.b[0]-pen.a[0],pen.b[1]-pen.a[1]);if(far<V.w*.012&&!pen.go)return;pen.go=true;if(pen.o){const m={x:pen.o.x+pen.b[0]-pen.a[0],y:pen.o.y+pen.b[1]-pen.a[1]};Object.assign(N[pen.on],m);Object.assign(base[pen.on],m)}else pen.line=true;paint();lens(pen.b)}
 cv.onpointerup=e=>{if(!pen||e.pointerId!==pen.id)return;const {a,b,go,o:held}=pen;pen=null;lens();if(held)return paint()
  let o=null;try{o=go?NAIL.line(big,a,b):NAIL.touch(big,a[0],a[1])}catch{if(go)o={x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,t:Math.atan2(b[1]-a[1],b[0]-a[0]),h:Math.hypot(b[0]-a[0],b[1]-a[1])/2,w:Math.hypot(b[0]-a[0],b[1]-a[1])*.31,p:.4}}
  if(!o){paint();return say('그 자리에서는 손톱을 찾지 못했습니다. 손톱 뿌리에서 끝까지 선을 그어 주세요.')}
  // 한 손의 손톱은 길쭉한 정도가 비슷하다. 혼자 너무 넓거나 좁게 잡히면 다른 손톱에 맞춘다
  const R=N.filter((n,i)=>n&&i!==at).map(n=>n.h/n.w).sort((m,n)=>m-n),mid=R[R.length>>1];if(go&&R.length>1)o.w=o.h/lim(o.h/o.w,mid*.87,mid*1.15)
  // 자동으로 찾은 사진에서는 빠진 손톱을 더 그으면 손가락 이름을 차례대로 다시 붙인다
  if(auto){const free=N.findIndex(n=>!n);if(N[at]&&free>=0&&Math.hypot(N[at].x-o.x,N[at].y-o.y)>N[at].h*1.5)at=free;put(at,o);guess();const me=N[at];sort();at=N.indexOf(me);guide();return paint()}
  put(at,o);guess();const was=at;next();if(at===was)guide();else say(`${FINGERS[was]} 손톱을 맞췄습니다. 이제 ${FINGERS[at]} 손톱을 그어 주세요. 안 보이면 저장하면 됩니다.`);paint()}
 cv.onpointercancel=()=>{pen=null;lens();paint()}
 $('[data-fs]',d).onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;at=+b.dataset.f;guide();paint()}
 $$('[data-r]',d).forEach(r=>r.oninput=()=>{const o=N[at],b=base[at];if(!o)return;if(r.dataset.r==='t')o.t=b.t+r.value/100*TILT;else if(r.dataset.r==='w')o.w=b.w*r.value/100;else{const g=b.h*r.value/100-o.h;o.h+=g;o.x+=Math.cos(o.t)*g;o.y+=Math.sin(o.t)*g;Object.assign(b,{x:o.x,y:o.y})}paint()}) // 길이는 뿌리를 두고 끝만 늘린다
 $('[data-tips]',d).onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;tip=+b.dataset.t;chosen=true;N.forEach((o,i)=>{if(o)o.p=base[i].p=tip});paint()}
 $('[data-del]',d).onclick=()=>{put(at,null);if(auto){sort();at=Math.max(0,N.findIndex(o=>!o));say('지웠습니다. 그 손톱의 뿌리에서 끝까지 선을 그어 주세요.')}else guide();paint()}
 $('[data-turn]',d).onclick=()=>{const me=N[at];if(auto){flip=!flip;sort()}else{N.reverse();base.reverse()}at=me?N.indexOf(me):4-at;guide();paint()}
 $('[data-ok]',d).onclick=()=>{out=N.map(o=>o&&toSeat(o));d.close()}
 d.addEventListener('close',()=>{live=false;done(out)})
 const lock=v=>$$('.nt button,.nr input,[data-fs] button,[data-ok]',d).forEach(b=>b.disabled=v);lock(true)
 ;(async()=>{
  try{img=await photo(src)}catch(e){return say(e.message)}
  lock(false)
  const k=Math.min(1,2000/Math.max(img.naturalWidth,img.naturalHeight));
  big=document.createElement('canvas');big.width=Math.round(img.naturalWidth*k);big.height=Math.round(img.naturalHeight*k);big.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0,big.width,big.height)
  let A=null;const hw=img.naturalHeight/img.naturalWidth;try{A=NAIL.learn(NAIL.load(big,420))}catch{}
  // 손이 사진에서 작게 나왔으면 손 둘레만 크게 보여 준다
  if(A&&A.bb[2]>A.bb[0]){const [a,b,c,e]=A.bb,m=Math.max(c-a,e-b)*.14+.03,X=Math.max(0,a-m),Y=Math.max(0,b-m),w=Math.min(1,c+m)-X,H=Math.min(hw,e+m)-Y;if(w*H<hw*.78&&w>.15&&H>.15)hand={x:X,y:Y,w,h:H}}
  see(hand||{x:0,y:0,w:1,h:hw})
  try{px=NAIL.load(big,900)}catch{} // 다른 곳에 있는 사진이라 색을 읽지 못하면 그은 대로만 쓴다
  if(had){guide();return paint()}
  let q=null;try{q=A&&await NAIL.look(big,A)}catch{}
  if(!live||N.some(Boolean))return
  if(!q||!(q.sure&&q.n.length>1||q.n.length>2&&q.n[0].s>=.55)){guide();return paint()} // 사장님이 눈으로 확인하므로 손님 화면보다 조금 덜 확실해도 보여 준다
  auto=true;share(q.n).forEach((o,i)=>put(i,o));guess();const c=N.filter(Boolean).length;at=c<5?N.findIndex(o=>!o):0;say(c<5?`손톱 ${c}개를 찾았습니다. 빠진 손톱은 뿌리에서 끝까지 그어 주시고, 틀린 손톱은 눌러서 지워 주세요.`:'손톱 다섯 개를 찾았습니다. 흰 선이 손톱에 맞는지 봐 주세요. 틀린 손톱은 눌러서 지우고 다시 그어 주세요.');paint()
 })()
})}
