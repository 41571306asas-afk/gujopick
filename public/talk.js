// 구조픽 상담함. 구조픽 ME 페이지와 홈페이지로 들어온 상담을 한곳에서 보고 답한다.
import {STAFF,DAYS,PRICES,timeText,plainName,mergeItems} from '/talk-facts.mjs'
import {lookEditor} from '/talk-look.mjs'
import {nice} from '/talk-nice.mjs'
const app=document.getElementById('app'),$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)]
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),pic=n=>'<img src="/assets/ic1/'+n+'.webp" width="144" height="144" alt="">'
const QUICK=['안녕하세요! 문의 주셔서 감사해요.','잠시만요! 확인하고 바로 말씀드릴게요.','원하는 날짜랑 시간 알려주시겠어요?','잘 보이게 사진 한 장 보내주시면 보고 알려드릴게요.','더 궁금한 거 있으면 편하게 말씀해 주세요!']
// 업종에서 자주 받는 물음. 답은 가게마다 다르므로 물음만 넣어 주고, 답을 적은 것만 손님에게 보인다
const PACKS={'음식점, 카페':['주차할 수 있나요?','포장이나 배달이 되나요?','단체 예약이 되나요?','아이와 함께 가도 되나요?','반려동물과 함께 가도 되나요?'],'미용, 네일':['당일 예약이 되나요?','얼마나 걸리나요?','예약을 바꿀 수 있나요?','원하는 사진을 보여 드려도 되나요?','주차할 수 있나요?'],'학원, 레슨':['체험 수업이 있나요?','처음 배워도 되나요?','수업료는 얼마인가요?','수업 시간을 고를 수 있나요?','환불은 어떻게 되나요?'],'쇼핑몰, 판매':['배송은 얼마나 걸리나요?','배송비는 얼마인가요?','교환이나 환불이 되나요?','직접 보고 살 수 있나요?','선물 포장이 되나요?'],'수리, 출장':['출장비가 있나요?','견적은 무료인가요?','오늘 와 주실 수 있나요?','얼마나 걸리나요?','수리한 뒤 보증이 되나요?'],'중고 매입, 판매':['매입 가격은 어떻게 정하나요?','고장 난 것도 되나요?','택배로 보내도 되나요?','입금은 언제 되나요?','팔기 전에 무엇을 준비하나요?'],'숙박, 공간 대여':['입실과 퇴실 시간은 언제인가요?','인원을 추가할 수 있나요?','예약을 바꿀 수 있나요?','주차할 수 있나요?','바비큐를 할 수 있나요?'],'상담, 전문직':['첫 상담은 무료인가요?','비용은 어떻게 정해지나요?','온라인으로 상담할 수 있나요?','얼마나 걸리나요?','무엇을 준비하면 되나요?']}
const I={rooms:[],talks:[],conf:{},id:'',talk:null,msgs:[],after:0,f:'all',room:'',v:'list',tab:'chat',photo:false,off:0,top:null,edit:false,draft:{},open:''}
let bell=null,timer=0,fast=0,sending=false
const call=async(op,d={})=>{
 let r;try{r=await fetch('/api/talk',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...d})})}catch{throw Error('인터넷 연결을 확인해 주세요.')}
 const j=await r.json().catch(()=>({error:'응답을 못 읽었어요. 잠시 뒤 다시 해주세요.'}));if(j.login){gate();throw Object.assign(Error('다시 로그인해 주세요.'),{login:true})}if(j.error)throw Error(j.error);return j
}
const toast=t=>{$('.toast')?.remove();const e=document.createElement('div');e.className='toast';e.setAttribute('role','status');e.textContent=t;document.body.append(e);setTimeout(()=>e.remove(),3600)}
const now=()=>Date.now()+I.off,kst=v=>new Date(new Date(v).getTime()+32400000),hm=v=>{const d=kst(v),H=d.getUTCHours();return (H<12?'오전 ':'오후 ')+(H%12||12)+':'+String(d.getUTCMinutes()).padStart(2,'0')}
const same=(a,b)=>kst(a).toISOString().slice(0,10)===kst(b).toISOString().slice(0,10),when=v=>same(v,now())?hm(v):(kst(v).getUTCMonth()+1)+'월 '+kst(v).getUTCDate()+'일',span=v=>{const n=Math.max(0,Math.floor((now()-new Date(v))/1000));return n<3600?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):Math.floor(n/3600)+'시간'}
const name=t=>t.who||'손님 '+t.id.slice(0,4).toUpperCase(),roomOf=t=>I.rooms.find(r=>r.id===t.room),MODE={auto:'자동 안내',wait:'기다리는 중',staff:'상담 중',end:'끝남'}
const FLT=[['all','전체'],['wait','기다림'],['staff','상담 중'],['auto','자동 안내'],['want','연락처'],['end','끝남']],inF=(t,f)=>f==='all'||(f==='want'?t.want&&!t.want.done:t.mode===f)
const HOSTS=[[/(^|\.)naver\.(com|me)$/,'네이버'],[/(^|\.)instagram\.com$/,'인스타그램'],[/(^|\.)google\./,'구글'],[/(^|\.)(youtube\.com|youtu\.be)$/,'유튜브'],[/(^|\.)daum\.net$/,'다음'],[/(^|\.)kakao\.com$/,'카카오톡'],[/(^|\.)facebook\.com$/,'페이스북'],[/(^|\.)(daangn|karrotmarket)\.com$/,'당근'],[/(^|\.)threads\.(net|com)$/,'스레드'],[/(^|\.)tiktok\.com$/,'틱톡']],APPS={'카카오톡 앱':'카카오톡','네이버 앱':'네이버','인스타그램 앱':'인스타그램','페이스북 앱':'페이스북','다음 앱':'다음'}
const cameFrom=s=>s.utm?s.utm:s.from?(/(^|\.)(blog|cafe|kin|place|map)\.naver\.com$/.exec(s.from)?{blog:'네이버 블로그',cafe:'네이버 카페',kin:'네이버 지식iN',place:'네이버 플레이스',map:'네이버 지도'}[/(blog|cafe|kin|place|map)\.naver/.exec(s.from)[1]]:HOSTS.find(([r])=>r.test(s.from))?.[1]||s.from):APPS[s.br]||'주소로 바로 들어왔어요'

