// 첫 화면. 업종을 적으면 그 자리에서 우리 업종으로 만든 실제 시안을 보여준다. 외부 요청이나 추적은 하지 않는다.
(()=>{
 const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)]
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches,phone=matchMedia('(max-width:700px)').matches,lite=navigator.connection?.saveData
 const make=(q,tpl)=>'/maker.html#/new'+(q?(tpl?'/pick/'+tpl+'/':'/trade/')+encodeURIComponent(q):'')
 // 처음부터 보여 주는 업종과 시안. [업종, 바탕색, 견본 번호, 견본 이름]
 const FIRST=[['밥집','#1f4632','table','오늘반상'],['카페','#46291c','cupful','컵가득 커피'],['펜션','#2f6570','curtain','커튼너머'],['헬스장','#3a2806','plates','쇠소리 짐'],['네일샵','#8a4b52','tint','다섯손톱'],['세탁소','#155a62','spin','문앞세탁'],['사진관','#23262e','snap','긴오후']]
 // 적은 업종에 맞춰 새로 만든 시안의 바탕색. 시안마다 가장 많이 쓰는 색을 어둡게 잡았다(흰 글자 대비 4.5 이상).
 const INK={restaurant:'#5a2a1a',bakery:'#4a2413',cafe:'#3b2c10',bar:'#3b2410',cinematic:'#2a1a12','pension-01':'#2f4a2b','pension-03':'#7d2e20','pension-04':'#a2472a','pension-05':'#1b6295','pension-06':'#12506b','pension-07':'#1f3048','pension-09':'#7a3e22',panels:'#2b2b2b',stay:'#2d4a3e',supercar:'#14233f',towns:'#2a2a2c',class:'#2b3fa0',gym:'#0f3d22',mall:'#1b4f8f',car:'#123a7a','dealer-3d':'#7a2c10','wear-knit':'#23352f','wear-denim':'#2c4a78',fashion:'#3a34a8',nail:'#5b3fb0',look:'#6b4f3a',gauge:'#3b3108',fork:'#2450b8',hair:'#2a1f1a',pilates:'#245c4d',margin:'#4b4640',wave:'#a83470',detailing:'#0c5f59',company:'#0a2a5e',bike:'#7a1d14'}
 let mod=null;const live=()=>mod??=import('/maker/app/home-live.mjs').catch(e=>{mod=null;throw e})
 // 시안 화면을 칸 너비에 맞춰 줄인다. PC 시안은 1280, 휴대폰은 390 너비로 그린다.
 const fitted=(box,W)=>{const f=document.createElement('iframe'),fit=()=>{const w=W.call?W(box):W,k=box.clientWidth/w;f.style.cssText=`width:${w}px;height:${Math.ceil(box.clientHeight/k)}px;transform:scale(${k})`};f.tabIndex=-1;f.setAttribute('aria-hidden','true');f.setAttribute('scrolling','no');fit();new ResizeObserver(fit).observe(box);return f}
 // 휴대폰 카드는 화면 높이에 따라 낮아지므로, 시안의 제목까지 들어오는 높이(630)를 지키도록 너비를 정한다.
