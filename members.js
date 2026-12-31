// 로그인하고 보던 화면으로 돌아가기. 만들기, 견본 관리, 내 프로젝트가 로그인 화면(/#/login)으로 보낼 때 돌아올 곳을 gp-login-back 에 적어 둔다.
// 돌아갈 수 있는 곳은 아래 화면뿐이고, 30분이 지나면 잊는다. 이메일은 로그인하자마자, 카카오는 인증하고 돌아온 화면에서 옮긴다.
const gpBack=(()=>{
 const KEY='gp-login-back',drop=()=>{try{sessionStorage.removeItem(KEY)}catch{}}
 const to=()=>{try{const d=JSON.parse(sessionStorage.getItem(KEY)||'null');return d&&Date.now()-d.at<1800000&&/^\/(?:(?:maker|maker-admin|projects|order|checkout|leave)\.html|platform|app\/[^/?#]+)([?#]|$)/.test(d.to)?d.to:''}catch{return ''}}
 const go=()=>{const u=to();drop();if(!u)return false;location.replace(u);return true}
 if(location.pathname==='/'){
  const sign=()=>/^#\/(login|signup)/.test(location.hash),here=()=>sign()||/^#\/(mypage|admin)/.test(location.hash)
  const look=async()=>{
   if(!to()||!here())return
   if(sign()&&!document.getElementById('gp-back-note')){const s=document.createElement('style');s.id='gp-back-note';const w=(/^\/maker\.html/.test(to())?'만들던 홈페이지로':'보던 화면으로')+' 바로 돌아가요.';s.textContent=`form.gp-join::before{content:"로그인하면 ${w}";display:block;margin:20px 0 28px;padding:14px 18px;border-radius:14px;background:#edf4ff;color:#1746a2;font-size:15px;font-weight:600;line-height:1.5}form.gp-join[aria-label=회원가입]::before{content:"가입하면 ${w}"}`;document.head.append(s)}
   const d=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"getViewerAccess","p":{}}',credentials:'same-origin',cache:'no-store'}).then(r=>r.json()).catch(()=>null)
   if(d?.user&&d.user.role!=='guest'&&here())go()
  }
  addEventListener('hashchange',look);look()
 }
 return go
})();
// Menu photo artifact moved to its own page; keep old hash links working.
(()=>{const go=()=>{if(location.pathname!=='/menu-photo'&&location.hash.startsWith('#/photo'))location.replace('/menu-photo'+(location.hash.includes('jobs')?'#/my':'#/'))};addEventListener('hashchange',go);go()})();
(()=>{
 async function call(op,args={}){
  const {token,...p}=args;
  const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,p}),credentials:'same-origin',cache:'no-store'});
  const d=await r.json();
  if(!r.ok||d.error)throw Error(d.error||'처리하지 못했습니다. 다시 시도해 주세요.');
  // 메인 첫 화면(experience/home.js)이 대표인지 알고 ‘노출 교체’를 보일 수 있게 알린다. 권한은 저장할 때 서버가 다시 확인한다.
  if(op==='getViewerAccess'||op==='logout'){window.gpRole=d.user?.role||'guest';dispatchEvent(new Event('gp-role'))}
  return d;
 }
 window.gpCall=call;
 const auth=async(op,a)=>{
  const d=await call(op,a);
  if(op!=='changePassword'&&d.user&&location.pathname==='/'&&gpBack())return new Promise(()=>{});
  return {...d,token:crypto.randomUUID(),user:d.user?.role==='owner'?{...d.user,role:'staff'}:d.user};
 };
 const api={login:a=>auth('login',a),register:a=>auth('register',a),changePassword:a=>auth('changePassword',a),
 async submitRevisionRequest(a){
  const {user:u}=await call('getViewerAccess');
  return sendRequest({name:u.name,phone:u.phone,shop:u.shopName,email:u.email,type:'수정 요청 '+a.category,message:a.content,revision:{category:a.category,content:a.content}});
 }};
 for(const op of ['getViewerAccess','logout','getMyPage','getAdminData','claimApplication','updateProfile','setUserActive','updateApplication','createApplication','deleteApplication','updateRevisionRequest'])api[op]=a=>call(op,a);
 window.memberActions=api;
})();

