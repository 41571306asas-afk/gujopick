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
 $('[data-items]').forEach(box=>{
  const cards=$('.goods>li',box),q=box.querySelector('input[type=search]'),tabs=$('.tabs button',box),none=box.querySelector('.none');let g=''
  const run=()=>{const v=(q?.value||'').trim().toLowerCase();let n=0
   cards.forEach(c=>{const ok=(!g||c.dataset.g===g)&&(!v||c.dataset.q.includes(v));c.hidden=!ok;if(ok){n++;c.classList.add('in')}});none.hidden=n>0}
  tabs.forEach(b=>b.onclick=()=>{g=b.dataset.g;tabs.forEach(x=>x.setAttribute('aria-pressed',x===b));run()})
  if(q)q.oninput=run
 })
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
   const v={answers:{}};new win.FormData(form).forEach((x,k)=>{if(typeof x!=='string')return;if(/^q\d+$/.test(k))v.answers[k]=x;else v[k]=x})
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
