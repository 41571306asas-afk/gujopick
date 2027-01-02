// 구글 애널리틱스(속성 이름: 구조픽 (gujo.me)). 구조픽이 운영하는 화면만 집계한다.
// 고객이 만든 페이지, 관리자와 영업 화면, 견본 미리보기 틀에서는 구글 스크립트를 아예 부르지 않는다.
// 주소에 붙은 값(접수번호, 이용권, 가게 번호)은 구글로 보내지 않고 광고 표시만 남긴다. 바꾸면 build.mjs의 개인정보 안내와 tests/ga.mjs도 함께 고친다.
// 대부분의 화면은 site-visits.js 뒤에 붙어 나가고(build.mjs), 자체 집계가 없는 만들기와 웹플랫폼 화면은 /ga.js 만 부른다.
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
