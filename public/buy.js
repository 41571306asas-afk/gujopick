// 고객 홈페이지에서 넘어온 주문서, 결제, 주문 조회. 금액과 주문 상태는 모두 서버(/api/shop)가 정하고 여기서는 보여 주기만 한다.
import {addrBox,addrOn,addrOf} from '/address.js'
import {legalOn} from '/legal.js'
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],app=$('#app')
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),won=n=>Number(n||0).toLocaleString('ko-KR')+'원'
const day=v=>{const d=new Date(v+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일 ('+'일월화수목금토'[d.getUTCDay()]+')'},time=v=>new Date(v).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})
const safe=u=>{if(!u)return '';try{const x=new URL(u,location.href);return x.origin===location.origin?x.href:''}catch{return ''}}
const from64=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))
const tel=v=>String(v||'').replace(/\D/g,'').replace(/^(02|0\d\d)(\d{3,4})(\d{4})$/,'$1-$2-$3')
const keep={get(k){try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}},set(k,v){try{v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,JSON.stringify(v))}catch{}}}
async function api(p){const r=await fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)}).catch(()=>{throw Error('인터넷 연결을 확인해 주세요.')}),d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(d.error||'처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'),{status:r.status});return d}
const busy=async(b,fn,say)=>{if(b.disabled)return;const was=b.textContent;b.disabled=true;if(say)b.textContent=say;try{await fn()}catch(e){fault(e.message)}finally{b.disabled=false;if(say&&b.isConnected)b.textContent=was}}
const fault=m=>{const e=$('.err');if(e){e.textContent=m;e.scrollIntoView({block:'center',behavior:'smooth'})}else alert(m)}
const stop=(t,m,back)=>{app.innerHTML=`<div class="one"><section><h1>${h(t)}</h1><p>${h(m)}</p><div class="acts">${back?`<a class="btn" href="${h(back)}">홈페이지로 돌아가기</a>`:''}<a class="btn" href="/buy.html">주문 조회</a></div></section></div>`}
const WAY=[['card','신용카드'],['kakao','카카오페이'],['naver','네이버페이'],['phone','휴대폰결제'],['bank','무통장입금']]
const home=(name,url)=>{const a=$('#home');a.textContent=name||'구조픽';if(url)a.href=url;else a.removeAttribute('href');document.title=(name?name+' ':'')+'주문서'}
addEventListener('error',e=>{if(e.target.matches?.('.it img')){e.target.closest('.it').classList.add('n');e.target.remove()}},true) // 사진을 못 불러오면 빈칸 없이 글만 보인다
const item=l=>`<div class="it${l.k?'':' n'}">${l.k?`<img src="${h(l.k)}" alt="" referrerpolicy="no-referrer">`:''}<div><b>${h(l.n)}</b><small>${h([l.o,l.q>1||l.o===''?l.q+'개':''].filter(Boolean).join(', '))}</small></div><strong>${won(l.p*l.q)}</strong></div>`
const bill=q=>`<dl><div><dt>${q.type==='stay'||q.stay?'예약 금액':q.type==='pass'?'이용권 금액':'상품 금액'}</dt><dd>${won(q.lines.reduce((n,l)=>n+l.p*l.q,0))}</dd></div>${(q.deals||[]).map(d=>`<div><dt>${h(d.label)}</dt><dd>${won(d.won)}</dd></div>`).join('')}${q.how==='ship'?`<div><dt>배송비</dt><dd>${q.ship?won(q.ship):'무료'}</dd></div>${q.far?`<div><dt>제주·섬 지역 추가</dt><dd>${won(q.far)}</dd></div>`:''}`:''}</dl><p class="sum"><span>결제할 금액</span><b>${won(q.total)}</b></p>`
const stay=s=>s?`<section><h2>이용 날짜</h2><dl><div><dt>들어오는 날</dt><dd>${day(s.a)}</dd></div><div><dt>나가는 날</dt><dd>${day(s.b)}</dd></div>${s.guests?`<div><dt>인원</dt><dd>${s.guests}명</dd></div>`:''}</dl></section>`:''
const REFUND={stay:'예약 취소·환불',pass:'이용권 환불'},policyName=x=>x.pol||REFUND[x.stay?'stay':x.type]||'배송·교환·환불'
// 판매자 정보는 결제 칸이 아니라 화면 맨 아래에 작게 둔다
const foot=s=>{$('#ft').innerHTML=s?`<div><p>${h([s.name&&'상호 '+s.name,s.owner&&'대표 '+s.owner,s.reg?'사업자등록번호 '+s.reg:'',s.mail&&'통신판매업신고 '+s.mail,s.address,s.phone&&'전화 '+tel(s.phone),s.email].filter(Boolean).join(' · '))}</p><p>${s.broker?`${h(s.broker)}, 구조픽은 통신판매중개자이며`:'구조픽은 통신판매중개자이며'} 거래 당사자가 아닙니다. 상품과 배송, 교환과 환불은 판매자가 책임집니다.</p></div>`:''}
const helpBox=o=>`<section class="sell"><p><b style="color:var(--ink)">${h(o.seller.name)}</b>${o.seller.phone?` <a class="in-l" style="min-height:0" href="tel:${h(o.seller.phone.replace(/\D/g,''))}">${h(tel(o.seller.phone))}</a>`:''}</p><p><button type="button" class="see" style="padding-left:0" data-legal="refund">${policyName(o)} 안내 보기</button></p></section>`