// Premium white UI for 구조픽 포토 내 작업 + 마이페이지: same blue/white
// system as the main site, Toss/Apple-style spacing and soft filled inputs.
(()=>{
 const css=`
 body.gp-premium{background:#f7f9fc!important;color:#191f28;letter-spacing:-.025em;word-break:keep-all}
 body.gp-premium h1,body.gp-premium h2,body.gp-premium h3{letter-spacing:-.045em;color:#191f28}
 body.gp-premium main section,body.gp-premium main>div>div{border-color:rgba(0,0,0,.04)!important}
 body.gp-premium input:not([type=checkbox]):not([type=radio]),body.gp-premium textarea,body.gp-premium select{
   background:#f2f4f6!important;border:2px solid transparent!important;border-radius:16px!important;
   min-height:54px;padding:14px 18px!important;font-size:16px;color:#191f28;outline:none!important;transition:.15s}
 body.gp-premium input:focus,body.gp-premium textarea:focus,body.gp-premium select:focus{
   background:#fff!important;border-color:#2975f9!important;box-shadow:0 0 0 4px rgba(41,117,249,.10)}
 body.gp-premium button{border-radius:16px!important;font-weight:700;transition:.15s}
 body.gp-premium button:active{transform:scale(.99)}
 body.gp-premium a{transition:.15s}
 @media(max-width:800px){body.gp-premium main{padding-left:16px;padding-right:16px}}`;
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 const rgb=v=>{const m=v.match(/[\d.]+/g);return m?m.slice(0,3).map(Number):null};
 const isOrange=c=>c&&c[0]>180&&c[1]>50&&c[1]<150&&c[2]<90;
 const isWarm=c=>c&&c[0]>245&&c[1]>230&&c[1]<250&&c[2]>215&&c[2]<245;
 function paint(){
  const photo=location.hash.startsWith('#/photo'),my=location.hash.startsWith('#/mypage');
  document.body.classList.toggle('gp-premium',photo||my);
  if(!photo)return;
  document.querySelectorAll('body *').forEach(el=>{
   const s=getComputedStyle(el),bg=rgb(s.backgroundColor),fg=rgb(s.color);
   if(isOrange(bg))el.style.setProperty('background-color','#2064e8','important');
   if(isOrange(fg))el.style.setProperty('color','#2064e8','important');
   if(isWarm(bg))el.style.setProperty('background-color','#f7f9fc','important');
   if(isOrange(rgb(s.borderTopColor)))el.style.setProperty('border-color','#2064e8','important');
  });
 }
 let queued=false;
 const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;paint()})};
 new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
 addEventListener('hashchange',schedule);
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',schedule);else schedule();
})();

