// 판매자의 주문 관리(#/shop/홈페이지)와 대표의 정산(#/settle). 주문, 배송, 취소와 환불, 정산, 재고와 예약 날짜를 한 화면에서 다룬다.
import {$,$$,h,toast,dialog,ask} from './kit.mjs'
import {won} from '../price.mjs'
export async function shopApi(op,data={}){
 const r=await fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...data})}),v=await r.json().catch(()=>({}))
 if(!r.ok)throw Error(v.error||'잠시 후 다시 시도해 주세요.');return v
}
// 엑셀 받기
async function sheet(op,data){
 const r=await fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...data})});if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'잠시 후 다시 시도해 주세요.')
 const u=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=u;a.download=decodeURIComponent((r.headers.get('content-disposition')||'').split("UTF-8''")[1]||'판매 내역.xlsx');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)
}
// 밀린 수수료를 카드로 낼 때 여는 결제창. 페이플 공식 예제와 같은 순서로 부른다
async function payWindow(p){
 if(p.mock){location.href=p.mock;return new Promise(()=>{})}
 const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('결제창을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'));document.head.append(s)})
 if(!window.PaypleCpayAuthCheck){if(!window.jQuery)await load('https://ajax.googleapis.com/ajax/libs/jquery/3.4.1/jquery.min.js');await load(p.script)}
 if(!window.PaypleCpayAuthCheck)throw Error('결제창을 열지 못했습니다. 새로고침 후 다시 시도해 주세요.');window.PaypleCpayAuthCheck(p.form)
}
const day=v=>new Date(v).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}),date=v=>new Date(v+'T12:00:00').toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'short'}),tel=v=>String(v||'').replace(/^(01\d|02|0\d\d)(\d{3,4})(\d{4})$/,'$1-$2-$3'),ym=m=>Number(m.slice(0,4))+'년 '+Number(m.slice(5))+'월'
export const FEES='수수료는 한 달 결제 금액 1,000만 원까지 3.5%, 1억 원까지 3%, 10억 원까지 2%, 30억 원까지 1.5%, 그 위는 1%입니다. 부가세와 카드사 수수료는 따로 뺍니다.'
const LABEL={asked:'결제 전 주문',bank:'입금 대기',paid:'결제 완료',ready:'준비 중',sent:'배송 중',done:'배송 완료',closed:'구매 확정',cancelled:'취소됨'}
export const label=r=>r.claim?'취소 요청':r.type==='stay'&&r.state==='ready'?'예약 확정':r.type==='stay'&&r.state==='closed'?'이용 완료':r.type==='pass'&&r.state==='closed'?'확정됨':r.how==='pickup'&&r.state==='done'?'전달 완료':LABEL[r.state]||''
const todo=r=>r.claim||['asked','bank','paid'].includes(r.state),busy=async(b,fn)=>{const t=b.textContent;b.disabled=true;try{return await fn()}catch(e){toast(e.message)}finally{b.disabled=false;b.textContent=t}}
const BANKS=['국민은행','신한은행','우리은행','하나은행','농협은행','기업은행','카카오뱅크','토스뱅크','케이뱅크','새마을금고','우체국','신협','수협은행','SC제일은행','부산은행','대구은행(iM뱅크)','광주은행','전북은행','경남은행','제주은행']