// ── 로그인
function gate(){clearTimeout(timer);I.gate=true
 app.innerHTML=`<div class="top"><h1><img src="/icon-192.png" alt="">상담함</h1></div><form class="gate"><h2>로그인하면 상담함이 열려요</h2><p>구조픽 계정으로 들어온 상담을 보고 바로 답할 수 있어요.</p><label>아이디 또는 이메일<input type="text" name="email" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label>비밀번호<input type="password" name="pw" autocomplete="current-password" required></label><p class="no" role="alert"></p><button class="btn pri">로그인</button><a class="btn" href="/#/login" target="_blank" rel="noopener">카카오로 로그인하거나 가입하기</a></form>`
 const f=$('.gate');f.onsubmit=async e=>{e.preventDefault();const b=$('.pri',f);b.disabled=true;try{const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'login',p:{email:f.email.value,password:f.pw.value}})}),j=await r.json();if(!r.ok||j.error)throw Error(j.error||'아이디와 비밀번호를 확인해 주세요.');I.gate=false;boot()}catch(x){$('.no',f).textContent=x.message;b.disabled=false}}
}
// 새 탭에서 로그인하고 돌아오면 이어서 연다
addEventListener('focus',()=>{if(I.gate&&!document.hidden)call('inbox').then(r=>{I.gate=false;boot(r)},()=>{})})

