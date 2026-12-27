const $=q=>document.querySelector(q)
const cards=[...document.querySelectorAll('article')]
const tabs=[...document.querySelectorAll('.tabs button')]
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData
const detail=$('#detail'),request=$('#request'),form=$('form')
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
let category=0,selected
function filter(i){
 category=i
 tabs.forEach((t,j)=>t.setAttribute('aria-pressed',i===j))
 const industry=$('select').value
 for(const c of cards){
  io.unobserve(c);stop(c)
  c.getAnimations().forEach(a=>a.cancel())
  c.hidden=!!((i&&c.dataset.type!==tabs[i].firstChild.textContent.trim())||(industry&&industry!==c.dataset.kind))
  delete c.dataset.shown
  if(!c.hidden)io.observe(c)
 }
 $('#empty').hidden=cards.some(c=>!c.hidden)
}
tabs.forEach((b,i)=>b.onclick=()=>filter(i))
$('select').onchange=()=>filter(category)
$('#empty button').onclick=()=>{$('select').value='';filter(0)}
for(const c of cards){
 const a=c.querySelector('a')
 io.observe(c)
 c.onmouseenter=()=>{if(!touch)preview(c)}
 c.onmouseleave=()=>{if(!touch)stop(c)}
 a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey)return
  e.preventDefault();cards.forEach(stop);selected=c
  const video=!!c.dataset.preview
  const el=document.createElement(video?'video':'img')
  const name=c.querySelector('h2').textContent
  if(video)Object.assign(el,{controls:true,playsInline:true,poster:c.querySelector('img').src})
  else el.alt=name+' '+c.dataset.type+' 시안'
  el.src=a.href
  $('#media').classList.toggle('long',c.dataset.type==='상세페이지')
  $('#media').replaceChildren(el)
  $('#title').textContent=name
  $('#meta').textContent=c.dataset.type+' · '+c.dataset.kind+' · 콘셉트 시안'
  $('#description').textContent=c.querySelector('p').textContent
  $('#visit').hidden=!c.dataset.url
  $('#visit').href=c.dataset.url||'/examples'
  detail.showModal();detail.scrollTop=0
  if(video)el.play().catch(()=>{})
 }
}
detail.onclose=()=>{$('#media video')?.pause();$('#media').replaceChildren()}
for(const d of [detail,request]){
 d.querySelector('.close').onclick=()=>d.close()
 d.onclick=e=>{
 if(e.target===d&&(e.clientX<d.offsetLeft||e.clientX>d.offsetLeft+d.offsetWidth||e.clientY<d.offsetTop||e.clientY>d.offsetTop+d.offsetHeight))d.close()}
}
let pending=false
function ask(c){
 if(pending){request.showModal();return}
 cards.forEach(stop);detail.close()
 selected=c
 if(form.hidden){form.reset();form.hidden=false}
 $('#reference').textContent=c?c.dataset.type+' · '+c.querySelector('h2').textContent:'포트폴리오 제작 상담'
 $('#status').textContent=''
 request.showModal();request.scrollTop=0
}
$('#choose').onclick=()=>ask(selected)
$('#ask').onclick=()=>ask(null)
$('#topAsk').onclick=e=>{e.preventDefault();ask(null)}
form.onsubmit=async e=>{
 e.preventDefault()
 if(pending)return
 const data=new FormData(form),get=k=>data.get(k).trim()
 if(!get('customer')||!get('shop')||!get('industry')){$('#status').textContent='이름, 업체명, 업종을 입력해 주세요.';return}
 pending=true;form.querySelector('button').disabled=true
 $('#status').textContent='접수 중입니다.'
 const ref=$('#reference').textContent
 try{
  const result=await window.sendRequest({type:'포트폴리오 상담 · '+ref,services:[({'로고':'logo','홈페이지':'homepage','SNS':'instagram-start','상세페이지':'detail-page','광고영상':'reels'})[selected?.dataset.type]||'portfolio'],name:get('customer'),phone:get('phone'),shop:get('shop'),industry:get('industry'),message:'[참고 시안] '+ref+' '+get('note')})
  if(!result?.receipt)throw Error()
  form.hidden=true;$('#status').textContent='상담 신청이 접수됐습니다. 접수번호 '+result.receipt
 }catch{$('#status').textContent='접수 결과를 확인하지 못했습니다. 중복 신청 전 접수 내역을 확인해 주세요.'}
 finally{pending=false;form.querySelector('button').disabled=false}
}
