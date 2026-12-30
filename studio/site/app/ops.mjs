// 운영 메뉴: 휴무·이벤트 알림창, 자동 상담, 새 문의 알림, 방문과 전화 횟수, QR코드.
import {$,$$,h,addPhoto,url} from './kit.mjs'
import {POPS,popState,popRun,today,HITS} from '../extra.mjs'
import {QAS,botFacts,botKnows,botRun,botBrain} from '../bot.mjs'
import {STAFF,PRICES,plainName,lookPics} from '../../talk-facts.mjs'
import {lookEditor} from '../../talk-look.mjs'
const KIND={off:['임시 휴무 안내','오늘은 쉽니다. 전화나 문의로 남겨 주시면 영업일에 연락드리겠습니다.'],trip:['연휴 휴무 안내','연휴 동안 쉽니다. 문의를 남겨 주시면 영업을 시작하는 날 차례대로 연락드리겠습니다.'],event:['이벤트 안내','이벤트 내용을 적어 주세요.']}
const CHIP={on:['보이는 중','on'],wait:['예정',''],past:['지난 알림','past'],off:['꺼 둠','past']}
const ios=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,home=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
// 앱 안에서 연 화면(카카오톡, 네이버 앱 등)은 알림을 켤 수 없다. 안내를 따로 보여 준다.
export const inApp=ua=>/KAKAOTALK/i.test(ua)?'카카오톡':/NAVER\(inapp|NAVER\//i.test(ua)?'네이버 앱':/DaumApps/i.test(ua)?'다음 앱':/Instagram/i.test(ua)?'인스타그램':/FBAN|FBAV|FB_IAB/i.test(ua)?'페이스북':/\bLine\//i.test(ua)?'라인':/; wv\)/.test(ua)?'다른 앱':''
export const oldIos=ua=>{const m=/(?:iPhone )?OS (\d+)[._](\d+)/.exec(ua);return !!m&&(+m[1]<16||+m[1]===16&&+m[2]<4)}
const SW='/maker-sw.js',SCOPE={scope:'/maker.html'}
const bytes=v=>Uint8Array.from(atob(v.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
export function opsPanel(E,T){
 // T: edit.mjs 가 넘기는 도구 {api,id,commit,toast,show,trial,panel}
 let bell=null,stats=null,qr=null
 const later='<p class="hint">저장하고 게시하면 쓸 수 있습니다.</p>'
 // ---- 알림창
 const pops=()=>E.doc.pop||[]
 const popHtml=()=>`<h3>휴무·이벤트 알림창</h3><p class="hint">정한 날짜에만 손님 화면에 뜨고, 날짜가 지나면 저절로 사라집니다.</p>${pops().map((x,i)=>{const [l,c]=CHIP[popState(x)];return `<details class="item pops" data-popi="${i}"><summary><span>${h(x.t||'제목 없는 알림')}</span><small class="chip ${c}">${l}</small></summary><div class="in"><label>제목<input data-pop="t" maxlength="40" value="${h(x.t)}"></label><label>내용<textarea data-pop="b" maxlength="300" rows="4">${h(x.b)}</textarea></label><div class="two"><label>시작하는 날<input type="date" data-pop="f" value="${h(x.f)}"></label><label>마지막 날<input type="date" data-pop="u" value="${h(x.u)}"></label></div><label class="tog"><input type="checkbox" data-pop="on" ${x.off?'':'checked'}> 이 알림 쓰기</label><div class="acts"><button type="button" data-popsee="${i}">화면에서 보기</button><button type="button" class="bad" data-popdel="${i}">삭제</button></div></div></details>`}).join('')}${pops().length<POPS?`<div class="opt popadd"><button type="button" data-popadd="off">임시 휴무</button><button type="button" data-popadd="trip">연휴 휴무</button><button type="button" data-popadd="event">이벤트</button></div>`:''}${pops().length?'<p class="hint">게시를 눌러야 손님에게 보입니다.</p>':''}`
 const list=(fn,o)=>T.commit(d=>{const L=structuredClone(d.pop||[]);fn(L);if(L.length)d.pop=L;else delete d.pop},{drawn:true,...o})
 // ---- 자동 상담
 const HINTS=['주차할 수 있나요?','예약을 바꿀 수 있나요?','카드로 결제할 수 있나요?','환불은 어떻게 되나요?','아이와 함께 가도 되나요?','얼마나 걸리나요?']
 const bot=()=>E.doc.bot||{},facts=()=>botFacts(E.tpl||null,structuredClone(E.doc)) // 문서를 복사해 넘겨야 방금 고친 금액으로 다시 센다
 const botHtml=()=>{const b=bot(),L=b.qa||[],K=botKnows(facts()),miss=K.slice(0,5).filter(x=>!x[1]).map(x=>x[0]),spare=HINTS.filter(q=>!L.some(x=>x.q===q)).slice(0,4)
  return `<h3>상담 채팅</h3><p class="hint">홈페이지 오른쪽 아래에 상담 버튼이 생겨요. 홈페이지에 적힌 내용과 아래에 적은 답으로 바로 답하고, 모르는 건 전화나 문의로 넘겨요. 추가 비용은 없어요.</p><label class="tog"><input type="checkbox" data-bot="on" ${b.on?'checked':''}> 상담 채팅 쓰기</label>${b.on?`${liveHtml(b)}<p class="hint">${miss.length?'아직 답하지 못하는 것: '+miss.join(', ')+'. 업체 정보에 적으면 바로 답해요.':'영업시간, 주소, 전화, 가격을 물으면 바로 답해요.'}</p><div class="acts" style="margin-bottom:16px"><button type="button" class="go" data-botlook>상담창 꾸미기</button></div>${priceHtml(b)}<h4>질문과 답</h4>${L.map((x,i)=>`<details class="item bots" data-boti="${i}"><summary><span>${h(x.q||'질문을 적어주세요')}</span>${x.a?'':'<small class="chip past">답 없음</small>'}</summary><div class="in"><label>손님이 묻는 말<input data-bot="q" maxlength="80" value="${h(x.q)}"></label><label>답<textarea data-bot="a" maxlength="400" rows="4" placeholder="손님에게 그대로 보이는 답이에요.">${h(x.a)}</textarea></label><div class="acts"><button type="button" class="bad" data-botdel="${i}">삭제</button></div></div></details>`).join('')}${L.length<QAS?`<div class="opt popadd">${spare.map(q=>`<button type="button" data-botadd="${h(q)}">${h(q)}</button>`).join('')}<button type="button" data-botadd="">직접 적기</button></div>`:''}<div class="acts"><button type="button" class="go" data-botsee>상담창 열어 보기</button></div>`:''}`}
 // 꾸미기: 실제 상담창을 보면서 고치고, 적용을 눌러야 홈페이지에 들어간다
 function botLook(){
  const c=structuredClone(bot());c.qa||=[];const was=JSON.stringify(c),d=document.createElement('dialog');d.className='botlook';d.innerHTML='<div class="bl"><header><button type="button" data-x>닫기</button><b>상담창 꾸미기</b><button type="button" class="go" data-ok disabled>적용</button></header><div class="blr"></div></div>';document.body.append(d);d.showModal()
  const a=E.doc.theme?.accent,live=c.live===true,ed=lookEditor($('.blr',d),{get:()=>c,changed:()=>{$('[data-ok]',d).disabled=JSON.stringify(c)===was},live,color:'',skin:E.tpl||!a?null:{c:a,...(E.doc.theme.bg?{pa:E.doc.theme.bg}:{})},face:null,say:T.toast,pic:v=>url(v.src),upload:async f=>(await addPhoto(f,{})).value,
   facts:()=>{const f=botFacts(E.tpl||null,{...structuredClone(E.doc),bot:{...structuredClone(c),qa:[]}});delete f.look;return f}},{botRun,botBrain})
  d.addEventListener('close',()=>{ed.stop();d.remove()});d.addEventListener('cancel',e=>{if(JSON.stringify(c)!==was&&!confirm('바꾼 내용을 적용하지 않고 닫을까요?'))e.preventDefault()})
  $('[data-x]',d).onclick=()=>{if(JSON.stringify(c)===was||confirm('바꾼 내용을 적용하지 않고 닫을까요?'))d.close()};$('[data-ok]',d).onclick=()=>{bots(b=>{for(const k of ['look','hi','staff'])if(c[k])b[k]=c[k];else delete b[k];b.qa=c.qa.filter(x=>x.q||x.a)});d.close();T.toast('적용했어요. 게시하면 손님에게 보여요.')}
 }
 // 가격 안내: 홈페이지에 적힌 가격으로 답하고, 채팅에서만 다르게 말할 가격을 옆에 적는다
 const priceHtml=b=>{const L=botFacts(E.tpl||null,structuredClone(E.doc),true).items,I=b.items||[],at=new Map(I.map((x,i)=>[plainName(x.n),i])),seen=new Set(L.map(x=>plainName(x.n)))
  return `<h4>가격 안내</h4><p class="hint">홈페이지에 적힌 가격으로 답해요. 채팅에서만 다르게 말하고 싶으면 옆에 적어주세요.</p>${L.length||I.length?'':'<p class="hint">홈페이지에서 읽을 수 있는 가격이 아직 없어요. 아래에서 직접 추가해 주세요.</p>'}<div class="prices">${L.map(x=>{const i=at.get(plainName(x.n));return `<label><span>${h(x.n)}<small>${x.p?h(x.p):'홈페이지에 가격이 없어요'}</small></span><input data-botp="${h(x.n)}" maxlength="40" value="${h(i===undefined?'':I[i].p)}" placeholder="${b.only?'안내 안 함':x.p?'그대로':'가격 적기'}" aria-label="${h(x.n)} 채팅 가격"></label>`}).join('')}${I.map((x,i)=>x.n&&seen.has(plainName(x.n))?'':`<div class="p1"><input data-botpn="${i}" maxlength="40" value="${h(x.n)}" placeholder="이름" aria-label="이름"><input data-botpp="${i}" maxlength="40" value="${h(x.p)}" placeholder="가격" aria-label="가격"><button type="button" class="bad" data-botpdel="${i}">삭제</button></div>`).join('')}</div>${I.length<PRICES?'<div class="opt popadd"><button type="button" data-botpadd>채팅에만 가격 추가</button></div>':''}<label class="tog"><input type="checkbox" data-bot="only" ${b.only?'checked':''}> 여기 적은 가격만 안내하기</label>`}
 // 실시간 상담: 정해 둔 답으로 안내하다가 사장님이 상담함에서 이어받는다. 상담이 들어 있는 플랜에서만 손님에게 열린다
 const liveHtml=b=>{const R=T.room?.();if(!R||R.talk===undefined)return ''
  if(!R.talk&&!b.live)return `<p class="hint">손님과 바로 얘기하는 실시간 상담은 월 15,000원 플랜부터 쓸 수 있어요. <button type="button" class="link" data-room>플랜 보기</button></p>`
  const t=b.time||{};return `<label class="tog"><input type="checkbox" data-bot="live" ${b.live?'checked':''}> 실시간 상담도 받기</label><p class="hint">${R.talk?'손님이 부르면 휴대폰으로 알림이 오고, 상담함에서 바로 답할 수 있어요. 손님이 보낸 사진도 볼 수 있어요.':'지금 플랜에서는 손님에게 자동 안내만 보여요. 월 15,000원 플랜부터 실시간 상담이 열려요.'}</p>${b.live?`<div class="two"><label>답하는 시간 (시작)<input type="time" data-bot="from" value="${h(t.from||'')}"></label><label>답하는 시간 (끝)<input type="time" data-bot="to" value="${h(t.to||'')}"></label></div><label>답하는 사람 이름<input data-bot="staff" maxlength="10" list="staffs" value="${h(b.staff||'')}" placeholder="${STAFF[0]}"><datalist id="staffs">${STAFF.map(n=>`<option>${n}</option>`).join('')}</datalist></label><a class="btnlike sm sub" href="/talk.html" target="_blank" rel="noopener">상담함 열기</a>`:''}`}
 const bots=(fn,o)=>T.commit(d=>{const b=structuredClone(d.bot||{qa:[]});b.qa||=[];fn(b);if(b.on||b.qa.length||b.hi||b.items?.length||b.look)d.bot=b;else delete d.bot},{drawn:true,...o})
 // ---- 새 문의 알림
 const can=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window
 const sub=async()=>{const r=await navigator.serviceWorker.getRegistration('/maker.html');return r?.active?.scriptURL.endsWith(SW)?r.pushManager.getSubscription():null}
 const bellHtml=()=>`<h3>새 문의 알림</h3>${T.trial?later:`<div data-bell>${bellBox()}</div>`}`
 function bellBox(){
  if(T.view)return `<p class="hint">${T.view.bells?'이 고객이 알림을 받는 기기는 '+T.view.bells+'대입니다.':'이 고객은 아직 알림을 켜지 않았습니다.'}</p>`
  const ua=navigator.userAgent,app=inApp(ua),copy='<button type="button" data-bellcopy>주소 복사</button>'
  if(app)return `<p class="hint">${app==='다른 앱'?'앱 안에서 연 화면에서는':app+' 안에서 연 화면에서는'} 알림을 켤 수 없습니다. 주소를 복사해 ${ios()?'사파리':'크롬이나 삼성 인터넷'}에 붙여 넣고 로그인한 뒤 켜 주세요.</p>${copy}`
  if(ios()&&oldIos(ua))return '<p class="hint">아이폰 알림은 iOS 16.4부터 됩니다. 설정의 일반, 소프트웨어 업데이트에서 올린 뒤 다시 열어 주세요.</p>'
  if(ios()&&!home())return '<p class="hint">아이폰은 홈 화면에 추가한 뒤에 알림을 받을 수 있습니다. 사파리와 크롬 모두 같은 방법입니다.</p><ol class="how"><li>공유 단추를 누르고 <b>홈 화면에 추가</b>를 고릅니다. 공유가 안 보이면 점 세 개 단추 안에 있습니다.</li><li><b>웹 앱으로 열기</b>가 보이면 켜 둡니다.</li><li>홈 화면에 생긴 구조픽을 열고 로그인한 뒤, 운영 메뉴에서 알림을 켭니다.</li></ol>'
  if(!can())return `<p class="hint">이 브라우저는 알림을 지원하지 않습니다. 크롬, 엣지, 삼성 인터넷, 웨일에서 열어 주세요. 시크릿 창에서는 켤 수 없습니다.</p>${copy}`
  if(Notification.permission==='denied')return '<p class="hint">이 브라우저에서 알림이 막혀 있습니다. 주소창 왼쪽 단추를 눌러 알림을 허용으로 바꾼 뒤 새로고침해 주세요.</p>'
  if(!bell)return '<p class="hint">확인하는 중입니다.</p>'
  return bell.on?`<p class="hint">이 기기로 새 문의를 알려 드립니다.${bell.count>1?` 알림을 받는 기기는 모두 ${bell.count}대입니다.`:''}${/Android|iPhone|iPad|Mobi/i.test(ua)||ios()?'':' PC에서는 브라우저가 켜져 있을 때 옵니다.'}</p><div class="acts"><button type="button" data-bellt>시험 알림 보내기</button><button type="button" data-bell0>알림 끄기</button></div>`:'<p class="hint">홈페이지로 문의가 오면 이 휴대폰이나 PC에 바로 알려 드립니다. 따로 드는 비용은 없습니다.</p><button type="button" class="go" data-bell1>알림 켜기</button>'
 }
 const bellDraw=()=>$$('[data-bell]',T.panel).forEach(x=>x.innerHTML=bellBox())
 async function bellLoad(){if(T.trial||T.view||!can()||ios()&&!home())return;try{const s=await sub().catch(()=>null);bell=await T.api('site.alerts',{op:'state',address:s?.endpoint||''});bell.on=bell.on&&!!s&&Notification.permission==='granted'}catch(e){bell={on:false}}bellDraw()}
 async function bellOn(b){
  b.disabled=true;b.textContent='켜는 중입니다'
  try{
   if(await Notification.requestPermission()!=='granted')throw Error('알림을 허용해야 받을 수 있습니다.')
   const r=await navigator.serviceWorker.register(SW,SCOPE);await wake(r);const {key}=await T.api('site.alerts',{op:'state'});let s=await r.pushManager.getSubscription()
   const same=s&&s.options.applicationServerKey&&btoa(String.fromCharCode(...new Uint8Array(s.options.applicationServerKey))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')===key;if(s&&!same){await s.unsubscribe();s=null}
   s||=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(key)});await T.api('site.alerts',{op:'on',sub:s.toJSON()});T.toast('알림을 켰습니다. 시험 알림을 보내 보세요.')
  }catch(e){T.toast(e.name==='AbortError'||e.name==='NotAllowedError'?'이 브라우저에서 알림을 켜지 못했습니다. 다른 브라우저로 열어 주세요.':e.message)}
  await bellLoad()
 }
 const wake=r=>r.active?r:new Promise(ok=>{const w=r.installing||r.waiting,t=setTimeout(ok,5000);w?.addEventListener('statechange',()=>{if(w.state==='activated'){clearTimeout(t);ok()}})})
 // ---- 방문과 전화
 const num=n=>n.toLocaleString('ko-KR')
 function statsBox(){
  if(!stats)return '<p class="hint">불러오는 중입니다.</p>';const D=stats.days,sum=(n,k)=>D.slice(-n).reduce((a,x)=>a+(k==='v'?x.v+x.q:x[k]),0),top=Math.max(1,...D.map(x=>x.v+x.q)),rows=[['v','방문'],['c','전화 누름'],['l','문의'],['q','QR코드로 방문'],['k','카카오톡 누름'],['m','지도 누름'],['b','자동 상담 열기']].filter(([k],i)=>i<3||sum(30,k))
  return `<table class="cnt"><thead><tr><th></th><th>오늘</th><th>7일</th><th>30일</th></tr></thead><tbody>${rows.map(([k,l])=>`<tr><th>${l}</th><td>${num(sum(1,k))}</td><td>${num(sum(7,k))}</td><td>${num(sum(30,k))}</td></tr>`).join('')}</tbody></table><div class="bars" role="img" aria-label="최근 30일 방문 횟수">${D.map(x=>`<i style="height:${Math.max(3,Math.round((x.v+x.q)/top*100))}%" title="${+x.d.slice(5,7)}월 ${+x.d.slice(8)}일 ${num(x.v+x.q)}번"></i>`).join('')}</div><p class="barx"><span>${+D[0].d.slice(5,7)}월 ${+D[0].d.slice(8)}일</span><span>오늘</span></p><p class="hint">게시한 홈페이지를 연 횟수입니다. 새로고침과 검색 로봇은 빼고 셉니다. 손님을 알아볼 수 있는 정보는 저장하지 않습니다.</p>`
 }
 async function statsLoad(){if(T.trial)return;try{stats=await T.api('site.stats',{id:T.id})}catch(e){const b=$('[data-stats]',T.panel);if(b)b.innerHTML=`<p class="hint">${h(e.message)}</p>`;return}const b=$('[data-stats]',T.panel);if(b)b.innerHTML=statsBox()}
 // ---- QR코드
 const qrBox=()=>qr?`<div class="qr"><img src="${qr.src}" alt="홈페이지로 가는 QR코드"><p>${h(qr.url.replace(/^https?:\/\//,''))}</p></div>${qr.paid?'':'<p class="hint">무료 공개는 처음 공개한 때부터 하루 뒤 닫힙니다. 결제하면 같은 QR코드로 다시 열립니다.</p>'}<div class="acts"><button type="button" data-qrd="code">QR코드 내려받기</button><button type="button" class="go" data-qrd="card">매장 안내물 내려받기</button></div>`:'<p class="hint">휴대폰 카메라로 찍으면 홈페이지가 열립니다. 매장 문, 계산대, 명함에 붙여 보세요.</p><button type="button" data-qrmake>QR코드 만들기</button>'
 const save=(src,name)=>{const a=document.createElement('a');a.href=src;a.download=name;document.body.append(a);a.click();a.remove()}
 async function poster(){
  const W=1748,H=2480,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),F='"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif',shop=E.doc.info.shop||'홈페이지'
  try{await Promise.all(['800 150px','700 76px','600 58px'].map(f=>document.fonts.load(f+' "Pretendard Variable"',shop+'카메라로 찍으면 홈페이지가 열려요0123456789')))}catch{}
  const img=new Image();img.src=qr.src;await img.decode();x.fillStyle='#fff';x.fillRect(0,0,W,H);x.textAlign='center';x.textBaseline='alphabetic'
  const fitText=(t,w,s,max,y,color)=>{do{x.font=`${w} ${s}px ${F}`;s-=4}while(x.measureText(t).width>max&&s>40);x.fillStyle=color;x.fillText(t,W/2,y)}
  fitText(shop,800,170,W-280,420,'#191f28');fitText('휴대폰 카메라로 찍으면 홈페이지가 열려요',600,66,W-280,560,'#4e5968')
  x.strokeStyle='#191f28';x.lineWidth=14;x.beginPath();x.roundRect(W/2-590,720,1180,1180,56);x.stroke();x.drawImage(img,W/2-520,790,1040,1040)
  const L=[E.doc.info.phone,E.doc.info.hours].filter(Boolean);L.slice(0,2).forEach((t,i)=>fitText(t,i?500:800,i?56:104,W-280,2090+i*110,i?'#4e5968':'#191f28'));return c.toDataURL('image/png')
 }
 return {
  html:()=>`<h2>운영</h2><p>게시한 뒤에 쓰는 기능입니다.</p>${popHtml()}<hr class="sep">${botHtml()}<hr class="sep">${bellHtml()}<hr class="sep"><h3>방문과 전화 횟수</h3>${T.trial?later:`<div data-stats>${statsBox()}</div>`}<hr class="sep"><h3>QR코드</h3>${T.trial?later:`<div data-qr>${qrBox()}</div>`}`,
  bell:()=>T.trial?'':`<div class="bellbox" data-bell>${bellBox()}</div>`,
  open(tab){if(tab==='ops'){bellLoad();statsLoad()}if(tab==='leads')bellLoad()},
  async click(t){
   const D=t.dataset
   if(D.popadd){const [a,b]=KIND[D.popadd],d=today();list(L=>L.push({t:a,b,f:d,u:d}));const x=$$('.pops',T.panel).at(-1);if(x){x.open=true;x.scrollIntoView({block:'nearest'});$('[data-pop=t]',x)?.focus()}return true}
   if(D.popdel){list(L=>L.splice(+D.popdel,1));return true}
   if(D.popsee){popRun(document,[pops()[+D.popsee]],{all:1});return true}
   if('botadd' in D){bots(b=>b.qa.push({q:D.botadd||'새 질문',a:''}));const x=$$('.bots',T.panel).at(-1);if(x){x.open=true;x.scrollIntoView({block:'nearest'});const y=$(D.botadd?'[data-bot=a]':'[data-bot=q]',x);y?.focus();if(!D.botadd)y?.select()}return true}
   if('botpadd' in D){bots(b=>(b.items||=[]).push({n:'새 항목',p:''}));const x=$$('[data-botpn]',T.panel).at(-1);x?.focus();x?.select();return true}
   if(D.botpdel){bots(b=>{b.items.splice(+D.botpdel,1);if(!b.items.length)delete b.items});return true}
   if(D.botdel){bots(b=>b.qa.splice(+D.botdel,1));return true}
   if('botlook' in D){botLook();return true}
   if('botsee' in D){const f=facts();if(f.look)f.look=lookPics(f.look,v=>url(v.src));botRun(window,f,botBrain,{lead:'',open:true});return true}
   if('bellcopy' in D){const u=location.href;try{await navigator.clipboard.writeText(u);T.toast('주소를 복사했습니다. 다른 브라우저에 붙여 넣어 주세요.')}catch{prompt('아래 주소를 복사해 주세요.',u)}return true}
   if('bell1' in D){await bellOn(t);return true}
   if('bell0' in D){t.disabled=true;try{const s=await sub();if(s){await T.api('site.alerts',{op:'off',address:s.endpoint});await s.unsubscribe()}T.toast('알림을 껐습니다.')}catch(e){T.toast(e.message)}await bellLoad();return true}
   if('bellt' in D){t.disabled=true;try{const r=await T.api('site.alerts',{op:'test'});T.toast(r.sent?'시험 알림을 보냈습니다. 몇 초 안에 도착합니다.':'보내지 못했습니다. 알림을 껐다가 다시 켜 주세요.')}catch(e){T.toast(e.message)}t.disabled=false;return true}
   if('qrmake' in D){t.disabled=true;try{qr=await T.api('site.qr',{id:T.id});$('[data-qr]',T.panel).innerHTML=qrBox()}catch(e){T.toast(e.message);t.disabled=false}return true}
   if(D.qrd){t.disabled=true;try{const n=(E.doc.info.shop||'홈페이지').replace(/[^\w가-힣 -]/g,'').trim()||'홈페이지';if(D.qrd==='code')save(qr.src,n+' QR코드.png');else save(await poster(),n+' QR 안내물.png')}catch(e){T.toast('그림을 만들지 못했습니다. 다시 눌러 주세요.')}t.disabled=false;return true}
   return false
  },
  // 알림창 입력. 제목과 내용이 모두 비면 문서에서 빠지므로 둘 다 비우지는 못하게 한다.
  input(t){
   const pd=t.dataset||{};if(pd.botp!==undefined){const k=plainName(pd.botp),p=t.value.trim();bots(b=>{const L=b.items||=[],i=L.findIndex(x=>plainName(x.n)===k);if(i<0){if(p&&L.length<PRICES)L.push({n:pd.botp,p})}else L[i].p=p;if(!L.length)delete b.items},{key:'botp'+k,quiet:true});return true}
   if(pd.botpn!==undefined||pd.botpp!==undefined){const i=+(pd.botpn??pd.botpp),f=pd.botpn!==undefined?'n':'p';bots(b=>{if(b.items?.[i])b.items[i][f]=t.value},{key:'botp'+i+f,quiet:true});return true}
   const m=pd.bot;if(m){const box=t.closest('[data-boti]'),i=box?+box.dataset.boti:-1,y=bot().qa?.[i];if(box&&!t.value.trim()&&!(m==='q'?y?.a:y?.q)?.trim())return true;bots(b=>{if(m==='on'||m==='live'||m==='only'){if(t.checked)b[m]=true;else delete b[m]}else if(m==='from'||m==='to'){const x={...(b.time||{})};if(t.value){x[m]=t.value;x.from||='10:00';x.to||='19:00'}else{delete x.from;delete x.to}if(Object.keys(x).length)b.time=x;else delete b.time}else if(m==='staff'){if(!t.value.trim()||t.value.trim()===STAFF[0])delete b.staff;else b.staff=t.value}else if(m==='hi')b.hi=t.value;else if(b.qa[i]){if(m==='q'){const x=b.look?.btn?.find(v=>v.k==='q'&&v.q===b.qa[i].q);if(x&&t.value.trim())x.q=t.value}b.qa[i][m]=t.value}},m==='on'||m==='live'||m==='only'?{}:{key:'bot'+i+m,quiet:true});if(m==='from'||m==='to')for(const k of ['from','to']){const e=$(`[data-bot=${k}]`,T.panel),v=bot().time?.[k]||'';if(e&&e!==t&&e.value!==v)e.value=v};if(box&&m==='q')$('summary span',box).textContent=t.value||'질문을 적어주세요';if(box&&m==='a')$('.chip',box)?.toggleAttribute('hidden',!!t.value.trim());return true}
   const k=t.dataset?.pop;if(!k)return false;const box=t.closest('[data-popi]'),i=+box.dataset.popi,x=pops()[i];if(!x)return true
   if((k==='t'||k==='b')&&!t.value.trim()&&!(k==='t'?x.b:x.t).trim())return true
   list(L=>{if(k==='on'){if(t.checked)delete L[i].off;else L[i].off=true}else L[i][k]=t.value},{key:'pop'+i+k,quiet:true})
   const y=pops()[i];if(y){const [l,c]=CHIP[popState(y)],b=$('.chip',box);b.textContent=l;b.className='chip '+c;$('summary span',box).textContent=y.t||'제목 없는 알림';for(const n of ['f','u']){const e=$(`[data-pop=${n}]`,box);if(e!==t&&e.value!==y[n])e.value=y[n]}}
   return true
  }
 }
}