// ── 틀
function shell(){
 app.innerHTML=`<header class="top"><h1><img src="/icon-192.png" alt=""><span>상담함</span></h1><nav aria-label="메뉴"><button type="button" data-tab="chat">상담<b hidden></b></button><button type="button" data-tab="look">꾸미기</button><button type="button" data-tab="set">설정</button></nav><span class="sp"></span><button type="button" class="btn sm" data-bell hidden>알림 켜기</button></header><div class="body"></div>`
 page()
}
function page(){
 for(const b of $$('.top nav button'))b.setAttribute('aria-current',b.dataset.tab===I.tab?'page':'false')
 const B=$('.body');ED?.stop();ED=null;if(I.tab==='look')return lookPage(B);if(I.tab==='set'){B.innerHTML='<div class="set"><div></div></div>';return settings()}
 B.innerHTML='<div class="desk"><section class="col" aria-label="상담 목록"><div class="flt" role="group" aria-label="상태로 보기"></div><div class="where"></div><ul class="rows"></ul></section><section class="talk" aria-label="대화"></section><aside class="info" aria-label="손님 정보"></aside></div>'
 list();talk(true)
}
const view=v=>{I.v=v;const d=$('.desk');if(d)d.dataset.v=v;history.replaceState(null,'',v==='list'||!I.id?location.pathname:'#'+I.id)}
function badge(){const n=I.talks.filter(t=>t.mode==='wait'||t.unread&&t.mode!=='end'||t.want&&!t.want.done).length,b=$('.top nav b');if(b){b.hidden=!n;b.textContent=n}document.title=(n?'('+n+') ':'')+'상담함 | 구조픽'}
function list(){
 const F=$('.flt');if(!F)return;const L=I.talks.filter(t=>!I.room||t.room===I.room).sort((a,b)=>(b.mode==='wait')-(a.mode==='wait')||(a.updated<b.updated?1:-1)),V=L.filter(t=>inF(t,I.f))
 const sig=JSON.stringify([I.f,I.room,FLT.map(([k])=>L.filter(t=>inF(t,k)).length)]);if(F.dataset.s!==sig){F.dataset.s=sig;F.innerHTML=FLT.map(([k,l])=>{const n=L.filter(t=>inF(t,k)).length;return `<button type="button" data-f="${k}" aria-pressed="${I.f===k}">${l}${n?'<b>'+n+'</b>':''}</button>`}).join('')}
 const W=$('.where'),rooms=I.rooms.filter(r=>r.id);if(rooms.length>1){if(W.dataset.n!=rooms.length){W.dataset.n=rooms.length;W.innerHTML='<select aria-label="페이지로 보기"><option value="">모든 페이지</option>'+rooms.map(r=>`<option value="${r.id}" ${r.id===I.room?'selected':''}>${h(r.name||r.handle||'홈페이지')}</option>`).join('')+'</select>'}}else W.hidden=true
 const many=rooms.length>1,html=V.map(t=>`<li><button type="button" class="row ${t.unread?'new':''}" data-id="${t.id}" aria-current="${t.id===I.id}"><b>${h(name(t))}</b><time>${when(t.updated)}</time><p>${t.r==='s'?'나: ':t.r==='a'?'자동 안내: ':''}${h(t.last||'아직 남긴 말이 없어요')}</p>${t.unread?`<u>${Math.min(99,t.unread)}</u>`:'<span></span>'}<div><span class="tag ${t.mode}">${t.mode==='wait'?`<span data-w="${t.wait}">${span(t.wait)}</span> 기다리는 중`:MODE[t.mode]}</span>${t.want&&!t.want.done?'<span class="tag want">연락 요청</span>':''}${many?`<span class="tag">${h(roomOf(t)?.name||'')}</span>`:''}</div></button></li>`).join('')
 const U=$('.rows'),on=I.rooms.some(r=>r.kind==='site'||r.conf?.on)
 if(U.dataset.h!==html){U.dataset.h=html;U.innerHTML=html||`<li class="none">${pic('chat')}<b>${L.length?'여기에는 상담이 없어요':'아직 들어온 상담이 없어요'}</b>${L.length?'':on?'손님이 말을 걸면 여기에 바로 떠요.':'설정에서 상담창을 켜면 내 페이지에 상담 버튼이 생겨요.<br><button type="button" class="btn pri" data-tab="set" style="margin-top:16px">상담창 켜기</button>'}</li>`}
 badge()
}
const shotUrl=id=>'/api/talk?photo='+id+'&talk='+I.id
function line(m){
 if(m.r==='n')return `<p class="nt">${h(m.t)}</p>`
 const ph=m.x?.ph||[],k=m.r==='u'?'':m.r
 return (m.r==='a'?'<span class="lab">자동 안내</span>':'')+(ph.length?`<div class="m pic">${ph.map(p=>`<a href="${shotUrl(p)}" target="_blank" rel="noopener"><img src="${shotUrl(p)}" alt="손님이 보낸 사진" loading="lazy"></a>`).join('')}</div>`:'')+(m.t?`<div class="m ${k}">${h(m.t)}<small>${hm(m.at)}${m.r==='s'&&I.talk?.seen&&new Date(I.talk.seen)>=new Date(m.at)?' 읽음':''}</small></div>`:'')
}
function talk(fresh){
 const S=$('.talk');if(!S)return;const t=I.talk
 if(!t||t.id!==I.id){S.innerHTML=`<div class="none" style="grid-row:1/-1;align-self:center">${pic('chat')}<b>상담을 골라주세요</b>왼쪽 목록에서 고르면 대화가 여기에 보여요.</div>`;$('.info').innerHTML='';return}
 if(fresh||S.dataset.id!==t.id){S.dataset.id=t.id
  S.innerHTML=`<header class="th"><button type="button" class="back" data-back aria-label="목록으로"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><div><b></b><span></span></div><span class="ctl" style="flex:none;display:flex;gap:6px"></span><button type="button" class="btn sm inf" data-info>손님 정보</button></header><div class="log" role="log" aria-live="polite" tabindex="0" aria-label="대화 내용"></div><div class="foot"><p class="tip"></p><div class="qk"></div><div class="nicebox"></div><form class="say"><textarea rows="1" maxlength="1000" placeholder="답장을 적어주세요" aria-label="답장"></textarea><button class="btn pri">보내기</button></form><p class="no" role="alert"></p></div>`
  $('.say',S).onsubmit=e=>{e.preventDefault();send($('.say textarea').value)}
  const a=$('.say textarea',S);a.value=I.draft[t.id]||'';a.oninput=()=>{I.draft[t.id]=a.value;grow(a);hint()};a.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(hover:hover)').matches){e.preventDefault();send(a.value)}};grow(a);hint()
 }
 $('.th b',S).textContent=name(t);$('.th span',S).textContent=[MODE[t.mode]+(t.mode==='wait'?' '+span(t.wait):''),roomOf(t)?.name].filter(Boolean).join(', ')
 const c=t.mode==='staff'?'<button type="button" class="btn sm" data-do="end">상담 끝내기</button>':t.mode==='wait'?'<button type="button" class="btn sm pri" data-do="take">이어받기</button>':'';if($('.ctl',S).innerHTML!==c)$('.ctl',S).innerHTML=c
 const T=$('.tip',S);T.className='tip'+(t.mode==='wait'?' hot':'');T.textContent=t.blocked?'막아 둔 손님이에요. 30일 동안 말을 걸 수 없어요.':t.mode==='wait'?'손님이 기다리고 있어요. 답장을 보내면 바로 연결돼요.':t.mode==='auto'?'지금은 자동으로 답하고 있어요. 답장을 보내면 직접 상담으로 바뀌어요.':t.mode==='end'?'끝난 상담이에요. 답장을 보내면 다시 열려요.':'';T.hidden=!T.textContent
 const q=(I.conf.quick?.length?I.conf.quick:QUICK).map((x,i)=>`<button type="button" data-q="${i}">${h(x)}</button>`).join('')+'<button type="button" data-ask>연락처 요청하기</button>'+(t.mode==='staff'?'<button type="button" data-do="auto_on">자동 안내로 바꾸기</button>':'');if($('.qk',S).dataset.h!==q){$('.qk',S).dataset.h=q;$('.qk',S).innerHTML=q}
 const G=$('.log',S),down=fresh||G.scrollHeight-G.scrollTop-G.clientHeight<140,html=I.msgs.map((m,i)=>(i&&same(m.at,I.msgs[i-1].at)?'':`<p class="nt">${kst(m.at).getUTCMonth()+1}월 ${kst(m.at).getUTCDate()}일</p>`)+line(m)).join('')
 if(G.dataset.h!==html){G.dataset.h=html;G.innerHTML=html;if(down){G.scrollTop=G.scrollHeight;for(const i of $$('img',G))i.onload=()=>{G.scrollTop=G.scrollHeight}}}
 if(!I.edit&&document.activeElement?.closest?.('.info')===null)info();else if(fresh)info()
}
const grow=a=>{a.style.height='auto';a.style.height=Math.min(150,a.scrollHeight+2)+'px'}
function hint(){const B=$('.nicebox'),a=$('.say textarea');if(!B||!a)return;const G=$('.log'),low=G&&G.scrollHeight-G.scrollTop-G.clientHeight<60,n=I.conf.plain?null:nice(a.value);B.innerHTML=n?`<button type="button" class="nice" data-nice><small>이렇게 보내면 어때요?</small><p>${h(n.t)}</p><b>이걸로 보내기</b></button>`:'';if(low)G.scrollTop=G.scrollHeight}
const row=(k,v,s)=>`<div><dt>${k}</dt><dd>${v}${s?'<small>'+s+'</small>':''}</dd></div>`,un=t=>`<span class="un">${t}</span>`
function info(){
 const N=$('.info'),t=I.talk;if(!N||!t)return;const s=t.src||{},w=t.want
 const html=`<div class="acts shut"><button type="button" class="btn sm" data-close>닫기</button></div><section><h3>연락처${I.edit?'':'<button type="button" data-edit>고치기</button>'}</h3>${I.edit?`<form data-who><label>이름<input name="who" maxlength="30" value="${h(t.who)}" autocomplete="off"></label><label>연락처<input name="tel" type="tel" maxlength="20" value="${h(t.tel)}" autocomplete="off"></label><div class="acts"><button class="btn sm pri">저장</button><button type="button" class="btn sm" data-noedit>취소</button></div></form>`:`<dl>${row('이름',t.who?h(t.who):un('아직 몰라요'))}${row('연락처',t.tel?`<a href="tel:${h(t.tel.replace(/[^0-9+]/g,''))}">${h(t.tel)}</a>`:un('아직 몰라요'))}</dl>`}${w?`${w.t?`<p class="said">${h(w.t)}</p>`:''}<div class="acts" style="margin-top:10px"><button type="button" class="btn sm" data-done="${w.done?'':1}">${w.done?'연락했어요. 되돌리기':'연락 완료로 표시'}</button></div>`:''}</section>
<section><h3>들어온 길</h3><dl>${row('들어온 곳',h(cameFrom(s)),s.utm&&s.from?h(s.from):'')}${row('검색어',s.word?h(s.word):un('알 수 없어요'),!s.word&&/^네이버|^구글|^다음/.test(cameFrom(s))?'일반 검색은 검색어를 알려주지 않아요':'')}${s.post?row('보고 온 글',h(s.post)):''}${s.page?row('보던 화면',h(s.page)):''}</dl></section>
<section><h3>접속 환경</h3><dl>${row('기기',s.dv?h(s.dv):un('알 수 없어요'))}${row('브라우저',s.br?h(s.br):un('알 수 없어요'))}${s.city?row('접속 지역',h(s.city),'짐작한 거라 틀릴 수 있어요'):''}${row('첫 상담',when(t.created)+(same(t.created,now())?'':' '+hm(t.created)))}</dl></section>
<section><h3>메모</h3><form data-memo><label>손님에게는 안 보여요<textarea rows="3" maxlength="600">${h(t.memo)}</textarea></label><button class="btn sm">메모 저장</button></form></section>
<section><h3>관리</h3><div class="acts">${t.blocked?'':'<button type="button" class="btn sm red" data-do="block">이 손님 막기</button>'}<button type="button" class="btn sm red" data-do="drop">상담 지우기</button></div></section>`
 if(N.dataset.h===html)return;N.dataset.h=html;N.innerHTML=html
 const f=$('[data-who]',N);if(f)f.onsubmit=async e=>{e.preventDefault();try{put(await call('who',{id:t.id,after:I.after,who:f.who.value,tel:f.tel.value}));I.edit=false;info();toast('저장했어요.')}catch(x){toast(x.message)}}
 const m=$('[data-memo]',N);m.onsubmit=async e=>{e.preventDefault();try{put(await call('memo',{id:t.id,after:I.after,t:$('textarea',m).value}));toast('메모를 저장했어요.')}catch(x){toast(x.message)}}
}

