 const layout=document.body.dataset.gpLayout
 const localHeader=()=>document.querySelector(layout==='order'?'header:has(nav[aria-label="페이지 목차"])':'body>header,#__next>header')
 const bar=document.createElement('gp-header')
 const topRoot=bar.attachShadow({mode:'open'})
 const isME=/^\/me(\/|\.html|-service|$)/.test(location.pathname)
 // 전체 메뉴. 크게 보이는 다섯 줄 [이름, 주소, 오른쪽 작은 글, 설명 또는 바로 가는 링크들], 아래 작은 링크, 맨 아래 내 것
 // 작은 링크의 세 번째 값이 있으면 머리글에 이미 보이는 것이라 휴대폰에서만 나온다
 const rows=isME?[
  ['템플릿','/me/templates','','마음에 드는 모양부터 골라요'],['활용사례','/me/cases','','예시 페이지를 눌러 봐요'],['기능','/me/features','','판매, 예약, 자동 DM, 통계'],
  ['요금제','/me/pricing','0원부터','만들기와 공개는 무료예요'],['사용 가이드','/me/guide','','만들기부터 공개까지 차례대로']
 ]:[
  ['홈페이지 만들기','/maker.html#/new','{{trade}}','업종만 적으면 바로 나와요'],['웹플랫폼 만들기','/platform','{{hub}}','업체를 모으고 수수료를 받아요'],['구조픽 ME','/me','0원부터','프로필 링크 하나로 소개하고 팔아요'],
  ['맡겨서 만들기','/services','',[['네이버 플레이스','/services/place-setup'],['로고','/services/logo'],['상세페이지','/services/detail-page'],['릴스·쇼츠','/services/reels']]],
  ['구조픽 포토','/menu-photo','',[['메뉴 사진','/menu-photo'],['실사네컷','/photo'],['미니 프로필','/profile']]]
 ]
 const small=isME?[['홈페이지 제작','/'],['제작 상담','/contact'],['실사네컷','/photo'],['미니 프로필','/profile']]:[['홈페이지 견본','/examples',1],['포트폴리오','/portfolio',1],['가격표','/pricing'],['제작 상담','/contact'],['AI 무료진단','/diagnosis'],['자주 묻는 질문','/faq'],['파트너 모집','/partner']]
 const own=isME?['내 페이지 관리','/me/editor#dashboard']:['내 홈페이지','/maker.html']
 topRoot.innerHTML=`<style>
 :host{all:initial;position:fixed;top:16px;left:50%;transform:translateX(-50%);display:block;width:min(1300px,calc(100% - 40px));z-index:48;font:650 14px/1.35 Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:-.04em;color:#141d30}
 :host([hidden]),[hidden]{display:none!important}
 *{box-sizing:border-box}nav{display:flex;align-items:center;gap:30px;padding:9px 10px 9px 28px;height:60px;border-radius:44px;box-shadow:0 7px 26px #1a386910,0 1px 2px #293b5908;background:#fff}
 a,button{font:inherit;letter-spacing:inherit;color:inherit;text-decoration:none;cursor:pointer;white-space:nowrap;display:flex;align-items:center;justify-content:center;height:42px;border:none;background:none;padding:0}
 a:hover,button:hover,[aria-current]{color:#205ef4}
 .brand{display:flex;align-items:center;gap:10px;font-size:17px}.brand i{width:1px;height:12px;background:#d3dae6}
 .logo,.logo[aria-current]{font-weight:800;gap:6px;letter-spacing:-.05em;color:#111827}.logo img{width:21px;height:21px}.brand .logo[data-off]{color:#5f6f8c;font-weight:600}.brand .logo[data-off]:hover{color:#205ef4}
 .home{margin-left:auto}.apply{background:#205ef4;color:white;border-radius:32px;padding:0 22px;font-weight:750}.apply:hover{background:#154bcf;color:white}
 button{gap:7px}.arrow{width:7px;height:7px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg)}
 [aria-expanded=true] .arrow{transform:translateY(1px) rotate(225deg)}
 section{position:absolute;top:70px;left:0;width:min(392px,100%);padding:10px;max-height:calc(100dvh - 110px);overflow:auto;background:white;border-radius:24px;box-shadow:0 12px 50px #17294626}
 .row{position:relative;padding:13px 14px;border-radius:14px}.row:hover{background:#f2f6ff}.row>a{height:auto;justify-content:space-between;font-size:17px;font-weight:750;line-height:1.4}.row>a:after{content:"";position:absolute;inset:0;border-radius:inherit}
 .row em{font-style:normal;font-size:14px;font-weight:600;color:#5b6a85}.row p{display:flex;flex-wrap:wrap;gap:0 13px;margin:3px 0 0;font-size:14px;font-weight:500;line-height:1.5;color:#5b6a85}.row p a{position:relative;z-index:1;height:auto;padding:2px 0;font-weight:500}.row p a:hover{text-decoration:underline;text-underline-offset:3px}
 .few,footer{display:flex;flex-wrap:wrap;gap:0 18px;margin-top:8px;padding:8px 14px 0;border-top:1px solid #e3eaf5}.few{column-gap:13px}.few a{height:36px;font-weight:600;color:#33415a}.few a:hover{color:#205ef4}.few [data-m]{display:none}
 footer{padding-bottom:2px;color:#1754da}
 @media(max-width:850px){nav{gap:16px;padding-left:17px}.home{display:none}.apply{margin-left:auto;padding:0 15px}}
 @media(max-width:1040px){nav{gap:18px}}
 @media(max-width:650px){:host{width:calc(100% - 22px);top:10px;font-size:13px}.brand{gap:8px;font-size:16px}.brand i{height:11px}nav>a.port{display:none}nav{gap:14px;height:54px;padding:7px 7px 7px 15px}.logo{gap:5px}.logo img{width:19px;height:19px}.apply{padding:0 13px;height:39px}nav>a.samples{display:none}nav button{order:2;font-size:0;gap:0;width:32px;margin-right:4px}nav button .arrow{height:2px;width:17px;background:currentColor;box-shadow:0 5px currentColor,0 -5px currentColor;transform:none;border:0;position:relative}nav button[aria-expanded=true] .arrow{transform:rotate(45deg);box-shadow:none}nav button[aria-expanded=true] .arrow:after{content:"";position:absolute;inset:0;background:currentColor;transform:rotate(90deg)}section{left:auto;right:0;top:61px}.few [data-m]{display:flex}.row p a{padding:5px 0}.few a,footer a,footer button{height:42px}}
 @media(max-width:365px){nav{gap:8px}.brand{gap:7px;font-size:15px}.logo{gap:4px}.logo img{width:17px;height:17px}.apply{padding:0 9px}nav button{width:24px}}
 @media(max-width:335px){.logo img{display:none}}
 #local{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#local button,#local a{justify-content:flex-start;padding:0 14px;color:#205ef4;overflow:hidden;text-overflow:ellipsis}#local hr{grid-column:1/-1;border:0;border-bottom:1px solid #dae2ef;width:100%;margin:8px 0}
 </style><nav aria-label="구조픽 주 메뉴">
 <div class="brand"><a class="logo" href="/" ${isME?'data-off':'aria-current="true"'}><img src="/brand/mark.webp?v=1" alt="">구조픽</a><i aria-hidden="true"></i><a class="logo" href="/me" ${isME?'aria-current="true"':'data-off'}>구조픽 ME</a></div>
 ${isME?'<a class="port" href="/me/cases">활용사례</a><a class="samples" href="/me/features">기능</a>':'<a class="port" href="/examples">홈페이지 견본</a><a class="samples" href="/portfolio">포트폴리오</a>'}
 <button aria-expanded="false" aria-controls="services" aria-label="전체 메뉴">전체 메뉴<i class="arrow"></i></button>
 <a class="home" href="${isME?'/me/editor#dashboard':'/#/mypage'}">${isME?'내 페이지':'마이페이지'}</a><a class="apply" href="${isME?'/me/editor?start=1':'/maker.html#/new'}">${isME?'0원으로 시작하기':'홈페이지 만들기'}</a></nav>
 <section id="services" hidden><div id="local"></div>${rows.map(([t,u,n,d])=>`<div class="row"><a href="${u}">${t}${n?`<em>${n}</em>`:''}</a><p>${Array.isArray(d)?d.map(([x,y])=>`<a href="${y}">${x}</a>`).join(''):d}</p></div>`).join('')}<div class="few">${small.map(([t,u,m])=>`<a href="${u}"${m?' data-m':''}>${t}</a>`).join('')}</div><footer></footer></section>`
 const more=topRoot.querySelector('button'),panel=topRoot.querySelector('section'),accounts=topRoot.querySelector('footer')
 const local=topRoot.querySelector('#local')
 const apply=topRoot.querySelector('.apply')
 function pageMenu(){
  local.replaceChildren()
  if(isME||!['order','tools'].includes(layout))return // ME 화면의 자체 메뉴는 위의 다섯 줄과 같다
  const native=localHeader()
  if(!native)return
  for(const el of native.querySelectorAll('a,button')){
   if(el.matches('.logo,[aria-label="구조픽 홈으로"],a[href="/"]')||!el.textContent.trim()||el.disabled)continue
   const link=document.createElement(el.hasAttribute('href')?'a':'button')
   link.textContent=el.textContent.trim()
   if(el.hasAttribute('href'))link.href=el.getAttribute('href')
   link.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey)return
    e.preventDefault();show(false);el.click()
   }
   local.append(link)
  }
  if(local.childElementCount)local.append(document.createElement('hr'))
 }
 function show(open){
  more.setAttribute('aria-expanded',open);panel.hidden=!open
  if(!open)return
  pageMenu()
  accounts.replaceChildren();{const a=document.createElement('a');[a.textContent,a.href]=own;accounts.append(a)}
  if(document.querySelector("#headAuth"))return
  const original=document.querySelector('.gp-bar nav[aria-label="주요 메뉴"]')
  const userLinks=original?.querySelectorAll('a[href^="#/"]')||[]
  for(const [text,href] of (userLinks.length?[...userLinks].map(a=>[a.textContent,'/'+a.hash]):[['로그인','/#/login'],['회원가입','/#/signup'],...(isME?[]:[['마이페이지','/#/mypage']])])){
   const a=document.createElement('a');a.textContent=text;a.href=href;accounts.append(a)
  }
  const logout=[...original?.querySelectorAll('button')||[]].find(b=>b.textContent==='로그아웃')
  if(logout){const b=document.createElement('button');b.textContent='로그아웃';b.onclick=()=>{logout.click();show(false)};accounts.append(b)}
 }
 more.onclick=()=>show(panel.hidden)
 topRoot.addEventListener('click',e=>{if(e.target.closest('a'))show(false)})
 document.addEventListener('click',e=>{if(e.target!==bar)show(false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){show(false);more.focus()}})
 for(const a of topRoot.querySelectorAll('nav a:not(.logo,.home,.apply)'))if(a.pathname===location.pathname||a.pathname!=='/'&&location.pathname.startsWith(a.pathname+'/'))a.setAttribute('aria-current','page')
 if(!['sample','editor'].includes(layout)&&!location.hostname.startsWith('me.')){
  document.body.append(bar)
  document.body.classList.add('gp-unified')
 }
 const phrases=['네이버 플레이스','상세페이지','광고영상','릴스·쇼츠','로고 디자인','메뉴 사진 변환','메뉴판·QR','인스타그램','블로그 관리','리뷰 관리','스토어 입점','배달앱 입점','시즌 캠페인','검색 최적화','AI 검색 진단','프로필 링크','실사네컷','미니 프로필','디지털 명함','모바일 초대장','랜딩페이지','월간 마케팅']
 let index=0
 setInterval(()=>{
  const mark=document.querySelector('.gp-kicker mark')
  if(!mark||document.hidden||mark.getBoundingClientRect().bottom<0||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  const old=mark.firstElementChild,next=document.createElement('span')
  next.textContent=phrases[++index%phrases.length]
  const start=mark.offsetWidth
  mark.replaceChildren(next)
  const end=mark.offsetWidth
  // Move the suffix on the compositor instead of laying out the grid on every frame.
  const suffix=mark.nextElementSibling
  const move={duration:360,easing:'ease-out'}
  suffix?.animate([{transform:'translateX('+(start-end)+'px)'},{transform:'none'}],move)
  Object.assign(old.style,{position:'absolute',inset:'0',margin:'auto'})
  mark.append(old)
  const opt={duration:410,easing:'cubic-bezier(.22,.75,.24,1)',fill:'both'}
  old.animate([{transform:'translateY(0)'},{transform:'translateY(-112%)'}],opt).onfinish=()=>old.remove()
  next.animate([{transform:'translateY(112%)'},{transform:'translateY(0)'}],opt)
 },1950)
