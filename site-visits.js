(()=>{
 if(window.top!==window||/bot\b|crawler|spider|headlesschrome|facebookexternalhit|preview/i.test(navigator.userAgent))return
 let last='',fallback=''
 const fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
 function track(){
  if(document.visibilityState!=='visible')return
  const path=location.pathname,route=location.hash.split(/[?&]/)[0]
  if(/^#\/admin/.test(route)||path.startsWith('/admin')){last='';return}
  const day=new Date(Date.now()+32400000).toISOString().slice(0,10)
  const page=/^\/(photo\/?|booth\.html)$/.test(path)?'booth':path.startsWith('/p/')?'card':path.startsWith('/profile')?'profile':path==='/order.html'?'order':
   path==='/'||path==='/index.html'?(/^#\/(login|signup|mypage)/.test(route)?'account':route.startsWith('#/photo')?'photo':!route||route==='#/'?'home':'other'):'sample'
  const key=day+path+(route.startsWith('#/')?route:'')
  if(last===key)return
  last=key
  let device
  try{
   const [stamp,value]=(localStorage.getItem('gp-print-day')||'').split(':')
   if(stamp===day&&/^[a-f0-9]{64}$/.test(value))device=value
   else{device=fresh();localStorage.setItem('gp-print-day',day+':'+device)}
  }catch{device=fallback||(fallback=fresh())}
  fetch('/api/booth',{method:'POST',headers:{'Content-Type':'application/json'},referrerPolicy:'no-referrer',credentials:'omit',keepalive:true,body:JSON.stringify({op:'siteview',device,page})}).catch(()=>{})
 }
 addEventListener('hashchange',track)
 addEventListener('pageshow',e=>{if(e.persisted)last='';track()})
 document.addEventListener('visibilitychange',track)
 track()
})()