// ── 주고받기
function put(r){
 if(!r.talk||r.talk.id!==I.id)return;I.talk=r.talk;for(const m of r.msgs||[])if(m.id>I.after){I.msgs.push(m);I.after=m.id}
 const x=I.talks.find(t=>t.id===r.talk.id);if(x)Object.assign(x,{mode:r.talk.mode,who:r.talk.who,unread:r.talk.unread,wait:r.talk.wait,want:r.talk.want?{done:r.talk.want.done,at:r.talk.want.at}:null})
}
const looking=()=>!document.hidden&&I.tab==='chat'&&(I.v!=='list'||matchMedia('(min-width:761px)').matches)
async function pick(id,quiet){I.id=id;I.edit=false;if(!quiet)view('talk');if(I.talk?.id!==id){I.talk=null;I.msgs=[];I.after=0}
 list();if(!I.talk)$('.talk').innerHTML='<p class="load">대화 불러오는 중이에요</p>',delete $('.talk').dataset.id
 try{const r=await call('open',{id,after:I.after,look:looking()});if(I.id!==id)return;put(r);talk(true);list()}catch(x){if(!x.login){I.id='';I.talk=null;view('list');talk(true);toast(x.message)}}}
async function send(v,ask){v=v.trim();const no=$('.foot .no');if(!v||sending||!I.talk)return;const id=I.id;sending=true;no.textContent='';const b=$('.say .btn');b.disabled=true
 try{const r=await call('reply',{id,after:I.after,t:v,...(ask?{ask}:{})});I.draft[id]='';if(I.id===id){const a=$('.say textarea');a.value='';grow(a);hint();put(r);talk();const G=$('.log');G.scrollTop=G.scrollHeight;a.focus()}fast=Date.now();list();plan()}catch(x){no.textContent=x.message+' 적은 글은 그대로 있어요.'}finally{sending=false;b.disabled=false}}
async function act(op){const id=I.id
 if(op==='drop'&&!confirm('이 상담을 지울까요? 대화와 사진, 연락처가 모두 지워지고 되돌릴 수 없어요.'))return
 if(op==='block'&&!confirm('이 손님을 30일 동안 막을까요? 상담도 같이 끝나요.'))return
 try{const r=await call(op,{id,after:I.after});if(op==='drop'){I.talks=I.talks.filter(t=>t.id!==id);I.id='';I.talk=null;view('list');list();talk(true);return toast('상담을 지웠어요.')}put(r);talk();list();if(op==='take')$('.say textarea').focus()}catch(x){toast(x.message)}}
let ac=null;const beep=()=>{try{ac??=new AudioContext();[[880,0],[1174,.14]].forEach(([f,t])=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,ac.currentTime+t);g.gain.exponentialRampToValueAtTime(.15,ac.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+t+.26);o.connect(g).connect(ac.destination);o.start(ac.currentTime+t);o.stop(ac.currentTime+t+.3)})}catch{}}
function got(r){
 I.off=new Date(r.now)-Date.now();I.rooms=r.rooms;I.talks=r.talks;I.conf=r.conf||{};I.photo=r.photo
 // 새로 부른 손님이나 읽지 않은 말이 늘면 소리로 알린다
 const sum=r.talks.reduce((n,t)=>n+t.unread+(t.mode==='wait'?1000:0),0);if(I.top!==null&&sum>I.top)beep();I.top=sum
}
// 대화 중이면 3초, 아니면 8초마다 새 글을 확인한다. 화면이 가려지면 1분에 한 번만 묻는다
const plan=()=>{clearTimeout(timer);if(I.gate)return;const busy=I.talks.some(t=>t.mode==='wait')||I.talk&&I.talk.mode==='staff'&&Date.now()-fast<300000;timer=setTimeout(tick,document.hidden?60000:busy?3000:8000)}
async function tick(){try{got(await call('inbox'));if(I.tab==='chat'){list();const x=I.talks.find(t=>t.id===I.id);if(I.id&&x){const r=await call('open',{id:I.id,after:I.after,look:looking()});if(r.msgs?.length)fast=Date.now();put(r);talk();list()}}else badge()}catch(x){if(x.login)return}plan()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!I.gate)tick()})
setInterval(()=>{for(const e of $$('[data-w]'))e.textContent=span(e.dataset.w)},1000)

