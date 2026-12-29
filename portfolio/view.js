const $=q=>document.querySelector(q)
const cards=[...document.querySelectorAll('article')]
const tabs=[...document.querySelectorAll('.tabs button')]
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData

const pause=$('#pause'),intro=$('.intro')
const stop=c=>c.querySelector('video')?.remove()
function preview(c){
 if(!c.dataset.preview||calm||intro.classList.contains('paused')||document.querySelector('dialog[open]')||document.hidden)return
 if(c.querySelector('video'))return
 const v=document.createElement('video')
 Object.assign(v,{src:c.dataset.preview,loop:true,muted:true,playsInline:true,tabIndex:-1})
 v.setAttribute('aria-hidden','true')
 c.querySelector('img').after(v)
 v.play().catch(()=>v.remove())
}
pause.onclick=()=>{
 const paused=intro.classList.toggle('paused')
 pause.textContent=paused?'▶':'Ⅱ'
 pause.setAttribute('aria-label',paused?'움직임 재생':'움직임 일시정지')
 if(paused)cards.forEach(stop)
}
if(calm){intro.classList.add('paused');pause.hidden=true}
const touch=matchMedia('(hover:none)').matches
const io=new IntersectionObserver(entries=>{
 let delay=0
 for(const e of entries){
  const c=e.target
  if(c===intro){intro.classList.toggle('off',!e.isIntersecting);continue}
  if(e.isIntersecting&&!c.hidden&&!calm&&!c.dataset.shown){
   c.dataset.shown='1'
   c.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:450,delay:delay++*50,easing:'ease-out',fill:'backwards'})
  }
  if(!e.isIntersecting||e.intersectionRatio<.5)stop(c)
  else if(touch)preview(c)
 }
},{threshold:[0,.5]})
io.observe(intro)
let category=0
function filter(i){
 category=i
 tabs.forEach((t,j)=>t.setAttribute('aria-pressed',i===j))
 const industry=$('select').value
 for(const c of cards){
  io.unobserve(c);stop(c)
  c.getAnimations().forEach(a=>a.cancel())
  c.hidden=!!((i&&!c.dataset.type.split('|').includes(tabs[i].dataset.type))||(industry&&industry!==c.dataset.kind))
  delete c.dataset.shown
  if(!c.hidden)io.observe(c)
 }
 $('#empty').hidden=cards.some(c=>!c.hidden)
}
tabs.forEach((b,i)=>b.onclick=()=>filter(i))
$('select').onchange=()=>filter(category)
$('#empty button').onclick=()=>{$('select').value='';filter(0)}
for(const c of cards){

 io.observe(c)
 c.onmouseenter=()=>{if(!touch)preview(c)}
 c.onmouseleave=()=>{if(!touch)stop(c)}
}
