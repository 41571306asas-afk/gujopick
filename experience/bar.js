 const layout=document.body.dataset.gpLayout
 const localHeader=()=>document.querySelector(layout==='order'?'header:has(nav[aria-label="페이지 목차"])':'body>header,#__next>header')
 const bar=document.createElement('gp-header')
 const topRoot=bar.attachShadow({mode:'open'})
 const isME=/^\/me(\/|\.html|-service|$)/.test(location.pathname)
 const navItems=isME?[
  ['활용사례','/me/cases'],['템플릿','/me/templates'],['기능','/me/features'],['요금제','/me/pricing'],['사용 가이드','/me/guide'],['내 페이지 관리','/me/editor#dashboard'],
  ['미니 프로필','/profile'],['실사네컷','/photo'],['홈페이지 제작','/'],['제작 상담','/contact']
 ]:[
  ['업종 적고 만들기','/maker.html#/new/trade'],['견본 고르고 만들기','/maker.html#/new/sample'],['참고 사이트로 만들기','/maker.html#/new/url'],['내 홈페이지','/maker.html'],
  ['제작 상담','/contact'],['제작 서비스','/services'],['홈페이지 견본','/examples'],['포트폴리오','/portfolio'],['AI 무료진단','/diagnosis'],
  ['네이버 플레이스','/services/place-setup'],['상세페이지','/services/detail-page'],['로고 디자인','/services/logo'],['릴스·쇼츠','/services/reels'],
  ['구조픽 포토','/menu-photo'],['구조픽 ME','/me'],['실사네컷','/photo'],['미니 프로필','/profile'],['가격표','/pricing'],['월 구독','/#subscription'],
  ['비용 계산','/#calculator'],['진행 과정','/#process'],['자주 묻는 질문','/faq'],['마케팅 가이드','/insights']
 ]
 topRoot.innerHTML=`<style>
 :host{all:initial;position:fixed;top:16px;left:50%;transform:translateX(-50%);display:block;width:min(1300px,calc(100% - 40px));z-index:48;font:650 14px/1.35 Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:-.04em;color:#141d30}
 :host([hidden]),[hidden]{display:none!important}
 *{box-sizing:border-box}nav{display:flex;align-items:center;gap:30px;padding:9px 10px 9px 28px;height:60px;border-radius:44px;box-shadow:0 7px 26px #1a386910,0 1px 2px #293b5908;background:#fff}
 a,button{font:inherit;letter-spacing:inherit;color:inherit;text-decoration:none;cursor:pointer;white-space:nowrap;display:flex;align-items:center;justify-content:center;height:42px;border:none;background:none;padding:0}
 a:hover,button:hover,[aria-current]{color:#205ef4}
 .logo,.logo[aria-current]{font-weight:850;font-size:22px;gap:6px;letter-spacing:-.075em;color:#111827}.logo img{width:28px;height:28px}
 .brand{display:flex;align-items:center;gap:9px}.brand i{width:1px;height:16px;background:#c4cde0}.brand .logo[data-off]{color:#5f6f8c;font-weight:700}.brand .logo[data-off]:hover{color:#205ef4}
 .home{margin-left:auto}.apply{background:#205ef4;color:white;border-radius:32px;padding:0 22px;font-weight:750}.apply:hover{background:#154bcf;color:white}
 button{gap:7px}.arrow{width:7px;height:7px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg)}
 [aria-expanded=true] .arrow{transform:translateY(1px) rotate(225deg)}
 section{position:absolute;top:70px;left:0;display:grid;grid-template-columns:repeat(2,1fr);padding:13px;gap:2px;width:min(415px,100%);max-height:calc(100dvh - 110px);overflow:auto;background:white;border-radius:22px;box-shadow:0 12px 50px #17294626}
 section a,section button{justify-content:flex-start;padding:0 12px;border-radius:10px}
 section a:hover,section button:hover{background:#edf4ff}
 footer{grid-column:1/-1;display:flex;flex-wrap:wrap;border-top:1px solid #e3eaf5;margin-top:6px;padding-top:7px;color:#1754da}
 @media(max-width:850px){nav{gap:16px;padding-left:17px}.home{display:none}.apply{margin-left:auto;padding:0 15px}}
 @media(max-width:1040px){nav{gap:18px}}
 @media(max-width:650px){:host{width:calc(100% - 22px);top:10px;font-size:13px}.brand{gap:7px}.brand i{height:13px}nav>a.port{display:none}nav{gap:14px;height:54px;padding:7px 7px 7px 15px}.logo{font-size:18px;gap:3px}.logo img{width:23px;height:23px}.apply{padding:0 13px;height:39px}nav>a.samples{display:none}nav button{order:2;font-size:0;gap:0;width:32px;margin-right:4px}nav button .arrow{height:2px;width:17px;background:currentColor;box-shadow:0 5px currentColor,0 -5px currentColor;transform:none;border:0}section{left:auto;right:0;top:61px;padding:9px}}
 @media(max-width:365px){nav{gap:8px}.logo{font-size:16px}.logo img{display:none}.apply{padding:0 9px}nav button{width:24px}}
 #local{display:contents}#local button,#local a{justify-content:flex-start;color:#205ef4;overflow:hidden;text-overflow:ellipsis}#local hr{grid-column:1/-1;border:0;border-bottom:1px solid #dae2ef;width:100%}
 </style><nav aria-label="구조픽 주 메뉴">
 <div class="brand"><a class="logo" href="/" ${isME?'data-off':'aria-current="true"'}><img src="/brand/mark.webp?v=1" alt="">구조픽</a><i aria-hidden="true"></i><a class="logo" href="/me" ${isME?'aria-current="true"':'data-off'}>구조픽 ME</a></div>
 ${isME?'<a class="port" href="/me/cases">활용사례</a><a class="samples" href="/me/features">기능</a>':'<a class="port" href="/examples">홈페이지 견본</a><a class="samples" href="/portfolio">포트폴리오</a>'}
 <button aria-expanded="false" aria-controls="services" aria-label="전체 메뉴">전체 메뉴<i class="arrow"></i></button>
 <a class="home" href="${isME?'/me/editor#dashboard':'/#/mypage'}">${isME?'내 페이지':'마이페이지'}</a><a class="apply" href="${isME?'/me/editor?start=1':'/maker.html#/new'}">${isME?'0원으로 시작하기':'홈페이지 만들기'}</a></nav>
 <section id="services" hidden><div id="local"></div>${navItems.map(([label,url])=>`<a href="${url}">${label}</a>`).join('')}<footer></footer></section>`
 const more=topRoot.querySelector('button'),panel=topRoot.querySelector('section'),accounts=topRoot.querySelector('footer')
 const local=topRoot.querySelector('#local')
 const apply=topRoot.querySelector('.apply')
 if(layout==='order'){apply.href='#apply';apply.textContent='2안 무료 신청 ↗'}
 function pageMenu(){
  local.replaceChildren()
  if(!['order','tools'].includes(layout))return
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
  accounts.replaceChildren()
  if(document.querySelector("#headAuth"))return
  const original=document.querySelector('.gp-bar nav[aria-label="주요 메뉴"]')
  const userLinks=original?.querySelectorAll('a[href^="#/"]')||[]
  for(const [text,href] of (userLinks.length?[...userLinks].map(a=>[a.textContent,'/'+a.hash]):[['로그인','/#/login'],['회원가입','/#/signup'],['마이페이지','/#/mypage']])){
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