// ── 설정
const sw=(k,on,l)=>`<span class="sw"><input type="checkbox" ${k} ${on?'checked':''} aria-label="${h(l)}"><i></i></span>`
const D={},S={},X={},base=r=>({qa:[],items:[],...(r.conf||{})}),bare=c=>({...c,qa:c.qa.map(({q,a})=>({q,a})),items:c.items.filter(x=>x.n&&x.p).map(({n,p,d})=>({n,p,...(d?{d}:{})}))}),sorted=v=>Array.isArray(v)?v.map(sorted):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>[k,sorted(v[k])])):v,clean=r=>!D[r.handle]||JSON.stringify(sorted(bare(base(r))))===JSON.stringify(sorted(bare(D[r.handle])))
// 가격 안내. 사이트에 적힌 가격을 줄마다 보여 주고, 채팅에서만 다르게 말할 가격을 옆에 적는다
function priceBox(r,c){
 const L=S[r.handle];if(!L)return '<p class="d">가격 불러오는 중이에요</p>'
 const at=new Map(c.items.map((x,i)=>[plainName(x.n),i])),seen=new Set(),rows=L.map(x=>{const k=plainName(x.n),i=at.get(k);seen.add(k);return `<li><span><b>${h(x.n)}</b><small>${x.p?'사이트 가격 '+h(x.p):'사이트에 가격이 없어요'}</small></span><input data-sp="${h(x.n)}" maxlength="40" value="${h(i===undefined?'':c.items[i].p)}" placeholder="${c.only?'안내 안 함':x.p?'그대로':'가격 적기'}" aria-label="${h(x.n)} 채팅 가격"></li>`}).join('')
 const own=c.items.map((x,i)=>x.n&&seen.has(plainName(x.n))?'':`<li class="own"><input data-pn="${i}" maxlength="40" value="${h(x.n)}" placeholder="이름 (예: 앞머리 펌)" aria-label="이름"><input data-pp="${i}" maxlength="40" value="${h(x.p)}" placeholder="가격 (예: 40,000원부터)" aria-label="가격"><button type="button" class="btn sm red" data-pdel="${i}">지우기</button></li>`).join('')
 return `${L.length||own?`<ul class="price">${rows}${own}</ul>`:'<p class="d">페이지에 적힌 가격이 아직 없어요. 상품이나 메뉴를 올리면 여기에 나와요.</p>'}<div class="chips">${c.items.length<PRICES?'<button type="button" data-padd>채팅에만 가격 추가</button>':''}</div><div class="line"><span><b>여기 적은 가격만 안내하기</b><small>켜면 사이트 가격은 말하지 않고, 위에 직접 적은 가격만 알려줘요</small></span>${sw('data-only',c.only,'여기 적은 가격만 안내하기')}</div><div class="said-as"><small>손님이 가격을 물으면</small><p></p></div>`
}
// 손님에게 실제로 나갈 가격을 바로 보여 준다
const priceSay=(r,c)=>{const L=mergeItems(S[r.handle]||[],bare(c).items,c.only).filter(x=>x.p);return L.length?L.slice(0,8).map(x=>x.n+' '+x.p).join('\n')+(L.length>8?'\n이 밖에도 '+(L.length-8)+'가지 더 있어요.':''):'아직 안내할 가격이 없어요. 물어보면 연락처를 남겨달라고 해요.'}
const paintPrice=x=>{const p=$('.said-as p',x.d);if(p)p.textContent=priceSay(x.r,x.c)}
async function loadPrice(handle){if(!handle||S[handle])return;try{const r=await call('prices',{handle});S[handle]=r.items;X[handle]=r}catch(x){if(x.login)return;S[handle]=[];X[handle]={items:[],facts:{shop:'',items:[],qa:[]}};toast(x.message)}
 const d=$$('details[data-h]').find(x=>x.dataset.h===handle),b=d&&$('.pricebox',d),r=I.rooms.find(x=>x.handle===handle);if(b&&r){b.innerHTML=priceBox(r,D[handle]);paintPrice({r,c:D[handle],d})}}