// 신청서만 보여 주는 화면(order.html?gpForm=1)과, 견본의 만들기 단추가 여는 주소.
(()=>{
 const params=new URLSearchParams(location.search);
 if(params.has('gpForm')){
  // Inside the popup iframe: hide everything except the apply form.
  const style=document.createElement('style');
  style.textContent='#apply .reveal{opacity:1!important;transform:none!important}';
  document.head.append(style);
  const isolate=()=>{
   const apply=document.getElementById('apply');
   if(!apply)return false;
   let node=apply;
   while(node&&node!==document.body){
    const parent=node.parentElement;
    if(!parent)break;
    for(const child of parent.children)
     if(child!==node&&child.style.display!=='none')child.style.display='none';
    node=parent;
   }
   apply.style.background='#fff';
   const inner=apply.firstElementChild;
   if(inner){inner.style.padding='20px 16px 36px';inner.style.maxWidth='760px';inner.style.margin='0 auto'}
   const grid=inner?.firstElementChild;
   if(grid){
    grid.style.display='block';
    const intro=grid.children[0];
    if(intro&&intro.style.display!=='none')intro.style.display='none';
   }
   document.documentElement.style.background='#fff';
   document.body.style.background='#fff';
   return true;
  };
  let queued=false;
  const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;isolate()})};
  new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
  if(document.readyState==='loading')addEventListener('DOMContentLoaded',schedule);else schedule();
  return;
 }
 const SAMPLES={
  supercar:['벨로라 모터스','3D 시네마틱 스크롤형 구조'],
  detailing:['포지 오토 스튜디오','3D 자동차 시공 전후 비교형 구조'],
  cinematic:['서월주막','시네마틱 스크롤형 구조'],
  car:['한빛중고차','매물 카드형 구조'],
  pilates:['숨결 필라테스','프로그램 · 후기형 구조'],
  gym:['온핏 피트니스','다크 멤버십형 구조'],
  hair:['헤어살롱 온','룩북 컬렉션형 구조'],
  nail:['온유네일','디자인 예약형 구조'],
  bakery:['빵굽는집 소담','대표빵 컬렉션형 구조'],
  company:['노바웍스','기업 랜딩형 구조'],
  bar:['밤온도','무드 · 탭메뉴형 구조'],
  restaurant:['온밥상','대표메뉴 · 후기형 구조'],
  cafe:['로스팅하우스 연남','프랜차이즈 메뉴형 구조'],
  'dealer-3d':['구조픽 모터스','중고차 3D 전시관형 구조'],
  bike:['구조픽 바이크','주행 오프닝형 구조'],
  stay:['물낯','낮밤 전환 스크롤형 구조'],
  'wear-hood':['자정상회','셔터 오픈 한정 판매형 구조'],
  'wear-knit':['한코','짜임 돋보기형 구조'],
  'wear-tailor':['가위집','기장 맞춤 주문형 구조'],
  'wear-used':['하나뿐인 옷','한 벌씩 넘겨 찜하는 구조'],
  'wear-denim':['물빠짐','시간 눈금 변화형 구조'],
  'phone-gauge':['오늘의 값','기종 선택 금액 조회형 구조'],
  'phone-fork':['두 갈래','판매 · 구매 갈림길형 구조'],
  'phone-mall':['새로고침','배너 · 상품 진열 쇼핑몰형 구조'],
  'pet-class':['첫 수업','빠른 메뉴 · 선택 상담형 구조'],
  'pet-wave':['물결','물결 배너 · 지점 안내형 구조'],
  'hair-towns':['동네마다','흑백 화보 · 지역별 매장형 구조'],
  'hair-look':['하얀 룩북','가운데 로고 · 화보 격자형 구조'],
  'hair-margin':['여백','여백 · 큰 사진 넘김형 구조'],
  'hair-panels':['한 장씩','전체 화면 한 장씩형 구조']
 };
 function sampleId(el){
  if(document.body.dataset.gpDemo)return document.body.dataset.gpDemo;
  try{
   const fromHref=new URL(el.getAttribute('href')||'',location.href).searchParams.get('sample');
   if(fromHref)return fromHref;
  }catch{}
  const fromPage=params.get('sample');
  if(fromPage)return fromPage;
  const label=el.getAttribute('aria-label')||'';
  for(const [id,names] of Object.entries(SAMPLES))
   if(names.some(name=>label.includes(name)))return id;
  return '';
 }
 // 견본에서 누르면 그 디자인을 고른 채로 만들기 화면을 연다. 편집기 이름은 /sites/ 견본만 뒤쪽이다(phone-gauge → gauge).
 const makeUrl=id=>'/maker.html#/new'+(id?'/'+encodeURIComponent(id.replace(/^(?:phone-(?=(?:gauge|fork|mall)$)|pet-(?=(?:class|wave)$)|hair-(?=(?:towns|look|margin|panels)$))/,'')):'');
 document.addEventListener('click',e=>{
  const el=e.target.closest('a,button');if(!el||!/이 구조로 신청|이 디자인으로 만들기/.test(el.textContent)||/^\/maker\.html/.test(el.getAttribute('href')||''))return;
  e.preventDefault();e.stopPropagation();
  location.assign(makeUrl(el.dataset.gpFor||el.closest('[data-sample]')?.dataset.sample||sampleId(el)));
 },true);
})();

