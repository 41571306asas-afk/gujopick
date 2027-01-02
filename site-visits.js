(()=>{
 if(window.top!==window){
  try{
   if(location.pathname==='/order.html'&&new URLSearchParams(location.search).has('gpForm')&&window.parent.location.origin===location.origin){
    window.gpApplied=receipt=>window.parent.gpApplied?.(receipt)
   }
  }catch{}
  return
 }
 if(/bot\b|crawler|spider|headlesschrome|facebookexternalhit|preview/i.test(navigator.userAgent))return
 const fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
 const params=new URLSearchParams(location.search)
 const utm=(params.get('utm_source')||'').toLowerCase()
 const ref=(()=>{try{return new URL(document.referrer).hostname}catch{return ''}})()
 const sites={instagram:['instagram.com'],threads:['threads.net','threads.com'],kakao:['kakao.com','kakaocorp.com'],naver:['naver.com','naver.me'],google:['google.com','google.co.kr'],facebook:['facebook.com','fb.com'],youtube:['youtube.com','youtu.be'],daum:['daum.net']}
 const known=Object.keys(sites).find(k=>sites[k].some(domain=>ref===domain||ref.endsWith('.'+domain)))
 const alias=new Map([['ig','instagram'],['fb','facebook'],['kakaotalk','kakao'],['thread','threads'],['share','share'],['qr','qr']])
 let source=alias.get(utm)||(Object.hasOwn(sites,utm)?utm:utm?'other':known||(/KAKAOTALK/i.test(navigator.userAgent)?'kakao':/Instagram/i.test(navigator.userAgent)?'instagram':ref&&ref!==location.hostname?'other':'direct'))
 let paid=/^(cpc|ppc|paid|paid_social|display|cpm)$/i.test(params.get('utm_medium')||'')
 const raw=params.get('utm_campaign')||''
 let campaign=/^[a-zA-Z가-힣0-9_-]{1,40}$/.test(raw)&&!/[0-9]{8}/.test(raw)?raw:''
 const guide=location.pathname.match(/^\/insights\/([a-z0-9-]{1,34})$/)?.[1]
 // Carry attribution for 30 minutes across internal navigation. No URL or search terms stored.
 try{
  const key='gp-source-v1',now=Date.now(),saved=JSON.parse(sessionStorage.getItem(key)||'null')
  if(!utm&&!raw&&(!ref||ref===location.hostname)&&saved?.until>now&&
    (Object.hasOwn(sites,saved.source)||saved.source==="direct"||saved.source==="other")&&/^[a-zA-Z가-힣0-9_-]{0,40}$/.test(saved.campaign)&&!/[0-9]{8}/.test(saved.campaign)){
   source=saved.source;campaign=saved.campaign;paid=saved.paid===true
  }else if(Object.hasOwn(sites,source))sessionStorage.setItem(key,JSON.stringify({source,paid,campaign,until:now+1800000}))
  else if(utm||raw||ref&&ref!==location.hostname)sessionStorage.removeItem(key)
  if(guide&&!campaign)campaign='guide-'+guide
  if(campaign.startsWith('guide-'))sessionStorage.setItem(key,JSON.stringify({source,paid,campaign,until:saved?.campaign===campaign&&saved.until>now?saved.until:now+1800000}))
 }catch{}
 const shared=params.get('utm_medium')==='share'||location.hash.startsWith('#join=')||params.has('join')
 let last='',fallback='',screen=''
 function send(event='view',proof){
  const path=location.pathname,route=location.hash.split(/[?&]/)[0]
  if(location.hostname==='admin.gujo.me'||/^#\/admin/.test(route)||path.startsWith('/admin')||screen==='admin'){last='';return}
  if(document.hidden&&event!=='applied'&&!event.startsWith('share'))return
  const day=new Date(Date.now()+32400000).toISOString().slice(0,10)
  const page=(location.hostname==='photo.gujo.me'&&path==='/')||/^\/(photo\/?|booth\.html)$/.test(path)?'booth':path.startsWith('/p/')?'card':path.startsWith('/profile')?'profile':path==='/order.html'?(screen&&screen!=='form'?'sample':'order'):
   path==='/'||path==='/index.html'?(/^#\/(login|signup|mypage)/.test(route)?'account':route.startsWith('#/photo')?'photo':!route||route==='#/'?'home':'other'):'sample'
  const key=day+path+(route.startsWith('#/')?route:'')+screen
  if(event==='view'&&key===last)return
  if(event==='beat'&&key!==last)event='view'
  if(event==='view')last=key
  let device
  try{
   const [stamp,value]=(localStorage.getItem('gp-print-day')||'').split(':')
   if(stamp===day&&/^[a-f0-9]{64}$/.test(value))device=value
   else{device=fresh();localStorage.setItem('gp-print-day',day+':'+device)}
  }catch{device=fallback||(fallback=fresh())}
  const body={op:'activity',device,page,event,proof,screen:screen||page,source:source+(paid?'_ad':''),campaign,shared}
  fetch('/api/booth',{method:'POST',headers:{'Content-Type':'application/json'},referrerPolicy:'no-referrer',credentials:'omit',keepalive:true,body:JSON.stringify(body)}).catch(()=>{})
 }
 window.gpScreen=value=>{screen=value;send()}
 window.gpActivity=send
 window.gpApplied=async receipt=>{
  window.gpGa?.('generate_lead')
  try{
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(receipt))
   send('applied',Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join(''))
  }catch{}
 }
 document.addEventListener('click',e=>{
  const target=e.target.closest('button,a')
  if(!target)return
  const action=new Map([['instagram','share_ig'],['threads','share_threads'],['share','share'],['copy','share_link'],['send','share_invite'],['shareBooth','share_link'],['download','download'],['story','download']]).get(target.id)
  if(action&&location.pathname.startsWith('/photo'))send(action)
  else if(/신청하기|무료 시안 신청|제작 신청|이 구조로 신청/.test(target.textContent)){send('apply_click');window.gpGa?.('apply_click')}
 },true)
 document.addEventListener('focusin',e=>{
  if(location.pathname==='/order.html'&&e.target.closest('#apply')&&screen!=='form')window.gpScreen('form')
 })
 if(location.pathname==='/order.html'){
  let underlying=null
  const modal=()=>{
   if(document.querySelector('.gp-apply-pop')){
    if(underlying===null){underlying=screen;window.gpScreen('form')}
   }else if(underlying!==null){
    const prev=underlying;underlying=null;window.gpScreen(prev)
   }
  }
  new MutationObserver(modal).observe(document.body,{childList:true})
  modal()
 }
 const start=()=>send()
 addEventListener('hashchange',start)
 addEventListener('pageshow',e=>{if(e.persisted)last='';send()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)send('beat')})
 setInterval(()=>send('beat'),15000)
 start()
})()