// ── 꾸미기. 실제 상담창을 보면서 고친다
let ED=null
const mePages=()=>I.rooms.filter(r=>r.kind==='me')
async function lookPage(B){
 const L=mePages();if(!L.length){const site=I.rooms.find(r=>r.kind==='site');B.innerHTML=`<div class="none" style="align-self:center">${pic('chat')}<b>${site?'홈페이지 상담창은 홈페이지 편집기에서 꾸며요':'아직 만든 페이지가 없어요'}</b><a class="btn pri" style="margin-top:14px" href="${site?'/maker.html#/edit/'+h(site.ref)+'/ops':'/me/editor'}">${site?'편집기 열기':'만들기'}</a></div>`;return}
 const r=L.find(x=>x.handle===I.open)||L[0];I.open=r.handle;const c=D[r.handle]??=structuredClone(base(r))
 B.innerHTML='<p class="load">상담창 불러오는 중이에요</p>';const [m]=await Promise.all([import('/maker/bot-view.mjs'),loadPrice(r.handle)]);if(I.tab!=='look'||I.open!==r.handle||!X[r.handle])return
 B.innerHTML=`<div class="lookp"><div class="lookb"><div class="ti">${L.length>1?`<select data-lookroom aria-label="꾸밀 페이지">${L.map(x=>`<option value="${h(x.handle)}" ${x===r?'selected':''}>${h(x.name)}</option>`).join('')}</select>`:`<b>${h(r.name)}</b>`}<span data-lookst></span></div><button type="button" class="btn pri" data-looksave>저장</button></div><div class="lookr"></div></div>`
 const x=X[r.handle],face=x.face||'';ED=lookEditor($('.lookr'),{get:()=>c,changed:lookState,live:true,color:'#1f62f2',skin:x.skin,face,say:toast,pic:v=>v.startsWith('data:')?v:'/api/talk?art='+v,upload:small,
  facts:()=>({...x.facts,items:mergeItems(S[r.handle],bare(c).items,c.only),staff:c.staff,...(c.time?{when:timeText(c.time)}:{})})},m);lookState()
}
const lookState=()=>{const r=I.rooms.find(x=>x.handle===I.open),b=$('[data-looksave]');if(!b||!r)return;const same=clean(r),on=D[r.handle].on;b.disabled=same&&on;b.textContent=on?'저장':'저장하고 상담창 켜기';$('[data-lookst]').textContent=!on?'아직 꺼져 있어요':same?'저장돼 있어요':'저장하면 1분 안에 바뀌어요'}
// 사진은 이 기기에서 먼저 줄여서 보낸다
async function small(file,k){if(file.size>15000000)throw Error('15MB 이하 사진을 골라주세요.');const b=await createImageBitmap(file).catch(()=>{throw Error('사진을 못 읽었어요. JPG나 PNG로 골라주세요.')}),face=k==='photo',m=face?Math.min(b.width,b.height):0,s=face?384/m:Math.min(1,1400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=face?384:Math.round(b.width*s);c.height=face?384:Math.round(b.height*s);const g=c.getContext('2d');if(face)g.drawImage(b,(b.width-m)/2,(b.height-m)/2,m,m,0,0,384,384);else g.drawImage(b,0,0,c.width,c.height)
 for(const q of [.86,.7,.55,.4]){const v=c.toDataURL('image/webp',q);if(v.length<460000)return v}throw Error('사진이 너무 커요. 더 작은 사진을 골라주세요.')}
async function saveRoom(r){const c=D[r.handle],v=await call('conf',{handle:r.handle,conf:{...bare(c),qa:bare(c).qa.filter(x=>x.q||x.a)}});r=I.rooms.find(x=>x.handle===r.handle)||r;r.id=v.id;r.conf=v.conf;const n=structuredClone(base(r));for(const k of Object.keys(c))delete c[k];Object.assign(c,n);toast(v.conf.on?'저장했어요. 페이지에는 1분 안에 보여요.':'저장했어요.')}
function roomCard(r){
 if(r.kind==='site')return `<div class="card"><div class="hd">${pic('shop').replace('<img','<img class="ic"')}<div class="ti"><b>${h(r.name||'홈페이지')}</b><span>홈페이지 상담창은 홈페이지 편집기의 운영 메뉴에서 바꿔요</span></div><a class="btn sm" href="/maker.html#/edit/${h(r.ref)}/ops">편집기 열기</a></div></div>`
 const c=D[r.handle]??=structuredClone(base(r)),t=c.time||{},saved=clean(r)
 return `<details class="card" data-h="${h(r.handle)}" ${I.open===r.handle?'open':''}><summary>${pic('chat').replace('<img','<img class="ic"')}<div class="ti"><b>${h(r.name)}</b><span>gujo.me/${h(r.handle)}${r.visible?'':', 아직 공개하지 않은 페이지'}</span></div>${c.on?'<span class="tag staff">켜짐</span>':'<span class="tag">꺼짐</span>'}</summary><div class="bd">
<div class="line"><span><b>상담창 쓰기</b><small>페이지 오른쪽 아래에 상담 버튼이 생겨요. 먼저 자동으로 답하고, 손님이 부르면 직접 답하면 돼요. 비용은 없어요.</small></span>${sw('data-on',c.on,'상담창 쓰기')}</div>
<button type="button" class="golook" data-golook><span class="dots"><i style="background:${h(c.look?.c||'#1f62f2')}"></i><i style="background:${h(c.look?.pa||'#ffffff')}"></i><i style="background:${h(c.look?.bg||'#f6f7f9')}"></i></span><span><b>상담창 꾸미기</b><small>색, 배경, 사진, 인사말, 버튼을 보면서 바꿔요</small></span></button>
<div class="two"><label class="f">답하는 사람 이름<input data-staff maxlength="10" list="staffs" value="${h(c.staff||'')}" placeholder="${STAFF[0]}"><datalist id="staffs">${STAFF.map(n=>`<option>${n}</option>`).join('')}</datalist></label><span></span><label class="f">답하는 시간 (시작)<input type="time" data-from value="${h(t.from||'')}"></label><label class="f">답하는 시간 (끝)<input type="time" data-to value="${h(t.to||'')}"></label></div>
<div class="days" role="group" aria-label="답하는 요일">${[1,2,3,4,5,6,0].map(d=>`<button type="button" data-day="${d}" aria-pressed="${!t.days?.length||t.days.includes(d)}">${DAYS[d]}</button>`).join('')}</div>
<p class="d">${c.time?h(timeText(c.time))+'에 답해요. 그 밖의 시간에는 연락처를 남겨달라고 안내해요.':'시간을 비워 두면 언제든 부를 수 있어요.'}</p>
<h3 style="font-size:16.5px;margin:22px 0 4px">가격 안내</h3><p class="d">사이트에 적힌 가격으로 답해요. 채팅에서만 다르게 말하고 싶으면 옆에 적어주세요.</p><div class="pricebox">${priceBox(r,c)}</div>
<h3 style="font-size:16.5px;margin:22px 0 4px">버튼으로 보일 질문과 답</h3><p class="d">페이지에 적힌 영업시간, 위치, 자주 묻는 질문은 알아서 답해요. 더 알려줄 것만 적어주세요.</p>
<div class="qa">${c.qa.map((x,i)=>`<details data-i="${i}" ${x.open?'open':''}><summary><span>${h(x.q||'질문을 적어주세요')}</span>${x.a?'':'<em class="tag">답 없음</em>'}</summary><div class="in"><label class="f">손님이 묻는 말<input data-q maxlength="80" value="${h(x.q)}"></label><label class="f">답<textarea data-a rows="3" maxlength="400" placeholder="손님에게 그대로 보이는 답이에요.">${h(x.a)}</textarea></label><button type="button" class="btn sm red" data-del="${i}">지우기</button></div></details>`).join('')}</div>
<div class="chips"><button type="button" data-add>질문 직접 추가</button><select data-pack aria-label="업종별 질문 넣기" style="width:auto;border-radius:20px;padding-top:8px;padding-bottom:8px;font-size:14.5px"><option value="">업종별로 자주 묻는 질문 넣기</option>${Object.keys(PACKS).map(k=>`<option>${k}</option>`).join('')}</select></div>
<div class="save"><p>${saved?'저장돼 있어요.':'바꾼 내용을 아직 저장하지 않았어요.'}</p>${r.visible&&r.conf?.on&&saved?`<a class="btn" href="/${h(r.handle)}" target="_blank" rel="noopener">내 페이지에서 보기</a>`:''}<button type="button" class="btn pri" data-save ${saved?'disabled':''}>저장</button></div></div></details>`
}
function settings(){
 const B=$('.set>div');if(!B)return;const L=I.rooms,q=I.conf.quick?.length?I.conf.quick:QUICK
 B.innerHTML=`<h2>상담창</h2><p class="d">페이지마다 따로 켜고 끌 수 있어요.</p>${L.map(roomCard).join('')||`<div class="card"><div class="hd">${pic('me').replace('<img','<img class="ic"')}<div class="ti"><b>아직 만든 페이지가 없어요</b><span>구조픽 ME 페이지나 홈페이지를 만들면 여기에서 상담창을 켤 수 있어요</span></div><a class="btn sm" href="/me/editor">만들기</a></div></div>`}${L.some(r=>r.kind==='site')?'':'<p class="d">홈페이지에 다는 상담창은 홈페이지 편집기의 운영 메뉴에서 켜요. <a href="/maker.html#/">홈페이지 편집기 열기</a></p>'}
<h2>알림</h2><p class="d">손님이 부르거나 연락처를 남기면 이 기기로 알려드려요.</p><div class="card"><div class="bd" style="padding-top:8px"><div data-bellbox></div><div class="line"><span><b>처음 말을 걸 때도 알리기</b><small>끄면 손님이 직접 부르거나 연락처를 남길 때만 알려요</small></span>${sw('data-ring',I.conf.ring==='all','처음 말을 걸 때도 알리기')}</div></div></div>
<h2>답장</h2><p class="d">답장 칸 위에 버튼으로 보여요. 한 줄에 하나씩, 20개까지 적을 수 있어요.</p><div class="card"><div class="bd" style="padding-top:16px"><label class="f">자주 쓰는 답<textarea data-quick rows="7">${h(q.join('\n'))}</textarea></label><button type="button" class="btn" data-quicksave>자주 쓰는 답 저장</button><div class="line" style="margin-top:8px"><span><b>짧은 답장 다듬기</b><small>"3만원"이라고만 적어도 손님에게 보낼 문장을 추천해요. 누르기 전에는 바뀌지 않아요</small></span>${sw('data-nicer',!I.conf.plain,'짧은 답장 다듬기')}</div></div></div>`
 bellBox();for(const d of $$('details[data-h]'))paintPrice(roomAt(d));loadPrice(I.open)
}
const mine=async p=>{const c=I.conf;try{const r=await call('mine',{quick:c.quick||[],ring:c.ring,plain:c.plain===true,...p});I.conf=r.conf;toast('저장했어요.')}catch(x){toast(x.message)}}
const roomAt=e=>{const d=e.closest('[data-h]');return d&&{r:I.rooms.find(x=>x.handle===d.dataset.h),c:D[d.dataset.h],d}}
const redraw=d=>{const x=roomAt(d);if(!x)return;I.open=x.r.handle;const y=$('.set').scrollTop,e=document.createElement('div');e.innerHTML=roomCard(x.r);const n=e.firstElementChild;x.d.replaceWith(n);paintPrice({...x,d:n});$('.set').scrollTop=y}
const dirty=x=>{const s=$('.save',x.d);$('p',s).textContent='바꾼 내용을 아직 저장하지 않았어요.';$('[data-save]',s).disabled=false;$('a',s)?.remove()}
const setTime=(c,k,v)=>{const t={...(c.time||{})};if(k!=='days'){if(v){t[k]=v;t.from||='10:00';t.to||='19:00'}else{delete t.from;delete t.to}}else if(v&&(!Array.isArray(v)||v.length&&v.length<7))t[k]=v;else delete t[k];if(Object.keys(t).length)c.time=t;else delete c.time}

// ── 알림 켜기. 홈페이지 문의 알림과 같은 기기 목록을 쓰므로 한 번만 켜면 된다
const SW='/maker-sw.js',ios=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,home=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,can=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window,inApp=()=>/KAKAOTALK|NAVER\(|Instagram|FBA[NV]|DaumApps|; wv\)/i.test(navigator.userAgent)
const sub=async()=>{const r=await navigator.serviceWorker.getRegistration('/maker.html');return r?.active?.scriptURL.endsWith(SW)?r.pushManager.getSubscription():null}
async function bellLoad(){if(!can()||ios()&&!home()){bell={on:false,no:true}}else try{const s=await sub().catch(()=>null),r=await call('bell',{do:'state',address:s?.endpoint||''});bell={on:r.on&&!!s&&Notification.permission==='granted',count:r.count}}catch(x){if(x.login)return;bell={on:false}}
 const b=$('[data-bell]');if(b)b.hidden=bell.on||bell.no;bellBox()}
function bellBox(){const B=$('[data-bellbox]');if(!B)return
 const say=inApp()?'앱 안에서 연 화면에서는 알림을 켤 수 없어요. 크롬이나 사파리에서 gujo.me/talk.html 을 열어주세요.':ios()&&!home()?'아이폰은 공유 버튼에서 홈 화면에 추가한 뒤, 홈 화면의 상담함을 열어 켜주세요. iOS 16.4부터 돼요.':!can()?'이 브라우저는 알림이 안 돼요. 크롬, 엣지, 삼성 인터넷에서 열어주세요.':Notification.permission==='denied'?'이 브라우저에서 알림이 막혀 있어요. 주소창 왼쪽 버튼에서 알림을 허용으로 바꾼 뒤 새로고침해 주세요.':''
 B.innerHTML=`<div class="line"><span><b>이 기기로 알림 받기</b><small>${say||(!bell?'확인하는 중이에요':bell.on?'켜져 있어요.'+(bell.count>1?' 알림을 받는 기기는 모두 '+bell.count+'대예요.':''):'화면을 닫아도 알려드려요. 켜기 전에는 가입한 이메일로 알려드려요.')}</small></span>${say||!bell?'':bell.on?'<button type="button" class="btn sm" data-belltest>시험 알림</button><button type="button" class="btn sm" data-belloff>끄기</button>':'<button type="button" class="btn sm pri" data-bellon>켜기</button>'}</div>`}
async function bellOn(b){b.disabled=true;try{
  if(await Notification.requestPermission()!=='granted')throw Error('알림을 허용해야 받을 수 있어요.')
  const r=await navigator.serviceWorker.register(SW,{scope:'/maker.html'});if(!r.active)await new Promise((ok,no)=>{const w=r.installing||r.waiting,t=setTimeout(()=>no(Error('알림을 준비하지 못했어요. 다시 눌러주세요.')),9000);w.addEventListener('statechange',()=>{if(w.state==='activated'){clearTimeout(t);ok()}})})
  const {key}=await call('bell',{do:'state'}),bytes=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));let s=await r.pushManager.getSubscription()
  if(s&&s.options.applicationServerKey&&btoa(String.fromCharCode(...new Uint8Array(s.options.applicationServerKey)))!==btoa(String.fromCharCode(...bytes))){await s.unsubscribe();s=null}
  s??=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});await call('bell',{do:'on',sub:s.toJSON()});toast('알림을 켰어요.')
 }catch(x){toast(x.name==='NotAllowedError'||x.name==='AbortError'?'이 브라우저에서 알림을 못 켰어요. 다른 브라우저로 열어주세요.':x.message)}b.disabled=false;await bellLoad()}

