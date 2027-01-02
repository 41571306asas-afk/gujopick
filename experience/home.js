// 첫 화면. 업종을 적으면 그 자리에서 우리 업종으로 만든 실제 시안을 보여준다. 외부 요청이나 추적은 하지 않는다.
(()=>{
 const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)]
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches,phone=matchMedia('(max-width:700px)').matches,lite=navigator.connection?.saveData
 const make=(q,tpl,mean)=>'/maker.html#/new'+(q?(tpl?'/pick/'+tpl+'/':'/trade/')+encodeURIComponent(q+(mean?'~'+mean:'')):'') // mean: 뜻이 여럿인 업종에서 고른 뜻
 // 처음부터 보여 주는 업종과 대표 견본 세 가지. 기본값은 studio/showcase.mjs 의 FRONT, 대표가 바꾼 값은 서버에서 받아 덮는다.
 const FIRST=/*FRONT*/[],COUNT=/*COUNT*/93
 const early=fetch('/api/projects?hot=front').then(r=>r.ok?r.json():null).catch(()=>null)
 // 적은 업종에 맞춰 새로 만든 시안의 바탕색. 시안마다 가장 많이 쓰는 색을 어둡게 잡았다(흰 글자 대비 4.5 이상).
 const INK={restaurant:'#5a2a1a',bakery:'#4a2413',cafe:'#3b2c10',bar:'#3b2410',cinematic:'#2a1a12','pension-01':'#2f4a2b','pension-03':'#7d2e20','pension-04':'#a2472a','pension-05':'#1b6295','pension-06':'#12506b','pension-07':'#1f3048','pension-09':'#7a3e22',panels:'#2b2b2b',stay:'#2d4a3e',supercar:'#14233f',towns:'#2a2a2c',class:'#2b3fa0',gym:'#0f3d22',mall:'#1b4f8f',car:'#123a7a','dealer-3d':'#7a2c10','wear-knit':'#23352f','wear-denim':'#2c4a78',fashion:'#3a34a8',nail:'#5b3fb0',look:'#6b4f3a',gauge:'#3b3108',fork:'#2450b8',hair:'#2a1f1a',pilates:'#245c4d',margin:'#4b4640',wave:'#a83470',detailing:'#0c5f59',company:'#0a2a5e',bike:'#7a1d14'}
 let mod=null;const live=()=>mod??=import('/maker/app/home-live.mjs').catch(e=>{mod=null;throw e})
 // 시안 화면을 칸 너비에 맞춰 줄인다. PC 시안은 1280, 휴대폰은 390 너비로 그린다.
 const fitted=(box,W)=>{const f=document.createElement('iframe'),fit=()=>{const w=W.call?W(box):W,k=box.clientWidth/w;f.style.cssText=`width:${w}px;height:${Math.ceil(box.clientHeight/k)}px;transform:scale(${k})`};f.tabIndex=-1;f.setAttribute('aria-hidden','true');f.setAttribute('scrolling','no');fit();new ResizeObserver(fit).observe(box);return f}