// ---- 주문서
let C,Q
const demo=()=>!!C.demo
let cell // 휴대폰결제를 열었는지. 구조픽 운영자가 열기 전에는 견본에도 보이지 않는다
async function ask(extra={}){
 if(!demo())return api({op:'quote',key:C.k,g:C.g,s:C.s,how:C.how,cp:C.cp||'',pt:C.pt||0,...extra})
 cell??=await api({op:'ways'}).then(v=>v.phone===true,()=>false)
 // 견본: 서버에 물어볼 홈페이지가 없으므로 화면에서 받은 금액으로 보여 준다
 const lines=C.g?C.g.map(([n,o,q,p,k])=>({n,o:o||'',q,p,k:/^https?:\/\//.test(k||'')?k:''})):[{n:C.s.r||'독채',o:Math.round((Date.parse(C.s.b)-Date.parse(C.s.a))/864e5)+'박',q:1,p:C.won,k:''}],sum=lines.reduce((n,l)=>n+l.p*l.q,0),how=C.s||!C.ship?'none':C.how||'ship',cut=C.g&&C.won&&C.won<sum?C.won-sum:0,ship=how!=='ship'||C.free&&sum>=C.free?0:C.fee
 return {lines,deals:cut?[{label:'묶음 할인',won:cut}]:[],sum:sum+cut,how,ship,far:0,total:sum+cut+ship,mode:'demo',why:'',sold:'',pays:WAY.map(w=>w[0]).filter(k=>k!=='phone'||cell),ways:{ship:how!=='none',pickup:false},stay:C.s?{room:C.s.r,a:C.s.a,b:C.s.b,guests:C.s.g}:null,seller:{name:C.shop||'견본 매장',owner:'홍길동',reg:'000-00-00000',address:'서울시 예시구 견본로 1',phone:'02-000-0000'},rule:'받은 날부터 7일 안에 교환하거나 반품할 수 있습니다.',url:safe(C.back)}
}
// 숙소 날짜 고르기: 홈페이지에서 날짜를 고르지 않았거나 날짜를 바꾸려는 손님
const ymd=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),shift=(v,n)=>{const d=new Date(v+'T12:00:00');d.setDate(d.getDate()+n);return ymd(d)}
function dates(msg=''){
 const s=C.s,today=ymd(new Date()),R=C.rooms||[],_=C.shop&&home(C.shop,safe(C.back)),n=Math.max(1,s.n||1),a=s.a||shift(today,1),b=s.a?s.b:shift(a,n);document.title='날짜 고르기'
 app.innerHTML=`${demo()?'<p class="note b" style="margin-bottom:16px">견본에서 보는 예약 화면입니다. 실제로 예약되지 않습니다.</p>':''}<h1>언제 묵으시나요?</h1><form class="wrap" novalidate style="display:block;max-width:560px"><section>${R.length?`<label class="f">객실<select name="r">${R.map(([t,p])=>`<option value="${h(t)}"${t===s.r?' selected':''}>${h(t)}, 하룻밤 ${won(p)}</option>`).join('')}</select></label>`:s.r?`<p style="margin:0"><b>${h(s.r)}</b></p>`:''}<div class="two t" style="margin-top:14px"><label class="f">들어오는 날<input type="date" name="a" min="${today}" value="${a}" required></label><label class="f">나가는 날<input type="date" name="b" min="${shift(a,1)}" value="${b}" required></label></div><p class="err" role="alert">${h(msg)}</p><button class="go" style="width:100%;margin-top:14px">다음</button></section></form>`
 const f=$('form');f.a.onchange=()=>{if(!f.a.value)return;f.b.min=shift(f.a.value,1);if(!f.b.value||f.b.value<=f.a.value)f.b.value=shift(f.a.value,1)}
 f.onsubmit=async e=>{e.preventDefault();const x=f.a.value,y=f.b.value;if(!x||!y||y<=x)return dates('들어오는 날과 나가는 날을 확인해 주세요.');C.s={...s,r:f.r?f.r.value:s.r,a:x,b:y};if(demo()&&R.length)C.won=(R.find(r=>r[0]===C.s.r)||R[0])[1]*Math.round((Date.parse(y)-Date.parse(x))/864e5)
  const g=$('.go');g.disabled=true;try{const q=await ask();if(q.sold)return dates(q.sold);keep.set('gp-cart',C);await write()}catch(x){dates(x.message)}}
}
// 회원이면 가장 많이 깎이는 쿠폰을 먼저 골라 둔다
async function best(q){const c=q.perks?.cps.find(c=>c.cut>0);if(C.cp===undefined&&c){C.cp=c.id;try{return await ask()}catch{C.cp=''}}return q}
const perkBox=()=>{const P=Q.perks;if(!P||!P.cps.length&&!P.pts)return '';const used=-(Q.deals.find(d=>d.label==='적립금')?.won||0),can=P.pt>=(P.min||0)&&P.pt>0;return `<section data-perk><h2>쿠폰과 적립금</h2>${P.cps.length?`<label class="f">쿠폰<select name="cp"><option value="">쓰지 않음</option>${P.cps.map(c=>`<option value="${h(c.id)}" ${c.cut?'':'disabled'} ${C.cp===c.id?'selected':''}>${h(c.name)}, ${h(c.t)}${c.cut?'':' ('+won(c.min)+'부터)'}</option>`).join('')}</select></label>`:''}${P.pts?`<div class="zip" style="margin-top:14px"><label class="f">적립금 <small>${won(P.pt)} 있음${P.min>P.pt?', '+won(P.min)+'부터 씁니다':''}</small><input name="pt" inputmode="numeric" maxlength="9" value="${used||''}" placeholder="0" ${can?'':'disabled'}></label><button type="button" data-all ${can?'':'disabled'}>모두 쓰기</button></div>`:''}<p class="err" data-pe role="alert"></p></section>`}
async function write(){
 if(C.s&&!C.s.a)return dates()
 Q=await best(await ask().catch(e=>{if(!C.cp&&!C.pt)throw e;C.cp='';C.pt=0;return ask()}));const M=Q.me,b=demo()?{n:'홍길동',p:'01000000000',...C.b}:{...(M?{n:M.name,p:M.phone,a:M.addr?.a}:{}),...C.b};home(Q.seller.name,Q.url);foot(Q.seller)
 const off=Q.mode==='off'&&!Q.pays?.length,ways=off?WAY.filter(w=>!['phone','bank'].includes(w[0])):WAY.filter(w=>Q.pays.includes(w[0])),mine=ways.some(w=>w[0]===C.m)?C.m:ways[0][0],ship=Q.how==='ship',both=Q.ways.ship&&Q.ways.pickup
 app.innerHTML=`${demo()?'<p class="note b" style="margin-bottom:16px">견본에서 보는 주문 화면입니다. 실제로 주문되거나 결제되지 않습니다.</p>':Q.mode==='mock'?'<p class="note" style="margin-bottom:16px">시험용 화면입니다. 모의 결제창이 열리고 실제로 결제되지 않습니다.</p>':''}<h1>${Q.stay?'예약하고 결제하기':'주문하고 결제하기'}</h1><form class="wrap" novalidate><div class="col">
 <section><h2>${Q.stay?'예약 내용':'주문 상품'}</h2>${Q.lines.map(item).join('')}</section>${stay(Q.stay).replace('</dl></section>',C.rooms||!demo()?'</dl><button type="button" data-days style="margin-top:12px">날짜 바꾸기</button></section>':'</dl></section>')}
 <section><h2>${Q.stay?'예약하는 분':ship?'배송 정보':'주문하는 분'}</h2>${both?`<div class="pick h" style="grid-template-columns:1fr 1fr;margin-bottom:18px"><label><input type="radio" name="how" value="ship"${ship?' checked':''}>배송</label><label><input type="radio" name="how" value="pickup"${ship?'':' checked'}>직접 받기</label></div>`:''}${M?`<p class="k" style="margin:-6px 0 14px">${h(M.name)} 회원으로 로그인했습니다.</p>`:Q.mem&&!demo()?`<p class="k" style="margin:-6px 0 14px">회원이면 <a class="in-l" style="min-height:0" href="/member.html?s=${h(C.k)}&back=cart#/login">로그인</a>하면 저장한 정보로 채워집니다.</p>`:''}
 <div class="two t"><label class="f">이름<input name="n" autocomplete="name" required maxlength="30" value="${h(b.n)}"></label><label class="f">휴대폰<input name="p" type="tel" inputmode="numeric" autocomplete="tel" required maxlength="13" placeholder="010-0000-0000" value="${h(tel(b.p))}"></label></div>
 ${ship?`<div style="margin-top:14px">${addrBox({zip:b.zip||(demo()?'06236':M?.addr?.zip||''),a:b.a||(demo()?'서울 강남구 테헤란로 1':''),d:b.d||M?.addr?.d||''})}</div><label class="f">배송 요청사항<select name="memo"><option value="">없음</option><option>문 앞에 놓아 주세요</option><option>부재 시 경비실에 맡겨 주세요</option><option>배송 전에 연락해 주세요</option><option value="_">직접 적기</option></select></label><input name="memo2" maxlength="80" aria-label="배송 요청사항 직접 적기" hidden><label class="tick" style="margin-top:16px"><input type="checkbox" name="other"><span>받는 분이 달라요</span></label><div class="two t" data-other hidden style="margin-top:14px"><label class="f">받는 분<input name="tn" maxlength="30"></label><label class="f">받는 분 휴대폰<input name="tp" type="tel" inputmode="numeric" maxlength="13"></label></div>`:Q.how==='pickup'&&Q.seller.address?`<p class="k" style="margin-top:14px">받는 곳 <b style="color:var(--ink)">${h(Q.seller.address)}</b></p>`:''}
 <details class="more" ${b.w||b.c||b.e||b.x?'open':''}><summary>이메일, ${Q.stay?'요청사항':'남길 말'} 더 적기</summary><label class="f">이메일 <small>${Q.stay?'예약':'주문'} 안내를 받을 주소</small><input name="email" type="email" autocomplete="email" maxlength="120" value="${h(b.e||M?.email||'')}"></label><label class="f" style="margin-top:14px">${Q.stay?'요청사항':'판매자에게 남길 말'}<textarea name="ask" maxlength="300">${h(b.x??[b.w,b.c&&'카드 문구: '+b.c].filter(Boolean).join('\n'))}</textarea></label></details></section>
 ${perkBox()}${C.day?`<section><h2>오실 날짜와 시간</h2><p>${day(C.day)} ${h(C.time)}</p></section>`:''}
 <section><h2>결제 수단</h2>${off?`<p class="note" style="margin-bottom:14px">${{trial:'무료 공개 중인 홈페이지라 카드 결제가 아직 열리지 않았습니다.',account:'판매자가 카드 결제를 준비하고 있습니다.'}[Q.why]||'카드 결제를 준비하고 있습니다.'} 주문을 먼저 접수하면 판매자가 결제 방법을 안내합니다. 지금은 돈이 나가지 않습니다.</p>`:''}<div class="pick h">${ways.map(([k,l])=>`<label><input type="radio" name="m" value="${k}"${mine===k?' checked':''}>${l}</label>`).join('')}</div>${ways.some(w=>w[0]==='bank')?`<div data-bank ${mine==='bank'?'':'hidden'}><p class="note b" style="margin-top:14px">주문하면 입금할 계좌가 나옵니다. ${Q.stay?'내일까지':'이틀 안에'} 입금하지 않으면 주문이 취소됩니다.</p><label class="f" style="margin-top:14px">입금하는 분 <small>주문하는 분과 다르면</small><input name="payer" maxlength="30" autocomplete="off"></label><label class="f" style="margin-top:14px">현금영수증 번호 <small>선택</small><input name="cash" inputmode="numeric" maxlength="13" autocomplete="off" placeholder="휴대폰 번호나 사업자등록번호"></label></div>`:''}</section></div>
 <aside class="col"><section><h2>결제 금액</h2><div data-bill>${bill(Q)}</div><p class="err" role="alert">${h(Q.sold)}</p><button class="go" style="margin-top:18px">${label()}</button><p class="by">${label().endsWith('결제하기')?'결제':'주문'}하면 <button type="button" data-legal="use">이용약관</button>, <button type="button" data-legal="privacy">개인정보처리방침</button>, <button type="button" data-legal="refund">${policyName(Q)}</button>에 동의합니다.</p></section></aside>
 <div class="bar"><button class="go">${label()}</button></div></form>`
 $('[data-days]')?.addEventListener('click',()=>dates())
 perkOn()
 const f=$('form'),far=()=>{const z=f.zip?.value.trim();if(!z||!/^\d{5}$/.test(z)||demo()||!Q.farFee)return;if(far.z===z)return;far.z=z;ask({zip:z}).then(q=>{Q=q;paint()}).catch(e=>fault(e.message))},paint=()=>{$('[data-bill]').innerHTML=bill(Q);$$('.go').forEach(b=>b.textContent=label())}
 for(const i of $$('[type=tel]',f))i.oninput=()=>{const v=tel(i.value);if(v!==i.value&&/^\d{9,11}$/.test(i.value.replace(/\D/g,'')))i.value=v}
 if(both)$$('[name=how]',f).forEach(r=>r.onchange=()=>{C.how=r.value;C.b={...b,n:f.n.value,p:f.p.value,e:f.email.value,x:f.ask.value,...(f.a?{zip:f.zip.value,a:f.a.value,d:f.d.value}:{})};write().catch(e=>fault(e.message))})
 if(ship){addrOn(f,{pick:far,fail:fault});if(f.zip.value)far();f.other.onchange=()=>{$('[data-other]').hidden=!f.other.checked;if(f.other.checked)f.tn.focus()};f.memo.onchange=()=>{f.memo2.hidden=f.memo.value!=='_';if(!f.memo2.hidden)f.memo2.focus()}}
 for(const r of $$('[name=m]',f))r.onchange=()=>{const x=$('[data-bank]');C.m=r.value;if(x)x.hidden=r.value!=='bank';paint()}
 f.oninput=()=>{const e=$('.err');if(e&&!Q.sold)e.textContent=''}
 f.onsubmit=e=>{e.preventDefault();busy(e.submitter||$('.go'),()=>submit(f),'확인하는 중')}
}
function perkOn(){const x=$('[data-perk]');if(!x)return;const go=async set=>{const old=[C.cp,C.pt];set();try{Q=await ask($('[name=zip]')?.value?{zip:$('[name=zip]').value.trim()}:{});x.outerHTML=perkBox();perkOn();$('[data-bill]').innerHTML=bill(Q);$$('.go').forEach(b=>b.textContent=label())}catch(e){[C.cp,C.pt]=old;$('[data-pe]').textContent=e.message}}
 $('[name=cp]',x)?.addEventListener('change',e=>go(()=>{C.cp=e.target.value}));$('[name=pt]',x)?.addEventListener('change',e=>go(()=>{C.pt=Math.min(Q.perks.pt,Number(e.target.value.replace(/\D/g,''))||0)}));$('[data-all]',x)?.addEventListener('click',()=>go(()=>{C.pt=Q.perks.pt}))}
const label=()=>won(Q.total)+(Q.mode==='off'&&!Q.pays?.length?' 주문 접수하기':($('[name=m]:checked')?.value||C.m||Q.pays?.[0])==='bank'?' 주문하기':' 결제하기')
async function submit(f){
 const need=(i,m)=>{i.focus();throw Error(m)},no=v=>v.replace(/\D/g,'')
 if(Q.sold)throw Error(Q.sold)
 if(!f.n.value.trim())need(f.n,'이름을 적어 주세요.');if(!/^0\d{8,10}$/.test(no(f.p.value)))need(f.p,'휴대폰 번호를 확인해 주세요.')
 const mail=f.email.value.trim();if(mail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)){$('.more').open=true;need(f.email,'이메일 주소를 확인해 주세요. 비워 둬도 됩니다.')}
 let to=null;if(Q.how==='ship'){const at=addrOf(f);if(f.other.checked){if(!f.tn.value.trim())need(f.tn,'받는 분 이름을 적어 주세요.');if(!/^0\d{8,10}$/.test(no(f.tp.value)))need(f.tp,'받는 분 연락처를 확인해 주세요.')}
  to={...at,memo:f.memo.value==='_'?f.memo2.value:f.memo.value,...(f.other.checked?{n:f.tn.value,p:f.tp.value}:{})}}
 const cash=f.m.value==='bank'?no(f.cash.value):'';if(cash&&!/^\d{10,11}$/.test(cash))need(f.cash,'현금영수증 번호는 휴대폰 번호나 사업자등록번호로 적어 주세요.')
 if(f.m.value==='phone'&&!/^01\d{8,9}$/.test(no(f.p.value)))need(f.p,'휴대폰결제는 010으로 시작하는 번호로 주문해 주세요.')
 if(demo())return f.m.value==='bank'?demoDone(f.n.value.trim(),to,{state:'bank',label:'입금 대기',pay:null,bank:{bank:'견본은행',no:'000000000000',name:Q.seller.name,payer:f.payer.value.trim()||f.n.value.trim(),until:shift(ymd(new Date()),Q.stay?1:2)}}):demoPay(f.n.value.trim(),to)
 const r=await api({op:'place',key:C.k,g:C.g,s:C.s,how:C.how,to,total:Q.total,buyer:{n:f.n.value,p:f.p.value},email:mail,ask:f.ask?.value,when:C.b?.w,day:C.day,time:C.time,cp:C.cp||'',pt:C.pt||0,method:f.m.value,...(f.m.value==='bank'?{payer:f.payer.value,cash}:{}),agree:true})
 keep.set('gp-order-'+r.id,r.token);keep.set('gp-cart',null);if(/^gp-mall-[\w-]+$/.test(C.mall||''))try{localStorage.removeItem(C.mall)}catch{}history.replaceState(null,'','/buy.html?o='+r.id)
 if(r.pay)return payWindow(r.pay)
 return view(r.id,r.token)
}
function demoPay(name,to){
 const cell=$('[name=m]:checked')?.value==='phone',d=document.createElement('dialog');d.innerHTML=`<div class="in"><h2>${cell?'휴대폰결제 창':'카드사 결제창'}</h2><p class="note b">실제 홈페이지에서는 여기에서 ${cell?'통신사를 고르고 인증하는 화면이':'카드사나 카카오페이, 네이버페이 결제창이'} 열립니다.</p><p style="margin:18px 0 4px" class="k">${h(Q.seller.name)}</p><p style="font-size:28px;font-weight:750;letter-spacing:-.04em">${won(Q.total)}</p><button class="go" style="margin-top:20px">결제된 화면 보기</button><button style="width:100%;margin-top:8px" data-x>닫기</button></div>`;document.body.append(d);d.showModal();d.onclose=()=>d.remove();$('[data-x]',d).onclick=()=>d.close()
 $('.go',d).onclick=()=>{d.close();demoDone(name,to,{state:'paid',label:'결제 완료',pay:{method:Object.fromEntries(WAY)[$('[name=m]:checked')?.value]||'신용카드',name:'견본',num:'',at:new Date().toISOString()}})}
}
function demoDone(name,to,x){draw({...Q,id:'S000000-SAMPLE',at:new Date().toISOString(),type:Q.stay?'stay':Q.how==='none'?'pass':'cart',refunded:0,buyer:{n:name,p:''},to:to?{...to,n:to.n||name}:null,refunds:[],can:{},track:null,claim:null,...x},'')}
async function payWindow(p){
 if(p.go){location.href=p.go;return new Promise(()=>{})} // 휴대폰결제는 페이앱 화면으로 옮겨 간다
 if(p.mock){location.href=p.mock;return new Promise(()=>{})}
 // 페이플 공식 예제와 같은 순서로 jQuery 다음에 결제창 스크립트를 부른다
 const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('결제창을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'));document.head.append(s)})
 if(!window.PaypleCpayAuthCheck){if(!window.jQuery)await load('https://ajax.googleapis.com/ajax/libs/jquery/3.4.1/jquery.min.js');await load(p.script)}
 if(!window.PaypleCpayAuthCheck)throw Error('결제창을 열지 못했습니다. 새로고침 후 다시 시도해 주세요.')
 window.PaypleCpayAuthCheck(p.form)
}

