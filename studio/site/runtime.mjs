// 게시된 화면에서 도는 동작. 고객 데이터나 계정에 접근하지 않고, 이 함수 밖의 값을 참조하지 않는다.
export function runtime(win){
 const d=win.document,$=(s,r=d)=>[...r.querySelectorAll(s)]
 const motion=d.body.hasAttribute('data-motion')&&!win.matchMedia('(prefers-reduced-motion:reduce)').matches
 d.documentElement.classList.add('js')
 if(motion)d.documentElement.classList.add('mo')
 const burger=d.querySelector('.burger'),top=d.querySelector('[data-top]')
 if(burger){
  const set=v=>{top.classList.toggle('open',v);burger.setAttribute('aria-expanded',v);burger.setAttribute('aria-label',v?'메뉴 닫기':'메뉴 열기')}
  burger.onclick=()=>set(!top.classList.contains('open'))
  $('.menu a').forEach(a=>a.addEventListener('click',()=>set(false)))
  d.addEventListener('keydown',e=>{if(e.key==='Escape')set(false)})
 }
 // 전표: 실제 줄 높이만큼 끊어서 내려온다.
 $('[data-slip]').forEach(el=>{
  const inner=el.firstElementChild
  if(!motion){el.classList.add('out');return}
  const go=()=>{const h=inner.offsetHeight;let y=0;el.style.height='0px';el.classList.add('run')
   const step=()=>{y=Math.min(h,y+14+Math.random()*22);el.style.height=y+'px';if(y<h)win.setTimeout(step,46+Math.random()*50);else{el.style.height='';el.classList.add('out')}}
   win.setTimeout(step,520)}
  go()
 })
 $('[data-stamp]').forEach(el=>{if(motion)win.requestAnimationFrame(()=>el.classList.add('in'));else el.classList.add('in')})
 if(motion&&'IntersectionObserver' in win){
  const io=new win.IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'})
  $('[data-r]').forEach((el,i)=>{el.style.setProperty('--d',(i%4)*70+'ms');io.observe(el)})
 }else $('[data-r]').forEach(el=>el.classList.add('in'))
 // 과정 사진: 화면 가운데에 온 단계를 강조하고, 불빛 위치를 스크롤에 맞춘다.
 const steps=d.querySelector('.steps.dark')
 if(steps){
  const li=$('li',steps),scan=steps.querySelector('.scan');let wait=false
  const draw=()=>{wait=false;const vh=win.innerHeight,r=steps.getBoundingClientRect();if(r.bottom<0||r.top>vh)return
   const p=Math.max(0,Math.min(1,(vh*.62-r.top)/(r.height*.82)));if(scan&&motion)scan.style.top=(p*100)+'%'
   let best=0,dist=1e9;li.forEach((x,i)=>{const b=x.getBoundingClientRect(),v=Math.abs(b.top+b.height/2-vh*.5);if(v<dist){dist=v;best=i}})
   li.forEach((x,i)=>x.classList.toggle('on',i===best))}
  win.addEventListener('scroll',()=>{if(!wait){wait=true;win.requestAnimationFrame(draw)}},{passive:true});draw()
 }
 const boxes=[]
 $('[data-items]').forEach(box=>{
  const cards=$('.goods>li',box),q=box.querySelector('input[type=search]'),tabs=$('.tabs button',box),none=box.querySelector('.none');let g=''
  const run=()=>{const v=(q?.value||'').trim().toLowerCase();let n=0
   cards.forEach(c=>{const ok=(!g||c.dataset.g===g)&&(!v||c.dataset.q.includes(v));c.hidden=!ok;if(ok){n++;c.classList.add('in')}});none.hidden=n>0}
  tabs.forEach(b=>b.onclick=()=>{g=b.dataset.g;tabs.forEach(x=>x.setAttribute('aria-pressed',x===b));run()})
  if(q)q.oninput=run
  // 가로 진열: 한 화면씩 넘기고, 전체 보기에서는 분류와 검색을 쓴다.
  const list=box.querySelector('.goods'),pager=box.querySelector('.pager'),all=box.querySelector('[data-all]')
  const open=v=>{if(!all)return;box.classList.toggle('all',v);all.setAttribute('aria-expanded',v);all.textContent=v?'접기':'전체 보기';if(v)cards.forEach(c=>c.classList.add('in'));else{if(q)q.value='';g='';tabs.forEach((x,i)=>x.setAttribute('aria-pressed',!i));run()}page()}
  const page=()=>{if(!pager)return;const w=list.clientWidth,L=[...list.children].filter(x=>x.offsetWidth),step=L[1]&&L[1].offsetTop===L[0].offsetTop?L[1].offsetLeft-L[0].offsetLeft:0,per=step>0?Math.max(1,Math.floor((w+30)/step)):0,n=per?Math.ceil(L.length/per):Math.max(1,Math.ceil((list.scrollWidth-24)/w)),end=list.scrollLeft>=list.scrollWidth-w-4,at=end&&list.scrollLeft>4?n:Math.min(n,Math.round(list.scrollLeft/(per?per*step:w)+.35)+1);pager.hidden=n<2||box.classList.contains('all');pager.querySelector('b').textContent=at;pager.querySelector('i').textContent=n;const [a,b]=$('button',pager);a.disabled=at<2;b.disabled=at>=n}
  if(pager){$('button',pager).forEach(b=>b.onclick=()=>list.scrollBy({left:+b.dataset.go*list.clientWidth,behavior:motion?'smooth':'auto'}));list.addEventListener('scroll',page,{passive:true});win.addEventListener('resize',page);page()}
  if(all)all.onclick=()=>open(!box.classList.contains('all'))
  boxes.push({box,find(){this.pick('');box.scrollIntoView();if(q)q.focus({preventScroll:true})},pick(k){open(true);g=tabs.some(t=>t.dataset.g===k)?k:'';if(q)q.value='';tabs.forEach(t=>t.setAttribute('aria-pressed',t.dataset.g===g));run()}})
 })
 $('[data-find]').forEach(b=>b.onclick=()=>boxes[0]?.find())
 $('[data-kind]').forEach(a=>a.addEventListener('click',()=>boxes[0]?.pick(a.dataset.kind)))
 // 상품에서 문의를 누르면 문의 양식에 그 상품을 골라 둔다.
 const choose=v=>{const s=d.querySelector('form[data-lead] select[name=item]');if(s&&[...s.options].some(o=>o.value===v))s.value=v;$('form[data-lead] input[name=item]').forEach(x=>{if(x.value===v)x.checked=true})}
 $('[data-ask]').forEach(a=>a.addEventListener('click',()=>{choose(a.dataset.ask)}))
 $('[data-up]').forEach(b=>{b.onclick=()=>win.scrollTo({top:0,behavior:motion?'smooth':'auto'});const see=()=>{b.hidden=win.scrollY<500};win.addEventListener('scroll',see,{passive:true});see()})
 // 배너: 손가락으로 넘기거나 버튼으로 넘기고, 5초마다 자동으로 넘어간다. 멈춤 버튼과 초점·마우스에서 멈춘다.
 $('[data-slides]').forEach(box=>{
  const rail=box.querySelector('.rail'),nav=box.querySelector('.sl-n');if(!nav)return
  const n=rail.children.length,hold=nav.querySelector('[data-hold]');let stop=!motion,over=false
  const at=()=>Math.round(rail.scrollLeft/rail.clientWidth),to=i=>rail.scrollTo({left:((i+n)%n)*rail.clientWidth,behavior:motion?'smooth':'auto'})
  rail.addEventListener('scroll',()=>{nav.querySelector('b').textContent=Math.min(n,at()+1)},{passive:true})
  $('[data-go]',nav).forEach(b=>b.onclick=()=>to(at()+ +b.dataset.go))
  const mark=()=>{hold.classList.toggle('off',stop);hold.setAttribute('aria-label',stop?'자동 넘김 시작':'자동 넘김 멈추기')};hold.onclick=()=>{stop=!stop;mark()};mark()
  box.addEventListener('pointerenter',()=>over=true);box.addEventListener('pointerleave',()=>over=false);box.addEventListener('focusin',()=>over=true);box.addEventListener('focusout',()=>over=false)
  win.setInterval(()=>{if(!stop&&!over&&!d.hidden&&box.getBoundingClientRect().bottom>0)to(at()+1)},5000)
 })
 // 품목을 고르면 옵션별 금액을 바꿔 보여준다.
 $('[data-lookup]').forEach(box=>{const s=box.querySelector('select'),L=$('.lk-i',box),show=()=>L.forEach(x=>{x.hidden=x.dataset.n!==s.value});s.onchange=show;show();$('[data-ask-now]',box).forEach(a=>a.addEventListener('click',()=>choose(s.options[s.selectedIndex].text)))})
 // 옆으로 넘기는 줄: 한 장씩 이동
 $('[data-rail]').forEach(box=>{const u=box.querySelector('ul');$('[data-go]',box).forEach(b=>b.onclick=()=>{const w=u.children[0]?.getBoundingClientRect().width||u.clientWidth,end=u.scrollWidth-u.clientWidth-4,x=u.scrollLeft+b.dataset.go*w;u.scrollTo({left:x<-w/2?end:u.scrollLeft>=end&&b.dataset.go>0?0:x,behavior:motion?'smooth':'auto'})})})
 // 세로 화면 이동 점
 $('[data-dots]').forEach(n=>{const L=$('a',n),T=L.map(a=>d.querySelector(a.getAttribute('href')));const see=()=>{let k=-1;T.forEach((t,i)=>{if(t.getBoundingClientRect().top<win.innerHeight*.5)k=i});const last=T[T.length-1].getBoundingClientRect().bottom;n.classList.toggle('gone',last<win.innerHeight*.4);d.documentElement.classList.toggle('past',last<win.innerHeight*.35);L.forEach((a,i)=>a.classList.toggle('on',i===k))};win.addEventListener('scroll',see,{passive:true});see()})
 // 시세판: 칸보다 내용이 길 때만 흐르게 한다. 움직임을 끈 기기에서는 직접 넘겨 본다.
 if(motion)$('[data-flow]').forEach(box=>{
  const cols=$('ul',box),side=win.getComputedStyle(box).flexDirection==='column'
  // 낱말 띠는 넓은 화면에서도 끊기지 않게 화면 폭만큼 먼저 채운다
  if(box.dataset.flow==='fill')cols.forEach(u=>{const L=[...u.children];for(let i=0;L.length&&u.scrollWidth<box.clientWidth+80&&i<6;i++)L.forEach(x=>{const c=x.cloneNode(true);c.setAttribute('aria-hidden','true');u.append(c)})})
  if(!cols.every(u=>side?u.scrollWidth>box.clientWidth:u.scrollHeight>540))return
  cols.forEach(u=>{const n=u.children.length;[...u.children].forEach(x=>{const c=x.cloneNode(true);c.setAttribute('aria-hidden','true');u.append(c)});u.style.setProperty('--t',n*4.5+'s')});box.classList.add('run')
 })
 // 참고한 화면에서 저절로 넘어가던 줄: 화면에 보일 때만 한 칸씩 넘기고, 만지거나 가리키는 동안은 멈춘다
 if(motion)$('[data-x~=auto]').forEach(box=>{
  const u=$('ul',box).find(x=>!x.closest('[data-flow]')&&x.scrollWidth>x.clientWidth+40);if(!u||u.children.length<3)return
  let over=false,free=0;const wait=()=>free=Date.now()+8000;u.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')over=true});u.addEventListener('pointerleave',()=>over=false);u.addEventListener('focusin',()=>over=true);u.addEventListener('focusout',()=>over=false);for(const k of ['touchstart','wheel','pointerdown'])box.addEventListener(k,wait,{passive:true})
  win.setInterval(()=>{const r=u.getBoundingClientRect();if(over||d.hidden||Date.now()<free||r.bottom<120||r.top>win.innerHeight-120)return;const w=u.children[1].offsetLeft-u.children[0].offsetLeft,end=u.scrollWidth-u.clientWidth-4;u.scrollTo({left:u.scrollLeft>=end?0:u.scrollLeft+w,behavior:'smooth'})},3400)
 })
 // 첫 화면을 지나면 아래에 떠오르고, 문의 칸과 맨 아래에서는 비켜 주는 두 단추
 $('[data-fp]').forEach(n=>{const top=d.querySelector('.hero'),off=[d.querySelector('.foot'),d.querySelector('form[data-lead]')].filter(Boolean),see=()=>{const h=win.innerHeight;n.classList.toggle('on',(!top||top.getBoundingClientRect().bottom<h*.72)&&!off.some(x=>{const r=x.getBoundingClientRect();return r.top<h-70&&r.bottom>h*.3}))};win.addEventListener('scroll',see,{passive:true});see()})
 $('[data-compare]').forEach(f=>{const r=f.querySelector('input');if(r)r.oninput=()=>f.style.setProperty('--at',r.value+'%')})
 $('form[data-lead]').forEach(form=>{
  const msg=form.querySelector('.q-msg'),btn=form.querySelector('button[type=submit]'),say=(t,bad)=>{msg.textContent=t;msg.classList.toggle('bad',!!bad)}
  const shrink=file=>new Promise((ok,no)=>{const im=new win.Image(),u=win.URL.createObjectURL(file)
   im.onload=()=>{const k=Math.min(1,1280/Math.max(im.width,im.height)),c=d.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);win.URL.revokeObjectURL(u)
    let s=c.toDataURL('image/jpeg',.8);if(s.length>900000)s=c.toDataURL('image/jpeg',.55);ok(s)};im.onerror=()=>no(Error('사진을 읽지 못했습니다. JPG나 PNG로 다시 골라 주세요.'));im.src=u})
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(!form.dataset.lead||btn.disabled)return
   const bad=$('input,select,textarea',form).find(x=>!x.checkValidity())
   if(bad){bad.focus();say(bad.name==='consent'?'개인정보 전달에 동의해 주세요.':'필수 항목을 입력해 주세요.',true);return}
   const v={answers:{}};new win.FormData(form).forEach((x,k)=>{if(typeof x!=='string')return;if(/^q\d+$/.test(k))v.answers[k]=x;else v[k]=k==='item'&&v.item?v.item+', '+x:x})
   btn.disabled=true;say('보내는 중입니다.')
   try{
    v.photos=[];for(const f of [...(form.querySelector('input[type=file]')?.files||[])].slice(0,3))v.photos.push(await shrink(f))
    const r=await win.fetch(form.dataset.lead,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(v)})
    const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw Error(j.error||'접수하지 못했습니다. 전화로 문의해 주세요.')
    form.classList.add('sent');say(form.dataset.done+' (접수번호 '+j.no+')')
   }catch(err){btn.disabled=false;say(/fetch/i.test(err.message)?'연결이 끊겼습니다. 다시 시도하거나 전화로 문의해 주세요.':err.message,true)}
  })
 })
}