// 판매 조건. 처음 계좌를 넣을 때 한 번 동의를 받는다. 이용약관의 '홈페이지 판매와 수수료'와 같은 내용이다
const dealBox=B=>B.deal?'':`<div class="sh-k"><b>판매 수수료와 정산 조건</b><ul><li>${FEES}</li><li>카드로 결제된 금액은 구매가 확정된 뒤 수수료를 빼고 매주 금요일에 보내 드립니다.</li><li>${B.phoneOpen?'무통장입금과 휴대폰결제':'무통장입금'} 수수료는 카드 정산에서 빼고, 못 뺀 금액은 매달 1일에 청구합니다. 10일까지 내지 않으면 그 결제 수단이 잠깁니다.</li><li>환불한 금액에는 수수료를 받지 않습니다. 상품과 배송, 환불은 판매자가 책임집니다.</li></ul></div><label class="tog"><input type="checkbox" name="deal" required> <span>위 조건과 <a href="/terms" target="_blank" rel="noopener">이용약관</a>에 동의합니다</span></label>`
function askDeal(B,save){const d=dialog(`<form class="dlg"><h2>판매 조건 확인</h2><p>동의하면 넣어 둔 계좌로 바로 결제를 받을 수 있습니다.</p>${dealBox({...B,deal:''})}<div class="acts"><button type="button" data-close>취소</button><button class="go">동의하기</button></div></form>`);$('form',d).onsubmit=e=>{e.preventDefault();busy($('.go',d),async()=>{await save({deal:true});d.close();toast('동의했습니다.')})}}
// 계좌 넣기. what: deposit 손님이 입금할 계좌, account 카드 결제를 정산 받을 계좌. 하나만 넣고 둘 다 쓸 수 있다
function askAccount(what,B,save){
 const cash=what==='deposit',a=cash?B.deposit:B.account,other=cash?B.account:B.deposit
 const d=dialog(`<form class="dlg"><h2>${cash?'무통장입금 받을 계좌':'정산 받을 계좌'}</h2><p>${cash?'손님이 주문한 뒤에만 보입니다. 입금된 돈은 이 계좌로 바로 들어옵니다.':'카드로 결제된 금액을 매주 금요일에 모아 보내 드립니다.'} 사업자는 사업자 명의, 개인은 본인 명의 계좌를 넣어 주세요.</p><label>은행<select name="bank" required><option value="">고르기</option>${BANKS.map(b=>`<option ${b===a?.bank?'selected':''}>${b}</option>`).join('')}</select></label><label>계좌번호<input name="no" inputmode="numeric" maxlength="24" autocomplete="off" required placeholder="${h(a?.no||'숫자만')}"></label><label>예금주<input name="name" maxlength="30" required value="${h(a?.name||'')}"></label><label class="tog"><input type="checkbox" name="both" ${other?'':'checked'}> ${cash?'카드 결제 정산도 이 계좌로 받기':'무통장입금도 이 계좌로 받기'}</label>${dealBox(B)}<div class="acts"><button type="button" data-close>취소</button><button class="go">저장</button></div></form>`)
 $('form',d).onsubmit=e=>{e.preventDefault();const f=e.target,x={bank:f.bank.value,no:f.no.value,name:f.name.value};busy($('.go',d),async()=>{await save({...(f.deal?{deal:true}:{}),[what]:x,...(f.both.checked?{[cash?'account':'deposit']:x}:{})});d.close();toast('계좌를 저장했습니다.')})}
}
const acct=a=>a?h(a.bank+' '+a.no+' '+a.name):'아직 넣지 않았습니다.'
// 페이앱 연결. 사장님이 가입한 페이앱의 연동 값을 넣으면 서버가 확인 요청을 만들었다가 바로 거두고, 맞을 때만 켠다
function askPhone(B,save){
 const d=dialog(`<form class="dlg"><h2>페이앱 연결</h2><p>손님이 휴대폰 요금으로 결제한 돈을 페이앱이 사장님 통장으로 보냅니다.</p>${B.mode==='mock'?'<p class="hint">시험용 화면입니다. 실제 값 대신 아무 영문이나 여섯 글자 넘게 넣어 보세요.</p>':''}<ol class="sh-o"><li><a href="https://www.payapp.kr" target="_blank" rel="noopener noreferrer">페이앱</a>에 판매자로 가입하고 휴대폰결제 심사를 받습니다.</li><li>페이앱 관리자의 설정, 연동 정보에서 값을 복사해 아래에 붙여 넣습니다.</li></ol><label>판매자 아이디<input name="userid" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><label>연동 KEY<input name="linkkey" maxlength="300" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><label>결제 KEY<input name="paykey" maxlength="300" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><label>페이앱에 가입한 휴대폰 번호<input name="tel" type="tel" inputmode="numeric" maxlength="13" required value="${h(tel(B.tel))}"></label><p class="hint" style="margin-top:12px">값이 맞는지 보려고 1,000원짜리 요청을 만들었다가 바로 취소합니다. 돈이 나가거나 문자가 가지 않습니다.</p>${dealBox(B)}<div class="acts"><button type="button" data-close>취소</button><button class="go">연결하기</button></div></form>`)
 $('form',d).onsubmit=e=>{e.preventDefault();const f=e.target;busy($('.go',d),async()=>{await save({userid:f.userid.value.trim(),linkkey:f.linkkey.value.trim(),paykey:f.paykey.value.trim(),tel:f.tel.value,...(f.deal?{deal:true}:{})});d.close()})}
}
const phoneText=P=>!P?'사장님이 페이앱에 가입해 연결하면 손님이 휴대폰 요금으로 결제할 수 있습니다. 돈은 페이앱이 사장님 통장으로 보냅니다.':P.wait?h(P.wait.id)+' 계정의 확인 신호를 기다리고 있습니다. 길면 5분쯤 걸립니다. 그래도 켜지지 않으면 다시 연결해 주세요.':'페이앱 '+h(P.id)+' 계정에 연결됐습니다.'+(P.on?'':' (꺼 둠)')
const spent={unpaid:'내야 함',paying:'확인 중',paid:'냈음',cut:'정산에서 뺌',waived:'받지 않음'}
export async function openShop(app,site,{bar,edit,first}){
 let B,view=first==='money'?'money':'orders',filter=''
 const setup=async data=>{B=await shopApi('setup',{site,month:B.month,...data});draw()},account=()=>askAccount('account',B,setup),phone=()=>askPhone(B,async v=>{B=await shopApi('phone',{site,month:B.month,...v});draw();toast(B.phone?.wait?'페이앱의 확인 신호를 기다립니다.':'휴대폰결제를 켰습니다.')})
 const top=t=>bar(t,'#/'),load=async(more={})=>{B=await shopApi(more.op||'board',{site,month:B?.month,...more});draw()}
 app.innerHTML=top('주문 관리')+'<main class="page"><p class="hint" role="status">불러오는 중입니다.</p></main>'
 try{await load()}catch(e){app.innerHTML=top('주문 관리')+`<main class="page"><h1>주문을 불러오지 못했습니다</h1><p>${h(e.message)}</p><p><a class="btnlike" href="#/">내 홈페이지로</a></p></main>`;return}
 function both(){return B.phoneOpen?'무통장입금과 휴대폰결제가':'무통장입금이'}
 function owe(){return (B.dues||[]).filter(d=>['unpaid','paying'].includes(d.state))}
 function notice(){
  const P=B.policy,U=owe(),sum=U.reduce((n,d)=>n+d.won,0)
  if(B.late)return `<div class="sh-n bad"><p><b>${both()} 잠겼습니다.</b>밀린 수수료 ${won(sum)}을 내면 바로 풀립니다.</p>${view==='money'?'':'<button type="button" class="go" data-owe>수수료 내기</button>'}</div>`
  return (U.length&&view!=='money'?`<div class="sh-n"><p><b>낼 수수료 ${won(sum)}이 있습니다.</b>${date(U.at(-1).until)}까지 내 주세요. 지나면 ${both()} 잠깁니다.</p><button type="button" data-owe>보기</button></div>`:'')+status(P)
 }
 function status(P){
  if(P.can&&P.on&&!B.deal&&(B.deposit||B.account||B.phone))return '<div class="sh-n"><p><b>판매 조건에 동의하면 결제를 받을 수 있습니다.</b>수수료와 정산 방법을 확인해 주세요. 동의하기 전에는 손님이 주문만 할 수 있습니다.</p><button type="button" class="go" data-deal>확인하고 동의하기</button></div>'
  if(!P.can)return `<div class="sh-n"><p><b>이 홈페이지는 온라인 결제를 쓰지 않습니다.</b>${P.why==='law'?'법이나 카드사 규정으로 온라인 결제가 막힌 업종이라 문의로만 받습니다.':P.why==='price'?'금액이 적힌 상품이 없습니다. 상품에 금액을 넣으면 켤 수 있습니다.':'손님은 문의로 연락합니다.'}</p></div>`
  if(!P.on)return `<div class="sh-n"><p><b>온라인 결제가 꺼져 있습니다.</b>수정 화면의 운영 메뉴에서 켜고 게시해 주세요.</p><a class="btnlike sm" href="#/edit/${h(site)}/ops">켜러 가기</a></div>`
  if(B.mode==='mock')return '<div class="sh-n"><p><b>시험용 화면입니다.</b>손님에게 모의 결제창이 열리고 실제로 결제되지 않습니다.</p></div>'
  const cash=B.pays?.includes('bank'),cell=B.pays?.includes('phone'),off=B.deposit&&!B.deposit.on
  if(B.why==='account'||!B.account&&B.mode!=='off')return '<div class="sh-n"><p><b>정산 받을 계좌를 넣어 주세요.</b>계좌를 넣으면 손님이 카드로 결제할 수 있습니다.</p><button type="button" class="go" data-account>계좌 넣기</button></div>'
  if(B.why==='trial')return `<div class="sh-n"><p><b>무료 공개 중에는 주문만 받습니다.</b>정식 운영을 시작하면 손님이 무통장입금${B.phoneOpen?', 휴대폰결제, 카드로':'이나 카드로'} 결제합니다.</p><a class="btnlike sm" href="#/edit/${h(site)}">정식 운영 시작하기</a></div>`
  if(B.mode==='off')return cash||cell?`<div class="sh-n"><p><b>지금은 ${[cell&&'휴대폰결제',cash&&'무통장입금'].filter(Boolean).join('와 ')}${cash?'으':''}로 받습니다.</b>${cash?'통장에 돈이 들어오면 주문을 열어 입금 확인을 눌러 주세요. ':''}카드 결제는 열리는 대로 저절로 더해집니다.</p></div>`:`<div class="sh-n"><p><b>카드 결제를 여는 중입니다.</b>${off?'무통장입금도 꺼져 있어 주문만 받습니다.':'입금 받을 계좌를 넣으면 무통장입금은 지금부터 받을 수 있습니다.'}</p>${off?'':'<button type="button" class="go" data-dep>계좌 넣기</button>'}</div>`
  return ''
 }
 function draw(){
  if(B.none){app.innerHTML=top('주문 관리')+`<main class="page"><h1>아직 공개하지 않은 홈페이지입니다</h1><p>공개하면 여기에서 주문을 받고 관리합니다. 입금 받을 계좌는 미리 넣어 둘 수 있습니다.</p><p><a class="btnlike" href="#/edit/${h(site)}">수정 화면 열기</a> <button type="button" data-dep>${B.deposit?'입금 계좌 바꾸기':'입금 계좌 넣기'}</button></p></main>`;$('[data-dep]').onclick=()=>askAccount('deposit',B,setup);return}
  const P=B.policy,stay=P.type==='stay',tabs=[['orders',(stay?'예약':'주문')+(B.todo?' '+B.todo:'')],['money','정산'],...(P.type==='cart'?[['stock','재고']]:stay?[['days','예약 날짜']]:[])]
  app.innerHTML=top(B.shop||'주문 관리')+`<main class="page sh"><h1>${stay?'예약 관리':'주문 관리'}</h1><p>손님이 결제하면 문의 알림을 켠 기기로 알려 드립니다.</p>${notice()}<div class="chips" role="group" aria-label="보기">${tabs.map(([k,t])=>`<button type="button" data-v="${k}" aria-pressed="${view===k}">${h(t)}</button>`).join('')}</div><div data-body></div></main>`
  $$('[data-v]').forEach(b=>b.onclick=()=>{view=b.dataset.v;draw()});$('[data-account]')?.addEventListener('click',account);$('[data-deal]')?.addEventListener('click',()=>askDeal(B,setup));$('[data-dep]')?.addEventListener('click',()=>askAccount('deposit',B,setup))
  $('[data-owe]')?.addEventListener('click',()=>{view='money';draw();$('[data-dues]')?.scrollIntoView({block:'start'})})
  ;({orders,money,stock,days})[view]?.($('[data-body]'))
 }
 function orders(box){
  const L=B.rows.filter(r=>filter==='todo'?todo(r):filter==='sent'?['ready','sent'].includes(r.state):filter==='end'?['done','closed','cancelled'].includes(r.state):true),n=k=>B.rows.filter(k).length
  box.innerHTML=`<div class="sh-t">${B.months.length>1?`<select aria-label="달 고르기">${B.months.map(m=>`<option value="${m}" ${m===B.month?'selected':''}>${ym(m)}</option>`).join('')}</select>`:`<b>${ym(B.month)}</b>`}<div class="seg" role="group" aria-label="주문 상태">${[['','전체 '+B.rows.length],['todo','할 일 '+n(todo)],['sent','진행 '+n(r=>['ready','sent'].includes(r.state))],['end','끝난 주문']].map(([k,t])=>`<button type="button" data-f="${k}" aria-pressed="${filter===k}">${t}</button>`).join('')}</div></div>
  ${L.length?`<ul class="sh-l">${L.map(r=>`<li><button type="button" data-o="${h(r.id)}"><span class="sh-s ${todo(r)?'on':r.state==='cancelled'?'off':''}">${h(label(r))}</span><span class="sh-w"><b>${h(r.n)}${r.c>1?' 외 '+(r.c-1)+'건':''}</b><small>${h(r.who)} · ${r.a?date(r.a)+' ~ '+date(r.b):day(r.at)}</small></span><strong>${won(r.total-(r.state==='cancelled'?0:r.refunded))}</strong></button></li>`).join('')}</ul>`:`<p class="sh-e">${B.rows.length?'여기에 해당하는 주문이 없습니다.':'아직 들어온 주문이 없습니다.'}</p>`}`
  $('select',box)?.addEventListener('change',e=>{B.month=e.target.value;load().catch(e=>toast(e.message))});$$('[data-f]',box).forEach(b=>b.onclick=()=>{filter=b.dataset.f;draw()});$$('[data-o]',box).forEach(b=>b.onclick=()=>busy(b,()=>detail(b.dataset.o)).then(()=>{}))
 }
 async function detail(id){
  let o=await shopApi('order',{site,id});const d=dialog('<div class="dlg sh-d"></div>');let changed=false
  d.addEventListener('close',()=>changed&&load().catch(()=>{}))
  const act=async(b,data)=>{const r=await busy(b,()=>shopApi('do',{site,id,...data}));if(r){o=r;changed=true;paint()}}
  function paint(){
   const paid=o.pay&&!['closed','cancelled'].includes(o.state),left=o.total-o.refunded,pre=['wait','asked','bank'].includes(o.state),cash=o.way==='bank',cell=o.way==='phone',late=o.state==='cancelled'&&o.lapsed
   $('.dlg',d).innerHTML=`<p class="sh-top"><span class="sh-s ${o.claim||['asked','bank','paid'].includes(o.state)?'on':o.state==='cancelled'?'off':''}">${h(o.claim?'취소 요청':o.label)}</span><small>${h(o.id)}</small><button type="button" class="ic" data-close aria-label="닫기">✕</button></p>
   ${o.warn?`<p class="sh-n"><span><b>확인이 필요합니다.</b>${h(o.warn)}</span></p>`:''}
   ${o.claim?`<div class="sh-n"><p><b>손님이 ${['sent','done'].includes(o.state)?'반품':'취소'}을 요청했습니다.</b>${h(o.claim.reason)}${o.claim.back?`<br>돌려받을 계좌: ${h(o.claim.back.bank+' '+o.claim.back.no+' '+o.claim.back.name)}`:''}</p></div>`:''}
   ${o.bank?`<div class="sh-n"><p><b>${h(o.bank.payer)} 이름으로 ${won(o.total)} 입금을 기다립니다.</b>${date(o.bank.until)}까지 들어오지 않으면 저절로 취소됩니다. 통장을 확인한 뒤 눌러 주세요.</p><button type="button" class="go" data-act="deposit">입금 확인</button></div>`:''}${late?`<div class="sh-n"><p><b>입금 기한이 지나 취소된 주문입니다.</b>늦게라도 ${h(o.payer)} 이름으로 입금됐다면 주문을 되살릴 수 있습니다.</p><button type="button" data-act="deposit">입금 확인</button></div>`:''}
   <ul class="sh-i">${o.lines.map(l=>`<li>${l.k?`<img src="${h(l.k)}" alt="">`:''}<span><b>${h(l.n)}</b>${l.o||l.q>1?`<small>${h([l.o,l.q>1?l.q+'개':''].filter(Boolean).join(', '))}</small>`:''}</span><strong>${won(l.p*l.q)}</strong></li>`).join('')}</ul>
   <dl class="bill">${o.deals.map(x=>`<div><dt>${h(x.label)}</dt><dd>${won(x.won)}</dd></div>`).join('')}${o.how==='ship'?`<div><dt>배송비</dt><dd>${o.ship+o.far?won(o.ship+o.far):'무료'}</dd></div>`:''}<div class="sum"><dt>${pre?'받을 금액':'결제 금액'}</dt><dd>${won(o.total)}</dd></div>${o.refunded?`<div><dt>환불</dt><dd>${won(o.refunded)}</dd></div>`:''}${o.fee?`${cash||cell?`<div><dt>구조픽 수수료<br><small>카드 정산에서 빼거나 매달 1일에 청구합니다</small></dt><dd>${won(o.fee.fee+o.fee.vat)}</dd></div>`:`<div><dt>정산 받을 금액<br><small>수수료 ${won(o.fee.fee+o.fee.vat+o.fee.pg)} 뺀 금액</small></dt><dd>${won(o.fee.due)}</dd></div>`}`:''}</dl>
   <dl class="sh-dl"><dt>주문한 분</dt><dd>${h(o.buyer.n)} <a href="tel:${h(o.buyer.p)}">${h(tel(o.buyer.p))}</a></dd>${o.stay?`<dt>묵는 날</dt><dd>${date(o.stay.a)} ~ ${date(o.stay.b)}, ${o.stay.nights}박${o.stay.guests?', '+o.stay.guests+'명':''}</dd>`:''}${o.when?`<dt>받을 날</dt><dd>${h(o.when)}</dd>`:''}${o.to?`<dt>받는 곳</dt><dd>${h(o.to.n)} ${h(tel(o.to.p))}<br>(${h(o.to.zip)}) ${h(o.to.a)} ${h(o.to.d)}<br><button type="button" class="link" data-copy>주소 복사</button></dd>${o.to.memo?`<dt>배송 요청</dt><dd>${h(o.to.memo)}</dd>`:''}`:o.how==='pickup'?'<dt>받는 방법</dt><dd>매장에서 직접 받기</dd>':''}${o.ask?`<dt>남긴 말</dt><dd>${h(o.ask)}</dd>`:''}${o.track?`<dt>배송</dt><dd>${h(o.track.co)} ${h(o.track.no)}</dd>`:''}${o.pay?`<dt>결제</dt><dd>${h(o.pay.method)}, ${day(o.pay.at)}</dd>`:''}${o.cash?`<dt>현금영수증</dt><dd>${h(o.cash.replace(/^(01\d)(\d{3,4})(\d{4})$/,'$1-$2-$3'))} 발행을 부탁했습니다</dd>`:''}</dl>
   ${o.how==='ship'&&paid&&!o.claim&&o.state!=='done'?`<form class="sh-f" data-ship><label>택배사<select name="co">${o.shippers.map(x=>`<option ${x===o.track?.co?'selected':''}>${h(x)}</option>`).join('')}</select></label><label>송장 번호<input name="no" inputmode="numeric" maxlength="30" value="${h(o.track?.no||'')}"></label><button class="${o.state==='sent'?'':'go'}">${o.state==='sent'?'송장 고치기':'배송 시작'}</button></form>`:''}
   <div class="acts">${o.claim?'<button type="button" data-keep>요청 돌려보내기</button>':''}${paid?`<button type="button" data-refund>${o.claim?'승인하고 환불':'취소·환불'}</button>`:''}${pre&&!o.paying?'<button type="button" data-drop>주문 취소</button>':''}${paid&&!o.claim&&o.state==='paid'?`<button type="button" class="go" data-act="ready">${o.type==='stay'?'예약 확정':'주문 확인'}</button>`:''}${paid&&!o.claim&&(o.how==='ship'?o.state==='sent':o.how==='pickup'&&['paid','ready'].includes(o.state))?`<button type="button" class="go" data-act="done">${o.how==='pickup'?'전달 완료':'배송 완료'}</button>`:''}</div>
   <details class="sh-g"><summary>처리 기록 ${o.log.length}건</summary><ul>${o.log.slice().reverse().map(l=>`<li><small>${day(l.at)} · ${h(l.by)}</small>${h(l.t)}</li>`).join('')}</ul></details>`
   $('[data-close]',d).onclick=()=>d.close();$$('[data-act]',d).forEach(b=>b.onclick=()=>act(b,{act:b.dataset.act}))
   $('[data-copy]',d)?.addEventListener('click',()=>navigator.clipboard.writeText(`${o.to.n} ${tel(o.to.p)}\n(${o.to.zip}) ${o.to.a} ${o.to.d}`).then(()=>toast('주소를 복사했습니다.'),()=>toast('복사하지 못했습니다.')))
   $('[data-ship]',d)?.addEventListener('submit',e=>{e.preventDefault();act($('button',e.target),{act:'sent',co:e.target.co.value,no:e.target.no.value})})
   $('[data-drop]',d)?.addEventListener('click',async e=>{const b=e.target;if(await ask('이 주문을 취소할까요?','아직 결제하지 않은 주문입니다. 통장에 들어온 돈이 없는지 확인하고 손님에게 먼저 알려 주세요.','주문 취소'))act(b,{act:'drop'})})
   $('[data-keep]',d)?.addEventListener('click',()=>{const q=dialog(`<form class="dlg"><h2>요청을 돌려보낼까요?</h2><p>적은 이유는 손님의 주문 화면에 보입니다.</p><label>이유<textarea name="r" maxlength="200" required></textarea></label><div class="acts"><button type="button" data-close>닫기</button><button class="go">돌려보내기</button></div></form>`);$('form',q).onsubmit=async e=>{e.preventDefault();await act($('.go',q),{act:'keep',reason:e.target.r.value});q.close()}})
   $('[data-refund]',d)?.addEventListener('click',()=>{
    const hand=cash||!!o.stale,to=o.claim?.back?' 계좌: '+h(o.claim.back.bank+' '+o.claim.back.no+' '+o.claim.back.name):'',title=hand?'손님 계좌로 돌려주셨나요?':cell?'휴대폰결제를 취소할까요?':'카드 결제를 취소할까요?'
    const q=dialog(`<form class="dlg"><h2>${title}</h2><p>${cash?'무통장입금은 저절로 환불되지 않습니다. 손님 계좌로 먼저 보낸 뒤 보낸 금액을 적어 주세요.'+to:hand?'휴대폰결제는 결제한 달이 지나면 취소할 수 없습니다. 손님 계좌로 먼저 보낸 뒤 보낸 금액을 적어 주세요.'+to:cell?'손님의 휴대폰 요금에서 빠지고 되돌릴 수 없습니다. 일부만 돌려주려면 금액을 바꿔 주세요.':'손님 카드로 바로 돌아가고 되돌릴 수 없습니다. 일부만 돌려주려면 금액을 바꿔 주세요.'}</p><label>돌려줄 금액<input name="amount" inputmode="numeric" value="${left.toLocaleString('ko-KR')}"></label><label>이유 <small>선택</small><input name="r" maxlength="120" value="${h(o.claim?.reason||'')}"></label>${cell&&!hand?'<label class="tog"><input type="checkbox" name="sent"> 이미 돌려줬습니다</label><p class="hint">손님 계좌로 보냈거나 페이앱 관리자에서 취소했을 때 고르세요. 기록만 남깁니다.</p>':''}<div class="acts"><button type="button" data-close>닫기</button><button class="go">${hand?'돌려줬습니다':'환불하기'}</button></div></form>`)
    const S=$('[name=sent]',q);S?.addEventListener('change',()=>{$('.go',q).textContent=S.checked?'기록하기':'환불하기'})
    $('form',q).onsubmit=async e=>{e.preventDefault();await act($('.go',q),{act:'refund',amount:Number(e.target.amount.value.replace(/\D/g,'')),reason:e.target.r.value,sent:hand||!!S?.checked});q.close()}
   })
  }
  paint()
 }
 function money(box){
  const M=B.money,a=B.account,D=B.deposit,P=B.phone,U=owe(),done=(B.dues||[]).filter(d=>!U.includes(d)),bank=B.pay?.bank
  box.innerHTML=`${U.length?`<section data-dues style="margin-top:0"><h2>낼 수수료</h2><ul class="sh-l">${U.map(d=>`<li><div class="sh-r"><span class="sh-w"><b>${date(d.upto)}까지 쌓인 수수료</b><small>주문 ${d.n}건, 부가세 ${won(d.vat)} 포함${d.over?`, 정산한 뒤 환불된 금액 ${won(d.over)} 포함`:''}<br>${date(d.until)}까지 내 주세요. 청구번호 ${h(d.id)}</small>${d.fail?`<small class="bad">결제되지 않았습니다. ${h(d.fail)}</small>`:''}</span><strong>${won(d.won)}</strong>${d.state==='paying'?'<span class="sh-s on">확인 중</span>':B.pay?.card?`<button type="button" class="go" data-paydue="${h(d.id)}">카드로 내기</button>`:''}</div></li>`).join('')}</ul>${bank?`<p>계좌로 보내려면 ${h(bank.bank+' '+bank.no+' '+bank.name)}로 보내고, 입금하는 이름에 청구번호를 적어 주세요. 구조픽이 확인하면 처리됩니다.</p>`:''}</section>`:''}
  <dl class="sh-m"${U.length?' style="margin-top:28px"':''}><div><dt>이번 금요일에 받을 금액</dt><dd>${won(Math.max(0,M.ready))}</dd></div><div><dt>구매 확정을 기다리는 금액</dt><dd>${won(M.hold)}</dd></div><div><dt>지금까지 정산한 금액</dt><dd>${won(Math.max(0,M.paid))}</dd></div>${M.bank?`<div><dt>${B.phoneOpen?'휴대폰결제와 무통장입금으로':'무통장입금으로'} 바로 받은 금액</dt><dd>${won(M.bank)}</dd></div>`:''}</dl>${M.ready<0?`<p class="hint" style="margin-top:12px">바로 받은 주문의 수수료 ${won(-M.ready)}은 다음 카드 정산에서 뺍니다. 뺄 카드 매출이 없으면 매달 1일에 청구합니다.</p>`:''}
  ${B.boss?`<section><h2>휴대폰결제 열기 <small>운영자만 보임</small></h2><label class="tog"><input type="checkbox" data-allow ${B.allow?'checked':''}> 이 홈페이지에만 휴대폰결제 열기</label><p class="hint">모든 홈페이지에 열려면 판매 정산에서 켜세요.</p></section>`:''}
  ${B.phoneOpen?`<section><h2>휴대폰결제</h2><p>${phoneText(P)}</p>${P?.ok?`<label class="tog"><input type="checkbox" data-phon ${P.on?'checked':''}> 휴대폰결제 받기</label>`:''}<div class="acts" style="justify-content:flex-start"><button type="button" class="${P?'':'go'}" data-phone>${P?'다시 연결하기':'페이앱 연결하기'}</button>${P?.wait?'<button type="button" data-again>지금 확인</button>':''}</div><p class="hint">결제한 달이 지나면 취소할 수 없어, 그 뒤에는 손님 계좌로 직접 돌려줘야 합니다. 페이앱 수수료는 페이앱이 따로 뺍니다. <a href="https://www.payapp.kr/homepage/guide/guide1.html" target="_blank" rel="noopener noreferrer">페이앱 요금 보기</a></p></section>`:''}
  <section><h2>무통장입금 계좌</h2><p>${acct(D)} <button type="button" class="link" data-dep2>${D?'바꾸기':'계좌 넣기'}</button></p>${D?`<label class="tog"><input type="checkbox" data-depon ${D.on?'checked':''}> 무통장입금 받기</label>`:''}<p>주문이 들어오면 알려 드립니다. 통장을 확인하고 주문에서 입금 확인을 눌러 주세요. 이틀(숙소는 하루) 안에 입금되지 않은 주문은 저절로 취소됩니다.</p></section>
  <section><h2>카드 결제 정산 계좌</h2><p>${acct(a)} <button type="button" class="link" data-account2>${a?'바꾸기':'계좌 넣기'}</button></p></section>
  <section><h2>정산 기준</h2><p>손님이 구매를 확정하거나, 배송을 시작하고 10일이 지나면 확정됩니다. 확정된 주문을 매주 금요일에 모아 보냅니다.</p><p>${FEES}</p>${B.bankFee?`<p>${B.phoneOpen?'휴대폰결제와 무통장입금':'무통장입금'}에도 같은 수수료가 붙습니다. 카드 정산에서 빼고, 뺄 매출이 없으면 매달 1일에 청구합니다. 10일까지 내지 않으면 ${both()} 잠깁니다.</p>`:''}</section>
  <section><h2>판매 내역 엑셀</h2><p>결제한 달을 기준으로 판매, 환불, 수수료를 받습니다. 세금 신고할 때 쓰세요.</p><form class="sh-f sh-x"><label>달<select name="m">${[...new Set([B.thisMonth,...B.months])].map(m=>`<option value="${m}" ${m===B.month?'selected':''}>${ym(m)}</option>`).join('')}</select></label><button>엑셀 받기</button></form></section>
  <section><h2>정산 내역</h2>${B.bills.length?`<ul class="sh-l">${B.bills.map(b=>`<li><div class="sh-r"><span class="sh-s ${b.state==='지급 완료'?'':'on'}">${h(b.state)}</span><span class="sh-w"><b>${date(b.date)}</b><small>주문 ${b.orders.length}건, 카드 결제 ${won(b.gross)}${b.bank?', 바로 받은 금액 '+won(b.bank):''}, 수수료 ${won(b.fee+b.vat+b.pg)}${b.cuts?', 밀린 수수료 '+won(b.cuts.reduce((n,c)=>n+c.won,0)):''}</small></span><strong>${won(b.net)}</strong></div></li>`).join('')}</ul>`:'<p class="hint">아직 정산한 내역이 없습니다.</p>'}</section>
  ${B.deal?`<p class="hint" style="margin-top:28px">${new Date(B.deal).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'})}에 판매 조건에 동의했습니다. <a href="/terms" target="_blank" rel="noopener">이용약관 보기</a></p>`:''}
  ${done.length?`<section><h2>지난 수수료</h2><ul class="sh-l">${done.map(d=>`<li><div class="sh-r"><span class="sh-s">${spent[d.state]||''}</span><span class="sh-w"><b>${date(d.upto)}까지</b><small>주문 ${d.n}건${d.how?', '+h(d.how):''}${d.paidAt?', '+day(d.paidAt):''}</small></span><strong>${won(d.won)}</strong></div></li>`).join('')}</ul></section>`:''}`
  $('[data-account2]',box).onclick=account;$('[data-dep2]',box).onclick=()=>askAccount('deposit',B,setup);$('[data-phone]',box)?.addEventListener('click',phone);$('[data-allow]',box)?.addEventListener('change',async e=>{const on=e.target.checked;try{B=await shopApi('allow',{site,month:B.month,on});draw();toast(on?'이 홈페이지에 휴대폰결제를 열었습니다.':'휴대폰결제를 닫았습니다.')}catch(x){toast(x.message);draw()}})
  const flip=(k,q)=>$(q,box)?.addEventListener('change',e=>setup({[k]:{on:e.target.checked}}).then(()=>toast((k==='phone'?'휴대폰결제를 ':'무통장입금을 ')+(e.target.checked?'켰습니다.':'껐습니다.'))).catch(x=>toast(x.message)));flip('deposit','[data-depon]');flip('phone','[data-phon]')
  $('[data-again]',box)?.addEventListener('click',e=>busy(e.target,async()=>{await load();toast(B.phone?.wait?'아직 신호가 오지 않았습니다.':'휴대폰결제를 켰습니다.')}))
  $('.sh-x',box).onsubmit=e=>{e.preventDefault();busy($('button',e.target),()=>sheet('sheet',{site,month:e.target.m.value}))}
  $$('[data-paydue]',box).forEach(b=>b.onclick=()=>busy(b,async()=>payWindow((await shopApi('payDue',{site,id:b.dataset.paydue})).pay)))
 }
 const save=(b,data,msg)=>busy(b,async()=>{B=await shopApi('setup',{site,month:B.month,...data});draw();toast(msg)})
 function stock(box){
  box.innerHTML=`<p class="hint">수량을 적으면 팔린 만큼 줄고, 0이 되면 결제를 막습니다. 비워 두면 수량을 따지지 않습니다.</p><ul class="sh-l">${B.stock.map((x,i)=>`<li><form class="sh-r" data-i="${i}"><span class="sh-w"><b>${h(x.n)}</b>${x.q===0?'<small class="bad">품절</small>':''}</span><input name="q" inputmode="numeric" maxlength="5" aria-label="${h(x.n)} 남은 수량" value="${x.q??''}" placeholder="제한 없음"><button>저장</button></form></li>`).join('')}</ul>`
  $$('form',box).forEach(f=>f.onsubmit=e=>{e.preventDefault();const v=f.q.value.replace(/\D/g,'');save($('button',f),{stock:{n:B.stock[+f.dataset.i].n,q:v===''?null:Number(v)}},'저장했습니다.')})
 }
 function days(box){
  box.innerHTML=`<p class="hint">결제된 예약은 저절로 막힙니다. 전화로 받은 예약이나 쉬는 날은 직접 막아 주세요.</p><form class="sh-f"><label>객실<select name="room"><option value="">전체</option>${B.rooms.map(r=>`<option>${h(r)}</option>`).join('')}</select></label><label>들어오는 날<input type="date" name="a" required></label><label>나가는 날<input type="date" name="b" required></label><button class="go">날짜 막기</button></form>${B.blocks.length?`<ul class="sh-l">${B.blocks.map(b=>`<li><div class="sh-r"><span class="sh-s ${b.id[0]==='S'?'on':''}">${b.id[0]==='S'?'예약':'막음'}</span><span class="sh-w"><b>${date(b.a)} ~ ${date(b.b)}</b><small>${h(b.room||'전체 객실')}</small></span>${b.id[0]==='B'?`<button type="button" data-un="${h(b.id)}">풀기</button>`:''}</div></li>`).join('')}</ul>`:'<p class="sh-e">막힌 날짜가 없습니다.</p>'}`
  $('form',box).onsubmit=e=>{e.preventDefault();const f=e.target;save($('.go',f),{block:{room:f.room.value,a:f.a.value,b:f.b.value}},'날짜를 막았습니다.')};$$('[data-un]',box).forEach(b=>b.onclick=()=>save(b,{unblock:b.dataset.un},'날짜를 풀었습니다.'))
 }
}

// ---- 대표: 이번 주 보낼 돈과 보낸 돈
export async function openSettle(app,{bar}){
 let O;const go=async(op='office',d={})=>{O=await shopApi(op,d);draw()}
 app.innerHTML=bar('판매 정산','#/')+'<main class="page"><p class="hint">불러오는 중입니다.</p></main>'
 try{await go()}catch(e){app.innerHTML=bar('판매 정산','#/')+`<main class="page"><h1>판매 정산</h1><p>${h(e.message)}</p></main>`;return}
 function draw(){
  const months=Array.from({length:13},(_,i)=>{const d=new Date(Date.now()+324e5);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-i);return d.toISOString().slice(0,7)}),owed=(O.dues||[]).filter(d=>['unpaid','paying'].includes(d.state)),got=(O.dues||[]).filter(d=>!owed.includes(d)).slice(0,20)
  const T=O.totals.reduce((a,x)=>({g:a.g+x.gross,f:a.f+x.fee,c:a.c+(x.bank||0)}),{g:0,f:0,c:0}),mode={live:'실제 결제',test:'페이플 시험 결제',mock:'모의 결제',off:'꺼짐 (페이플 키가 없음)'}[O.mode]
  const row=(r,x)=>`<li><div class="sh-r"><span class="sh-s ${r.state==='지급 완료'?'':'on'}">${h(r.state||(r.account?'금요일 정산':'계좌 없음'))}</span><span class="sh-w"><b>${h(r.shop)}</b><small>${r.account?h(r.account.bank+' '+r.account.no+' '+r.account.name):'판매자가 아직 계좌를 넣지 않았습니다.'}<br>주문 ${r.orders.length}건, 카드 결제 ${won(r.gross)}${r.bank?', 휴대폰·무통장 '+won(r.bank)+'(판매자가 바로 받음)':''}, 구조픽 수수료 ${won(r.fee)}, 부가세 ${won(r.vat)}, 카드사 수수료 ${won(r.pg)}${r.cuts?', 밀린 수수료 '+won(r.cuts.reduce((n,c)=>n+c.won,0))+' 뺌':''}</small></span><strong>${r.net<0?'받을 돈 '+won(-r.net):won(r.net)}</strong>${x&&r.state!=='지급 완료'&&r.account?`<button type="button" data-copy="${h(r.account.bank+' '+r.account.no+' '+r.net)}">복사</button><button type="button" class="go" data-pay="${h(x)}" data-site="${h(r.site)}">보냈습니다</button>`:''}</div></li>`
  app.innerHTML=bar('판매 정산','#/')+`<main class="page sh"><h1>판매 정산</h1><p>고객사 홈페이지에서 결제된 금액입니다. 매주 금요일 아침에 구매 확정된 주문을 저절로 모읍니다.</p>
  <dl class="sh-m"><div><dt>결제 금액 합계${T.c?`<br><small>이 중 판매자가 바로 받은 금액 ${won(T.c)}</small>`:''}</dt><dd>${won(T.g)}</dd></div><div><dt>구조픽 수수료 합계</dt><dd>${won(T.f)}</dd></div><div><dt>카드 결제 상태</dt><dd>${mode}</dd></div></dl>
  <section><h2>보낼 돈</h2>${O.batches.some(b=>b.rows.some(r=>r.state!=='지급 완료'))?O.batches.filter(b=>b.rows.some(r=>r.state!=='지급 완료')).map(b=>`<h3>${date(b.date)} 정산</h3><ul class="sh-l">${b.rows.filter(r=>r.state!=='지급 완료').map(r=>row(r,b.date)).join('')}</ul>`).join(''):'<p class="hint">지금 보낼 돈이 없습니다.</p>'}</section>
  <section><h2>다음 정산에 모일 돈</h2>${O.next.length?`<ul class="sh-l">${O.next.map(r=>row(r)).join('')}</ul><p><button type="button" data-now>지금 바로 마감하기</button></p>`:'<p class="hint">구매가 확정된 새 주문이 없습니다.</p>'}</section>
  <section><h2>받을 수수료</h2><p class="hint">휴대폰결제와 무통장입금은 돈이 판매자에게 바로 들어갑니다. 카드 정산에서 못 뺀 수수료를 매달 1일에 저절로 청구하고, 10일까지 내지 않으면 그 판매자의 두 결제 수단이 잠깁니다. 1,000원보다 적으면 다음 달로 넘깁니다.</p>${owed.length?`<ul class="sh-l">${owed.map(d=>`<li><div class="sh-r"><span class="sh-s ${d.late?'bad':'on'}">${d.state==='paying'?'확인 중':d.late?'밀림, 잠금':'받을 돈'}</span><span class="sh-w"><b>${h(d.shop)}</b><small>${date(d.upto)}까지, 주문 ${d.n}건, 공급가액 ${won(d.fee)}, 부가세 ${won(d.vat)}${d.over?', 정산한 뒤 환불된 금액 '+won(d.over):''}<br>${date(d.until)}까지, 청구번호 ${h(d.id)}</small></span><strong>${won(d.won)}</strong>${d.state==='unpaid'?`<button type="button" data-due="waive" data-i="${h(d.id)}" data-site="${h(d.site)}">받지 않기</button><button type="button" class="go" data-due="paid" data-i="${h(d.id)}" data-site="${h(d.site)}">받았습니다</button>`:''}</div></li>`).join('')}</ul>`:'<p>지금 받을 수수료가 없습니다.</p>'}<p><button type="button" data-bill>쌓인 수수료 지금 청구하기</button></p>${got.length?`<details class="sh-g"><summary>지난 청구 ${got.length}건</summary><ul>${got.map(d=>`<li><small>${h(d.id)} · ${spent[d.state]}${d.how?' · '+h(d.how):''}</small>${h(d.shop)} ${won(d.won)}</li>`).join('')}</ul></details>`:''}<label class="tog"><input type="checkbox" data-direct ${O.config.direct===false?'':'checked'}> 휴대폰결제와 무통장입금에도 수수료 받기</label></section>
  <section><h2>휴대폰결제 열기</h2><p class="hint">꺼 두면 손님, 사장님, 견본 화면 어디에도 보이지 않습니다. 켜면 모든 사장님이 자기 페이앱을 연결할 수 있습니다. 한 곳만 먼저 해 보려면 그 홈페이지의 주문 관리, 정산에서 켜세요.</p><label class="tog"><input type="checkbox" data-cell ${O.config.phone===true?'checked':''}> 모든 홈페이지에 휴대폰결제 열기</label></section>
  <section><h2>세무용 엑셀</h2><p class="hint">결제한 달을 기준으로 모든 판매자의 판매, 환불, 수수료, 정산액을 받습니다. 판매자별 합계로 수수료 세금계산서를 끊을 수 있습니다.</p><form class="sh-f sh-x"><label>달<select name="m">${months.map((m,i)=>`<option value="${m}">${ym(m)}</option>`).join('')}</select></label><button class="go">엑셀 받기</button></form></section>
  <section><h2>카드사(PG) 수수료율</h2><p class="hint">페이플 계약서에 적힌 요율을 부가세까지 넣어 적어 주세요. 이후 결제부터 판매자 정산에서 뺍니다. 0이면 구조픽이 부담합니다.</p><form class="sh-f"><label>요율 (%)<input name="pg" inputmode="decimal" maxlength="5" value="${(O.config.pg||0)/100}"></label><button class="go">저장</button></form></section>
  <section><h2>홈페이지별 합계</h2>${O.totals.length?`<ul class="sh-l">${O.totals.map(x=>`<li><a class="sh-r" href="#/shop/${h(x.site)}"><span class="sh-w"><b>${h(x.shop)}</b><small>주문 ${x.orders}건, 수수료 ${won(x.fee)}${x.account?'':', 계좌 없음'}${x.deal?'':', 수수료 동의 전'}</small></span><strong>${won(x.gross)}</strong></a></li>`).join('')}</ul>`:'<p class="hint">아직 주문이 없습니다.</p>'}</section>
  <section><h2>보낸 돈</h2>${O.batches.some(b=>b.rows.some(r=>r.state==='지급 완료'))?O.batches.map(b=>[b,b.rows.filter(r=>r.state==='지급 완료')]).filter(x=>x[1].length).map(([b,L])=>`<h3>${date(b.date)} 정산</h3><ul class="sh-l">${L.map(r=>row(r)).join('')}</ul>`).join(''):'<p class="hint">아직 없습니다.</p>'}</section></main>`
  $$('[data-copy]').forEach(b=>b.onclick=()=>navigator.clipboard.writeText(b.dataset.copy).then(()=>toast('계좌와 금액을 복사했습니다.'),()=>toast('복사하지 못했습니다.')))
  $$('[data-pay]').forEach(b=>b.onclick=async()=>{if(await ask('송금을 마쳤나요?','판매자 화면에 지급 완료로 표시됩니다. 되돌릴 수 없습니다.','보냈습니다'))busy(b,()=>go('payout',{date:b.dataset.pay,site:b.dataset.site}))})
  $('[data-now]')?.addEventListener('click',async e=>{const b=e.target;if(await ask('지금 마감할까요?','구매가 확정된 주문을 오늘 날짜로 모읍니다.','마감하기'))busy(b,()=>go('close'))})
  $('[data-cell]').onchange=async e=>{const b=e.target,on=b.checked;if(on&&!await ask('모든 홈페이지에 열까요?','사장님 화면에 페이앱 연결이 보이고, 연결한 홈페이지의 손님이 휴대폰결제를 고를 수 있습니다.','열기')){b.checked=false;return}go('config',{phone:on}).then(()=>toast(on?'휴대폰결제를 열었습니다.':'휴대폰결제를 닫았습니다.')).catch(x=>{toast(x.message);b.checked=!on})}
  $('[data-direct]').onchange=e=>go('config',{direct:e.target.checked}).then(()=>toast('저장했습니다. 지금부터 결제되는 주문에 적용합니다.')).catch(x=>toast(x.message))
  $$('[data-due]').forEach(b=>b.onclick=async()=>{const p=b.dataset.due==='paid';if(await ask(p?'수수료가 들어왔나요?':'이 수수료를 받지 않을까요?',(p?'통장에 들어온 것을 확인한 뒤 눌러 주세요.':'판매자에게 더 청구하지 않습니다.')+' 되돌릴 수 없습니다.',p?'받았습니다':'받지 않기'))busy(b,()=>go('due',{site:b.dataset.site,id:b.dataset.i,act:b.dataset.due}))})
  $('[data-bill]').onclick=async e=>{const b=e.target,n=O.dues.filter(d=>d.state==='unpaid').length;if(await ask('지금 청구할까요?','카드 정산에서 뺄 수 없는 수수료를 오늘 날짜로 청구하고 판매자에게 알립니다.','청구하기'))busy(b,async()=>{await go('bill');toast(O.dues.filter(d=>d.state==='unpaid').length>n?'청구했습니다.':'새로 청구할 수수료가 없습니다.')})}
  $('.sh-x').onsubmit=e=>{e.preventDefault();busy($('.go',e.target),()=>sheet('books',{month:e.target.m.value}))}
  $('.sh-f:not(.sh-x)').onsubmit=e=>{e.preventDefault();const v=Math.round(parseFloat(e.target.pg.value)*100);busy($('.go',e.target),async()=>{await go('config',{pg:v});toast('저장했습니다.')})}
 }
}

// ---- 수정 화면의 운영 메뉴: 온라인 결제 설정. pay 값은 홈페이지 문서에 함께 저장되고 게시할 때 반영된다.
export function salesPanel(P,site,live){
 const num=n=>Number(n||0).toLocaleString('ko-KR')
 if(!P.can)return P.why==='design'?'':`<div class="bellbox"><h3>온라인 결제</h3><p class="hint">${P.why==='law'?'온라인 결제가 막힌 업종이라 문의로 받습니다.':'금액이 적힌 상품이 없어 문의로 받습니다. 상품 금액을 원 단위로 적으면 결제를 켤 수 있습니다.'}</p></div>`
 const cart=P.type==='cart'
 return `<div class="bellbox" data-sales><h3>온라인 결제</h3><p class="hint">손님이 홈페이지에서 ${P.type==='stay'?'날짜를 고르고':P.type==='pass'?'이용권을 고르고':'상품을 담고'} 무통장입금, 신용카드, 카카오페이, 네이버페이로 결제합니다. 구조픽 수수료는 결제 금액의 3.5%(부가세 별도)부터이고 많이 팔수록 내려갑니다.</p>
 <label class="tog"><input type="checkbox" name="on" ${P.on?'checked':''}> 온라인 결제 받기</label>${P.on?`${cart?`<label class="tog"><input type="checkbox" name="ship" ${P.ship?'checked':''}> 택배로 보내기</label><label class="tog"><input type="checkbox" name="pickup" ${P.pickup?'checked':''}> 매장에서 직접 받기</label>`:''}${cart&&P.ship?`<label>배송비 (원)<input name="fee" inputmode="numeric" maxlength="7" value="${num(P.fee)}"></label>${P.keys.nofree?'':`<label>무료배송 기준 (원)<input name="free" inputmode="numeric" maxlength="9" value="${num(P.free)}"><small>0이면 언제나 배송비를 받습니다.</small></label>`}<label>제주·섬 지역 추가 배송비 (원)<input name="far" inputmode="numeric" maxlength="7" value="${num(P.far)}"></label>`:''}<label>취소와 환불 안내<textarea name="rule" maxlength="400">${h(P.rule)}</textarea></label>`:''}
 ${P.on?`<h3 style="margin-top:18px">무통장입금 계좌</h3>${site?'<div data-depbox><p class="hint">확인하는 중입니다.</p></div><div data-phonebox></div>':'<p class="hint">내 홈페이지로 저장한 뒤 넣을 수 있습니다.</p>'}`:''}${live?`<div class="acts"><a class="btnlike sm sub" href="#/shop/${h(site)}">주문과 정산 보기</a></div>`:''}</div>`
}
// 수정 화면에서 사장님이 입금 계좌를 넣는 자리. 계좌는 홈페이지 문서가 아니라 주문 장부에만 두고, 주문한 손님에게만 보인다
export async function depositBox(box,site){
 if(!box)return
 const draw=B=>{if(!box.isConnected)return;const D=B.deposit,X=box.parentElement.querySelector('[data-phonebox]'),P=B.phone;if(X){X.innerHTML=B.phoneOpen?`<h3 style="margin-top:18px">휴대폰결제</h3><p class="hint">${phoneText(P)}</p><div class="acts"><button type="button">${P?'다시 연결하기':'페이앱 연결하기'}</button></div>`:'';$('button',X)?.addEventListener('click',()=>askPhone(B,async v=>{const N=await shopApi('phone',{site,...v});draw(N);toast(N.phone?.wait?'페이앱의 확인 신호를 기다립니다.':'휴대폰결제를 켰습니다.')}))}box.innerHTML=`<p class="hint">${D?acct(D)+(D.on?'':' (꺼 둠)'):'계좌를 넣으면 손님이 결제할 때 무통장입금을 고를 수 있습니다. 정식 운영부터 받을 수 있습니다.'}</p><div class="acts"><button type="button" class="${D?'':'go'}">${D?'계좌 바꾸기':'계좌 넣기'}</button></div>`;$('button',box).onclick=()=>askAccount('deposit',B,async x=>draw(await shopApi('setup',{site,...x})))}
 try{draw(await shopApi('board',{site}))}catch(e){box.innerHTML='<p class="hint">'+h(e.message)+'</p>'}
}
export function readSales(el,pay={}){
 const k=el.name,v=el.type==='checkbox'?el.checked:k==='rule'?el.value.trim():Number(el.value.replace(/\D/g,''))||0;return {...pay,[k]:v}
}