// Step-by-step apply form: 1 구조 > 2 가게 > 3 구성 > 4 연락처
(()=>{
 const style=document.createElement('style');
 style.textContent=`.gp-steps{margin:0 0 22px}.gp-steps b{font-size:15px;color:#191f28}.gp-steps span{float:right;color:#6b7684;font-size:14px}.gp-steps i{display:block;height:5px;background:#edf1f6;border-radius:9px;margin-top:12px;overflow:hidden}.gp-steps i em{display:block;height:100%;background:#2975f9;border-radius:9px;transition:width .25s}.gp-stepnav{display:flex;gap:10px;margin-top:28px}.gp-stepnav button{height:56px;border-radius:16px;font-size:17px;font-weight:700;background:#f2f4f6;color:#4e5968;padding:0 24px}.gp-stepnav .gp-next{flex:1;background:#2064e8;color:#fff}.gp-hidden{display:none!important}
 .gp-detail-toggle{margin-top:14px;font-size:14px;font-weight:700;color:#2064e8;background:#eef4ff;border-radius:999px;padding:8px 14px}
 form.gp-compact>*{margin-top:10px!important}
 form.gp-compact label{padding:14px 16px!important;border-radius:16px!important}
 form.gp-compact label p,form.gp-compact label small,form.gp-compact label span[class*="leading-relaxed"]{display:none!important}
 form.gp-compact.gp-show-desc label p,form.gp-compact.gp-show-desc label small,form.gp-compact.gp-show-desc label span[class*="leading-relaxed"]{display:block!important}
 form.gp-compact h3,form.gp-compact h4{margin:14px 0 6px!important;font-size:15px!important}`;
 document.head.append(style);
 let step=0;
 const titles=['구조 고르기','가게 정보','구성 고르기','연락처'];
 function group(el){
  if(el.dataset.gpStep)return +el.dataset.gpStep;
  const t=el.textContent||'';
  if(el.querySelector('[name=phone],[name=email],#consent')||el.type==='submit'||t.includes('확정하실 때만 위 예상 총액')||t.includes('주문제작 비용은 별도'))return 3;
  if(t.includes('제작 방식을 골라')||t.includes('어떤 구조로 만들어'))return 0;
  if(el.querySelector('[name=shopName],[name=businessType],[name=instagram],[name=message],[name=referenceSite],[name=requiredFeatures],[name=desiredSchedule]'))return 1;
  return 2;
 }
 function valid(form){
  for(const input of form.querySelectorAll('input,textarea,select')){
   if(input.closest('.gp-hidden')||input.type==='hidden')continue;
   if(!input.checkValidity()){input.reportValidity();input.focus();return false}
  }
  return true;
 }
 function render(){
  const form=document.querySelector('#apply form');
  if(!form)return;
  if(!form.dataset.gpSteps){
   form.dataset.gpSteps='1';
   form.addEventListener('submit',e=>{if(step<3){e.preventDefault();e.stopPropagation();if(valid(form)){step++;render();form.scrollIntoView({block:'start'})}}},true);
  }
  [...form.children].forEach(el=>el.classList.toggle('gp-hidden',group(el)!==step));
  let head=form.querySelector(':scope>.gp-steps');
  if(!head){head=document.createElement('div');head.className='gp-steps';form.prepend(head)}
  form.classList.toggle('gp-compact',step===2);
  const headHtml=`<b>${step+1}. ${titles[step]}</b><span>${step+1} / 4</span><i><em style="width:${(step+1)*25}%"></em></i>`+(step===2?`<button type="button" class="gp-detail-toggle">${form.classList.contains('gp-show-desc')?'설명 접기':'옵션 설명 자세히 보기'}</button>`:'');if(head.innerHTML!==headHtml)head.innerHTML=headHtml;
  const dt=head.querySelector('.gp-detail-toggle');if(dt)dt.onclick=()=>{form.classList.toggle('gp-show-desc');render()};
  let nav=form.querySelector(':scope>.gp-stepnav');
  if(!nav){nav=document.createElement('div');nav.className='gp-stepnav';form.append(nav)}
  const navHtml=(step?'<button type="button" class="gp-prev">이전</button>':'')+(step<3?'<button type="button" class="gp-next">다음</button>':'');if(nav.innerHTML!==navHtml)nav.innerHTML=navHtml;
  const submit=form.querySelector('button[type=submit]');if(submit&&nav.nextElementSibling!==submit)form.insertBefore(nav,submit);
  nav.classList.toggle('gp-hidden',step===3&&false);
  const prev=nav.querySelector('.gp-prev'),next=nav.querySelector('.gp-next');
  if(prev)prev.onclick=()=>{step--;render();form.scrollIntoView({block:'start'})};
  if(next)next.onclick=()=>{if(valid(form)){step++;render();form.scrollIntoView({block:'start'})}};
  if(step===3){ // move nav above submit area visually by keeping prev only
   nav.style.marginTop='18px';
  }
 }
 let queued=false;
 const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;render()})};
 new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',schedule);else schedule();
})();