const tall=box=>Math.min(560,Math.max(390,Math.round(box.clientWidth*630/(box.clientHeight||630))))
const wait=(f,ms=700)=>new Promise(ok=>{const t=setTimeout(ok,9000);f.onload=()=>{clearTimeout(t);setTimeout(ok,ms)}})

 const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
 const strokes=w=>{const out=[];let done='';for(const c of w){const n=c.charCodeAt(0)-0xac00;if(n>=0&&n<11172){out.push(done+CHO[Math.floor(n/588)]);if(n%28)out.push(done+String.fromCharCode(0xac00+n-n%28))}done+=c;out.push(done)}return out}
 const nap=ms=>new Promise(r=>setTimeout(r,ms))
 async function spell(put,from,to,ok=()=>true){for(let n=from.length;n>0;n--){if(!ok())return false;put(from.slice(0,n-1));await nap(34)}for(const x of strokes(to)){if(!ok())return false;put(x);await nap(52)}return true}
 const seen=(el,fn)=>{let on=false;new IntersectionObserver(([e])=>{on=e.isIntersecting;if(on&&!el.dataset.go){el.dataset.go=1;fn(()=>on&&!document.hidden)}},{rootMargin:'80px'}).observe(el)}
 // 아래쪽 설명 그림: 말하듯 적는 칸, 간판이 바뀌는 가게, 눌러 고치는 화면
 function how(root){
  if(!still)$$('[data-type]',root).forEach(el=>seen(el,async on=>{
   const list=el.dataset.type.split('|'),pics=$$('img',el.closest('[data-turn]')||document.createElement('i'));let i=0
   for(;;){await nap(2600);while(!on())await nap(400);const n=(i+1)%list.length;const typing=spell(x=>el.textContent=x,list[i],list[n]);if(pics.length){await nap(620);pics.forEach((p,k)=>p.classList.toggle('on',k===n))}await typing;i=n}
  }))
  $$('[data-edit]',root).forEach(box=>seen(box,async on=>{
   try{
    const m=await live(),[d]=await m.designs('횟집',1),f=fitted(box,box.clientWidth<420?620:900),ok=wait(f,500);f.title='글자를 고치는 화면';f.srcdoc=d.html;box.append(f);await ok
    const h=f.contentDocument.querySelector('h1');if(!h)return;const first=h.textContent.replace(/\s+/g,' ').trim();h.textContent=first
    const sel=document.createElement('div');sel.className='sel';sel.innerHTML='<b>글자 고치기</b>';box.append(sel);f.classList.add('on')
    const fit=()=>{const k=box.clientWidth/parseFloat(f.style.width),r=h.getBoundingClientRect(),g=f.contentDocument.createRange();g.selectNodeContents(h);const t=g.getBoundingClientRect(),w=Math.max(t.width,120);Object.assign(sel.style,{left:(r.left*k-10)+'px',top:(r.top*k-8)+'px',width:(Math.min(w,r.width)*k+20)+'px',height:(Math.max(t.height,r.height)*k+16)+'px'})}
    const words=[first,'방어가 제철입니다','회 한 접시, 매운탕까지'];h.style.whiteSpace='nowrap';h.style.fontSize=Math.min(parseFloat(getComputedStyle(h).fontSize),46)+'px';let i=0;fit();if(still)return sel.classList.add('on')
    for(;;){await nap(1500);while(!on())await nap(400);sel.classList.add('on');await nap(700);const n=(i+1)%words.length;await spell(x=>{h.textContent=x||'\u200b';fit()},words[i],words[n]);i=n;await nap(500);sel.classList.remove('on');await nap(1300)}
   }catch{}
  }))
 }

 // ---- 첫 화면: 적은 업종으로 화면 색과 시안이 통째로 바뀐다
 function one(root){
  const stage=$('.m1',root),mini=$('.m1-p',root),input=$('input',root),ghost=$('.m1-w b',root),screen=$('.m1-d',root),chips=$('.m1-t',root),say=$('.m1-say',root),cap=$('.m1-c',root),btn=$('.m1-go button',root),name=$('span',btn)
  let at=0,turn=0,typed=0,auto=0,hand=false,pick=FIRST[0][2],word=FIRST[0][0];const panes=new Map()
  const bg=c=>stage.style.setProperty('--bg',c),size=()=>{const n=input.value.length;ghost.textContent=input.value||' ';stage.style.setProperty('--z',n>13?.56:n>9?.66:n>5?.82:1)}
  const swapIn=(box,el)=>{const now=$$(':scope>.pane',box).filter(x=>x!==el);now.forEach(x=>{x.classList.toggle('was',x.classList.contains('on'));x.classList.remove('on')});el.getBoundingClientRect();el.classList.add('on');setTimeout(()=>{if(el.classList.contains('on'))now.forEach(x=>{x.classList.remove('was');if(x.dataset.once)x.remove()})},1050)}
  const on=el=>swapIn(screen,el)
  // 카드가 자리 잡으면 그 위에 살아 움직이는 실제 시안을 얹는다(PC). 사진(card.webp)을 찍은 너비와 같아야 겹치는 순간 글자가 두 겹으로 보이지 않는다
  let alive=0;const quietLive=()=>{clearTimeout(alive);$$('.live',screen).forEach(x=>x.remove())}
  const wake=id=>{quietLive();if(phone||lite||still)return;alive=setTimeout(()=>{for(const [to,W] of [[screen,1280],[mini,390]]){const box=document.createElement('div');box.className='pane live';to.append(box);const f=fitted(box,W);f.title='';const ok=wait(f,600);f.src='/samples/'+id+'/';box.append(f);ok.then(()=>box.classList.add('on'))}},1500)}
  const caption=(t,url)=>{cap.innerHTML=t;if(url){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent='직접 열어 보기';cap.append(' ',a)}}
  chips.innerHTML=FIRST.map((x,i)=>`<button type="button" data-i="${i}">${x[0]}</button>`).join('')
  const marks=i=>$$('button',chips).forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
  const pane=i=>{
   if(panes.has(i))return panes.get(i);const id=FIRST[i][2];let el
   if(phone&&!lite){el=document.createElement('div');el.className='pane';screen.append(el);const f=fitted(el,tall);f.title=FIRST[i][3]+' 시안';el.ready=wait(f,300);f.src='/samples/'+id+'/';el.append(f)}
   else{const pic=(box,src,alt)=>{const m=new Image();m.alt=alt;m.src=src;m.className='pane';box.append(m);m.ready=m.decode().catch(()=>{});return m};el=pic(screen,'/samples/'+id+'/card.webp',FIRST[i][0]+' 홈페이지 시안 '+FIRST[i][3]);el.small=pic(mini,'/originals/thumbs/'+id+'-m.webp','');const a=el.ready,b=el.small.ready;el.ready=Promise.all([a,b])}
   panes.set(i,el);return el
  }
  async function show(i,quiet){
   const t=++turn;at=i;const [w,c,id,title]=FIRST[i],before=input.value;quietLive()
   marks(i);say.textContent='';stage.classList.remove('busy');name.textContent=word=w;pick=id;const el=pane(i),typing=quiet||still||before===w?(input.value=w,size()):spell(x=>{input.value=x;size()},before,w,()=>t===turn&&document.activeElement!==input);await el.ready;if(t!==turn)return
   bg(c);on(el);if(el.small)swapIn(mini,el.small);wake(id);await typing;if(t!==turn)return;caption(`위 화면은 구조픽 시안 ‘${title}’${(title.charCodeAt(title.length-1)-0xac00)%28?'이에요':'예요'}. 상호와 사진은 예시입니다.`,'/samples/'+id+'/')
   if(!phone)(window.requestIdleCallback||(f=>setTimeout(f,400)))(()=>pane((i+1)%FIRST.length))
  }
  // 목록에 없는 업종은 실제 만들기와 같은 코드로 그 자리에서 만든다.
  async function build(v){
   const q=v.replace(/\s+/g,' ').trim();if(!q){say.textContent='업종을 적어 주세요. 예: 횟집';return}
   const i=FIRST.findIndex(x=>x[0]===q);if(i>=0)return show(i,true)
   const t=++turn;marks(-1);quietLive();stage.classList.add('busy');say.textContent=`${q} 사진과 글로 바꾸고 있어요.`
   try{
    const m=await live(),g=m.know(q);if(t!==turn)return
    if(!g.pack){stage.classList.remove('busy');say.textContent='어떤 업종인지 조금만 더 적어 주세요. 예: 부천에서 횟집';return}
    const [d]=await m.designs(q,1);if(t!==turn)return
    const page=(box,W)=>{const el=document.createElement('div');el.className='pane';el.dataset.once=1;box.append(el);const f=fitted(el,W);f.title=g.label+' 홈페이지 시안';f.setAttribute('sandbox','allow-scripts');const ok=wait(f);f.srcdoc=d.html;el.append(f);el.ok=ok;return el}
    const el=page(screen,phone?tall:1280),sm=phone?null:page(mini,390);await Promise.all([el.ok,sm?.ok]);if(t!==turn){el.remove();sm?.remove();return}
    stage.classList.remove('busy');bg(INK[d.id]||'#26324a');on(el);if(sm)swapIn(mini,sm)
    word=q;pick=d.id;name.textContent=g.label;say.textContent='';caption('적으신 업종으로 방금 만든 시안이에요. 상호와 사진은 예시이고, 다음 화면에서 다른 디자인도 고를 수 있어요.')
   }catch(e){if(t!==turn)return;stage.classList.remove('busy');say.textContent='지금은 바로 보여드리지 못했어요. 아래 단추를 누르면 이어서 만들 수 있어요.';word=q;pick='';name.textContent='우리 가게'}
  }
  const stop=()=>{hand=true;clearInterval(auto)}
  chips.onclick=e=>{const b=e.target.closest('button');if(b){stop();show(+b.dataset.i)}}
  input.addEventListener('focus',()=>{stop();live().catch(()=>{});if(word&&strokes(word).includes(input.value))input.value=word;size();input.select()})
  input.addEventListener('input',()=>{stop();size();clearTimeout(typed);typed=setTimeout(()=>{if(input.value.trim())build(input.value)},900)})
  input.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();clearTimeout(typed);build(input.value);input.blur()})
  $('form',root).onsubmit=e=>{e.preventDefault();location.href=make(word,pick)}
  size();show(0)
  // 손대기 전에는 한 바퀴만 저절로 바뀐다.
  if(!still&&!lite){let n=0;auto=setInterval(()=>{if(hand)return clearInterval(auto);if(document.hidden||stage.getBoundingClientRect().bottom<200||!$('.pane.on',screen))return;if(++n>=FIRST.length){clearInterval(auto);return show(0)}show(n)},phone?5600:4800)}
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
   one(this);how(this);shelf(this);tone()
  }
  disconnectedCallback(){setTimeout(()=>{document.body.classList.remove('mk-top');const b=document.querySelector('gp-header');if(b)delete b.dataset.clear},0)}
 }
 customElements.define('gp-make',Make)
})()
