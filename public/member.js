// 고객 홈페이지의 손님 회원 화면. 모든 홈페이지가 이 화면 하나를 함께 쓰고, 회원은 홈페이지마다 따로다. 로그인 상태는 서버(/api/shop)가 정한다.
import {addrBox,addrOn,addrOf} from '/address.js'
import {legalOn} from '/legal.js'
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],app=$('#app'),Q=new URLSearchParams(location.search),key=Q.get('s')||''
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),won=n=>Number(n||0).toLocaleString('ko-KR')+'원',tel=v=>String(v||'').replace(/\D/g,'').replace(/^(02|0\d\d)(\d{3,4})(\d{4})$/,'$1-$2-$3'),day=v=>new Date(v).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric'}),short=v=>Number(v.slice(5,7))+'월 '+Number(v.slice(8))+'일'
const keep={get(k){try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}},set(k,v){try{v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,JSON.stringify(v))}catch{}}}
async function api(op,p={}){const r=await fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'m.'+op,key,...p})}).catch(()=>{throw Error('인터넷 연결을 확인해 주세요.')}),d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(d.error||'처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'),{status:r.status});return d}
let I,said=''
const fault=m=>{const e=$('.err');if(e){e.textContent=m;e.scrollIntoView({block:'center',behavior:'smooth'})}}
const form=(sel,fn)=>{const f=$(sel);f.onsubmit=async e=>{e.preventDefault();const b=$('.go',f);if(b.disabled)return;const was=b.textContent;b.disabled=true;fault('');try{await fn(f)}catch(x){if(x.status===401&&I.me){I.me=null;return go('login')}fault(x.message)}finally{b.disabled=false;if(b.isConnected)b.textContent=was}}
 f.addEventListener('input',()=>{const e=$('.err');if(e)e.textContent=''})
 for(const i of $$('[type=tel]',f))i.oninput=()=>{const v=tel(i.value);if(v!==i.value&&/^\d{9,11}$/.test(i.value.replace(/\D/g,'')))i.value=v}}