// ── 누르기
document.addEventListener('click',async e=>{const t=e.target.closest('button,a');if(!t)return;const d=t.dataset
 if(d.tab){I.tab=d.tab;if(d.tab==='set'&&!I.open){const r=I.rooms.find(x=>x.kind==='me');I.open=r?.handle||''}return page()}
 if('bell' in d||'bellon' in d)return can()&&!inApp()&&Notification.permission!=='denied'?bellOn(t):(I.tab='set',page())
 if('belltest' in d){t.disabled=true;try{const r=await call('bell',{do:'test'});toast(r.sent?'시험 알림을 보냈어요. 몇 초 안에 도착해요.':'못 보냈어요. 껐다가 다시 켜주세요.')}catch(x){toast(x.message)}t.disabled=false;return}
 if('belloff' in d){try{const s=await sub();if(s){await call('bell',{do:'off',address:s.endpoint});await s.unsubscribe()}toast('알림을 껐어요.')}catch(x){toast(x.message)}return bellLoad()}
 if(d.f){I.f=d.f;return list()}
 if(d.id&&t.classList.contains('row'))return pick(d.id)
 if('back' in d)return view('list')
 if('info' in d)return view('info');if('close' in d)return view('talk')
 if(d.do)return act(d.do)
 if('q' in d&&t.closest('.qk')){const a=$('.say textarea');a.value=(I.conf.quick?.length?I.conf.quick:QUICK)[d.q];I.draft[I.id]=a.value;grow(a);hint();return a.focus()}
 if('ask' in d)return send('이름이랑 연락처 남겨주시면 확인하고 연락드릴게요!','contact')
 if('nice' in d){const n=nice($('.say textarea').value);return n&&send(n.t,n.ask)}
 if('edit' in d){I.edit=true;info();return $('[data-who] input')?.focus()}if('noedit' in d){I.edit=false;return info()}
 if('done' in d){try{put(await call('done',{id:I.id,after:I.after,on:!!d.done}));info();list()}catch(x){toast(x.message)}return}
 if('quicksave' in d){const L=$('[data-quick]').value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,20);return mine({quick:L})}
 if('looksave' in d){const r=I.rooms.find(x=>x.handle===I.open);t.disabled=true;if(!D[r.handle].on)D[r.handle].on=true;try{await saveRoom(r);ED?.see()}catch(x){toast(x.message)}return lookState()}
 const x=roomAt(t);if(!x)return
 if(d.day!==undefined){let L=x.c.time?.days?.length?[...x.c.time.days]:[0,1,2,3,4,5,6];const n=+d.day;L=L.includes(n)?L.filter(v=>v!==n):[...L,n].sort();if(!L.length)return toast('요일은 하나 이상 골라주세요.');setTime(x.c,'days',L);return redraw(t)}
 if('padd' in d){x.c.items.push({n:'',p:''});redraw(t);return $(`[data-h="${x.r.handle}"] [data-pn="${x.c.items.length-1}"]`)?.focus()}
 if(d.pdel!==undefined){x.c.items.splice(+d.pdel,1);return redraw(t)}
 if('add' in d){x.c.qa.push({q:'',a:'',open:true});redraw(t);return $(`[data-h="${x.r.handle}"] [data-i="${x.c.qa.length-1}"] [data-q]`)?.focus()}
 if(d.del!==undefined){x.c.qa.splice(+d.del,1);return redraw(t)}
 if('golook' in d){I.tab='look';I.open=x.r.handle;return page()}
 if('save' in d){t.disabled=true;try{await saveRoom(x.r);redraw(t)}catch(y){t.disabled=false;toast(y.message)}}
})
document.addEventListener('input',e=>{const t=e.target,d=t.dataset,x=roomAt(t);if(!x)return
 if(d.sp!==undefined){const k=plainName(d.sp),i=x.c.items.findIndex(v=>plainName(v.n)===k),p=t.value.trim();if(i<0){if(p){if(x.c.items.length>=PRICES)return toast('채팅 가격은 '+PRICES+'개까지 적을 수 있어요.');x.c.items.push({n:d.sp,p})}}else x.c.items[i].p=p;paintPrice(x);return dirty(x)}
 if(d.pn!==undefined||d.pp!==undefined){const v=x.c.items[+(d.pn??d.pp)];if(v)v[d.pn!==undefined?'n':'p']=t.value;paintPrice(x);return dirty(x)}
 const i=t.closest('[data-i]');if(!i)return;const q=x.c.qa[+i.dataset.i];q.open=true;if('q' in d){const b=x.c.look?.btn?.find(v=>v.k==='q'&&v.q===q.q);if(b&&t.value.trim())b.q=t.value;q.q=t.value;$('summary span',i).textContent=t.value||'질문을 적어주세요'}if('a' in d){q.a=t.value;const g=$('summary em',i);if(g)g.hidden=!!t.value.trim()}dirty(x)})