// ---- 주문 확인
let timer
async function view(id,token){draw(await api({op:'view',id,token}),token)}
const STEPS={ship:[['paid','결제 완료'],['ready','상품 준비'],['sent','배송 중'],['done','배송 완료']],pickup:[['paid','결제 완료'],['ready','상품 준비'],['done','전달 완료']],stay:[['paid','결제 완료'],['ready','예약 확정'],['closed','이용 완료']],pass:[['paid','결제 완료'],['ready','판매자 확인'],['closed','확정']]}
function draw(o,token){
 foot(o.seller)
 legalKey=()=>o.id==='S000000-SAMPLE'?'':o.key||C?.k||''
 clearTimeout(timer);home(o.seller.name,o.url);document.title='주문 '+o.id
 const kind=o.type==='stay'?'stay':o.how==='none'?'pass':o.how,S=STEPS[kind],at=Math.max(-1,...S.map(([k],i)=>k===o.state?i:-1)),done=o.state==='closed'?S.length-1:at,goods=o.type==='cart'
 const title=o.paying?'결제를 확인하고 있습니다':{wait:'결제가 끝나지 않았습니다',asked:'주문을 접수했습니다',bank:'입금해 주세요',cancelled:o.lapsed?'입금 기한이 지나 취소됐습니다':'취소한 주문입니다'}[o.state]||(o.claim?(['sent','done'].includes(o.state)?'반품':'취소')+' 요청을 확인하고 있습니다':o.state==='paid'?o.type==='stay'?'예약이 결제됐습니다':'주문이 완료됐습니다':o.label)
 app.innerHTML=`<div class="one col">${o.id==='S000000-SAMPLE'?'<p class="note b">견본 화면입니다. 실제 주문이 아닙니다.</p>':o.test?'<p class="note">시험용 주문입니다. 실제로 결제되지 않았습니다.</p>':''}<h1 style="margin-bottom:6px">${h(title)}</h1>
 ${o.fail&&o.can.pay?`<p class="note" role="alert">결제되지 않았습니다. ${h(o.fail)}</p>`:''}
 ${o.bank?`<section class="dep"><p class="k">입금할 금액</p><p class="big">${won(o.total)}</p><dl><div><dt>계좌</dt><dd>${h(o.bank.bank)} ${h(o.bank.no)}</dd></div><div><dt>예금주</dt><dd>${h(o.bank.name)}</dd></div><div><dt>입금하는 분</dt><dd>${h(o.bank.payer)}</dd></div><div><dt>입금 기한</dt><dd>${day(o.bank.until)}까지</dd></div></dl><button type="button" class="go" data-acct style="margin-top:16px">계좌번호 복사</button><p style="margin-top:12px"><small>입금하는 분 이름이 다르면 확인이 늦어질 수 있습니다. 판매자가 입금을 확인하면 이 화면이 결제 완료로 바뀝니다.</small></p></section>`:''}${o.lapsed?`<p class="note">이미 입금했다면 ${h(o.seller.name)}에 연락해 주세요.${o.seller.phone?' '+h(tel(o.seller.phone)):''}</p>`:''}
 <section><dl><div><dt>주문 번호</dt><dd>${h(o.id)}</dd></div><div><dt>주문 시각</dt><dd>${time(o.at)}</dd></div>${o.pay?`<div><dt>결제</dt><dd>${h([o.pay.method,o.pay.name,(o.pay.num||'').slice(-4)].filter(Boolean).join(' '))}</dd></div>`:''}${o.refunded?`<div><dt>환불한 금액</dt><dd>${won(o.refunded)}</dd></div>`:''}</dl>${o.pay&&o.state!=='cancelled'&&!o.hub?`<ol class="step" style="margin-top:22px">${S.map(([,l],i)=>`<li class="${i<=done?'on':''}">${l}</li>`).join('')}</ol>`:''}
 ${o.state==='asked'?`<p style="margin-top:14px">${h(o.seller.name)}에서 결제 방법을 안내해 드립니다. 아직 결제되지 않았습니다.</p>`:''}${o.paying?'<p style="margin-top:14px">결제 결과를 확인하는 중입니다. 다시 결제하지 말고 잠시 기다려 주세요.</p>':''}
 ${o.track?`<p style="margin-top:16px"><b>${h(o.track.co)}</b> ${h(o.track.no)}</p>`:''}${o.claim?`<p class="note" style="margin-top:16px">판매자가 확인하고 있습니다. 이유: ${h(o.claim.reason)}</p>`:''}
 <p class="err" role="alert"></p>${o.hub?`<p style="margin-top:14px">${o.pay&&o.state!=='cancelled'?'진행과 배송, 취소는 '+h(o.hub)+'의 거래 화면에서 이어집니다.':''}</p>`:''}<div class="acts">${o.hub&&o.pay?`<a class="btn go" href="${h(o.url)}">거래 화면으로 가기</a>`:''}${o.can.pay&&o.pays?.length?'<button class="go" data-pay>'+won(o.total)+' 결제하기</button>':''}${o.can.confirm?'<button data-act="confirm">구매 확정</button>':''}${o.can.cancel?`<button data-cancel>${['sent','done'].includes(o.state)?'반품 요청':o.type==='stay'?'예약 취소 요청':'주문 취소'}</button>`:''}${o.can.drop?'<button data-act="drop">주문 취소</button>':''}${o.trace?`<a class="btn ${o.state==='sent'?'go':''}" target="_blank" rel="noopener noreferrer" href="${h(o.trace)}">배송 조회</a>`:''}${o.pay?.receipt?`<a class="btn" target="_blank" rel="noopener noreferrer" href="${h(o.pay.receipt)}">매출전표</a>`:''}${o.url&&!(o.hub&&o.pay)?`<a class="btn" href="${h(o.url)}">${o.hub?'거래 화면으로 돌아가기':'홈페이지로 돌아가기'}</a>`:''}</div>${o.can.confirm?'<p style="margin-top:12px"><small>상품을 잘 받았다면 눌러 주세요. 확정한 뒤에는 이 화면에서 반품을 요청할 수 없습니다.'+(o.closeAt?' 누르지 않아도 '+day(o.closeAt)+'에 확정됩니다.':'')+'</small></p>':''}</section>
 <section><h2>${o.type==='stay'?'예약 내용':'주문 상품'}</h2>${o.lines.map((l,i)=>item(l)+revLine(o,i,token)).join('')}<div style="border-top:1px solid var(--line);margin-top:14px;padding-top:16px">${bill(o).replace('결제할 금액',o.pay?'결제한 금액':o.state==='cancelled'?'주문 금액':'결제할 금액')}</div></section>${stay(o.stay)}${o.visit?`<section><h2>오실 날짜와 시간</h2><p><b>${day(o.visit.d)} ${h(o.visit.t)}</b></p><p class="k">판매자가 확인하면 예약이 확정됩니다.</p></section>`:''}${o.earn&&o.pay?`<p class="note b">구매가 확정되면 적립금 ${won(o.earn)}을 드립니다.</p>`:''}
 ${o.to?`<section><h2>받는 곳</h2><p><b>${h(o.to.n)}</b> ${h(tel(o.to.p))}</p><p>(${h(o.to.zip)}) ${h(o.to.a)} ${h(o.to.d)}</p>${o.to.memo?`<p class="k">${h(o.to.memo)}</p>`:''}</section>`:''}${o.ask?`<section><h2>남긴 말</h2><p>${h(o.ask).replace(/\n/g,'<br>')}</p></section>`:''}${o.own?`<p style="text-align:center"><a class="in-l" href="/member.html?s=${h(o.key)}#/orders">내 주문 모두 보기</a></p>`:o.mem&&token&&o.id!=='S000000-SAMPLE'?`<section><h2 style="margin-bottom:6px">회원가입하고 주문을 모아 보세요</h2><p class="k">주문 번호를 적어 두지 않아도 배송과 환불을 볼 수 있습니다.</p><div class="acts"><a class="btn" href="/member.html?s=${h(o.key)}&o=${h(o.id)}#/join">회원가입</a><a class="btn" href="/member.html?s=${h(o.key)}&o=${h(o.id)}#/login">로그인</a></div></section>`:''}${helpBox(o)}</div>`
 scrollTo(0,0)
 $('[data-pay]')?.addEventListener('click',e=>chooseWay(o,token))
 $('[data-acct]')?.addEventListener('click',e=>navigator.clipboard.writeText(o.bank.no).then(()=>{e.target.textContent='복사했습니다'},()=>{e.target.textContent=o.bank.no}))
 for(const b of $$('[data-act]'))b.onclick=()=>{if(confirm(b.dataset.act==='confirm'?'구매를 확정할까요?':'주문을 취소할까요?'))busy(b,async()=>draw(await api({op:'act',act:b.dataset.act,id:o.id,token}),token))}
 $('[data-cancel]')?.addEventListener('click',()=>why(o,token));$$('[data-rev]').forEach(b=>b.onclick=()=>review(o,+b.dataset.rev,token))
 if(new URLSearchParams(location.search).has('rv')&&o.write&&token){history.replaceState(null,'','/buy.html?o='+encodeURIComponent(o.id));const i=o.lines.findIndex((l,i)=>!o.reviews?.[i]);if(i>=0)review(o,i,token)}
 if(o.state==='bank'&&token)timer=setTimeout(async function look(){if(!document.hidden){const n=await api({op:'view',id:o.id,token}).catch(()=>null);if(n&&n.state!==o.state)return draw(n,token)}timer=setTimeout(look,20000)},20000)
 if(o.paying)timer=setTimeout(function look(){if(document.hidden)timer=setTimeout(look,5000);else view(o.id,token).catch(()=>{timer=setTimeout(look,5000)})},5000)
}
// ---- 후기
const STAR='<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="m10 1.600 2.600 5.300 5.800.800-4.200 4.100 1 5.800L10 14.900l-5.200 2.700 1-5.800L1.600 7.700l5.800-.8z"/></svg>'
const revLine=(o,i,token)=>{const r=o.reviews?.[i];if(!token||!o.write&&!r)return '';return `<div class="rvl">${r?`<span class="st" aria-label="별 ${r.star}개">${STAR.repeat(r.star)}</span><p>${h(r.off?'가린 후기입니다. 까닭: '+r.off:r.text)}</p>${r.off?'':`<button type="button" data-rev="${i}">후기 고치기</button>`}`:`<button type="button" data-rev="${i}">후기 쓰기</button>`}</div>`}
const shrink=f=>new Promise((ok,no)=>{const u=URL.createObjectURL(f),i=new Image;i.onload=()=>{const k=Math.min(1,1280/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.85))};i.onerror=()=>no(Error('사진을 읽지 못했습니다. 다른 사진을 골라 주세요.'));i.src=u})
function review(o,i,token){
 const old=o.reviews?.[i],l=o.lines[i];let star=old?.star||0,pics=[...(old?.pics||[])]
 const d=box(`<h2>후기 ${old?'고치기':'쓰기'}</h2><p><b>${h(l.n)}</b> <span class="k">${h(l.o)}</span></p><div class="stars" role="radiogroup" aria-label="별점">${[1,2,3,4,5].map(n=>`<button type="button" role="radio" data-n="${n}" aria-label="별 ${n}개">${STAR.replaceAll('22','36')}</button>`).join('')}</div><textarea name="t" maxlength="1000" aria-label="후기" placeholder="써 보니 어떤지 다섯 글자 이상 적어 주세요.">${h(old?.text||'')}</textarea><div class="phr"></div><p class="k" style="margin-top:10px">이름은 가운데를 가리고 보입니다. 언제든 고치거나 지울 수 있습니다.</p><p class="err" role="alert"></p><button class="go" style="margin-top:14px">${old?'고치기':'후기 올리기'}</button><button type="button" data-x style="width:100%;margin-top:8px">닫기</button>${old?'<button type="button" class="link" data-del style="width:100%">후기 지우기</button>':''}`)
 const err=m=>$('.err',d).textContent=m,paint=()=>{$$('[data-n]',d).forEach(b=>{b.classList.toggle('on',+b.dataset.n<=star);b.setAttribute('aria-checked',+b.dataset.n===star)});$('.phr',d).innerHTML=pics.map((k,j)=>`<span><img src="/api/shop?pic=${h(k)}" alt=""><button type="button" data-rm="${j}" aria-label="사진 빼기">✕</button></span>`).join('')+(pics.length<5?'<label class="btn">사진 넣기<input type="file" accept="image/*" multiple hidden></label>':'');$$('[data-rm]',d).forEach(b=>b.onclick=()=>{pics.splice(+b.dataset.rm,1);paint()});const f=$('input[type=file]',d);if(f)f.onchange=async()=>{const L=[...f.files].slice(0,5-pics.length),lb=f.closest('label');err('');lb.firstChild.textContent='올리는 중';try{for(const x of L)pics.push((await api({op:'pic',id:o.id,token,src:await shrink(x)})).id)}catch(x){err(x.message)}paint()}}
 paint();$$('[data-n]',d).forEach(b=>b.onclick=()=>{star=+b.dataset.n;paint()});const send=(b,p)=>busy(b,async()=>{try{const v=await api({op:'review',id:o.id,token,i,...p});d.close();draw(v,token);if(v.paid)box(`<h2>고맙습니다</h2><p>적립금 ${won(v.paid)}을 드렸습니다.</p><button class="go" style="margin-top:18px">확인</button>`)}catch(x){err(x.message)}})
 $('form',d).onsubmit=e=>{e.preventDefault();if(!star)return err('별점을 골라 주세요.');if($('textarea',d).value.trim().length<5)return err('후기를 다섯 글자 이상 적어 주세요.');send($('.go',d),{star,text:$('textarea',d).value,pics})};$('[data-del]',d)?.addEventListener('click',e=>{if(confirm('후기를 지울까요?'))send(e.target,{act:'erase'})})
}
function box(html){const d=document.createElement('dialog');d.innerHTML='<form class="in" method="dialog">'+html+'</form>';document.body.append(d);d.showModal();d.onclose=()=>d.remove();$('[data-x]',d)?.addEventListener('click',()=>d.close());return d}
function chooseWay(o,token){const d=box(`<h2>결제 수단</h2><div class="pick">${WAY.filter(w=>o.pays.includes(w[0])).map(([k,l],i)=>`<label><input type="radio" name="m" value="${k}"${i?'':' checked'}>${l}</label>`).join('')}</div><p class="err" role="alert"></p><button class="go" style="margin-top:18px">${won(o.total)} 결제하기</button><button type="button" data-x style="width:100%;margin-top:8px">닫기</button>`);$('form',d).onsubmit=e=>{e.preventDefault();const m=$('form',d).m.value;busy($('.go',d),async()=>{try{await payWindow((await api({op:'pay',id:o.id,token,method:m})).pay)}catch(x){$('.err',d).textContent=x.message}})}}
function why(o,token){const cash=o.can.back,cell=o.pay?.way==='phone',now=o.state==='paid'&&o.type==='cart'&&!cash,back=['sent','done'].includes(o.state),d=box(`<h2>${back?'반품을 요청할까요?':'취소할까요?'}</h2><p>${now?'판매자가 준비를 시작하기 전이라 바로 취소됩니다. '+(cell?'휴대폰 요금에서 빠집니다.':'카드 결제는 카드사에 따라 3~5일 안에 취소됩니다.'):'판매자가 확인한 뒤 처리합니다. 환불 안내에 따라 금액이 달라질 수 있습니다.'}${cash?cell?' 휴대폰결제는 결제한 달이 지나면 취소할 수 없어 적어 주신 계좌로 돌려드립니다.':' 무통장입금은 적어 주신 계좌로 돌려드립니다.':''}</p><label class="f" style="margin-top:16px">이유<textarea name="r" required maxlength="200"></textarea></label>${cash?'<div class="two" style="margin-top:14px"><label class="f" style="margin-top:0">돌려받을 은행<input name="bk" maxlength="20" required></label><label class="f" style="margin-top:0">예금주<input name="bn" maxlength="30" required></label></div><label class="f" style="margin-top:14px">계좌번호<input name="ba" inputmode="numeric" maxlength="24" autocomplete="off" required></label>':''}<p class="err" role="alert"></p><button class="go" style="margin-top:16px">${now?'취소하기':'요청 보내기'}</button><button type="button" data-x style="width:100%;margin-top:8px">닫기</button>`);$('form',d).onsubmit=e=>{e.preventDefault();const F=$('form',d),r=F.r.value.trim();if(!r){$('.err',d).textContent='이유를 적어 주세요.';return}const back=cash?{bank:F.bk.value,no:F.ba.value,name:F.bn.value}:undefined;busy($('.go',d),async()=>{try{const v=await api({op:'act',act:'cancel',id:o.id,token,reason:r,back});d.close();draw(v,token)}catch(x){$('.err',d).textContent=x.message}},'처리하는 중')}}
// ---- 주문 조회
function lookup(id=''){
 home('구조픽','/');document.title='주문 조회'
 app.innerHTML=`<div class="one"><h1>주문 조회</h1><section><form><label class="f">주문 번호<input name="id" required maxlength="20" autocapitalize="characters" autocomplete="off" placeholder="S로 시작하는 번호" value="${h(id)}"></label><label class="f">휴대폰 번호<input name="p" type="tel" inputmode="numeric" autocomplete="tel" required maxlength="13" placeholder="주문할 때 적은 번호"></label><p class="err" role="alert"></p><button class="go" style="margin-top:20px">조회하기</button></form></section></div>`
 $('form').onsubmit=e=>{e.preventDefault();const f=e.target;busy($('.go'),async()=>{const r=await api({op:'find',id:f.id.value,phone:f.p.value});keep.set('gp-order-'+r.id,r.token);history.replaceState(null,'','/buy.html?o='+r.id);await view(r.id,r.token)},'찾는 중')}
}
async function init(){
 const P=new URLSearchParams(location.search),tail=location.hash.slice(1),id=P.get('o')
 if(id){
  const token=tail||keep.get('gp-order-'+id);if(tail){keep.set('gp-order-'+id,tail);history.replaceState(null,'','/buy.html?o='+encodeURIComponent(id))}
  if(!token)return lookup(id);try{return await view(id,token)}catch(e){if(e.status===403)return lookup(id);throw e}
 }
 // 담은 상품과 적어 둔 이름은 주소에 남기지 않고 이 창에만 둔다
 if(tail){try{C=from64(tail)}catch{return stop('주문 내용을 읽지 못했습니다','홈페이지에서 다시 담아 주세요.')}keep.set('gp-cart',C);history.replaceState(null,'','/buy.html?cart=1')}else if(P.has('cart'))C=keep.get('gp-cart')
 if(C)return write()
 return lookup()
}
let legalKey=()=>C?.k||'';legalOn(document.body,()=>legalKey())
init().catch(e=>stop('주문을 진행할 수 없습니다',e.message,document.referrer.startsWith(location.origin+'/site/')?document.referrer:''))
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
