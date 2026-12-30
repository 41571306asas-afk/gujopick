// 첫 화면. 업종을 적으면 그 자리에서 우리 업종으로 만든 실제 시안을 보여준다. 외부 요청이나 추적은 하지 않는다.
// 미리보기 가지: 세 안(?v=1, 2, 3)을 한 주소에서 바꿔 본다. 고른 안만 남기고 아래쪽 고르기 단추(.mk-pick)는 뺀다.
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
 const fitted=(box,W)=>{const f=document.createElement('iframe'),fit=()=>{const k=box.clientWidth/W;f.style.cssText=`width:${W}px;height:${Math.ceil(box.clientHeight/k)}px;transform:scale(${k})`};f.tabIndex=-1;f.setAttribute('aria-hidden','true');f.setAttribute('scrolling','no');fit();new ResizeObserver(fit).observe(box);return f}
 const wait=(f,ms=700)=>new Promise(ok=>{const t=setTimeout(ok,9000);f.onload=()=>{clearTimeout(t);setTimeout(ok,ms)}})

 // ---- 1안: 적은 업종으로 화면 색과 시안이 통째로 바뀐다
 function one(root){
  const stage=$('.m1',root),input=$('input',root),ghost=$('.m1-w b',root),screen=$('.m1-s',root),chips=$('.m1-t',root),say=$('.m1-say',root),cap=$('.m1-c',root),btn=$('.m1-go button',root),name=$('span',btn)
  let at=0,turn=0,typed=0,auto=0,hand=false,pick=FIRST[0][2],word=FIRST[0][0];const panes=new Map()
  const bg=c=>stage.style.setProperty('--bg',c),size=()=>{const n=input.value.length;ghost.textContent=input.value||' ';stage.style.setProperty('--z',n>13?.56:n>9?.66:n>5?.82:1)}
  const on=el=>{for(const x of screen.children)x.classList.toggle('on',x===el)}
  const caption=(t,url)=>{cap.innerHTML=t;if(url){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent='직접 열어 보기';cap.append(' ',a)}}
  chips.innerHTML=FIRST.map((x,i)=>`<button type="button" data-i="${i}">${x[0]}</button>`).join('')
  const marks=i=>$$('button',chips).forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
  const pane=i=>{
   if(panes.has(i))return panes.get(i);const id=FIRST[i][2];let el
   if(phone&&!lite){el=document.createElement('div');el.className='pane';screen.append(el);const f=fitted(el,390);f.title=FIRST[i][3]+' 시안';el.ready=wait(f,300);f.src='/samples/'+id+'/';el.append(f)}
   else{el=new Image();el.alt=FIRST[i][0]+' 홈페이지 시안 '+FIRST[i][3];el.src='/samples/'+id+'/card.webp';el.className='pane';screen.append(el);el.ready=el.decode().catch(()=>{})}
   panes.set(i,el);return el
  }
  async function show(i,quiet){
   const t=++turn;at=i;const [w,c,id,title]=FIRST[i];if(!quiet||document.activeElement!==input){input.value=w;size()}
   marks(i);say.textContent='';stage.classList.remove('busy');name.textContent=word=w;pick=id;bg(c);const el=pane(i);await el.ready;if(t!==turn)return
   on(el);caption(`위 화면은 구조픽 시안 ‘${title}’${(title.charCodeAt(title.length-1)-0xac00)%28?'이에요':'예요'}. 상호와 사진은 예시입니다.`,'/samples/'+id+'/')
   if(!phone)(window.requestIdleCallback||(f=>setTimeout(f,400)))(()=>pane((i+1)%FIRST.length))
  }
  // 목록에 없는 업종은 실제 만들기와 같은 코드로 그 자리에서 만든다.
  async function build(v){
   const q=v.replace(/\s+/g,' ').trim();if(!q){say.textContent='업종을 적어 주세요. 예: 횟집';return}
   const i=FIRST.findIndex(x=>x[0]===q);if(i>=0)return show(i,true)
   const t=++turn;marks(-1);stage.classList.add('busy');say.textContent=`${q} 사진과 글로 바꾸고 있어요.`
   try{
    const m=await live(),g=m.know(q);if(t!==turn)return
    if(!g.pack){stage.classList.remove('busy');say.textContent='어떤 업종인지 조금만 더 적어 주세요. 예: 부천에서 횟집';return}
    const [d]=await m.designs(q,1);if(t!==turn)return
    const el=document.createElement('div');el.className='pane';screen.append(el);const f=fitted(el,phone?390:1280);f.title=g.label+' 홈페이지 시안';f.setAttribute('sandbox','allow-scripts');const ok=wait(f);f.srcdoc=d.html;el.append(f);await ok
    if(t!==turn){el.remove();return}
    stage.classList.remove('busy');bg(INK[d.id]||'#26324a');on(el);$$('.pane',screen).forEach(x=>{if(x!==el&&![...panes.values()].includes(x))setTimeout(()=>x.remove(),700)})
    word=q;pick=d.id;name.textContent=g.label;say.textContent='';caption('적으신 업종으로 방금 만든 시안이에요. 상호와 사진은 예시이고, 다음 화면에서 다른 디자인도 고를 수 있어요.')
   }catch(e){if(t!==turn)return;stage.classList.remove('busy');say.textContent='지금은 바로 보여드리지 못했어요. 아래 단추를 누르면 이어서 만들 수 있어요.';word=q;pick='';name.textContent='우리 가게'}
  }
  const stop=()=>{hand=true;clearInterval(auto)}
  chips.onclick=e=>{const b=e.target.closest('button');if(b){stop();show(+b.dataset.i)}}
  input.addEventListener('focus',()=>{stop();live().catch(()=>{});input.select()})
  input.addEventListener('input',()=>{stop();size();clearTimeout(typed);typed=setTimeout(()=>{if(input.value.trim())build(input.value)},900)})
  input.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();clearTimeout(typed);build(input.value);input.blur()})
  $('form',root).onsubmit=e=>{e.preventDefault();location.href=make(word,pick)}
  size();show(0)
  // 손대기 전에는 한 바퀴만 저절로 바뀐다.
  if(!still&&!lite){let n=0;auto=setInterval(()=>{if(hand)return clearInterval(auto);if(document.hidden||stage.getBoundingClientRect().bottom<200)return;if(++n>=FIRST.length){clearInterval(auto);return show(0)}show(n)},phone?5200:3800)}
  return stop
 }

 // ---- 2안: 시안들이 간판을 달고 늘어선 골목
 function two(root){
  const S=[['빵집','bakery',330,'#ffffff','#8a3324'],['세차장','detailing',400,'#0f7f76','#ffffff'],['미용실','trade-hair',352,'#ffffff','#14171f'],['펜션','stay',436,'#14171f','#ffffff'],['횟집','trade-fish',384,'#c4281a','#ffffff'],['오토바이','bike',420,'#ffcf24','#14171f'],['카페','trade-cafe',346,'#6a3d1f','#ffffff'],['옷가게','wear-tailor',396,'#1b58e8','#ffffff'],['네일샵','nail',338,'#ffffff','#5b3fb0'],['헬스장','gym',410,'#1db954','#0a1a10'],['애견미용','trade-dog',360,'#ff8fb8','#14171f'],['술집','bar',392,'#14171f','#ffcf6b'],['중고차','car',348,'#123a7a','#ffffff'],['펜션','pension-04',424,'#ffffff','#b4552d']]
  const shop=([n,id,h,b,c],i,copy)=>`<a href="${make(n)}" style="--h:${h}px;--b:${b};--c:${c}" ${copy?'tabindex="-1" aria-hidden="true"':`aria-label="${n} 홈페이지 만들기"`}><img ${i>8||copy?'loading="lazy"':''} src="/maker/app/shots/${id}.webp" alt=""><span>${n}</span></a>`
  const t=$('.m2-t',root);t.innerHTML=S.map((x,i)=>shop(x,i)).join('')+(still?'':S.map((x,i)=>shop(x,i,true)).join(''));t.classList.toggle('go',!still)
 }

 // ---- 3안: 로고의 네 블록. 적으면 나머지 세 블록이 우리 업종 시안으로 바뀐다
 function three(root){
  const input=$('.m3-w input',root),say=$('.m3-w [role=status]',root),keep=say.textContent;let typed=0,turn=0
  async function build(q){
   const t=++turn;if(!q){say.textContent=keep;return}
   say.textContent=`${q} 시안 세 가지를 만들고 있어요.`
   try{
    const m=await live(),g=m.know(q);if(t!==turn)return
    if(!g.pack){say.textContent='어떤 업종인지 조금만 더 적어 주세요. 예: 부천 횟집';return}
    const list=await m.designs(q,3);if(t!==turn)return
    await Promise.all($$('.m3-b',root).map(async(a,i)=>{
     const d=list[i];if(!d)return;const f=fitted(a,1280);f.title=g.label+' 시안 '+(i+1);f.setAttribute('sandbox','allow-scripts');const ok=wait(f);f.srcdoc=d.html;a.append(f);await ok;if(t!==turn)return f.remove()
     $$('iframe',a).forEach(x=>x!==f&&x.remove());f.classList.add('on');a.href=make(q,d.id);a.removeAttribute('target');a.setAttribute('aria-label',g.label+' '+(i+1)+'번 시안으로 만들기')
    }))
    if(t===turn)say.textContent=`${g.label} 시안이에요. 블록을 누르면 그 디자인으로 시작해요.`
   }catch(e){if(t===turn)say.textContent=keep}
  }
  input.addEventListener('focus',()=>live().catch(()=>{}))
  input.addEventListener('input',()=>{clearTimeout(typed);typed=setTimeout(()=>build(input.value.trim()),900)})
 }

 class Make extends HTMLElement{
  connectedCallback(){
   if(this.ready)return;this.ready=true
   this.addEventListener('submit',e=>{const f=e.target;if(e.defaultPrevented||!f.dataset.go)return;e.preventDefault();const q=f.elements.q.value.trim();if(!q){f.elements.q.focus();return}location.href=f.dataset.go==='url'?'/maker.html#/new/url/'+encodeURIComponent(q):make(q)})
   const views={1:[...this.children].find(x=>x.dataset.mv==='1')},run={1:one,2:two,3:three},stops={}
   for(const n of [2,3]){const t=$(`template[data-mv="${n}"]`,this),d=document.createElement('div');d.className='mv';d.dataset.mv=n;d.append(t.content);t.replaceWith(d);views[n]=d}
   const go=n=>{
    this.dataset.v=n;for(const k in views)views[k].hidden=+k!==n
    $$('.mk-pick button',this).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.pick===n))
    if(n!==1)stops[1]?.();if(!views[n].on){views[n].on=true;stops[n]=run[n](views[n])}
    tone()
   }
   $('.mk-pick',this).onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=+b.dataset.pick,u=new URL(location.href);u.searchParams.set('v',n);history.replaceState(history.state,'',u);go(n);scrollTo({top:0,behavior:still?'auto':'smooth'})}
   // 첫 화면 위에서는 머리글이 바탕에 녹아 있고, 내려가면 원래의 흰 막대로 돌아온다. 떠 있는 단추들도 첫 화면을 지나야 나온다.
   let bar=null;const tone=()=>{
    const y=scrollY,hero=$('.mv:not([hidden])>:first-child',this),past=!hero||hero.getBoundingClientRect().bottom<innerHeight*.45
    document.body.classList.toggle('mk-top',!past&&this.isConnected)
    bar??=document.querySelector('gp-header');if(!bar?.shadowRoot)return
    if(!bar.shadowRoot.querySelector('[data-mk]')){const s=document.createElement('style');s.dataset.mk='';s.textContent=':host{transition:top .25s}nav{transition:background .25s,box-shadow .25s}:host([data-clear]) nav{background:none;box-shadow:none}:host([data-clear=light]) nav,:host([data-clear=light]) nav .logo,:host([data-clear=light]) nav .logo[data-off]{color:#fff}:host([data-clear]) nav .brand i{background:currentColor;opacity:.4}:host([data-clear]) nav .apply{background:none;box-shadow:inset 0 0 0 1.5px currentColor}:host([data-clear=dark]) nav .apply{color:#14171f}:host([data-clear=light]) nav a:hover,:host([data-clear=light]) nav button:hover{color:#fff;opacity:.8}';bar.shadowRoot.append(s)}
    if(this.isConnected&&y<24)bar.dataset.clear=this.dataset.v==='2'?'dark':'light';else delete bar.dataset.clear
   }
   addEventListener('scroll',tone,{passive:true});addEventListener('hashchange',()=>setTimeout(tone,50));for(const t of [0,300,1200])setTimeout(tone,t);this.tone=tone
   const v=+new URLSearchParams(location.search).get('v');go([1,2,3].includes(v)?v:1)
  }
  disconnectedCallback(){setTimeout(()=>{document.body.classList.remove('mk-top');const b=document.querySelector('gp-header');if(b)delete b.dataset.clear},0)}
 }
 customElements.define('gp-make',Make)
})()
