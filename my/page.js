// 마이페이지(#/mypage). 첫 화면에는 내가 만든 것과 바로 갈 곳만 두고, 적거나 고치는 일은 옆에서 들어오는 화면에서 한다.
// 로그인 여부와 로그아웃은 사이트 본문이 알려 주는 것(window.gpMyPage)을 쓰고, 나머지는 각 서비스의 통로에서 직접 읽는다. my/install.mjs 가 본문에 끼운다.
(()=>{
if(customElements.get('gp-my'))return
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),enc=encodeURIComponent
const post=(url,body)=>fetch(url,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(async r=>{const v=await r.json().catch(()=>({}));if(!r.ok||v.error)throw Error(v.error||'불러오지 못했어요.');return v})
const call=(op,p)=>window.gpCall(op,p),day=t=>new Date(t).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'})
const svg=(d,c='')=>'<svg class="i '+c+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>',GO=svg('M9 5l7 7-7 7','go'),BACK=svg('M15 5l-7 7 7 7'),PLUS=svg('M12 5v14M5 12h14')
const STEP=[['new','접수됨'],['consulting','상담 중'],['draft_sent','시안 보냄'],['contracted','계약'],['in_progress','제작 중'],['completed','완료']],NAME={...Object.fromEntries(STEP),closed:'종료'}
const WHAT={homepage:'홈페이지','place-setup':'플레이스','review-care':'리뷰 관리',logo:'로고',reels:'릴스·쇼츠','menu-photo':'메뉴 사진','menu-qr':'메뉴판·QR','instagram-start':'인스타 시작','detail-page':'상세페이지','store-setup':'스토어 입점','season-campaign':'시즌 캠페인',portfolio:'제작 상담'}
const FIX=[['homepage','홈페이지 글과 구성'],['photo','사진'],['price-hours','가격·영업시간'],['place','플레이스'],['other','그 밖의 것']],DID={new:'접수됨',in_progress:'고치는 중',done:'고쳤어요',rejected:'상담이 필요해요'}
const KAKAO={linked:'카카오를 연결했어요. 다음부터 카카오로 로그인할 수 있어요.',conflict:'다른 계정에 이미 연결된 카카오예요.',cancel:'카카오 연결을 그만뒀어요.',state:'시간이 지났어요. 카카오 연결을 다시 눌러 주세요.',unavailable:'지금은 카카오에 연결할 수 없어요. 잠시 후 다시 해 주세요.'}
const SCORE=[['placeViews','플레이스 조회','회'],['homepageVisits','홈페이지 방문','회'],['inquiries','문의','건']]
const month=p=>{const [y,m]=String(p||'').split('-');return y+'년 '+Number(m)+'월'},num=n=>Number(n||0).toLocaleString('ko-KR')
const left=t=>{const m=Math.round((Date.parse(t)-Date.now())/6e4);return m<=0?'':m<60?m+'분 남음':m<2880?Math.floor(m/60)+'시간 남음':Math.floor(m/1440)+'일 남음'}
const row=(t,v,to,more='')=>{const inner='<span class="t">'+t+'</span>'+(v?'<span class="v">'+v+'</span>':'')+GO;return to[0]==='='?'<button type="button" class="r" data-go="'+to.slice(1)+'"'+more+'>'+inner+'</button>':'<a class="r" href="'+to+'"'+more+'>'+inner+'</a>'}
const field=(n,l,v,x='')=>'<label class="f">'+l+'<input name="'+n+'" value="'+h(v)+'" '+x+'></label>'
const CSS=`
:host{display:block;min-height:100svh;background:#f2f4f7;color:#191f28;font:500 16px/1.5 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo",system-ui,sans-serif;letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere;-webkit-tap-highlight-color:transparent}
*{box-sizing:border-box}h1,h2,h3,p,ul,ol{margin:0;padding:0}ul,ol{list-style:none}a{color:inherit;text-decoration:none}button,input,textarea{font:inherit;letter-spacing:inherit;color:inherit}button{border:0;background:none;padding:0;text-align:inherit;cursor:pointer}
.i{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.go{width:18px;height:18px;color:#a9b2bf}
:is(a,button):focus-visible{outline:3px solid #8db4ff;outline-offset:-3px;border-radius:14px}
.w{max-width:600px;margin:0 auto;padding:0 0 calc(48px + env(safe-area-inset-bottom))}
.hi{display:flex;align-items:center;gap:8px;width:100%;padding:92px 24px 22px;background:#fff}.hi span{flex:1;min-width:0}.hi b{display:block;font-size:27px;line-height:1.3;font-weight:750;letter-spacing:-.04em}.hi small{display:block;margin-top:3px;font-size:15px;color:#5b6573}
section{background:#fff;margin-top:10px;padding:10px 0}h2{padding:14px 24px 6px;font-size:18px;font-weight:720;letter-spacing:-.03em}
.r{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:9px 24px}.r .t{flex:1;min-width:0;font-size:17px;font-weight:600}.r .v{flex:none;color:#5b6573;font-size:15px}.r .v.on{color:#1b5fe0;font-weight:650}
@media(hover:hover){.r:hover,.hi:hover,.m>a:first-child:hover{background:#f7f9fb}}.r:active,.hi:active,.m>a:first-child:active{background:#eef1f5}
.dock{background:#fff;padding:0 16px 18px}.todo{padding:6px 0;margin:0;border-radius:18px;background:#eaf1ff}.todo a{display:flex;align-items:center;gap:10px;min-height:52px;padding:10px 14px 10px 18px;color:#1a53c4;font-weight:680;font-size:16.5px}.todo a span{flex:1}.todo .go{color:#1a53c4}
.m{display:flex;align-items:center;padding-right:24px}.m>a:first-child{display:flex;align-items:center;gap:14px;flex:1;min-width:0;padding:10px 12px 10px 24px}.pic{position:relative;flex:none;width:52px;height:52px;border-radius:15px;overflow:hidden;background:#e6edfb;color:#1b5fe0;display:grid;place-items:center;font-size:20px;font-weight:750}.pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top}.pic img[src^="/api/me"]{object-position:center}.pic.new{background:#eef1f5;color:#4e5968}
.n{min-width:0}.n b{display:block;font-size:17px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.n small{display:block;font-size:14.5px;color:#5b6573}.n .on{color:#0b7a43}
.s{flex:none;display:inline-flex;align-items:center;min-height:40px;padding:0 15px;border-radius:12px;background:#eef1f5;font-size:15px;font-weight:650;color:#333d4b}.s:active{background:#e1e6ec}
.all{display:block;width:100%;min-height:52px;text-align:center;color:#4e5968;font-weight:650;font-size:15px}
.start{padding:16px 24px 18px}.start p{font-size:17px;color:#4e5968;margin-bottom:18px}
.b{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:56px;padding:0 20px;border-radius:16px;background:#1b5fe0;color:#fff;font-size:17px;font-weight:700;text-align:center}.b:active{background:#1650c4}.b:disabled{background:#dfe4eb;color:#7b8592;cursor:default}.b.soft{background:#eef1f5;color:#333d4b}.b.soft:active{background:#e1e6ec}.b.ka{background:#fee500;color:#191600}.b.ka:active{background:#f2d900}.b:focus-visible{outline-offset:2px;border-radius:16px}
.end{display:flex;flex-wrap:wrap;justify-content:center;gap:0 18px;padding:22px 24px 0;font-size:14px;color:#5b6573}.end :is(a,button){min-height:44px;display:inline-flex;align-items:center}
.sk{display:block;border-radius:8px;background:#e9edf2}
/* 로그인 전. 구조픽 ME의 커버 모양처럼 배너에 동그란 프로필이 걸친다 */
.out{display:flex;flex-direction:column;align-items:center;min-height:100svh;background:#fff;padding:0 24px calc(18px + env(safe-area-inset-bottom));text-align:center}.out>div{width:100%;max-width:400px}
.cover{align-self:stretch;flex:none;height:clamp(150px,27svh,240px);margin:0 -24px;background:#eff1f4 center/cover}.face{flex:none;width:124px;height:124px;margin:-62px 0 20px;border-radius:50%;box-shadow:0 0 0 5px #fff,0 10px 30px 4px #2a3a5524}
.out h1{font-size:29px;line-height:1.32;font-weight:760;letter-spacing:-.045em}.out p{text-wrap:balance;margin:9px 0 30px;font-size:17px;color:#5b6573}.out .b+.b{margin-top:10px}.out .end{margin-top:auto;padding-top:20px}
.join{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:8px;color:#5b6573;font-size:15.5px}.join a{display:inline-flex;align-items:center;min-height:48px;color:#1b5fe0;font-weight:680}.err{margin:12px 0 0!important;font-size:15px!important;color:#c8371f!important;font-weight:600}.err:empty{display:none}
/* 옆에서 들어오는 화면 */
dialog{position:fixed;inset:0 0 0 auto;margin:0;width:min(480px,100vw);height:100dvh;max-width:none;max-height:none;border:0;padding:0;background:#fff;color:inherit;overflow-y:auto;overscroll-behavior:contain;transform:translateX(100%);transition:transform .3s cubic-bezier(.2,.8,.2,1),overlay .3s allow-discrete,display .3s allow-discrete}dialog[open]{transform:none}dialog::backdrop{background:#0b172955}
@starting-style{dialog[open]{transform:translateX(100%)}}
.bar{position:sticky;top:0;z-index:2;display:flex;align-items:center;height:56px;padding:0 10px;background:#fff}.bar button{display:grid;place-items:center;width:46px;height:46px;border-radius:14px}.bar button:active{background:#eef1f5}
.p{padding:6px 24px calc(40px + env(safe-area-inset-bottom))}.p>h1{font-size:27px;line-height:1.3;font-weight:750;letter-spacing:-.04em;margin-bottom:24px}.p>p{margin:-16px 0 24px;color:#5b6573}.p .r{margin:0 -24px;width:calc(100% + 48px)}.p hr{height:10px;margin:28px -24px 14px;border:0;background:#f2f4f7}
.f{display:block;margin-bottom:18px;font-size:14.5px;font-weight:600;color:#4e5968}.f :is(input,textarea),.c input{display:block;width:100%;min-height:56px;margin-top:7px;padding:14px 16px;border:2px solid transparent;border-radius:14px;background:#f2f4f7;color:#191f28;font-size:17px;font-weight:500;outline:0;resize:none}.f textarea{line-height:1.6}.f :is(input,textarea):focus,.c input:focus{border-color:#1b5fe0;background:#fff}.f input[readonly]{color:#5b6573}::placeholder{color:#697380}
.pw{position:relative;display:block}.pw input{padding-right:70px}.pw button{position:absolute;right:6px;top:6px;height:44px;padding:0 12px;color:#1b5fe0;font-size:15px;font-weight:650}
.no{margin:0 0 14px;color:#c8371f;font-size:15px;font-weight:600}.no:empty{display:none}
.ch{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}.ch label{position:relative}.ch input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}.ch span{display:flex;align-items:center;min-height:44px;padding:0 15px;border-radius:13px;background:#f2f4f7;font-size:15.5px;font-weight:600;color:#4e5968}.ch :checked+span{background:#191f28;color:#fff}.ch :focus-visible+span{outline:3px solid #8db4ff;outline-offset:1px}
.a{padding:22px 0;border-top:1px solid #edf0f4}.a:first-of-type{border-top:0;padding-top:0}.a header{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.a h3{font-size:18px;font-weight:700;letter-spacing:-.03em}.a header em{flex:none;font-style:normal;font-weight:680;color:#1b5fe0;font-size:15.5px}.a header em.off{color:#5b6573}.a small{display:block;font-size:14.5px;color:#5b6573}.a>p{margin-top:12px;white-space:pre-wrap}:is(.a,.sc) .say{padding:14px 16px;border-radius:14px;background:#f2f4f7}:is(.a,.sc) .say b{display:block;font-size:14.5px}.a .s{margin-top:14px;background:#eaf1ff;color:#1a53c4}
.p section.sc{margin:0;padding:0}.sc+.sc{margin-top:34px!important;padding-top:28px!important;border-top:1px solid #edf0f4}.sc h2{display:flex;align-items:baseline;gap:9px;padding:0;font-size:19px}.sc h2 small{min-width:0;font-size:15px;font-weight:550;color:#5b6573}.sc dl{margin:6px 0 0}.sc dl div{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:74px;padding:10px 0}.sc dt{font-size:16.5px;font-weight:600}.sc dt small{display:block;font-size:14.5px;font-weight:550;color:#5b6573}.sc dt .up{color:#1b5fe0}.sc dd{flex:none;margin:0;font-size:28px;font-weight:750;letter-spacing:-.045em;font-variant-numeric:tabular-nums}.sc dd i{margin-left:2px;font-size:17px;font-weight:650;font-style:normal;letter-spacing:-.02em}
.ol{padding:14px 0}.ol+.ol{border-top:1px solid #edf0f4}.ol h3{font-size:16px;font-weight:680}.ol p{display:flex;flex-wrap:wrap;gap:0 14px;margin-top:3px;font-size:15px;color:#5b6573}.ol b{font-weight:680;color:#191f28}
.st{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-top:14px}.st i{height:5px;border-radius:3px;background:#e6eaf0}.st .on{background:#1b5fe0}
details.c{border-radius:16px}details.c summary{display:flex;align-items:center;min-height:52px;cursor:pointer;color:#4e5968;font-weight:600;list-style:none}details.c summary::-webkit-details-marker{display:none}details.c summary::after{content:"";width:8px;height:8px;margin:-4px 0 0 9px;border:solid #8a94a3;border-width:0 2px 2px 0;transform:rotate(45deg)}details[open].c summary::after{transform:rotate(225deg);margin-top:4px}.c p{color:#5b6573;font-size:15.5px}.c .b{margin-top:10px}
[popover]{position:fixed;inset:auto 0 calc(26px + env(safe-area-inset-bottom)) 0;margin:0 auto;width:max-content;max-width:min(440px,calc(100vw - 40px));padding:15px 20px;border:0;border-radius:16px;background:#2b333f;color:#fff;font-weight:600;font-size:16px;line-height:1.45}
@media(max-width:360px){.hi,h2,.r,.start{padding-left:20px;padding-right:20px}.m{padding-right:20px}.m>a:first-child{padding-left:20px}.out h1{font-size:26px}}
@media(min-width:900px){.w{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:0 20px;align-items:start;max-width:980px;padding:112px 20px 60px}.hi,.dock{grid-column:1/-1}.hi{width:auto;justify-self:start;background:none;padding:8px 14px;margin:0 0 10px -14px;border-radius:18px}.hi span{flex:none}.hi b{font-size:34px}.dock{background:none;padding:0 0 20px}.todo{border-radius:24px}.todo a{padding-left:24px;padding-right:20px}.g{display:grid;gap:14px}.g section{margin-top:0;border-radius:24px;padding:14px 0;overflow:hidden}.end{grid-column:1/-1;justify-content:flex-start;padding:16px 14px 0}.out .end{justify-content:center}.cover{height:260px}.face{width:144px;height:144px;margin-top:-72px}}
@media(prefers-reduced-motion:reduce){dialog{transition:none}}`
let SRC={} // 로그인 전 화면의 배너와 프로필 그림 주소. install.mjs 가 채운다
/*SRC*/
class My extends HTMLElement{
 static observedAttributes=['at']
 attributeChangedCallback(k,a,b){if(this.root&&a!==b)this.start()}
 connectedCallback(){
  this.root??=this.attachShadow({mode:'open'})
  this.root.innerHTML='<style>'+CSS+'</style><div id="v"></div><dialog aria-label="마이페이지 자세히"></dialog><div popover="manual" role="status"></div>'
  this.v=this.root.querySelector('#v');this.box=this.root.querySelector('dialog');this.tip=this.root.querySelector('[popover]')
  // 이 화면에서는 떠 있는 단추를 치운다. 상담은 아래 줄로 연다
  if(!document.getElementById('gp-my-on')){const s=document.createElement('style');s.id='gp-my-on';s.textContent='html.gp-my-on :is(gp-quick,[aria-label="AI 채팅 상담 열기"]){display:none!important}html.gp-my-lock :has(>.hatch-space-root){overflow:hidden!important}';document.head.append(s)}
  document.documentElement.classList.add('gp-my-on')
  this.pop=()=>this.show(history.state?.gpMy||'');addEventListener('popstate',this.pop)
  this.box.addEventListener('cancel',e=>{e.preventDefault();history.back()});this.box.addEventListener('click',e=>{if(e.target===this.box)history.back()})
  this.root.addEventListener('click',e=>this.tap(e));this.root.addEventListener('submit',e=>{e.preventDefault();this.send(e.target)})
  this.start()
 }
 disconnectedCallback(){removeEventListener('popstate',this.pop);document.documentElement.classList.remove('gp-my-on','gp-my-lock');clearTimeout(this.t)}
 say(t){clearTimeout(this.t);this.tip.textContent=t;try{this.tip.hidePopover?.()}catch{}this.tip.showPopover?.();this.t=setTimeout(()=>{try{this.tip.hidePopover?.()}catch{}},3600)}
 start(){
  const at=this.getAttribute('at');this.d=null;if(this.box.open)this.box.close()
  if(at==='out')return this.outside()
  this.v.innerHTML='<div class="w" aria-busy="true" aria-label="불러오는 중"><div class="hi"><span><i class="sk" style="width:130px;height:32px"></i><i class="sk" style="width:190px;height:18px;margin-top:9px"></i></span></div><div class="g"><section>'+this.bones(3)+'</section></div></div>'
  if(at==='in')this.load()
 }
 bones(n){return '<div style="padding:14px 24px 6px"><i class="sk" style="width:104px;height:22px"></i></div>'+('<div class="m"><a><i class="sk" style="width:52px;height:52px;border-radius:15px"></i><span class="n"><i class="sk" style="width:120px;height:18px"></i><i class="sk" style="width:76px;height:14px;margin-top:8px"></i></span></a></div>').repeat(n)}

 // ---- 로그인 전. 안내만 하고 돌려보내지 않고 여기서 바로 로그인한다
 outside(){
  this.v.innerHTML='<div class="out"><div class="cover" style="background-image:url('+SRC.cover+');max-width:none;width:auto"></div><img class="face" src="'+SRC.face+'" alt="구조픽" width="124" height="124"><div><h1>로그인하고 이어서 하세요</h1><p>내 홈페이지와 주문, 신청한 서비스를 한곳에서 봐요.</p><button type="button" class="b ka" data-kakao="login"><svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c-6.1 0-11 3.8-11 8.5 0 3 2 5.6 5.1 7.1l-1.2 4c-.1.4.3.6.6.4l4.8-3.2 1.7.2c6.1 0 11-3.8 11-8.5S18.1 2.5 12 2.5Z"/></svg>카카오 로그인</button><a class="b soft" href="#/login">이메일로 로그인</a><p class="err" role="alert"></p><div class="join">처음이세요?<a href="#/signup">회원가입</a></div></div><div class="end"><a href="/terms">이용약관</a><a href="/privacy">개인정보처리방침</a></div></div>'
  fetch('/api/kakao?status=1',{cache:'no-store'}).then(r=>r.json()).catch(()=>({})).then(k=>{if(k.enabled!==true)this.root.querySelector('.ka')?.remove()})
 }

 // ---- 로그인한 뒤
 async load(){
  try{this.d=await call('getMyPage')}catch(e){
   this.v.innerHTML='<div class="out" style="justify-content:center"><div><h1>지금은 불러올 수 없어요</h1><p>'+h(e.message)+'</p><button type="button" class="b" data-again>다시 불러오기</button></div></div>';return
  }
  this.boss=this.d.user.role==='owner';this.made=null;this.jobs=[];this.draw()
  const flag=new URLSearchParams(location.search).get('kakao');if(KAKAO[flag]){this.say(KAKAO[flag]);history.replaceState(history.state,'',location.pathname+location.hash)}
  if(history.state?.gpMy)this.show(history.state.gpMy)
  const none=e=>{console.warn('mypage',String(e?.message||e).slice(0,60));return null}
  const [sites,counts,hubs,me]=await Promise.all([post('/api/projects',{action:'site.list'}).catch(none),post('/api/shop',{op:'counts'}).catch(none),post('/api/hub',{op:'hubs'}).catch(none),post('/api/me',{op:'mine',h:'-'}).catch(none)])
  if(!this.isConnected||!this.d)return
  this.made={mate:!!sites?.partner&&!this.boss,bad:!sites||!hubs||!me,sites:sites?.sites||[],n:counts||{},hubs:hubs?.hubs||[],me:me?.sites||[]};this.draw()
  if(!this.boss&&this.made.sites.concat(this.made.hubs).length||!this.boss&&this.d.applications.length)post('/api/projects',{action:'list'}).then(v=>{this.jobs=v.rows||[];if(this.d)this.draw()}).catch(none)
  this.kakao=fetch('/api/kakao?status=1',{cache:'no-store'}).then(r=>r.json()).catch(()=>({}))
 }
 todo(){
  const L=[],m=this.made
  for(const s of m?.sites||[]){const n=m.n[s.id]?.todo||0;if(n)L.push(['‘'+(s.shop||'내 홈페이지')+'’에 확인할 주문이 '+n+'건 있어요','/maker.html#/desk/'+enc(s.id)])}
  for(const o of this.jobs){const n='‘'+(o.shop||'신청한 작업')+'’';if(o.status==='시안 선택')L.push([n+' 시안을 확인해 주세요','/projects.html']);if(o.status==='납품 확인')L.push([n+' 결과물을 확인해 주세요','/projects.html']);if(o.status==='입금 대기'&&!o.paying)L.push([n+' 입금을 기다리고 있어요','/projects.html'])}
  return L.slice(0,4)
 }
 things(){
  const m=this.made,pic=(src,name)=>'<span class="pic">'+h([...name.replace('gujo.me/','')][0]||'구')+(src?'<img src="'+h(src)+'" alt="" loading="lazy" onerror="this.src.includes(\'/shots/\')?this.src=this.src.replace(\'/maker/app/shots/\',\'/originals/thumbs/\').replace(\'.webp\',\'-m.webp\'):this.remove()">':'')+'</span>',one=(src,name,state,on,to,edit)=>'<li class="m"><a href="'+h(to)+'">'+pic(src,name)+'<span class="n"><b>'+h(name)+'</b><small'+(on?' class="on"':'')+'>'+h(state)+'</small></span></a>'+(edit?'<a class="s" href="'+h(edit)+'" aria-label="'+h(name)+' 수정">수정</a>':'')+'</li>'
  const state=(o,k)=>!o?[k+' 작성 중',0]:o.paid?[k+' 운영 중',1]:o.open?[k+' 무료 공개 중'+(left(o.until)?', '+left(o.until):''),1]:[k+' 닫혀 있음',0]
  return [...m.sites.map(s=>one(/^[a-z0-9-]+$/.test(s.tpl?.id||'')&&s.tpl.id!=='refer'?'/maker/app/shots/'+s.tpl.id+'.webp':'',s.shop||'이름 없는 홈페이지',...state(s.order,'홈페이지'),'/maker.html#/desk/'+enc(s.id),'/maker.html#/edit/'+enc(s.id))),
   ...m.hubs.map(x=>one('',x.name,...state(x,'웹플랫폼'),x.admin)),
   ...m.me.map(x=>one('/api/me?portrait='+enc(x.handle),'gujo.me/'+x.handle,x.role!=='owner'?'함께 관리하는 구조픽 ME':x.visible?'구조픽 ME 공개 중':'구조픽 ME 숨겨 둠',x.visible&&x.role==='owner','https://me.gujo.me/me/dashboard?h='+enc(x.handle)))]
 }
 draw(){
  const u=this.d.user,A=this.d.applications,open=A.filter(a=>!['completed','closed'].includes(a.status)).length,fix=this.d.revisionRequests.filter(x=>['new','in_progress'].includes(x.status)).length,T=this.todo(),L=this.made?this.things():null,max=this.wide?99:5
  const made=!L?this.bones(2):'<h2>내가 만든 것</h2>'+(L.length?'<ul>'+L.slice(0,L.length>max+1?max:99).join('')+'</ul>'+(L.length>max+1?'<button type="button" class="all" data-all>'+(L.length-max)+'개 더 보기</button>':'')+'<div class="m"><a href="/maker.html#/new"><span class="pic new">'+PLUS+'</span><span class="n"><b>홈페이지 새로 만들기</b></span></a></div>':this.made.bad?'':'<div class="start"><p>업종만 적으면 우리 가게 홈페이지가 바로 나와요.</p><a class="b" href="/maker.html#/new">홈페이지 만들기</a></div>')+(this.made.bad?'<button type="button" class="r" data-again><span class="t">일부를 불러오지 못했어요</span><span class="v on">다시 불러오기</span></button>':'')
  this.v.innerHTML='<div class="w"><button type="button" class="hi" data-go="me"><span><b>'+h(u.name)+'님</b><small>'+h(u.email)+'</small></span>'+GO+'</button>'+(T.length?'<div class="dock"><section class="todo">'+T.map(([t,to])=>'<a href="'+h(to)+'"><span>'+h(t)+'</span>'+GO+'</a>').join('')+'</section></div>':'')+
   '<div class="g"><section>'+made+'</section></div><div class="g"><section>'+row('상담신청',open?'<span class="on v">'+open+'건 진행 중</span>':A.length?A.length+'건':'','=ask')+row('제작 진행과 결과물','','/projects.html')+(this.d.performanceRecords?.length?row('검색 성적표',this.fresh(this.d.performanceRecords[0]),'=score'):'')+row('주문과 결제','','/checkout.html')+(this.made?.mate?row('파트너 적립과 정산','','/partner/my'):'')+row('포토 크레딧과 내 사진','','/menu-photo#/my')+row('수정 요청',fix?'<span class="on v">'+fix+'건 처리 중</span>':'','=fix')+'</section><section>'+(this.boss?row('총관리자 화면','','https://admin.gujo.me/'):'')+'<button type="button" class="r" data-talk><span class="t">궁금한 것 물어보기</span>'+GO+'</button><button type="button" class="r" data-out><span class="t">로그아웃</span></button></section></div><div class="end"><a href="/terms">이용약관</a><a href="/privacy">개인정보처리방침</a></div></div>'
 }

 // ---- 옆 화면. 휴대폰의 뒤로 가기로도 닫힌다
 open(p){history.pushState({...history.state,gpMy:p},'');this.show(p)}
 show(p){
  if(!p||!this.d||!this['in_'+p]){if(this.box.open){this.box.close();document.documentElement.classList.remove('gp-my-lock')}this.p='';return}
  this.p=p;this.box.innerHTML='<div class="bar"><button type="button" data-back aria-label="뒤로">'+BACK+'</button></div><div class="p">'+this['in_'+p]()+'</div>'
  if(!this.box.open){this.box.showModal();document.documentElement.classList.add('gp-my-lock')}
  this.box.scrollTop=0;this['on_'+p]?.()
 }
 in_me(){const u=this.d.user;return '<h1>내 정보</h1><form data-f="me" novalidate>'+field('name','이름',u.name,'autocomplete="name" maxlength="50"')+field('phone','연락처',u.phone,'type="tel" inputmode="tel" autocomplete="tel" maxlength="20"')+field('shopName','가게 이름 (선택)',u.shopName,'autocomplete="organization" maxlength="80"')+'<p class="no" role="alert"></p><button class="b" disabled>저장</button></form><hr>'+row('비밀번호 바꾸기','','=pw')+'<div data-ka></div><button type="button" class="r" data-out><span class="t">로그아웃</span></button>'+(this.boss?'':'<a class="r" href="/leave.html"><span class="t" style="color:#5b6573">회원 탈퇴</span>'+GO+'</a>')}
 on_me(){
  const f=this.box.querySelector('form'),b=f.querySelector('.b'),was=JSON.stringify(Object.fromEntries(new FormData(f)));f.oninput=()=>{b.disabled=JSON.stringify(Object.fromEntries(new FormData(f)))===was;f.querySelector('.no').textContent=''}
  this.kakao?.then(k=>{const el=this.box.querySelector('[data-ka]');if(!el||k.enabled!==true)return;el.innerHTML=k.linked?'<div class="r"><span class="t">카카오 로그인</span><span class="v">연결됨</span></div>':this.boss?'':'<button type="button" class="r" data-kakao="link"><span class="t">카카오 로그인</span><span class="v on">연결하기</span></button>'})
 }
 in_pw(){const p=(n,l,x)=>'<label class="f">'+l+'<span class="pw"><input name="'+n+'" type="password" maxlength="72" '+x+'><button type="button" data-see>보기</button></span></label>';return '<h1>비밀번호 바꾸기</h1><p>바꾸면 다른 기기에서는 로그아웃돼요.</p><form data-f="pw" novalidate>'+p('currentPassword','지금 비밀번호','autocomplete="current-password"')+p('newPassword','새 비밀번호 (8자 이상)','autocomplete="new-password"')+'<p class="no" role="alert"></p><button class="b">바꾸기</button></form><div class="end"><a href="/reset.html">지금 비밀번호를 모르겠어요</a></div>'}
 in_ask(){
  const A=this.d.applications,one=a=>{const i=STEP.findIndex(s=>s[0]===a.status);return '<article class="a"><header><h3>'+h(a.shopName||a.name||'상담신청')+'</h3><em'+(['completed','closed'].includes(a.status)?' class="off"':'')+'>'+h(NAME[a.status]||a.status)+'</em></header><small>'+h([(a.services||[]).map(s=>WHAT[s]||s).join(', '),day(a.createdAt)+' 접수'].filter(Boolean).join(', '))+'</small>'+(i>=0?'<div class="st" role="img" aria-label="6단계 가운데 '+(i+1)+'번째">'+STEP.map((s,n)=>'<i'+(n<=i?' class="on"':'')+'></i>').join('')+'</div>':'')+(a.customerNote?'<p class="say"><b>담당자가 남긴 말</b>'+h(a.customerNote)+'</p>':'')+(a.message?'<p>'+h(a.message)+'</p>':'')+(/^https?:\/\//.test(a.resultUrl||'')?'<a class="s" href="'+h(a.resultUrl)+'" target="_blank" rel="noopener noreferrer">결과물 보기</a>':'')+'</article>'}
  return '<h1>상담신청</h1>'+(A.length?A.map(one).join(''):'<p>아직 신청한 것이 없어요. 홈페이지, 플레이스, 로고, 사진까지 맡길 수 있어요.</p><a class="b" href="/contact">상담 신청하기</a>')+'<hr><details class="c"><summary>로그인하지 않고 신청했다면</summary><p>신청을 마친 화면에 나온 접수번호를 넣으면 여기에서 볼 수 있어요.</p><form data-f="claim" novalidate><input name="code" aria-label="접수번호" placeholder="GP-" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30"><p class="no" role="alert" style="margin:12px 0 0"></p><button class="b soft">신청 불러오기</button></form></details>'
 }
 // 월 구독 고객에게 담당자가 매달 적어 주는 기록(관리자 화면은 admin/score.js). 있을 때만 첫 화면에 줄이 생긴다. 비워 둔 숫자는 0이 아니라 재지 않은 것이라 보이지 않는다
 // 나온 지 열흘이 안 된 성적표는 새로 나왔다고 알린다
 fresh(x){const m=Number(x.period.slice(5))+'월';return Date.now()-Date.parse(x.updatedAt)<864e6?'<span class="on v">'+m+' 성적표가 나왔어요</span>':m}
 in_score(){
  const R=this.d.performanceRecords,shops=[...new Set(R.map(x=>x.shopName||''))],before=m=>{const d=new Date(Date.UTC(+m.slice(0,4),+m.slice(5)-2,1));return d.toISOString().slice(0,7)},got=x=>SCORE.filter(([k])=>x[k]!=null)
  return '<h1>검색 성적표</h1><p>매달 실제 화면에서 확인한 숫자예요.</p>'+shops.map(shop=>{
   const L=R.filter(x=>(x.shopName||'')===shop),a=L[0],was=L.find(x=>x.period===before(a.period)),old=L.slice(1),gap=k=>{if(was?.[k]==null)return '';const n=a[k]-was[k],m=Number(was.period.slice(5))+'월';return '<small'+(n>0?' class="up"':'')+'>'+(n?m+'보다 '+num(Math.abs(n))+(n>0?' 늘었어요':' 줄었어요'):m+'과 같아요')+'</small>'}
   return '<section class="sc"><h2>'+h(month(a.period))+(shop?'<small>'+h(shop)+'</small>':'')+'</h2><dl>'+got(a).map(([k,t,u])=>'<div><dt>'+t+gap(k)+'</dt><dd>'+num(a[k])+'<i>'+u+'</i></dd></div>').join('')+'</dl>'+(a.memo?'<p class="say"><b>담당자가 남긴 말</b>'+h(a.memo)+'</p>':'')+
    (old.length?'<details class="c"><summary>지난 기록 '+old.length+'개</summary>'+old.map(x=>'<div class="ol"><h3>'+h(month(x.period))+'</h3><p>'+got(x).map(([k,t,u])=>'<span>'+t+' <b>'+num(x[k])+u+'</b></span>').join('')+'</p>'+(x.memo?'<p>'+h(x.memo)+'</p>':'')+'</div>').join('')+'</details>':'')+'</section>'
  }).join('')
 }
 in_fix(){const L=this.d.revisionRequests;return '<h1>무엇을 고칠까요?</h1><p>구조픽에 맡긴 홈페이지, 플레이스, 사진에서 고칠 것을 말하듯 적어 주세요.</p><form data-f="fix" novalidate><div class="ch" role="radiogroup" aria-label="고칠 곳">'+FIX.map(([k,t],i)=>'<label><input type="radio" name="category" value="'+k+'"'+(i?'':' checked')+'><span>'+t+'</span></label>').join('')+'</div><label class="f">고칠 내용<textarea name="content" rows="5" maxlength="1000" placeholder="일요일은 쉰다고 바꿔 주세요."></textarea></label><p class="no" role="alert"></p><button class="b">보내기</button></form>'+(L.length?'<hr>'+L.map(x=>'<article class="a"><header><h3>'+h(FIX.find(f=>f[0]===x.category)?.[1]||'그 밖의 것')+'</h3><em'+(x.status==='done'?' class="off"':'')+'>'+h(DID[x.status]||x.status)+'</em></header><small>'+day(x.createdAt)+'</small><p>'+h(x.content)+'</p>'+(x.adminNote?'<p class="say"><b>담당자가 남긴 말</b>'+h(x.adminNote)+'</p>':'')+'</article>').join(''):'')}

 async tap(e){
  const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset
  if('go' in d)return this.open(d.go)
  if('back' in d)return history.back()
  if('again' in d)return this.start()
  if('all' in d){this.wide=true;return this.draw()}
  if('see' in d){const i=b.previousElementSibling,on=i.type==='password';i.type=on?'text':'password';b.textContent=on?'숨기기':'보기';return}
  if('talk' in d){const t=document.querySelector('[aria-label="AI 채팅 상담 열기"]');return t?t.click():location.assign('/contact')}
  if('out' in d){b.disabled=true;if(this.box.open){this.box.close();document.documentElement.classList.remove('gp-my-lock')}return window.gpMyPage.logout()}
  if('kakao' in d){b.disabled=true;try{location.assign((await post('/api/kakao',{intent:d.kakao})).url)}catch{b.disabled=false;const t='지금은 카카오에 연결할 수 없어요. 잠시 후 다시 해 주세요.',el=this.root.querySelector('.err');el?el.textContent=t:this.say(t)}}
 }
 async send(f){
  const k=f.dataset.f,v=Object.fromEntries(new FormData(f)),no=f.querySelector('.no'),b=f.querySelector('.b'),word=b.textContent,stop=(t,n)=>{no.textContent=t;if(n)f.elements[n]?.focus()}
  if(b.disabled)return;no.textContent=''
  if(k==='me'){v.name=v.name.trim();v.phone=v.phone.trim();v.shopName=v.shopName.trim();if(!v.name)return stop('이름을 적어 주세요.','name');if(v.phone.replace(/\D/g,'').length<9)return stop('연락처를 다시 확인해 주세요.','phone')}
  if(k==='pw'){if(!v.currentPassword)return stop('지금 비밀번호를 적어 주세요.','currentPassword');if(v.newPassword.length<8)return stop('새 비밀번호는 8자 이상으로 정해 주세요.','newPassword')}
  if(k==='claim'&&(v.code=v.code.trim()).length<4)return stop('접수번호를 적어 주세요.','code')
  if(k==='fix'&&(v.content=v.content.trim()).length<2)return stop('고칠 내용을 적어 주세요.','content')
  b.disabled=true;b.textContent='잠시만요'
  try{
   if(k==='me'){await call('updateProfile',v);Object.assign(this.d.user,v);this.draw();this.say('저장했어요.');window.gpMyPage.fresh();b.textContent=word;return this.on_me()}
   if(k==='pw'){await window.memberActions.changePassword(v);this.say('비밀번호를 바꿨어요.');return history.back()}
   if(k==='claim')await call('claimApplication',v)
   if(k==='fix')await window.memberActions.submitRevisionRequest(v)
   this.d=await call('getMyPage');this.draw();this.show(this.p);this.say(k==='claim'?'신청을 불러왔어요.':'보냈어요. 처리 상태는 이 화면에서 볼 수 있어요.')
  }catch(e){if(f.isConnected){stop(e.message);b.disabled=false;b.textContent=word}else this.say(e.message)}
 }
}
customElements.define('gp-my',My)
})()