const wait=(f,ms=700)=>new Promise(ok=>{const t=setTimeout(ok,9000);f.onload=()=>{clearTimeout(t);setTimeout(ok,ms)}})

 const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
 const strokes=w=>{const out=[];let done='';for(const c of w){const n=c.charCodeAt(0)-0xac00;if(n>=0&&n<11172){out.push(done+CHO[Math.floor(n/588)]);if(n%28)out.push(done+String.fromCharCode(0xac00+n-n%28))}done+=c;out.push(done)}return out}
 const nap=ms=>new Promise(r=>setTimeout(r,ms))
 async function spell(put,from,to,ok=()=>true){for(let n=from.length;n>0;n--){if(!ok())return false;put(from.slice(0,n-1));await nap(34)}for(const x of strokes(to)){if(!ok())return false;put(x);await nap(52)}return true}
 // 만드는 순서: 부채처럼 펼친 카드 세 장. 업종을 적으면 그 말이 날아가 시안을 부르고, 고른 시안이 커져 고치는 화면이 된다.
 // 카드는 용수철로 움직여 손가락, 마우스, 휴대폰 기울기에 따라 살짝 흔들린다. 만지는 순간부터는 손님이 넘긴다
 const TALE=[
  {say:'부천에서 횟집 해요',photo:'',shot:'trade-fish',words:['방어가 제철입니다','회 한 접시 드세요']},
  {say:'성수에서 미용실 해요',photo:'/tpl/media/hair-iron.webp',shot:'trade-hair',words:['오늘 예약됩니다','펌 상담부터 해요']},
  {say:'강남에서 네일샵 해요',photo:'/assets/nail-gel-r3mhqasb.jpg',shot:'nail',words:['겨울 네일 나왔어요','오늘 손끝까지 예쁘게']}]
 function fan(root){
  const box=$('.mf-c',root),deck=$('.mf-d',box),C=$$(':scope>div',deck),L=$$('.mf-t li',root),B=$$('.mf-t button',root),G=$$('.mg i',box),[k1,k2,k3]=C,n=3,DEG=17
  const line=$('span',k1),tags=$('div',k1),head=$('.kq',k2),shots=$$('img',k2),URL0=t=>'/maker/app/shots/'+t.shot+'.webp';TALE[0].photo=$('img',k1).src
  const glare=C.map(c=>{const g=document.createElement('div');g.className='gl';g.innerHTML='<i></i>';c.append(g);return g.firstChild})
  let at=0,run=0,hand=false,left=n*TALE.length-1,eye=false,k=0,drag=0,tx=0,ty=0,z=0,open=0
  const seat=i=>{const p=(i-at+n)%n;return p>1?-1:p},on=()=>eye&&!document.hidden,ripe=async ms=>{await nap(ms);while(!on())await nap(300)}

  // ---- 용수철
  const KEY=['a','x','y','z','r','s'],body=()=>({a:0,x:0,y:0,z:0,r:0,s:1}),P=C.map(()=>({v:body(),d:Object.fromEntries(KEY.map(q=>[q,0])),lift:null})),T={v:{x:0,y:0},d:{x:0,y:0}}
  const goal=i=>{
   const w=C[0].offsetWidth,p=seat(i),q=P[i];if(q.lift)return {a:q.lift*DEG*1.8,x:q.lift*w*.2,y:-w*.07,z:120,r:-q.lift*16,s:1.05}
   if(!p)return {a:drag/w*15,x:drag*.75,y:0,z:0,r:drag/w*-14,s:1}
   return {a:p*(2.5+(DEG-2.5)*open)+p*Math.abs(drag)/w*6,x:p*w*.05*open,y:0,z:-70,r:-p*9*open,s:.97}
  }
  const put=i=>{const v=P[i].v;C[i].style.transform=`translate3d(${v.x.toFixed(2)}px,${v.y.toFixed(2)}px,${v.z.toFixed(1)}px) rotate(${v.a.toFixed(3)}deg) rotateY(${v.r.toFixed(2)}deg) scale(${v.s.toFixed(4)})`}
  const jump=i=>{Object.assign(P[i].v,goal(i));KEY.forEach(q=>P[i].d[q]=0);put(i)}
  let last=0,raf=0
  const tick=t=>{
   raf=0;if(!eye)return;let dt=Math.min(.05,(t-last)/1000||.016);last=t
   const top=box.getBoundingClientRect().top;open=Math.max(open,Math.min(1,Math.max(0,(innerHeight*.9-top)/(innerHeight*.45))));if(open>.75&&!run)play()
   for(;dt>0;dt-=.0125){const h=Math.min(dt,.0125);C.forEach((_,i)=>{const g=goal(i),{v,d}=P[i];for(const q of KEY){d[q]+=((g[q]-v[q])*(q==='z'?210:150)-d[q]*(q==='z'?26:16))*h;v[q]+=d[q]*h}});for(const q of ['x','y']){T.d[q]+=(((q==='x'?tx:ty)-T.v[q])*60-T.d[q]*13)*h;T.v[q]+=T.d[q]*h}}
   C.forEach((_,i)=>put(i));const ry=T.v.x*13+Math.sin(t*.0009)*2.6,rx=T.v.y*-9+Math.cos(t*.0007)*1.4;deck.style.transform=`rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
   glare[at].style.transform=`translate3d(${(ry*2.4).toFixed(2)}%,${(rx*-2).toFixed(2)}%,0)`;raf=requestAnimationFrame(tick)
  }
  const wake=()=>{if(!raf&&!still){last=performance.now();raf=requestAnimationFrame(tick)}}
  const shine=c=>{c.classList.remove('shine');c.getBoundingClientRect();c.classList.add('shine');setTimeout(()=>c.classList.remove('shine'),1100)}

  // ---- 카드 넘기기
  const seen=()=>{L.forEach((l,i)=>l.classList.toggle('past',i<at));B.forEach((b,i)=>i===at?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));C.forEach((c,i)=>c.classList.toggle('top',i===at));G.forEach((g,i)=>g.classList.toggle('on',i===at))}
  const go=(i,how)=>{
   if(i===at)return;const p=seat(i);at=i;clearTimeout(z);P.forEach(q=>q.lift=null);seen();if(still){C.forEach((_,m)=>jump(m));return}
   if(how!=='grow'){P[i].lift=p;z=setTimeout(()=>{P[i].lift=null;setTimeout(()=>shine(C[i]),240)},270)}play()
  }
  const ghost=(cls,node)=>{const g=document.createElement('div');g.className=cls;g.append(...node);box.append(g);return g},rect=el=>{const a=el.getBoundingClientRect(),b=box.getBoundingClientRect();return {x:a.left-b.left,y:a.top-b.top,w:a.width,h:a.height}}
  // 알아들은 업종이 2번 카드의 이름표 자리로 날아간다
  const fly=()=>{
   const chip=tags.children[1],a=rect(chip),w=k2.offsetWidth,b=$('b',head),to={x:(box.clientWidth-w)/2+b.offsetLeft,y:b.offsetTop},g=ghost('fly',[chip.textContent]);head.classList.remove('got');tags.classList.add('gone')
   Object.assign(g.style,{height:a.h+'px',borderRadius:a.h+'px',fontSize:getComputedStyle(chip).fontSize,padding:'0 '+getComputedStyle(chip).paddingLeft});const s=b.offsetHeight/a.h
   g.animate([{transform:`translate(${a.x}px,${a.y}px) scale(1)`,easing:'cubic-bezier(.3,0,.5,1)'},{transform:`translate(${(a.x+to.x)/2+w*.34}px,${a.y*.46}px) scale(1.35) rotate(-7deg)`,offset:.5,easing:'cubic-bezier(.4,0,.2,1)'},{transform:`translate(${to.x}px,${to.y}px) scale(${s})`}],{duration:780,fill:'forwards'}).finished.finally(()=>{g.remove();head.classList.add('got');tags.classList.remove('gone')});g.style.transformOrigin='0 0'
  }
  // 고른 시안이 카드만큼 커져 3번 카드가 된다
  const grow=async()=>{
   const pick=shots[4],a=rect(pick),w=k3.offsetWidth,h=k3.offsetHeight,m=new Image();m.src=pick.src;const g=ghost('grow',[m]);tx=ty=0
   Object.assign(g.style,{left:a.x+'px',top:a.y+'px',width:a.w+'px',height:a.h+'px',borderRadius:w*.04+'px'});pick.style.visibility='hidden';k3.style.opacity=0
   const move=g.animate([{},{left:(box.clientWidth-w)/2+'px',top:'0px',width:w+'px',height:h+'px',borderRadius:w*.085+'px'}],{duration:680,easing:'cubic-bezier(.6,0,.15,1)',fill:'forwards'});setTimeout(()=>{if(at===1)go(2,'grow')},180);await move.finished.catch(()=>{})
   jump(2);P[2].d.s=1.1;k3.style.opacity='';pick.style.visibility='';shine(k3);await nap(60);g.remove()
  }
  // 이야기가 바뀌면 세 장이 함께 그 업종으로 갈아입는다
  const swap=(old,src)=>{if(old.getAttribute('src')===src)return;const m=old.cloneNode();m.src=src;old.after(m);m.decode().catch(()=>{}).then(()=>{old.style.opacity=0;setTimeout(()=>old.remove(),500)})}
  const wear=t=>{const [,what]=t.say.split(' ');swap($$('img',k1).at(-1),t.photo);shots[4].src=URL0(t);$('b',head).textContent=what;if(page?.t!==t){k3.querySelectorAll('iframe,.sel').forEach(x=>x.remove());swap($$('img',k3).at(-1),URL0(t));page={t,i:0,ready:new Promise(ok=>setTimeout(()=>ok(build(t).ready),2700))}}G[0].style.backgroundImage=`url("${t.photo}")`;G[2].style.backgroundImage=`url("${URL0(t)}")`}
  // 1장: 말하듯 적으면 지역과 업종을 알아듣는다
  const talk=async ok=>{
   const t=TALE[k],[where,what]=t.say.split(' ');tags.classList.remove('on')
   if(!await spell(x=>line.textContent=x,line.textContent,t.say,ok))return
   await nap(240);if(!ok())return;tags.innerHTML='<b></b><b></b>';tags.children[0].textContent=where.replace(/에서$/,'');tags.children[1].textContent=what;tags.getBoundingClientRect();tags.classList.add('on');wear(t);shine(k1);P[0].d.s=.5;await ripe(1500)
  }
  // 2장: 어울리는 시안이 한 장씩 놓이고, 훑어보다 하나를 고른다
  const mark=m=>shots.forEach((x,i)=>x.classList.toggle('on',i===m))
  const choose=async ok=>{
   mark(-1);k2.classList.add('go');shots.forEach((x,i)=>x.animate([{opacity:0,transform:`translateY(${k2.offsetWidth*.22}px) scale(.82)`},{opacity:1,transform:'none'}],{duration:560,delay:180+[0,2,4,1,3,5][i]*80,easing:'cubic-bezier(.2,1.1,.3,1)',fill:'backwards'}));await ripe(1150)
   for(const m of [3,1,4]){if(!ok())return;mark(m);await ripe(m===4?700:430)}
   if(!ok())return;shots[4].classList.add('hit');await nap(150);shots[4].classList.remove('hit');await ripe(420)
  }
  // 3장: 제목을 눌러 고친다. 만들기 화면과 같은 코드로 만든 실제 시안이다
  let page=null;const ok3=document.createElement('div');ok3.className='ok';ok3.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#12a150"/><path d="M7 12.4l3.4 3.4L17 9.2" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>홈페이지가 열렸어요';k3.append(ok3)
  const build=t=>{page={t,i:0,ready:(async()=>{
   const m=await live(),[d]=await m.designs(t.say.split(' ')[1],1);if(page.t!==t)return null;const f=fitted(k3,390),ok=wait(f,500);f.title='글자를 고치는 화면';f.srcdoc=d.html;k3.insertBefore(f,ok3);await ok;if(page.t!==t)return null
   const h=f.contentDocument.querySelector('h1'),first=h.textContent.replace(/\s+/g,' ').trim(),sel=document.createElement('div');h.textContent=first;sel.className='sel';sel.innerHTML='<b>글자 고치기</b>';k3.append(sel)
   h.style.whiteSpace='nowrap';h.style.fontSize=Math.min(parseFloat(getComputedStyle(h).fontSize),38)+'px'
   const fit=()=>{const k=k3.clientWidth/390,r=h.getBoundingClientRect(),g=f.contentDocument.createRange();g.selectNodeContents(h);const b=g.getBoundingClientRect(),w=Math.max(b.width,90),x=Math.max(b.left,10);Object.assign(sel.style,{left:(x*k-7)+'px',top:(r.top*k-6)+'px',width:(Math.min(w,374-x)*k+14)+'px',height:(Math.max(b.height,r.height)*k+12)+'px'})}
   fit();f.classList.add('on');return {h,sel,fit,words:[first.length>14?t.words[1]:first,...t.words.slice(0,first.length>14?1:2)]}
  })().catch(()=>null)};return page}
  const edit=async ok=>{
   const now=page,p=await Promise.race([now.ready,nap(3500)]);await ripe(500);if(!ok())return;if(!p)return ripe(1600)
   const {h,sel,fit,words}=p,from=h.textContent,to=words.find((x,i)=>x!==from&&i===(now.i+1)%words.length)||words[1];now.i=words.indexOf(to);fit();sel.classList.add('on');await ripe(620)
   if(ok()&&!await spell(x=>{h.textContent=x||'\u200b';fit()},from,to,ok)){h.textContent=to;fit()}await nap(380);sel.classList.remove('on');if(!ok())return;ok3.classList.add('on');shine(k3);P[2].d.s=.7;await ripe(1500);ok3.classList.remove('on');await ripe(300)
  }
  async function play(){
   const t=++run,ok=()=>t===run;if(at!==1)k2.classList.remove('go');if(at!==2)ok3.classList.remove('on');if(still)return;await ripe(at===1?200:at?420:520)
   while(ok()){
    await [talk,choose,edit][at](ok);if(!ok())return
    if(!hand&&left>0){left--;if(at===0){fly();return go(1)}if(at===1)return grow();k=(k+1)%TALE.length;return go(0)}
    if(at===0)k=(k+1)%TALE.length;await ripe(1100)
   }
  }
  // ---- 손님이 만질 때
  const take=i=>{hand=true;go((i+n)%n)};B.forEach((b,i)=>b.onclick=()=>take(i));C.forEach((c,i)=>c.onclick=()=>moved||take(i))
  let from=null,moved=false;box.onpointerdown=e=>{from=e.clientX;moved=false;if(e.pointerType==='mouse')e.preventDefault()}
  addEventListener('pointermove',e=>{if(from!==null){drag=e.clientX-from;if(Math.abs(drag)>6)moved=true}else if(e.pointerType==='mouse'&&eye){const r=box.getBoundingClientRect();tx=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width*.9)));ty=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/(r.height*.9)))}},{passive:true})
  const end=e=>{if(from===null)return;const d=e.type==='pointerup'?e.clientX-from:0;from=null;drag=0;if(Math.abs(d)>34)take(at+(d<0?1:-1))};addEventListener('pointerup',end);addEventListener('pointercancel',end)
  let b0=null,g0=0;if(phone&&!still)addEventListener('deviceorientation',e=>{if(!eye||e.beta===null)return;b0??=(g0=e.gamma,e.beta);b0+=(e.beta-b0)*.03;g0+=(e.gamma-g0)*.03;tx=Math.max(-1,Math.min(1,(e.gamma-g0)/16));ty=Math.max(-1,Math.min(1,(e.beta-b0)/16))},{passive:true})

  G[1].style.backgroundImage='url("/maker/app/shots/supercar.webp")';seen();open=still?1:0;C.forEach((_,i)=>jump(i));if(still)return
  line.textContent='';tags.classList.remove('on');new IntersectionObserver(([e])=>{eye=e.isIntersecting;if(eye){if(!page){G[0].style.backgroundImage=`url("${TALE[0].photo}")`;G[2].style.backgroundImage=`url("${URL0(TALE[0])}")`;build(TALE[0])}wake()}},{rootMargin:'60px'}).observe(box)
 }

 // ---- 첫 화면: 적은 업종에 어울리는 디자인을 세 가지씩 나란히 보여 준다. 하나만 있는 것처럼 보이지 않게, 모두 몇 종인지 함께 적는다
 function one(root){
  const stage=$('.m1',root),input=$('input',root),ghost=$('.m1-w b',root),chips=$('.m1-t',root),say=$('.m1-say',root),head=$('.m1-h b',root),row=$('.m1-s',root),btn=$('.m1-go',root),name=$('span',btn),nums=$$('.m1 [data-count]',root),seen=$('.m1-at',root),more=$('.m1-q',root),tail=$('.m1-e',root)
  // 가게는 “카페 해요”, 하는 일은 “포토그래퍼예요”
  const WHO=/(그래퍼|작가|사진가|화가|조각가|공예가|만화가|디자이너|리스트|티스트|트레이너|강사|셰프|바리스타|감독|프리랜서|크리에이터|유튜버|모델|배우|가수|성우|아나운서|쇼호스트|파티시에|개발자|프로그래머|마케터|에디터|기획자|선생님|변호사|세무사|법무사|노무사|회계사|변리사|행정사|건축사|미용사|제빵사|요리사|마술사|관리사|지도사|설계사|중개사|컨설턴트|코치|인플루언서|가이드|농부|목수|플래너|소믈리에|바텐더)$/
  const ending=w=>{if(!WHO.test(w))return ' 해요';const c=w.charCodeAt(w.length-1)-0xac00;return c%28?'이에요':'예요'}
  let at=0,turn=0,typed=0,auto=0,hand=false,mine=false,word=FIRST[0].word,mean='',boss=null
  const bg=c=>stage.style.setProperty('--bg',c),size=()=>{const n=input.value.length;ghost.textContent=input.value||' ';tail.textContent=ending(input.value.trim());stage.style.setProperty('--z',n>13?.56:n>9?.66:n>5?.82:1)}
  const ro=w=>{const c=w.charCodeAt(w.length-1)-0xac00;return c>=0&&c<11172&&c%28&&c%28!==8?'으로':'로'}
  row.innerHTML='<article class="m1-k"><a><div class="m1-d"></div><p><b></b><span>고르기</span></p></a></article>'.repeat(3)
  const cards=$$('.m1-k',row),screens=cards.map(c=>$('.m1-d',c))
  // 새 화면이 다 준비된 다음 아래에서 위로 갈아 끼운다
  const swapIn=(box,el)=>{const now=$$(':scope>.pane',box).filter(x=>x!==el);now.forEach(x=>{x.classList.toggle('was',x.classList.contains('on'));x.classList.remove('on')});el.getBoundingClientRect();el.classList.add('on');setTimeout(()=>{if(el.classList.contains('on'))now.forEach(x=>x.remove())},1250)}
  const label=(i,type,id,w,c)=>{const a=$('a',cards[i]);$('b',a).textContent=type;a.href=make(w,id,c);a.setAttribute('aria-label',`${w} 홈페이지를 ${type} 디자인으로 만들기`)}
  const shot=(i,c)=>{const m=new Image();m.alt='';m.src=c.img;m.className='pane';m.width=880;m.height=660;screens[i].append(m);return {el:m,ok:m.decode().catch(()=>{})}}
  const ahead=i=>FIRST[i].cards.forEach(c=>{new Image().src=c.img})
  chips.innerHTML=FIRST.map((x,i)=>`<button type="button" data-i="${i}">${x.word}</button>`).join('')
  const marks=i=>$$('button',chips).forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
  const count=n=>nums.forEach(x=>x.textContent=n)
  // 뜻을 고르는 단추. 적은 말이 분명하면 나오지 않는다
  const means=(q,a,c)=>{more.hidden=!a?.options?.length;if(more.hidden)return more.replaceChildren();const b=document.createElement('b');b.textContent=a.q;more.replaceChildren(b,...a.options.map(o=>{const x=document.createElement('button');x.type='button';x.textContent=o.label;x.setAttribute('aria-pressed',o.id===c);x.onclick=()=>build(q,o.id);return x}))}
  // 휴대폰에서는 옆으로 넘기고, 지금 몇 번째인지 알려 준다
  const where=()=>{const one=cards[1].offsetLeft-cards[0].offsetLeft,all=row.scrollWidth-row.clientWidth;seen.textContent=all<8?3:all-row.scrollLeft<8?3:Math.min(3,Math.round(row.scrollLeft/one)+1)}
  row.addEventListener('scroll',where,{passive:true});new ResizeObserver(where).observe(row)
  async function show(i,quiet){
   const t=++turn;at=i;mine=false;mean='';means();const {word:w,ink,cards:L}=FIRST[i],before=input.value
   marks(i);say.textContent='';stage.classList.remove('busy');name.textContent=word=w;count(COUNT);boss?.at(i)
   const typing=quiet||still||before===w?(input.value=w,size()):spell(x=>{input.value=x;size()},before,w,()=>t===turn&&document.activeElement!==input)
   const next=L.map((c,n)=>shot(n,c));await Promise.all(next.map(x=>x.ok));if(t!==turn)return next.forEach(x=>x.el.classList.contains('on')||x.el.remove())
   bg(ink);if(!quiet)row.scrollTo({left:0,behavior:still?'auto':'smooth'});head.textContent=w+'에 어울리는 디자인';next.forEach((x,n)=>{swapIn(screens[n],x.el);label(n,L[n].type,L[n].id,w)})
   await typing;if(t===turn)(window.requestIdleCallback||(f=>setTimeout(f,400)))(()=>ahead((i+1)%FIRST.length))
  }
  // 목록에 없는 업종은 실제 만들기와 같은 코드로 그 자리에서 세 가지를 만든다.
  async function build(v,pick=''){
   const q=v.replace(/\s+/g,' ').trim();if(!q){say.textContent='업종을 적어 주세요. 예: 횟집';return}
   const i=FIRST.findIndex(x=>x.word===q);if(i>=0)return show(i,true)
   const t=++turn;marks(-1);boss?.at(-1);stage.classList.add('busy');say.textContent=`${q} 사진과 글로 바꾸고 있어요.`;mean=pick
   try{
    const m=await live(),a=m.know(q),c=pick||a.guess||'',g=c?m.know(q,c):a;if(t!==turn)return;means(q,a.ask,c)
    if(!g.pack){stage.classList.remove('busy');say.textContent=a.ask?.stop?a.ask.q:a.ask?.options?.length?'하나만 골라 주시면 바로 보여 드려요.':'어떤 일을 하시는지 조금만 더 적어 주세요. 예: 부천에서 횟집';word=q;name.textContent=q;return}
    mean=c
    name.textContent=g.label;const L=await m.designs(q,3,c);if(t!==turn)return;if(!L.length)throw Error('none')
    row.scrollTo({left:0});const put=(d,n)=>{const el=document.createElement('div');el.className='pane';screens[n].append(el);const f=fitted(el,1280);f.title='';f.setAttribute('sandbox','allow-scripts');const ok=wait(f);f.srcdoc=d.html;el.append(f);return ok.then(()=>{if(t!==turn)return el.remove();label(n,d.type,d.id,q,c);swapIn(screens[n],el)})}
    const [first,...rest]=L;await put(first,0);if(t!==turn)return
    bg(INK[first.id]||'#26324a');word=q;head.textContent=g.label+ro(g.label)+' 바꾼 디자인';count(m.total(q,c));say.textContent='적으신 업종으로 만들고 있어요.'
    await Promise.all(rest.map((d,n)=>put(d,n+1)));if(t!==turn)return;stage.classList.remove('busy');say.textContent=''
   }catch(e){if(t!==turn)return;stage.classList.remove('busy');say.textContent='지금은 바로 보여드리지 못했어요. 단추를 누르면 이어서 볼 수 있어요.';word=q;name.textContent='우리 가게'}
  }
  const stop=()=>{hand=true;clearInterval(auto)}
  chips.onclick=e=>{const b=e.target.closest('button');if(b){stop();show(+b.dataset.i)}}
  row.addEventListener('pointerdown',stop,{passive:true});row.addEventListener('focusin',stop)
  input.addEventListener('focus',()=>{stop();live().catch(()=>{});if(word&&strokes(word).includes(input.value))input.value=word;size();input.select()})
  input.addEventListener('input',()=>{stop();mine=true;size();clearTimeout(typed);typed=setTimeout(()=>{if(input.value.trim())build(input.value)},900)})
  input.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();clearTimeout(typed);build(input.value);input.blur()})
  $('form',root).onsubmit=e=>{e.preventDefault();const q=mine&&input.value.trim()||word;location.href=make(q,'',q===word?mean:'')} // 저절로 바뀌는 중에 누르면 적다 만 글자 대신 온전한 업종으로 간다
  // 대표가 정한 견본으로 바꾼다. 바뀐 업종이 지금 보이는 업종이면 그 자리에서 갈아 끼운다.
  const take=L=>{let now=false;for(const x of L||[]){const i=FIRST.findIndex(f=>f.word===x.word);if(i<0||x.cards?.length!==3||FIRST[i].cards.map(c=>c.id).join()===x.cards.map(c=>c.id).join())continue;FIRST[i].cards=x.cards;if(i===at&&word===x.word)now=true}return now}
  size();where();let drawn=false;const start=()=>{if(!drawn){drawn=true;show(0)}};setTimeout(start,450);early.then(v=>{const now=take(v?.front);if(!drawn)start();else if(now)show(at,true)})
  // 손대기 전에는 한 바퀴만 저절로 바뀐다.
  if(!still&&!lite){let n=0;auto=setInterval(()=>{if(hand)return clearInterval(auto);if(document.hidden||stage.getBoundingClientRect().bottom<200||!$('.pane.on',row))return;if(++n>=FIRST.length){clearInterval(auto);return show(0)}show(n)},phone?5600:4800)}
  // 대표로 로그인했을 때만 바꾸는 도구를 불러온다. 단추를 숨기는 것은 보안이 아니다. 저장할 때 서버가 대표인지 다시 확인한다.
  const role=async()=>{
   if(window.gpRole!=='owner'){boss?.off();boss=null;return}
   if(boss)return;stop();try{const m=await import('/maker/app/home-front.mjs');if(boss||window.gpRole!=='owner')return;boss=await m.edit({cards,row,list:()=>FIRST,apply:v=>{if(take(v))show(at,true)}});if(boss)boss.at(word===FIRST[at].word?at:-1)}catch{boss=null}
  }
  addEventListener('gp-role',role);if(window.gpRole)role()
  return stop
 }

 // 웹플랫폼: 이름을 누르면 그 설명과 화면만 보인다
 function shelf(root){const names=$$('.mp-l button',root),views=$$('.mp-v a',root);names.forEach((b,i)=>b.onclick=()=>{names.forEach((x,n)=>x.setAttribute('aria-expanded',n===i));views.forEach((x,n)=>x.classList.toggle('on',n===i));if(innerWidth<1001)b.scrollIntoView({behavior:still?'auto':'smooth',block:'nearest',inline:'center'})})}

 class Make extends HTMLElement{
  connectedCallback(){
   if(this.ready)return;this.ready=true
   this.addEventListener('submit',e=>{const f=e.target;if(e.defaultPrevented||!f.dataset.go)return;e.preventDefault();const q=f.elements.q.value.trim();if(!q){f.elements.q.focus();return}location.href=f.dataset.go==='url'?'/maker.html#/new/url/'+encodeURIComponent(q):make(q)})
   // 첫 화면 위에서는 머리글이 바탕에 녹아 있고, 내려가면 원래의 흰 막대로 돌아온다. 떠 있는 단추들도 첫 화면을 지나야 나온다.
   let bar=null;const tone=()=>{
    const y=-this.getBoundingClientRect().top,hero=$('.m1',this),past=!hero||hero.getBoundingClientRect().bottom<innerHeight*.45
    document.body.classList.toggle('mk-top',!past&&this.isConnected)
    bar??=document.querySelector('gp-header');if(!bar?.shadowRoot)return
    if(!bar.shadowRoot.querySelector('[data-mk]')){const s=document.createElement('style');s.dataset.mk='';s.textContent=':host{transition:top .25s}nav{transition:background .25s,box-shadow .25s}:host([data-clear]) nav{background:none;box-shadow:none}:host([data-clear]) nav .brand i{background:currentColor;opacity:.4}:host([data-clear]) nav .apply{background:none;box-shadow:inset 0 0 0 1.5px currentColor}:host([data-clear=dark]) nav .apply{color:#14171f}';bar.shadowRoot.append(s)}
    if(this.isConnected&&y<24)bar.dataset.clear='dark';else delete bar.dataset.clear
   }
   addEventListener('scroll',tone,{passive:true,capture:true});addEventListener('hashchange',()=>setTimeout(tone,50));for(const t of [0,300,1200])setTimeout(tone,t)
   one(this);fan(this);shelf(this);tone()
  }
  disconnectedCallback(){setTimeout(()=>{document.body.classList.remove('mk-top');const b=document.querySelector('gp-header');if(b)delete b.dataset.clear},0)}
 }
 customElements.define('gp-make',Make)
})()