const go=p=>{if(location.hash==='#/'+p)route();else location.hash='#/'+p}
const field=(n,l,o={})=>`<label class="f">${l}<input name="${n}" type="${o.type||'text'}" ${o.mode?`inputmode="${o.mode}"`:''} autocomplete="${o.auto||'off'}" maxlength="${o.max||100}" ${o.opt?'':'required'} value="${h(o.v||'')}" ${o.ph?`placeholder="${h(o.ph)}"`:''}></label>`
const perky=()=>!!(I.perk?.join||I.perk?.point||I.perks)
const tabs=on=>`<nav class="tabs" aria-label="내 정보">${[['orders','내 주문'],...(perky()?[['perks','쿠폰·적립금']]:[]),['me','내 정보']].map(([k,t])=>`<a href="#/${k}" ${on===k?'aria-current="page"':''}>${t}</a>`).join('')}</nav>`
const page=(title,body)=>{const m=said;said='';document.title=title+' | '+I.shop;app.innerHTML=`<div class="one"><h1>${title}</h1>${m?`<p class="note b" role="status" style="margin-bottom:14px">${h(m)}</p>`:''}${body}</div>`;scrollTo(0,0)}
// 카카오, 네이버, 구글. 키를 넣어 켠 것만 보인다. 구글은 다른 앱 안에서 연 화면에서 로그인을 막는다
const inApp=/KAKAOTALK|NAVER\(inapp|Instagram|FBA[NV]|FB_IAB|\bLine\/|DaumApps|; wv\)/i.test(navigator.userAgent),SNS={kakao:['카카오로 시작하기','#fee500','#191919'],naver:['네이버로 시작하기','#03a94d','#fff'],google:['구글로 시작하기','#fff','#1f1f1f']}
const sns=()=>{const L=(I.social||[]).filter(p=>p!=='google'||!inApp);return L.length?`<div class="sns">${L.map(p=>`<button type="button" data-sns="${p}" style="background:${SNS[p][1]};color:${SNS[p][2]}${p==='google'?';box-shadow:inset 0 0 0 1px #c9ced6':''}">${SNS[p][0]}</button>`).join('')}</div><p class="or"><span>또는 이메일로</span></p>`:''}
const snsOn=()=>$$('[data-sns]').forEach(b=>b.onclick=async()=>{$$('[data-sns]').forEach(x=>x.disabled=true);try{location.href=(await api('social',{provider:b.dataset.sns,back:Q.get('back')||'',o:Q.get('o')||''})).go}catch(x){fault(x.message);$$('[data-sns]').forEach(x=>x.disabled=false)}})
const tick=(n,t,o={})=>`<label class="tick"><input type="checkbox" name="${n}" ${o.opt?'':'required'}><span>${t} <small>${o.opt?'선택':'필수'}</small></span>${o.see?`<button type="button" class="see" data-legal="${o.see}" aria-label="${o.name} 보기">보기</button>`:''}</label>`
const consent=()=>`${I.ship?`<div style="margin-top:20px">${addrBox({}, {label:'기본 배송지',opt:1})}</div>`:''}<div class="cons" style="margin-top:20px;border-top:1px solid var(--line);padding-top:18px"><label class="tick all"><input type="checkbox" name="all"><span>모두 동의합니다</span></label>${tick('age','만 14세 이상입니다')}${tick('use','이용약관에 동의합니다',{see:'use',name:'이용약관'})}${tick('agree','개인정보 수집과 이용에 동의합니다',{see:'privacy',name:'개인정보처리방침'})}<p class="k ti">받는 정보: 이메일, 이름, 휴대폰 번호${I.ship?', 배송지(선택)':''}. 쓰는 곳: 회원 확인과 주문 관리. 보관: 탈퇴할 때까지. 동의하지 않아도 ${I.buys?'회원가입 없이 주문할 수 있습니다':'홈페이지를 볼 수 있습니다'}.</p>${tick('mk','새 상품과 할인 소식을 받겠습니다',{opt:1})}</div>`
// 모두 동의를 누르면 모두 켜지고, 하나라도 끄면 모두 동의도 꺼진다
const consentOn=f=>{const L=['age','use','agree','mk'].map(n=>f[n]);f.all.onchange=()=>L.forEach(x=>x.checked=f.all.checked);L.forEach(x=>x.onchange=()=>f.all.checked=L.every(y=>y.checked));addrOn(f,{fail:fault})}
const ticked=f=>{if(!f.name.value.trim())throw Error('이름을 적어 주세요.');if(f.phone.value.replace(/\D/g,'').length<9)throw Error('휴대폰 번호를 확인해 주세요.');if(!f.age.checked)throw Error('만 14세 이상만 가입할 수 있습니다.');if(!f.use.checked)throw Error('이용약관에 동의해 주세요.');if(!f.agree.checked)throw Error('개인정보 수집과 이용에 동의해 주세요.');const addr=addrOf(f,false);return addr?{addr}:{}}
// 가입하거나 로그인한 뒤: 주문하던 중이면 주문서로, 아니면 내 주문으로
async function enter(me){
 I.me=me;const id=Q.get('o'),token=id&&keep.get('gp-order-'+id);if(token)await api('claim',{id,token}).then(()=>{said='방금 한 주문을 내 주문에 넣었습니다.'}).catch(()=>{})
 if(Q.get('back')==='cart'&&keep.get('gp-cart'))return location.replace('/buy.html?cart=1');said||='로그인했습니다.';go('orders')
}
const V={
 login(){
  page('로그인',`<section>${sns()}<form novalidate>${field('email','이메일',{type:'email',auto:'username',v:keep.get('gp-mail')})}${field('password','비밀번호',{type:'password',auto:'current-password'})}<p class="err" role="alert"></p><button class="go" style="margin-top:20px">로그인</button></form><p class="foot-l">${I.on?'<a href="#/join">회원가입</a>':''}<a href="#/find">비밀번호 찾기</a><a href="/buy.html">비회원 주문 조회</a></p></section>${Q.get('back')==='cart'?'<p style="text-align:center;margin-top:6px"><a class="in-l" href="/buy.html?cart=1">로그인하지 않고 주문하기</a></p>':''}`)
  snsOn();form('form',async f=>{const {me}=await api('login',{email:f.email.value,password:f.password.value});keep.set('gp-mail',null);await enter(me)})
 },
 join(){
  if(!I.on)return page('회원가입','<section><p>이 홈페이지는 지금 회원가입을 받지 않습니다. 주문은 회원가입 없이 할 수 있습니다.</p></section>')
  const old=keep.get('gp-cart')?.b||{}
  page('회원가입',`<section><p class="k" style="margin-bottom:18px">${h(I.shop)} 회원이 되면 ${I.buys?'주소를 다시 적지 않아도 되고, ':''}주문과 배송을 한곳에서 봅니다.</p>${sns()}<form novalidate>${field('email','이메일',{type:'email',auto:'username',ph:'name@example.com'})}${field('password','비밀번호 <small>영문과 숫자를 섞어 8자 이상</small>',{type:'password',auto:'new-password'})}<div class="two t" style="margin-top:14px">${field('name','이름',{auto:'name',max:30,v:old.n})}${field('phone','휴대폰',{type:'tel',mode:'numeric',auto:'tel',max:13,ph:'010-0000-0000',v:tel(old.p)})}</div>
  ${consent()}
  <p class="err" role="alert"></p><button class="go" style="margin-top:20px">가입하기</button></form><p class="foot-l"><a href="#/login">이미 회원이에요</a></p></section>`)
  snsOn();consentOn($('form'));form('form',async f=>{if(!f.email.value.trim())throw Error('이메일을 적어 주세요.');if(f.password.value.length<8)throw Error('비밀번호는 영문과 숫자를 섞어 8자 이상으로 정해 주세요.');const more=ticked(f);const {me}=await api('join',{...more,email:f.email.value,password:f.password.value,name:f.name.value,phone:f.phone.value,age:true,agree:true,mk:f.mk.checked});said='가입했습니다.';await enter(me)})
 },
 // 카카오, 네이버, 구글에서 돌아온 뒤
 async hello(){if(!I.me)return go('login');return enter(I.me)},
 oops(){said='로그인을 마치지 못했습니다. 다시 하거나 이메일로 로그인해 주세요.';go('login')},
 closed(){said='이 홈페이지는 지금 회원가입을 받지 않습니다.';go('login')},
 async social(t){
  const x=await api('peek',{t})
  page('회원가입',`<section><p class="k" style="margin-bottom:18px">${h(x.by)} 로그인을 확인했습니다. 빠진 것만 채우면 끝납니다.</p><form novalidate>${x.email?`<p class="k">이메일 <b style="color:var(--ink)">${h(x.email)}</b></p>`:field('email','이메일',{type:'email',auto:'email',v:x.loose,ph:'name@example.com'})}<div class="two t" style="margin-top:14px">${field('name','이름',{auto:'name',max:30,v:x.name})}${field('phone','휴대폰',{type:'tel',mode:'numeric',auto:'tel',max:13,ph:'010-0000-0000',v:tel(x.phone)})}</div>${consent()}<p class="err" role="alert"></p><button class="go" style="margin-top:20px">가입하기</button></form>${x.email?'':`<p class="foot-l"><a href="#/link/${h(t)}">이미 회원이면 비밀번호로 연결</a></p>`}</section>`)
  consentOn($('form'));form('form',async f=>{if(f.email&&!f.email.value.trim())throw Error('이메일을 적어 주세요.');const more=ticked(f);const {me}=await api('finish',{t,...more,...(f.email?{email:f.email.value}:{}),name:f.name.value,phone:f.phone.value,age:true,agree:true,mk:f.mk.checked});said='가입했습니다.';await enter(me)})
 },
 async link(t){
  const x=await api('peek',{t})
  page(x.email?'이미 가입한 이메일입니다':'회원 연결',`<section><p class="k" style="margin-bottom:16px">${x.email?h(x.email)+'로 가입한 회원이 있습니다.':'가입한 이메일로 확인합니다.'} 비밀번호를 한 번만 넣으면 다음부터 ${h(x.by)}로 바로 로그인합니다.</p><form novalidate>${x.email?`<input type="email" name="email" value="${h(x.email)}" autocomplete="username" hidden>`:field('email','이메일',{type:'email',auto:'username',v:x.loose})}${field('password','비밀번호',{type:'password',auto:'current-password'})}<p class="err" role="alert"></p><button class="go" style="margin-top:20px">연결하고 로그인</button></form><p class="foot-l"><a href="#/find">비밀번호 찾기</a></p></section>`)
  form('form',async f=>{const {me}=await api('tie',{t,email:f.email.value,password:f.password.value});said=x.by+' 로그인을 연결했습니다.';await enter(me)})
 },
 async perks(){
  if(!I.me)return go('login');const x=await api('perks'),R=x.point
  page('쿠폰과 적립금',`${tabs('perks')}${R||x.pt?`<section><p class="k">쓸 수 있는 적립금</p><p class="pts">${won(x.pt)}</p><p class="k" style="margin-top:6px">${[R?.pct?'구매가 확정되면 결제 금액의 '+R.pct+'%가 쌓입니다.':'',R?.rv?'후기를 쓰면 '+won(R.rv)+'을 드립니다.':'',R?.min?won(R.min)+'부터 쓸 수 있습니다.':''].filter(Boolean).join(' ')}</p>${x.log.length?`<details style="margin-top:14px"><summary style="cursor:pointer;font-weight:700;min-height:32px">쌓고 쓴 내역</summary><dl style="margin-top:12px">${x.log.map(l=>`<div><dt>${h(l.why)} <small>${day(l.at)}</small></dt><dd>${l.won>0?'+':''}${won(l.won)}</dd></div>`).join('')}</dl></details>`:''}</section>`:''}
  <section style="margin-top:14px"><h2>쿠폰</h2>${x.codes?`<form novalidate class="zip" style="margin-bottom:16px">${field('code','쿠폰 번호',{max:20,ph:'받은 번호를 적어 주세요'})}<button class="go" style="width:auto;min-height:52px;font-size:16px">받기</button></form><p class="err" role="alert"></p>`:''}${x.cps.length?`<ul class="cps">${x.cps.map(c=>`<li class="${c.st==='ok'?'':'x'}"><b>${h(c.t)} 할인</b>${h(c.name)}<small style="display:block">${[c.st==='used'?'사용함':c.st==='over'?'기간 지남':'',c.min?won(c.min)+'부터':'',c.until?short(c.until)+'까지':''].filter(Boolean).join(', ')}</small></li>`).join('')}</ul>`:'<p class="k">가진 쿠폰이 없습니다.</p>'}</section>`)
  if(x.codes)form('form',async f=>{await api('coupon',{code:f.code.value});said='쿠폰을 받았습니다. 주문서에서 고를 수 있습니다.';await V.perks()})
 },
 find(){
  page('비밀번호 찾기',`<section><p class="k" style="margin-bottom:16px">가입한 이메일로 인증번호를 보냅니다.</p><form novalidate>${field('email','이메일',{type:'email',auto:'username'})}<p class="err" role="alert"></p><button class="go" style="margin-top:20px">인증번호 받기</button></form><p class="foot-l"><a href="#/login">로그인으로 돌아가기</a></p></section>`)
  form('form',async f=>{const email=f.email.value;await api('code',{email});V.reset(email)})
 },
 reset(email){
  if(!email)return go('find')
  page('새 비밀번호 정하기',`<section><p class="k" style="margin-bottom:16px">${h(email)}로 가입했다면 인증번호가 도착합니다. 안 보이면 스팸함을 확인해 주세요. 10분 안에 넣어야 합니다.</p><form novalidate>${field('code','인증번호 여섯 자리',{mode:'numeric',auto:'one-time-code',max:6})}${field('password','새 비밀번호 <small>영문과 숫자를 섞어 8자 이상</small>',{type:'password',auto:'new-password'})}<p class="err" role="alert"></p><button class="go" style="margin-top:20px">비밀번호 바꾸기</button></form><p class="foot-l"><a href="#/find">인증번호 다시 받기</a></p></section>`)
  form('form',async f=>{const {me}=await api('reset',{email,code:f.code.value.trim(),password:f.password.value});said='비밀번호를 바꿨습니다.';await enter(me)})
 },
 async orders(){
  if(!I.me)return go('login')
  const {orders:L}=await api('orders')
  page('내 주문',`<p style="margin:0 0 16px"><a class="btn" style="width:100%;background:#fff;border:1px solid var(--line)" href="${h(I.url)}">${h(I.shop)} 홈페이지로 돌아가기</a></p>${tabs('orders')}<section>${L.length?`<ul class="od">${L.map(o=>`<li><button type="button" data-o="${h(o.id)}">${o.k?`<img src="${h(o.k)}" alt="" referrerpolicy="no-referrer">`:'<i></i>'}<span><span class="tag ${o.state==='cancelled'?'off':''}">${h(o.label)}</span><b>${h(o.n)}</b><small>${o.a?short(o.a)+' ~ '+short(o.b):day(o.at)}${o.track?.no?', '+h(o.track.co+' '+o.track.no):''}${o.visit?', '+short(o.visit.d)+' '+h(o.visit.t):''}</small></span><strong>${won(o.state==='cancelled'?o.total:o.total-o.refunded)}</strong></button>${o.track?.url&&o.state==='sent'||o.write?`<p class="od-a">${o.track?.url&&o.state==='sent'?`<a class="btn" target="_blank" rel="noopener noreferrer" href="${h(o.track.url)}">배송 조회</a>`:''}${o.write?`<button type="button" data-o="${h(o.id)}" data-go="&rv=1" class="btn">후기 쓰기</button>`:''}</p>`:''}</li>`).join('')}</ul>`:'<p class="k">아직 주문이 없습니다.</p>'}<p class="err" role="alert"></p></section>
  <section style="margin-top:14px"><details><summary style="cursor:pointer;font-weight:700;min-height:32px">가입하기 전에 한 주문 가져오기</summary><form novalidate style="margin-top:14px"><div class="two t">${field('id','주문 번호',{max:20,ph:'S로 시작하는 번호'})}${field('phone','주문할 때 적은 휴대폰',{type:'tel',mode:'numeric',max:13,v:tel(I.me.phone)})}</div><button class="go" style="margin-top:16px">내 주문에 넣기</button></form></details></section>`)
  $$('[data-o]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const r=await api('open',{id:b.dataset.o});keep.set('gp-order-'+r.id,r.token);location.href='/buy.html?o='+encodeURIComponent(r.id)+(b.dataset.go||'')}catch(x){fault(x.message);b.disabled=false}})
  $$('.od img').forEach(x=>x.onerror=()=>x.replaceWith(document.createElement('i')))
  form('form',async f=>{await api('claim',{id:f.id.value,phone:f.phone.value});said='주문을 가져왔습니다.';await V.orders()})
 },
 me(){
  if(!I.me)return go('login');const m=I.me,a=m.addr||{}
  page('내 정보',`${tabs('me')}<section><form id="f1" novalidate><p class="k" style="margin-bottom:14px">${h(m.email)}, ${day(m.at)} 가입${m.by.length?', '+h(m.by.join(', '))+' 로그인 연결됨':''}</p><div class="two t">${field('name','이름',{auto:'name',max:30,v:m.name})}${field('phone','휴대폰',{type:'tel',mode:'numeric',auto:'tel',max:13,v:tel(m.phone)})}</div>${I.ship||m.addr?`<div style="margin-top:14px">${addrBox(a,{label:'기본 배송지',opt:1})}</div>`:''}<label class="tick" style="margin-top:16px"><input type="checkbox" name="mk" ${m.mk?'checked':''}><span>새 상품과 할인 소식을 받겠습니다</span></label><p class="err" role="alert"></p><button class="go" style="margin-top:18px">저장하기</button></form></section>
  <section style="margin-top:14px"><details><summary style="cursor:pointer;font-weight:700;min-height:32px">${m.pw?'비밀번호 바꾸기':'이메일로도 로그인하기'}</summary><form id="f2" novalidate style="margin-top:14px"><input type="email" name="email" value="${h(m.email)}" autocomplete="username" hidden>${m.pw?field('old','지금 비밀번호',{type:'password',auto:'current-password'}):''}${field('password',(m.pw?'새 ':'')+'비밀번호 <small>영문과 숫자를 섞어 8자 이상</small>',{type:'password',auto:'new-password'})}<button class="go" style="margin-top:16px">${m.pw?'바꾸기':'비밀번호 정하기'}</button></form></details></section>
  <section style="margin-top:14px"><details><summary style="cursor:pointer;font-weight:700;min-height:32px">회원 탈퇴</summary><form id="f3" novalidate style="margin-top:12px"><p class="k">탈퇴하면 회원 정보가 바로 지워지고 되돌릴 수 없습니다. 주문 기록은 법에 따라 5년간 판매자에게 남습니다.</p>${m.pw?field('password','비밀번호',{type:'password',auto:'current-password'}):'<label class="tick" style="margin-top:12px"><input type="checkbox" name="sure"><span>지워지는 것을 확인했습니다</span></label>'}<button class="go" style="margin-top:16px;background:#d92d20">탈퇴하기</button></form></details></section><p class="foot-l"><button type="button" class="link" data-out>로그아웃</button></p>`)
  addrOn($('#f1'),{fail:fault});form('#f1',async f=>{const addr=f.a?addrOf(f,false):undefined;I.me=(await api('save',{name:f.name.value,phone:f.phone.value,mk:f.mk.checked,...(addr!==undefined?{addr}:{})})).me;said='저장했습니다.';V.me()})
  form('#f2',async f=>{I.me=(await api('save',{old:f.old?.value||'',password:f.password.value})).me;said=m.pw?'비밀번호를 바꿨습니다. 다른 기기에서는 로그아웃됩니다.':'비밀번호를 정했습니다.';V.me()})
  form('#f3',async f=>{if(f.password&&!f.password.value)throw Error('비밀번호를 적어 주세요.');if(f.sure&&!f.sure.checked)throw Error('확인란을 눌러 주세요.');await api('leave',{password:f.password?.value||'',sure:!!f.sure?.checked});I.me=null;said='탈퇴했습니다. 그동안 이용해 주셔서 감사합니다.';go('login')})
  $('[data-out]').onclick=async()=>{await api('logout').catch(()=>{});I.me=null;go('login')}
 }
}
async function route(){const [p,arg]=(location.hash.slice(2)||(I.me?'orders':'login')).split('/'),side=$('#side');side.textContent=I.me?'내 정보':'비회원 주문 조회';side.href=I.me?'#/me':'/buy.html';try{await(V[p]||V.login)(arg)}catch(e){if(e.status===401){I.me=null;return go('login')}page('열지 못했습니다',`<section><p>${h(e.message)}</p></section>`)}}
async function init(){
 if(!key){I={shop:'구조픽'};return page('홈페이지에서 들어와 주세요','<section><p>회원 화면은 가입한 홈페이지의 로그인 단추로 열 수 있습니다.</p><p class="foot-l"><a href="/buy.html">주문 번호로 조회하기</a></p></section>')}
 I=await api('info');legalOn(document.body,()=>key);const a=$('#home');a.textContent=I.shop;a.href=I.url;addEventListener('hashchange',route)
 if(I.me&&/^#\/(login|join)?$/.test(location.hash||'#/')&&Q.get('back')==='cart'&&keep.get('gp-cart'))return location.replace('/buy.html?cart=1')
 if(I.me&&/^#\/(login|join|find)$/.test(location.hash))history.replaceState(null,'','#/orders');await route()
}
init().catch(e=>{I={shop:'구조픽'};page('열지 못했습니다',`<section><p>${h(e.message)}</p></section>`)})
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
