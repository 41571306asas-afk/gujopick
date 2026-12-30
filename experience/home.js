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

 // ---- 1안: 적은 업종으로 화면 색과 시안이 통째로 바뀐다
 function one(root){
  const stage=$('.m1',root),mini=$('.m1-p',root),input=$('input',root),ghost=$('.m1-w b',root),screen=$('.m1-s',root),chips=$('.m1-t',root),say=$('.m1-say',root),cap=$('.m1-c',root),btn=$('.m1-go button',root),name=$('span',btn)
  let at=0,turn=0,typed=0,auto=0,hand=false,pick=FIRST[0][2],word=FIRST[0][0];const panes=new Map()
  const bg=c=>stage.style.setProperty('--bg',c),size=()=>{const n=input.value.length;ghost.textContent=input.value||' ';stage.style.setProperty('--z',n>13?.56:n>9?.66:n>5?.82:1)}
  const swapIn=(box,el)=>{const now=$$(':scope>.pane',box).filter(x=>x!==el);now.forEach(x=>{x.classList.toggle('was',x.classList.contains('on'));x.classList.remove('on')});el.getBoundingClientRect();el.classList.add('on');setTimeout(()=>{if(el.classList.contains('on'))now.forEach(x=>{x.classList.remove('was');if(x.dataset.once)x.remove()})},1050)}
  const on=el=>swapIn(screen,el)
  // 카드가 자리 잡으면 그 위에 살아 움직이는 실제 시안을 얹는다(PC)
  let alive=0;const quietLive=()=>{clearTimeout(alive);$$('.live',screen).forEach(x=>x.remove())}
  const wake=id=>{quietLive();if(phone||lite||still)return;alive=setTimeout(()=>{for(const [to,W] of [[screen,1200],[mini,390]]){const box=document.createElement('div');box.className='pane live';to.append(box);const f=fitted(box,W);f.title='';const ok=wait(f,600);f.src='/samples/'+id+'/';box.append(f);ok.then(()=>box.classList.add('on'))}},1500)}
  const caption=(t,url)=>{cap.innerHTML=t;if(url){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent='직접 열어 보기';cap.append(' ',a)}}
  chips.innerHTML=FIRST.map((x,i)=>`<button type="button" data-i="${i}">${x[0]}</button>`).join('')
  const marks=i=>$$('button',chips).forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
  const pane=i=>{
   if(panes.has(i))return panes.get(i);const id=FIRST[i][2];let el
   if(phone&&!lite){el=document.createElement('div');el.className='pane';screen.append(el);const f=fitted(el,390);f.title=FIRST[i][3]+' 시안';el.ready=wait(f,300);f.src='/samples/'+id+'/';el.append(f)}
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
    const el=page(screen,phone?390:1280),sm=phone?null:page(mini,390);await Promise.all([el.ok,sm?.ok]);if(t!==turn){el.remove();sm?.remove();return}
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
  if(!still&&!lite){let n=0;auto=setInterval(()=>{if(hand)return clearInterval(auto);if(document.hidden||stage.getBoundingClientRect().bottom<200)return;if(++n>=FIRST.length){clearInterval(auto);return show(0)}show(n)},phone?5600:4800)}
  return stop
 }

 // ---- 2안: 시안이 불 켜진 가게가 되어 늘어선 저녁 골목. 업종을 적으면 간판을 갈아 달고 그 가게 앞으로 걸어간다.
 // [견본 번호, 간판, 업종, [간판 글자색, 굵기, 자간], [돌출 간판 바탕, 글자], 외벽(0 벽돌 1 노출 콘크리트 2 골강판 3 미장)]
 const SHOPS=[['flower','모아꽃','꽃집',['#fff2d6',800,.02],['#f5f1e6','#1d5b3a'],3],['cupful','컵가득 커피','카페',['#ffffff',700],['#4a2a18','#ffe9c9'],0],['curtain','커튼너머','펜션',['#e9fbff',500,.06],['#17555f','#ffffff'],1],['plates','쇠소리 짐','헬스장',['#ffc21a',900],['#ffc21a','#17130a'],2],['tint','다섯손톱','네일샵',['#ffd9dd',600,.04],['#f6dfe0','#8a3f4a'],3],['spin','문앞세탁','세탁소',['#d6f7ff',800],['#0f6f7c','#ffffff'],0],['table','오늘반상','밥집',['#ff5a3c',900],['#c9301c','#ffffff'],1],['snap','긴오후','사진관',['#ffffff',400,.1],['#17191f','#ffffff'],3],['grocer','야식당번','분식',['#ffd400',900],['#ffd400','#1a1500'],2],['candle','초 하나 스파','스파',['#ffd9a0',400,.06],['#2b1d12','#ffd9a0'],0],['closet','하루옷장','옷가게',['#ffffff',600,.05],['#ffffff','#1b58e8'],1],['spine','곧은선 필라테스','필라테스',['#fbeedd',500,.03],['#e9dfd2','#5b4636'],3],['engrave','새겨드림','공방',['#ffe0ad',700],['#0f4a3a','#ffd9a0'],0],['ember','붉은방 리포머','요가',['#ff8a7a',600],['#8d1512','#ffffff'],2]]
 function two(root){
  const hero=$('.m2',root),view=$('.m2-v',root),canvas=$('canvas',view),glass=$('.m2-o',root),sign=$('.m2-g',root),form=$('form',root),input=$('input',form),go=$('.mk-in button',form),say=$('[role=status]',form),back=$('[data-back]',form),next=$('[data-next]',form),keep=say.textContent
  const small=()=>innerWidth<=700,FORM=()=>small()?88:96
  let st=null,turn=0,typed=0,at=null,list=[],pos=0,built=''
  // 가게 창이 화면 어디에 놓일지. 위에는 적는 칸과 간판 자리를 남긴다.
  const frame=(w,h)=>{const top=FORM()+$('.m2-c',form).offsetHeight+(small()?12:16),ww=small()?w-32:Math.min(w*.62,(h-top)/.905);return {x:(w-ww)/2,y:top+ww*.246,w:ww}}
  const lay=()=>{const r=frame(hero.clientWidth,hero.clientHeight),h=r.w*854/1200;sign.style.top=(r.y-r.w*.17)+'px';sign.style.fontSize=r.w*.115+'px';Object.assign(glass.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:(glass.dataset.tall?Math.min(r.w*1.5,hero.clientHeight-r.y-154):h)+'px'});if(small()){hero.style.setProperty('--fy',(r.y+Math.min(r.w*1.5,hero.clientHeight-r.y-154)+14-form.offsetTop+(form.offsetTop-FORM()))+'px')}}
  const plate=x=>{sign.textContent=x||'';sign.classList.toggle('on',!!x)}
  const up=on=>{if(on)lay();hero.classList.toggle('at',on);form.style.transform=on?`translateY(${FORM()-form.offsetTop}px)`:''}
  const wipe=()=>{const old=$$('iframe',glass);glass.classList.remove('on');delete glass.dataset.tall;setTimeout(()=>old.forEach(x=>x.remove()),600)}
  function put(set){ // 창 자리에 실제 시안을 겹쳐 올린다
   const f=fitted(glass,small()?390:1120);set(f);const old=$$('iframe',glass);glass.append(f);return wait(f,250).then(()=>{f.classList.add('on');setTimeout(()=>old.forEach(x=>x.remove()),520)})
  }
  const open=()=>{lay();glass.classList.add('on');if(small())setTimeout(()=>{glass.dataset.tall='1';lay()},650);setTimeout(()=>{if(at&&glass.classList.contains('on'))st?.run(false)},900)}
  function leave(){turn++;clearTimeout(typed);built='';at=null;list=[];wipe();up(false);plate();go.textContent='만들어 보기';say.textContent=keep;if(!st)return;st.run(true);const x=st.focused;st.leave();if(x)setTimeout(()=>st.focused!==x&&st.undress(x),1300)}
  async function shop(x){ // 골목의 가게를 눌렀을 때
   const t=++turn;clearTimeout(typed);const old=st.focused;wipe();at=x;up(true);next.classList.add('off');input.value=x.trade;built=x.trade;list=[{id:x.id}];pos=0;go.textContent='이 디자인으로 만들기';say.textContent=`${x.name} 앞으로 가고 있어요.`
   st.run(true);const walk=st.focus(x);if(old&&old!==x)st.undress(old);const ready=put(f=>{f.title=x.name+' 시안';f.src='/samples/'+x.id+'/'});await walk;if(t!==turn)return;await ready;if(t!==turn)return;open();say.textContent=`구조픽 시안 ‘${x.name}’${(x.name.charCodeAt(x.name.length-1)-0xac00)%28?'이에요':'예요'}. 상호와 사진은 예시입니다.`
  }
  const show=d=>put(f=>{f.title='방금 만든 시안';f.setAttribute('sandbox','allow-scripts');f.srcdoc=d.html})
  async function build(q){ // 적은 업종으로 간판을 달고 걸어간다
   const t=++turn;clearTimeout(typed);if(q===built)return
   try{
    const m=await live(),g=m.know(q);if(t!==turn)return
    if(!g.pack){say.textContent='어떤 업종인지 조금만 더 적어 주세요. 예: 부천 횟집';return}
    const making=m.designs(q,4);say.textContent=`${g.label} 간판을 달고 있어요.`;go.textContent='만들고 있어요';wipe();up(true);next.classList.remove('off');if(!st)plate(g.label)
    let walk;if(st){st.run(true);const old=st.focused;let x=old;if(old)st.undress(old);else x=st.ahead();at=x;st.dress(x,g.label);walk=old?new Promise(ok=>setTimeout(ok,900)):st.focus(x)}
    list=await making;if(t!==turn)return;pos=0;const d=list[0];if(st)st.glow(at,INK[d.id]||'#26324a');const ready=show(d);await walk;await ready;if(t!==turn)return
    built=q;open();go.textContent='이 디자인으로 만들기';say.textContent=`방금 만든 ${g.label} 시안이에요. 상호와 사진은 예시입니다.`
   }catch(e){if(t===turn)location.href=make(q)}
  }
  back.onclick=()=>{leave();input.value=''}
  next.onclick=async()=>{if(list.length<2)return;const t=++turn;pos=(pos+1)%list.length;say.textContent='다른 디자인으로 바꾸고 있어요.';await show(list[pos]);if(t===turn)say.textContent=`${list.length}가지 중 ${pos+1}번째 디자인이에요.`}
  input.addEventListener('focus',()=>{live().catch(()=>{});if(built)input.select()})
  input.addEventListener('input',()=>{clearTimeout(typed);const q=input.value.trim();if(!q)return;typed=setTimeout(()=>build(q),1000)})
  input.addEventListener('keydown',e=>{if(e.key==='Escape'&&at)leave()})
  form.addEventListener('submit',e=>{const q=input.value.trim();if(!q)return;e.preventDefault();if(q===built)location.href=make(q,list[pos]?.id);else{input.blur();build(q)}})
  const keys=$('.m2-k',root);keys.innerHTML=SHOPS.map((x,i)=>`<button type="button" data-i="${i}">${x[2]} 시안 보기</button>`).join('')
  const lit=()=>{const i=$('img',view);i.src='/maker/app/shots/street'+(innerWidth/innerHeight<1?'-m':'')+'.webp';keys.onclick=e=>{const b=e.target.closest('button');if(b)location.href=make(SHOPS[b.dataset.i][2],SHOPS[b.dataset.i][0])}}
  if(lite)return lit()
  ;(async()=>{
   try{
    const {street}=await import('/maker/app/home-street.mjs');await Promise.all([400,600,800,900].map(w=>document.fonts.load(w+' 80px Pretendard','가게').catch(()=>{})))
    st=await street(canvas,SHOPS.map(([id,sign,trade,board,blade,kind])=>({id,sign,trade,board,blade,kind,src:'/samples/'+id+'/card.webp'})),{small:small(),still,frame,first(){canvas.classList.add('on');hero.classList.add('live')}})
   }catch(e){console.warn(e)}
   if(!st)return lit()
   new IntersectionObserver(([e])=>{if(!at)st.run(e.isIntersecting)}).observe(hero)
   addEventListener('scroll',()=>st.push(Math.max(0,Math.min(-hero.getBoundingClientRect().top,1200))*.005),{passive:true,capture:true})
   addEventListener('resize',()=>{if(at){up(true);lay();st.run(true);setTimeout(()=>at&&glass.classList.contains('on')&&st.run(false),300)}})
   const xy=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
   hero.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||at)return;st.aim((e.clientX/innerWidth-.5)*2);const [x,y]=xy(e);canvas.style.cursor=e.target===canvas&&st.hit(x,y)?'pointer':''})
   canvas.addEventListener('click',e=>{if(at)return;const x=st.hit(...xy(e));if(x)shop(x)})
   keys.onclick=e=>{const b=e.target.closest('button');if(b)shop(st.S[b.dataset.i])}
  })()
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
     const d=list[i];if(!d)return;const f=fitted(a,phone?390:1120);f.title=g.label+' 시안 '+(i+1);f.setAttribute('sandbox','allow-scripts');const ok=wait(f);f.srcdoc=d.html;a.append(f);await ok;if(t!==turn)return f.remove()
     $$('iframe',a).forEach(x=>x!==f&&x.remove());f.classList.add('on');a.href=make(q,d.id);a.removeAttribute('target');a.setAttribute('aria-label',g.label+' '+(i+1)+'번 시안으로 만들기')
    }))
    if(t===turn)say.textContent=`${g.label} 시안이에요. 블록을 누르면 그 디자인으로 시작해요.`
   }catch(e){if(t===turn)say.textContent=keep}
  }
  input.addEventListener('focus',()=>live().catch(()=>{}))
  input.addEventListener('input',()=>{clearTimeout(typed);typed=setTimeout(()=>build(input.value.trim()),900)})
  // 처음 세 블록도 사진이 아니라 실제 시안이다
  if(!still&&!lite)setTimeout(()=>{if(!turn)$$('.m3-b',root).forEach(a=>{const f=fitted(a,phone?390:1200);f.title='';a.append(f);f.src=a.getAttribute('href');wait(f,500).then(()=>turn||f.classList.add('on'))})},1300)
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
    if(n!==1)stops[1]?.();if(!views[n].on){views[n].on=true;stops[n]=run[n](views[n]);how(views[n])}
    tone()
   }
   $('.mk-pick',this).onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=+b.dataset.pick,u=new URL(location.href);u.searchParams.set('v',n);history.replaceState(history.state,'',u);go(n);scrollTo({top:0,behavior:still?'auto':'smooth'})}
   // 첫 화면 위에서는 머리글이 바탕에 녹아 있고, 내려가면 원래의 흰 막대로 돌아온다. 떠 있는 단추들도 첫 화면을 지나야 나온다.
   let bar=null;const tone=()=>{
    const y=-this.getBoundingClientRect().top,hero=$('.mv:not([hidden])>:first-child',this),past=!hero||hero.getBoundingClientRect().bottom<innerHeight*.45
    document.body.classList.toggle('mk-top',!past&&this.isConnected)
    bar??=document.querySelector('gp-header');if(!bar?.shadowRoot)return
    if(!bar.shadowRoot.querySelector('[data-mk]')){const s=document.createElement('style');s.dataset.mk='';s.textContent=':host{transition:top .25s}nav{transition:background .25s,box-shadow .25s}:host([data-clear]) nav{background:none;box-shadow:none}:host([data-clear=light]) nav,:host([data-clear=light]) nav .logo,:host([data-clear=light]) nav .logo[data-off]{color:#fff}:host([data-clear]) nav .brand i{background:currentColor;opacity:.4}:host([data-clear]) nav .apply{background:none;box-shadow:inset 0 0 0 1.5px currentColor}:host([data-clear=light]) nav a:hover,:host([data-clear=light]) nav button:hover{color:#fff;opacity:.8}';bar.shadowRoot.append(s)}
    if(this.isConnected&&y<24)bar.dataset.clear='light';else delete bar.dataset.clear
   }
   addEventListener('scroll',tone,{passive:true,capture:true});addEventListener('hashchange',()=>setTimeout(tone,50));for(const t of [0,300,1200])setTimeout(tone,t);this.tone=tone
   const v=+new URLSearchParams(location.search).get('v');go([1,2,3].includes(v)?v:1)
  }
  disconnectedCallback(){setTimeout(()=>{document.body.classList.remove('mk-top');const b=document.querySelector('gp-header');if(b)delete b.dataset.clear},0)}
 }
 customElements.define('gp-make',Make)
})()