document.addEventListener('change',e=>{const t=e.target,d=t.dataset
 if('lookroom' in d){I.open=t.value;return page()}
 if(t.closest('.where')){I.room=t.value;return list()}
 if('ring' in d)return mine({ring:t.checked?'all':'call'});if('nicer' in d)return mine({plain:!t.checked})
 const x=roomAt(t);if(!x)return
 if('on' in d){if(t.checked)x.c.on=true;else delete x.c.on;return redraw(t)}
 if('only' in d){if(t.checked)x.c.only=true;else delete x.c.only;return redraw(t)}
 if('staff' in d){const v=t.value.trim();if(!v||v===STAFF[0])delete x.c.staff;else x.c.staff=v;return dirty(x)}
 if('from' in d||'to' in d){setTime(x.c,'from' in d?'from':'to',t.value);return redraw(t)}
 if('pack' in d&&t.value){for(const q of PACKS[t.value])if(x.c.qa.length<30&&!x.c.qa.some(v=>v.q===q))x.c.qa.push({q,a:''});return redraw(t)}})
document.addEventListener('toggle',e=>{const x=e.target.matches?.('details[data-h]')&&roomAt(e.target);if(x&&e.target.open){I.open=x.r.handle;loadPrice(I.open)}else if(x&&I.open===x.r.handle)I.open='';const i=e.target.closest?.('[data-i]');if(i&&e.target===i){const y=roomAt(i);if(y?.c.qa[+i.dataset.i])y.c.qa[+i.dataset.i].open=i.open}},true)
addEventListener('keydown',e=>{if(e.key==='Escape'&&I.v==='info')view('talk')})
addEventListener('beforeunload',e=>{if(I.rooms.some(r=>r.kind==='me'&&!clean(r)))e.preventDefault()})

async function boot(r){
 try{got(r||await call('inbox'))}catch(x){if(x.login)return;app.innerHTML=`<p class="load">${h(x.message)}<br><button type="button" class="btn" onclick="location.reload()" style="margin-top:16px">다시 열기</button></p>`;return}
 const id=/^#([0-9a-f-]{36})$/.exec(location.hash)?.[1];const want=new URLSearchParams(location.search).get('tab');if(['set','look'].includes(want))I.tab=want
 shell();bellLoad();const w=innerWidth>760&&I.talks[0];if(id&&I.talks.some(t=>t.id===id))pick(id);else if(I.tab==='chat'&&w)pick((I.talks.find(t=>t.mode==='wait')||w).id,true)
 plan()
}
boot()
