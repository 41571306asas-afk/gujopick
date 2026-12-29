// 고객 홈페이지에서 넘어온 주문서, 결제, 주문 조회. 금액과 주문 상태는 모두 서버(/api/shop)가 정하고 여기서는 보여 주기만 한다.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],app=$('#app')
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),won=n=>Number(n||0).toLocaleString('ko-KR')+'원'
const day=v=>{const d=new Date(v+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일 ('+'일월화수목금토'[d.getUTCDay()]+')'},time=v=>new Date(v).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})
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
const sellerBox=(s,rule)=>`<section class="sell"><h2 style="color:var(--ink)">판매자와 환불 안내</h2><p>${h([s.name&&'상호 '+s.name,s.owner&&'대표 '+s.owner,s.reg?'사업자등록번호 '+s.reg:'사업자등록번호를 적지 않은 판매자',s.mail&&'통신판매업신고 '+s.mail,s.address,s.phone&&'연락처 '+tel(s.phone),s.email].filter(Boolean).join(' · '))}</p>${rule?`<p>${h(rule).replace(/\n/g,'<br>')}</p>`:''}<p>구조픽(애디랩컴퍼니)은 통신판매중개자이며 거래 당사자가 아닙니다. 상품과 배송, 교환과 환불은 판매자가 책임집니다.</p></section>`

// ---- 주문서
let C,Q
const demo=()=>!!C.demo
let cell // 휴대폰결제를 열었는지. 구조픽 운영자가 열기 전에는 견본에도 보이지 않는다
async function ask(extra={}){
 if(!demo())return api({op:'quote',key:C.k,g:C.g,s:C.s,how:C.how,...extra})
 cell??=await api({op:'ways'}).then(v=>v.phone===true,()=>false)
 // 견본: 서버에 물어볼 홈페이지가 없으므로 화면에서 받은 금액으로 보여 준다
 const lines=C.g?C.g.map(([n,o,q,p,k])=>({n,o:o||'',q,p,k:/^https?:\/\//.test(k||'')?k:''})):[{n:C.s.r||'독채',o:Math.round((Date.parse(C.s.b)-Date.parse(C.s.a))/864e5)+'박',q:1,p:C.won,k:''}],sum=lines.reduce((n,l)=>n+l.p*l.q,0),how=C.s||!C.ship?'none':C.how||'ship',cut=C.g&&C.won&&C.won<sum?C.won-sum:0,ship=how!=='ship'||C.free&&sum>=C.free?0:C.fee
 return {lines,deals:cut?[{label:'묶음 할인',won:cut}]:[],sum:sum+cut,how,ship,far:0,total:sum+cut+ship,mode:'demo',why:'',sold:'',pays:WAY.map(w=>w[0]).filter(k=>k!=='phone'||cell),ways:{ship:how!=='none',pickup:false},stay:C.s?{room:C.s.r,a:C.s.a,b:C.s.b,guests:C.s.g}:null,seller:{name:C.shop||'견본 매장',owner:'홍길동',reg:'000-00-00000',address:'서울시 예시구 견본로 1',phone:'02-000-0000'},rule:'받은 날부터 7일 안에 교환하거나 반품할 수 있습니다.',url:C.back||''}
}
// 숙소 날짜 고르기: 홈페이지에서 날짜를 고르지 않았거나 날짜를 바꾸려는 손님
const ymd=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),shift=(v,n)=>{const d=new Date(v+'T12:00:00');d.setDate(d.getDate()+n);return ymd(d)}
function dates(msg=''){
 const s=C.s,today=ymd(new Date()),R=C.rooms||[],_=C.shop&&home(C.shop,C.back||''),n=Math.max(1,s.n||1),a=s.a||shift(today,1),b=s.a?s.b:shift(a,n);document.title='날짜 고르기'
 app.innerHTML=`${demo()?'<p class="note b" style="margin-bottom:16px">견본에서 보는 예약 화면입니다. 실제로 예약되지 않습니다.</p>':''}<h1>언제 묵으시나요?</h1><form class="wrap" novalidate style="display:block;max-width:560px"><section>${R.length?`<label class="f">객실<select name="r">${R.map(([t,p])=>`<option value="${h(t)}"${t===s.r?' selected':''}>${h(t)}, 하룻밤 ${won(p)}</option>`).join('')}</select></label>`:s.r?`<p style="margin:0"><b>${h(s.r)}</b></p>`:''}<div class="two t" style="margin-top:14px"><label class="f">들어오는 날<input type="date" name="a" min="${today}" value="${a}" required></label><label class="f">나가는 날<input type="date" name="b" min="${shift(a,1)}" value="${b}" required></label></div><p class="err" role="alert">${h(msg)}</p><button class="go" style="width:100%;margin-top:14px">다음</button></section></form>`
 const f=$('form');f.a.onchange=()=>{if(!f.a.value)return;f.b.min=shift(f.a.value,1);if(!f.b.value||f.b.value<=f.a.value)f.b.value=shift(f.a.value,1)}
 f.onsubmit=async e=>{e.preventDefault();const x=f.a.value,y=f.b.value;if(!x||!y||y<=x)return dates('들어오는 날과 나가는 날을 확인해 주세요.');C.s={...s,r:f.r?f.r.value:s.r,a:x,b:y};if(demo()&&R.length)C.won=(R.find(r=>r[0]===C.s.r)||R[0])[1]*Math.round((Date.parse(y)-Date.parse(x))/864e5)
  const g=$('.go');g.disabled=true;try{const q=await ask();if(q.sold)return dates(q.sold);keep.set('gp-cart',C);await write()}catch(x){dates(x.message)}}
}
async function write(){
 if(C.s&&!C.s.a)return dates()
 Q=await ask();const M=Q.me,b=demo()?{n:'홍길동',p:'01000000000',...C.b}:{...(M?{n:M.name,p:M.phone,a:M.addr?.a}:{}),...C.b};home(Q.seller.name,Q.url)
 const off=Q.mode==='off'&&!Q.pays?.length,ways=off?WAY.filter(w=>!['phone','bank'].includes(w[0])):WAY.filter(w=>Q.pays.includes(w[0])),mine=ways.some(w=>w[0]===C.m)?C.m:ways[0][0],ship=Q.how==='ship',both=Q.ways.ship&&Q.ways.pickup
 app.innerHTML=`${demo()?'<p class="note b" style="margin-bottom:16px">견본에서 보는 주문 화면입니다. 실제로 주문되거나 결제되지 않습니다.</p>':Q.mode==='mock'?'<p class="note" style="margin-bottom:16px">시험용 화면입니다. 모의 결제창이 열리고 실제로 결제되지 않습니다.</p>':''}<h1>${Q.stay?'예약하고 결제하기':'주문하고 결제하기'}</h1><form class="wrap" novalidate><div class="col">
 <section><h2>${Q.stay?'예약 내용':'주문 상품'}</h2>${Q.lines.map(item).join('')}</section>${stay(Q.stay).replace('</dl></section>',C.rooms||!demo()?'</dl><button type="button" data-days style="margin-top:12px">날짜 바꾸기</button></section>':'</dl></section>')}
 <section><h2>${Q.stay?'예약하는 분':'주문하는 분'}</h2>${M?`<p class="k" style="margin:-8px 0 14px">${h(M.name)} 회원으로 로그인했습니다.</p>`:Q.mem&&!demo()?`<p class="k" style="margin:-8px 0 14px">회원이면 <a class="in-l" style="min-height:0" href="/member.html?s=${h(C.k)}&back=cart#/login">로그인</a>하고 저장한 주소를 쓰세요.</p>`:''}<div class="two t"><label class="f">이름<input name="n" autocomplete="name" required maxlength="30" value="${h(b.n)}"></label><label class="f">휴대폰<input name="p" type="tel" inputmode="numeric" autocomplete="tel" required maxlength="13" placeholder="010-0000-0000" value="${h(tel(b.p))}"></label></div><label class="f" style="margin-top:14px">이메일 <small>선택, ${Q.stay?'예약':'주문'} 안내를 받을 주소</small><input name="email" type="email" autocomplete="email" maxlength="120" value="${h(b.e||M?.email||'')}"></label>${ship?'':`<label class="f" style="margin-top:14px">${Q.stay?'요청사항':'남길 말'} <small>선택</small><textarea name="ask" maxlength="300">${h([b.w,b.c&&'카드 문구: '+b.c].filter(Boolean).join('\n'))}</textarea></label>`}</section>
 ${both?`<section><h2>받는 방법</h2><div class="pick h" style="grid-template-columns:1fr 1fr"><label><input type="radio" name="how" value="ship"${ship?' checked':''}>${Q.stay?'':'배송'}</label><label><input type="radio" name="how" value="pickup"${ship?'':' checked'}>직접 받기</label></div></section>`:''}
 ${ship?`<section data-ship><h2>받는 곳</h2><div class="zip"><label class="f">우편번호<input name="zip" inputmode="numeric" autocomplete="postal-code" required maxlength="5" placeholder="숫자 다섯 자리" value="${demo()?'06236':h(M?.addr?.zip||'')}"></label><button type="button" data-zip>주소 찾기</button></div><label class="f">주소<input name="a" autocomplete="address-line1" required maxlength="120" value="${h(b.a||(demo()?'서울 강남구 테헤란로 1':''))}"></label><label class="f">상세 주소<input name="d" autocomplete="address-line2" maxlength="80" placeholder="동, 호수" value="${h(M?.addr?.d||'')}"></label><label class="tick" style="margin-top:16px"><input type="checkbox" name="other"><span>받는 분이 달라요</span></label><div class="two t" data-other hidden style="margin-top:14px"><label class="f">받는 분<input name="tn" maxlength="30"></label><label class="f">받는 분 휴대폰<input name="tp" type="tel" inputmode="numeric" maxlength="13"></label></div><label class="f">배송 요청사항 <small>선택</small><select name="memo"><option value="">없음</option><option>문 앞에 놓아 주세요</option><option>부재 시 경비실에 맡겨 주세요</option><option>배송 전에 연락해 주세요</option><option value="_">직접 적기</option></select></label><input name="memo2" maxlength="80" aria-label="배송 요청사항 직접 적기" hidden><label class="f">판매자에게 남길 말 <small>선택</small><textarea name="ask" maxlength="300">${h([b.w,b.c&&'카드 문구: '+b.c].filter(Boolean).join('\n'))}</textarea></label></section>`:''}
 <section><h2>결제 수단</h2>${off?`<p class="note" style="margin-bottom:14px">${{trial:'무료 공개 중인 홈페이지라 카드 결제가 아직 열리지 않았습니다.',account:'판매자가 카드 결제를 준비하고 있습니다.'}[Q.why]||'카드 결제를 준비하고 있습니다.'} 주문을 먼저 접수하면 판매자가 결제 방법을 안내합니다. 지금은 돈이 나가지 않습니다.</p>`:''}<div class="pick h">${ways.map(([k,l])=>`<label><input type="radio" name="m" value="${k}"${mine===k?' checked':''}>${l}</label>`).join('')}</div>${ways.some(w=>w[0]==='bank')?`<div data-bank ${mine==='bank'?'':'hidden'}><p class="note b" style="margin-top:14px">주문하면 입금할 계좌가 나옵니다. ${Q.stay?'내일까지':'이틀 안에'} 입금하지 않으면 주문이 취소됩니다.</p><label class="f" style="margin-top:14px">입금하는 분 <small>주문하는 분과 다르면</small><input name="payer" maxlength="30" autocomplete="off"></label><label class="f" style="margin-top:14px">현금영수증 번호 <small>선택</small><input name="cash" inputmode="numeric" maxlength="13" autocomplete="off" placeholder="휴대폰 번호나 사업자등록번호"></label></div>`:''}</section>
 ${sellerBox(Q.seller,Q.rule)}</div>
 <aside class="col"><section><h2>결제 금액</h2><div data-bill>${bill(Q)}</div></section><section><label class="tick"><input type="checkbox" name="agree" required><span>주문 내용과 환불 안내를 확인했고, 주문 처리와 ${ship?'배송을':Q.type==='pass'?'이용 안내를':'주문 안내를'} 위해 이름, 연락처${ship?', 주소':''}를 ${h(Q.seller.name||'판매자')}에 전달하는 데 동의합니다.</span></label><p class="err" role="alert">${h(Q.sold)}</p><button class="go" style="margin-top:18px">${label()}</button></section></aside>
 <div class="bar"><button class="go">${label()}</button></div></form>`
 $('[data-days]')?.addEventListener('click',()=>dates())
 const f=$('form'),far=()=>{const z=f.zip?.value.trim();if(!z||!/^\d{5}$/.test(z)||demo()||!Q.farFee)return;if(far.z===z)return;far.z=z;ask({zip:z}).then(q=>{Q=q;paint()}).catch(e=>fault(e.message))},paint=()=>{$('[data-bill]').innerHTML=bill(Q);$$('.go').forEach(b=>b.textContent=label())}
 for(const i of $$('[type=tel]',f))i.oninput=()=>{const v=tel(i.value);if(v!==i.value&&/^\d{9,11}$/.test(i.value.replace(/\D/g,'')))i.value=v}
 if(both)$$('[name=how]',f).forEach(r=>r.onchange=()=>{C.how=r.value;C.b={...b,n:f.n.value,p:f.p.value,e:f.email.value};write().catch(e=>fault(e.message))})
 if(ship){f.zip.onblur=far;$('[data-zip]').onclick=e=>busy(e.target,()=>findZip(f,far));f.other.onchange=()=>{$('[data-other]').hidden=!f.other.checked;if(f.other.checked)f.tn.focus()};f.memo.onchange=()=>{f.memo2.hidden=f.memo.value!=='_';if(!f.memo2.hidden)f.memo2.focus()}}
 for(const r of $$('[name=m]',f))r.onchange=()=>{const x=$('[data-bank]');C.m=r.value;if(x)x.hidden=r.value!=='bank';paint()}
 f.oninput=()=>{const e=$('.err');if(e&&!Q.sold)e.textContent=''}
 f.onsubmit=e=>{e.preventDefault();busy(e.submitter||$('.go'),()=>submit(f),'확인하는 중')}
}
const label=()=>won(Q.total)+(Q.mode==='off'&&!Q.pays?.length?' 주문 접수하기':($('[name=m]:checked')?.value||C.m||Q.pays?.[0])==='bank'?' 주문하기':' 결제하기')
async function submit(f){
 const need=(i,m)=>{i.focus();throw Error(m)},no=v=>v.replace(/\D/g,'')
 if(Q.sold)throw Error(Q.sold)
 if(!f.n.value.trim())need(f.n,'이름을 적어 주세요.');if(!/^0\d{8,10}$/.test(no(f.p.value)))need(f.p,'휴대폰 번호를 확인해 주세요.')
 const mail=f.email.value.trim();if(mail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail))need(f.email,'이메일 주소를 확인해 주세요. 비워 둬도 됩니다.')
 let to=null;if(Q.how==='ship'){if(!/^\d{5}$/.test(f.zip.value.trim()))need(f.zip,'주소 찾기를 눌러 우편번호를 넣어 주세요.');if(f.a.value.trim().length<5)need(f.a,'받는 주소를 적어 주세요.');if(f.other.checked){if(!f.tn.value.trim())need(f.tn,'받는 분 이름을 적어 주세요.');if(!/^0\d{8,10}$/.test(no(f.tp.value)))need(f.tp,'받는 분 연락처를 확인해 주세요.')}
  to={zip:f.zip.value.trim(),a:f.a.value,d:f.d.value,memo:f.memo.value==='_'?f.memo2.value:f.memo.value,...(f.other.checked?{n:f.tn.value,p:f.tp.value}:{})}}
 const cash=f.m.value==='bank'?no(f.cash.value):'';if(cash&&!/^\d{10,11}$/.test(cash))need(f.cash,'현금영수증 번호는 휴대폰 번호나 사업자등록번호로 적어 주세요.')
 if(f.m.value==='phone'&&!/^01\d{8,9}$/.test(no(f.p.value)))need(f.p,'휴대폰결제는 010으로 시작하는 번호로 주문해 주세요.')
 if(!f.agree.checked)need(f.agree,'주문 내용 확인과 정보 전달에 동의해 주세요.')
 if(demo())return f.m.value==='bank'?demoDone(f.n.value.trim(),to,{state:'bank',label:'입금 대기',pay:null,bank:{bank:'견본은행',no:'000000000000',name:Q.seller.name,payer:f.payer.value.trim()||f.n.value.trim(),until:shift(ymd(new Date()),Q.stay?1:2)}}):demoPay(f.n.value.trim(),to)
 const r=await api({op:'place',key:C.k,g:C.g,s:C.s,how:C.how,to,total:Q.total,buyer:{n:f.n.value,p:f.p.value},email:mail,ask:f.ask?.value,when:C.b?.w,method:f.m.value,...(f.m.value==='bank'?{payer:f.payer.value,cash}:{}),agree:true})
 keep.set('gp-order-'+r.id,r.token);keep.set('gp-cart',null);history.replaceState(null,'','/buy.html?o='+r.id)
 if(r.pay)return payWindow(r.pay)
 return view(r.id,r.token)
}
function demoPay(name,to){
 const cell=$('[name=m]:checked')?.value==='phone',d=document.createElement('dialog');d.innerHTML=`<div class="in"><h2>${cell?'휴대폰결제 창':'카드사 결제창'}</h2><p class="note b">실제 홈페이지에서는 여기에서 ${cell?'통신사를 고르고 인증하는 화면이':'카드사나 카카오페이, 네이버페이 결제창이'} 열립니다.</p><p style="margin:18px 0 4px" class="k">${h(Q.seller.name)}</p><p style="font-size:28px;font-weight:750;letter-spacing:-.04em">${won(Q.total)}</p><button class="go" style="margin-top:20px">결제된 화면 보기</button><button style="width:100%;margin-top:8px" data-x>닫기</button></div>`;document.body.append(d);d.showModal();d.onclose=()=>d.remove();$('[data-x]',d).onclick=()=>d.close()
 $('.go',d).onclick=()=>{d.close();demoDone(name,to,{state:'paid',label:'결제 완료',pay:{method:Object.fromEntries(WAY)[$('[name=m]:checked')?.value]||'신용카드',name:'견본',num:'',at:new Date().toISOString()}})}
}
function demoDone(name,to,x){draw({...Q,id:'S000000-SAMPLE',at:new Date().toISOString(),type:Q.stay?'stay':Q.how==='none'?'pass':'cart',refunded:0,buyer:{n:name,p:''},to:to?{...to,n:to.n||name}:null,refunds:[],can:{},track:null,claim:null,...x},'')}
async function findZip(f,then){
 const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s);setTimeout(no,6000)}),get=()=>window.kakao?.Postcode||window.daum?.Postcode
 if(!get())for(const u of ['https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js','https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js']){try{await load(u);if(get())break}catch{}}
 if(!get()){f.zip.focus();throw Error('주소 찾기를 열지 못했습니다. 우편번호와 주소를 직접 적어 주세요.')}
 const d=document.createElement('dialog');d.innerHTML='<div class="in" style="padding:16px"><h2>주소 찾기<button data-x>닫기</button></h2><div id="post"></div></div>';document.body.append(d);d.showModal();d.onclose=()=>d.remove();$('[data-x]',d).onclick=()=>d.close()
 new (get())({width:'100%',height:'100%',oncomplete(x){f.zip.value=x.zonecode;f.a.value=(x.userSelectedType==='J'?x.jibunAddress:x.roadAddress||x.address)+(x.buildingName?' ('+x.buildingName+')':'');d.close();f.d.focus();then()}}).embed($('#post',d))
}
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
 clearTimeout(timer);home(o.seller.name,o.url);document.title='주문 '+o.id
 const kind=o.type==='stay'?'stay':o.how==='none'?'pass':o.how,S=STEPS[kind],at=Math.max(-1,...S.map(([k],i)=>k===o.state?i:-1)),done=o.state==='closed'?S.length-1:at,goods=o.type==='cart'
 const title=o.paying?'결제를 확인하고 있습니다':{wait:'결제가 끝나지 않았습니다',asked:'주문을 접수했습니다',bank:'입금해 주세요',cancelled:o.lapsed?'입금 기한이 지나 취소됐습니다':'취소한 주문입니다'}[o.state]||(o.claim?'취소 요청을 확인하고 있습니다':o.state==='paid'?o.type==='stay'?'예약이 결제됐습니다':'주문이 완료됐습니다':o.label)
 app.innerHTML=`<div class="one col">${o.id==='S000000-SAMPLE'?'<p class="note b">견본 화면입니다. 실제 주문이 아닙니다.</p>':o.test?'<p class="note">시험용 주문입니다. 실제로 결제되지 않았습니다.</p>':''}<h1 style="margin-bottom:6px">${h(title)}</h1>
 ${o.fail&&o.can.pay?`<p class="note" role="alert">결제되지 않았습니다. ${h(o.fail)}</p>`:''}
 ${o.bank?`<section class="dep"><p class="k">입금할 금액</p><p class="big">${won(o.total)}</p><dl><div><dt>계좌</dt><dd>${h(o.bank.bank)} ${h(o.bank.no)}</dd></div><div><dt>예금주</dt><dd>${h(o.bank.name)}</dd></div><div><dt>입금하는 분</dt><dd>${h(o.bank.payer)}</dd></div><div><dt>입금 기한</dt><dd>${day(o.bank.until)}까지</dd></div></dl><button type="button" class="go" data-acct style="margin-top:16px">계좌번호 복사</button><p style="margin-top:12px"><small>입금하는 분 이름이 다르면 확인이 늦어질 수 있습니다. 판매자가 입금을 확인하면 이 화면이 결제 완료로 바뀝니다.</small></p></section>`:''}${o.lapsed?`<p class="note">이미 입금했다면 ${h(o.seller.name)}에 연락해 주세요.${o.seller.phone?' '+h(tel(o.seller.phone)):''}</p>`:''}
 <section><dl><div><dt>주문 번호</dt><dd>${h(o.id)}</dd></div><div><dt>주문 시각</dt><dd>${time(o.at)}</dd></div>${o.pay?`<div><dt>결제</dt><dd>${h([o.pay.method,o.pay.name,(o.pay.num||'').slice(-4)].filter(Boolean).join(' '))}</dd></div>`:''}${o.refunded?`<div><dt>환불한 금액</dt><dd>${won(o.refunded)}</dd></div>`:''}</dl>${o.pay&&o.state!=='cancelled'?`<ol class="step" style="margin-top:22px">${S.map(([,l],i)=>`<li class="${i<=done?'on':''}">${l}</li>`).join('')}</ol>`:''}
 ${o.state==='asked'?`<p style="margin-top:14px">${h(o.seller.name)}에서 결제 방법을 안내해 드립니다. 아직 결제되지 않았습니다.</p>`:''}${o.paying?'<p style="margin-top:14px">결제 결과를 확인하는 중입니다. 다시 결제하지 말고 잠시 기다려 주세요.</p>':''}
 ${o.track?`<p style="margin-top:16px"><b>${h(o.track.co)}</b> ${h(o.track.no)}</p>`:''}${o.claim?`<p class="note" style="margin-top:16px">판매자가 확인하고 있습니다. 이유: ${h(o.claim.reason)}</p>`:''}
 <p class="err" role="alert"></p><div class="acts">${o.can.pay&&o.pays?.length?'<button class="go" data-pay>'+won(o.total)+' 결제하기</button>':''}${o.can.confirm?'<button data-act="confirm">구매 확정</button>':''}${o.can.cancel?`<button data-cancel>${['sent','done'].includes(o.state)?'반품 요청':o.type==='stay'?'예약 취소 요청':'주문 취소'}</button>`:''}${o.can.drop?'<button data-act="drop">주문 취소</button>':''}${o.track&&/\d{8}/.test(o.track.no)?`<a class="btn" target="_blank" rel="noopener noreferrer" href="https://search.naver.com/search.naver?query=${encodeURIComponent(o.track.co+' '+o.track.no)}">배송 조회</a>`:''}${o.pay?.receipt?`<a class="btn" target="_blank" rel="noopener noreferrer" href="${h(o.pay.receipt)}">매출전표</a>`:''}${o.url?`<a class="btn" href="${h(o.url)}">홈페이지로 돌아가기</a>`:''}</div>${o.can.confirm?'<p style="margin-top:12px"><small>상품을 잘 받았다면 눌러 주세요. 확정한 뒤에는 이 화면에서 반품을 요청할 수 없습니다.'+(o.closeAt?' 누르지 않아도 '+day(o.closeAt)+'에 확정됩니다.':'')+'</small></p>':''}</section>
 <section><h2>${o.type==='stay'?'예약 내용':'주문 상품'}</h2>${o.lines.map(item).join('')}<div style="border-top:1px solid var(--line);margin-top:14px;padding-top:16px">${bill(o).replace('결제할 금액',o.pay?'결제한 금액':'결제할 금액')}</div></section>${stay(o.stay)}
 ${o.to?`<section><h2>받는 곳</h2><p><b>${h(o.to.n)}</b> ${h(tel(o.to.p))}</p><p>(${h(o.to.zip)}) ${h(o.to.a)} ${h(o.to.d)}</p>${o.to.memo?`<p class="k">${h(o.to.memo)}</p>`:''}</section>`:''}${o.ask?`<section><h2>남긴 말</h2><p>${h(o.ask).replace(/\n/g,'<br>')}</p></section>`:''}${o.own?`<p style="text-align:center"><a class="in-l" href="/member.html?s=${h(o.key)}#/orders">내 주문 모두 보기</a></p>`:o.mem&&token&&o.id!=='S000000-SAMPLE'?`<section><h2 style="margin-bottom:6px">회원가입하고 주문을 모아 보세요</h2><p class="k">주문 번호를 적어 두지 않아도 배송과 환불을 볼 수 있습니다.</p><div class="acts"><a class="btn" href="/member.html?s=${h(o.key)}&o=${h(o.id)}#/join">회원가입</a><a class="btn" href="/member.html?s=${h(o.key)}&o=${h(o.id)}#/login">로그인</a></div></section>`:''}${sellerBox(o.seller,o.rule)}</div>`
 scrollTo(0,0)
 $('[data-pay]')?.addEventListener('click',e=>chooseWay(o,token))
 $('[data-acct]')?.addEventListener('click',e=>navigator.clipboard.writeText(o.bank.no).then(()=>{e.target.textContent='복사했습니다'},()=>{e.target.textContent=o.bank.no}))
 for(const b of $$('[data-act]'))b.onclick=()=>{if(confirm(b.dataset.act==='confirm'?'구매를 확정할까요?':'주문을 취소할까요?'))busy(b,async()=>draw(await api({op:'act',act:b.dataset.act,id:o.id,token}),token))}
 $('[data-cancel]')?.addEventListener('click',()=>why(o,token))
 if(o.state==='bank'&&token)timer=setTimeout(async function look(){if(!document.hidden){const n=await api({op:'view',id:o.id,token}).catch(()=>null);if(n&&n.state!==o.state)return draw(n,token)}timer=setTimeout(look,20000)},20000)
 if(o.paying)timer=setTimeout(function look(){if(document.hidden)timer=setTimeout(look,5000);else view(o.id,token).catch(()=>{timer=setTimeout(look,5000)})},5000)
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
init().catch(e=>stop('주문을 진행할 수 없습니다',e.message,document.referrer.startsWith(location.origin+'/site/')?document.referrer:''))
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
