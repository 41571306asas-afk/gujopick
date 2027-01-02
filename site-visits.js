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
// 구글 애널리틱스(속성 이름: 구조픽 (gujo.me)). 구조픽이 운영하는 화면만 집계한다.
// 고객이 만든 페이지, 관리자와 영업 화면, 견본 미리보기 틀에서는 구글 스크립트를 아예 부르지 않는다.
// 주소에 붙은 값(접수번호, 이용권, 가게 번호)은 구글로 보내지 않고 광고 표시만 남긴다. 바꾸면 build.mjs의 개인정보 안내와 tests/ga.mjs도 함께 고친다.
// 새 구글 태그는 여기 config 값을 중복으로 보고 무시한다. 같은 값(send_page_view=false 등)을 태그 관리자 GTM-NCPKX8HD의 태그에도 넣어 두었고, 지우면 조회가 두 번 잡히고 주소가 그대로 나간다.
// 같은 곳의 '사용자 제공 데이터'(이메일·전화번호 자동 수집)도 꺼 두었다. 켜려면 개인정보 안내부터 고친다.
;(()=>{
 const ID='G-17EE7DBDWH',path=location.pathname
 if(window.top!==window||typeof document.createElement!=='function')return
 if(!/^(?:(?:www|me|ad|photo|shop|dm)\.)?gujo\.me$/.test(location.hostname))return
 if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return
 if(/bot\b|crawler|spider|headlesschrome|facebookexternalhit|preview/i.test(navigator.userAgent))return
 if(document.body?.classList.contains('public')&&path!=='/gujo')return
 if(/^\/(?:@|(?:admin|ads|api|app|booth-admin|customer-host|live|maker-admin|mall|me-admin|p|qa|r|reset|sales|service-admin|site|sites|talk|tm)(?:[/.]|$))/.test(path))return
 const KEEP=['utm_source','utm_medium','utm_campaign','utm_id','utm_term','utm_content','gclid','gbraid','wbraid']
 const ads=()=>{
  const from=new URLSearchParams(location.search),to=new URLSearchParams()
  for(const k of KEEP){const v=from.get(k);if(v&&v.length<=200&&!/@|^(?:\+?82|0)1[\d-]{8,11}$/.test(v))to.set(k,v)}
  return to.toString()&&'?'+to
 }
 // 한 화면 안에서 바뀌는 메뉴(#/signup, #/new)는 첫 마디만 주소처럼 붙인다. 뒤에 오는 가게 번호와 검색어는 버린다.
 const route=()=>location.hash.match(/^#\/([a-z][a-z-]{0,19})(?=[/?&]|$)/)?.[1]||''
 const clean=u=>{try{const x=new URL(u);return x.origin+x.pathname}catch{return ''}}
 let last='',from=clean(document.referrer)
 const gtag=function(){window.dataLayer.push(arguments)}
 function view(){
  const r=route()
  if(r==='admin')return
  const at=location.origin+(r?path.replace(/\/$/,'')+'/'+r:path)
  if(at===last)return
  const page={page_location:at+(last?'':ads()),page_referrer:last||from,page_title:r?'구조픽 화면 · '+r:document.title}
  last=at
  gtag('set',page)
  gtag('event','page_view',page)
 }
 window.dataLayer=window.dataLayer||[]
 gtag('js',new Date())
 gtag('set',{page_location:location.origin+path+ads(),page_referrer:from,page_title:document.title})
 gtag('config',ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:31536000})
 window.gpGa=(name,more={})=>gtag('event',name,more)
 view()
 addEventListener('hashchange',view)
 document.addEventListener('click',e=>{
  if(route())return
  const href=e.target.closest?.('a[href]')?.getAttribute('href')||''
  const way=/^tel:/i.test(href)?'phone':/^mailto:/i.test(href)?'email':/^https:\/\/(?:pf|open)\.kakao\.com\//i.test(href)?'kakao':''
  if(way)window.gpGa('contact_click',{method:way})
 },true)
 const tag=document.createElement('script')
 tag.async=true
 tag.src='https://www.googletagmanager.com/gtag/js?id='+ID
 document.head.append(tag)
})()
