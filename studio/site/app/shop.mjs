// 대표의 정산(#/settle), 계좌와 페이앱 넣기, 판매 조건 동의, 엑셀 받기, 수정 화면의 결제와 손님 회원 설정. 사장님이 주문과 정산, 손님을 보는 화면은 desk.mjs 에 있다.
import {$,$$,h,toast,dialog,ask} from './kit.mjs'
import {won} from '../price.mjs'
export async function shopApi(op,data={}){
 const r=await fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...data})}),v=await r.json().catch(()=>({}))
 if(!r.ok)throw Error(v.error||'잠시 후 다시 시도해 주세요.');return v
}
// 엑셀 받기
export async function sheet(op,data){
 const r=await fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...data})});if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'잠시 후 다시 시도해 주세요.')
 const u=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=u;a.download=decodeURIComponent((r.headers.get('content-disposition')||'').split("UTF-8''")[1]||'판매 내역.xlsx');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)
}
// 밀린 수수료를 카드로 낼 때 여는 결제창. 페이플 공식 예제와 같은 순서로 부른다
export async function payWindow(p){
 if(p.mock){location.href=p.mock;return new Promise(()=>{})}
 const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('결제창을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'));document.head.append(s)})
 if(!window.PaypleCpayAuthCheck){if(!window.jQuery)await load('https://ajax.googleapis.com/ajax/libs/jquery/3.4.1/jquery.min.js');await load(p.script)}
 if(!window.PaypleCpayAuthCheck)throw Error('결제창을 열지 못했습니다. 새로고침 후 다시 시도해 주세요.');window.PaypleCpayAuthCheck(p.form)
}
const date=v=>new Date(v+'T12:00:00').toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'short'}),tel=v=>String(v||'').replace(/^(01\d|02|0\d\d)(\d{3,4})(\d{4})$/,'$1-$2-$3'),ym=m=>Number(m.slice(0,4))+'년 '+Number(m.slice(5))+'월'
export const FEES='수수료는 한 달 결제 금액 1,000만 원까지 3.5%, 1억 원까지 3%, 10억 원까지 2%, 30억 원까지 1.5%, 그 위는 1%입니다. 부가세와 카드사 수수료는 따로 뺍니다.'
const LABEL={asked:'결제 전 주문',bank:'입금 대기',paid:'결제 완료',ready:'준비 중',sent:'배송 중',done:'배송 완료',closed:'구매 확정',cancelled:'취소됨'}
export const label=r=>r.claim?'취소 요청':r.type==='stay'&&r.state==='ready'?'예약 확정':r.type==='stay'&&r.state==='closed'?'이용 완료':r.type==='pass'&&r.state==='closed'?'확정됨':r.how==='pickup'&&r.state==='done'?'전달 완료':LABEL[r.state]||''
const busy=async(b,fn)=>{const t=b.textContent;b.disabled=true;try{return await fn()}catch(e){toast(e.message)}finally{b.disabled=false;b.textContent=t}}
const BANKS=['국민은행','신한은행','우리은행','하나은행','농협은행','기업은행','카카오뱅크','토스뱅크','케이뱅크','새마을금고','우체국','신협','수협은행','SC제일은행','부산은행','대구은행(iM뱅크)','광주은행','전북은행','경남은행','제주은행']

// 판매 조건. 처음 계좌를 넣을 때 한 번 동의를 받는다. 이용약관의 '홈페이지 판매와 수수료'와 같은 내용이다
const dealBox=B=>B.deal?'':`<div class="sh-k"><b>판매 수수료와 정산 조건</b><ul><li>${FEES}</li><li>카드로 결제된 금액은 구매가 확정된 뒤 수수료를 빼고 매주 금요일에 보내 드립니다.</li><li>${B.phoneOpen?'무통장입금과 휴대폰결제':'무통장입금'} 수수료는 카드 정산에서 빼고, 못 뺀 금액은 매달 1일에 청구합니다. 10일까지 내지 않으면 그 결제 수단이 잠깁니다.</li><li>환불한 금액에는 수수료를 받지 않습니다. 상품과 배송, 환불은 판매자가 책임집니다.</li></ul></div><label class="tog"><input type="checkbox" name="deal" required> <span>위 조건과 <a href="/terms" target="_blank" rel="noopener">이용약관</a>에 동의합니다</span></label>`
export function askDeal(B,save){const d=dialog(`<form class="dlg"><h2>판매 조건 확인</h2><p>동의하면 넣어 둔 계좌로 바로 결제를 받을 수 있습니다.</p>${dealBox({...B,deal:''})}<div class="acts"><button type="button" data-close>취소</button><button class="go">동의하기</button></div></form>`);$('form',d).onsubmit=e=>{e.preventDefault();busy($('.go',d),async()=>{await save({deal:true});d.close();toast('동의했습니다.')})}}
// 계좌 넣기. what: deposit 손님이 입금할 계좌, account 카드 결제를 정산 받을 계좌. 하나만 넣고 둘 다 쓸 수 있다
export function askAccount(what,B,save){
 const cash=what==='deposit',a=cash?B.deposit:B.account,other=cash?B.account:B.deposit
 const d=dialog(`<form class="dlg"><h2>${cash?'무통장입금 받을 계좌':'정산 받을 계좌'}</h2><p>${cash?'손님이 주문한 뒤에만 보입니다. 입금된 돈은 이 계좌로 바로 들어옵니다.':'카드로 결제된 금액을 매주 금요일에 모아 보내 드립니다.'} 사업자는 사업자 명의, 개인은 본인 명의 계좌를 넣어 주세요.</p><label>은행<select name="bank" required><option value="">고르기</option>${BANKS.map(b=>`<option ${b===a?.bank?'selected':''}>${b}</option>`).join('')}</select></label><label>계좌번호<input name="no" inputmode="numeric" maxlength="24" autocomplete="off" required placeholder="${h(a?.no||'숫자만')}"></label><label>예금주<input name="name" maxlength="30" required value="${h(a?.name||'')}"></label><label class="tog"><input type="checkbox" name="both" ${other?'':'checked'}> ${cash?'카드 결제 정산도 이 계좌로 받기':'무통장입금도 이 계좌로 받기'}</label>${B.hub?`<div data-real><label>누구 계좌인가요<select name="kind"><option value="0">개인, 개인사업자</option><option value="6">법인</option></select></label><label>예금주 생년월일 6자리 <small>법인은 사업자등록번호</small><input name="info" inputmode="numeric" autocomplete="off" maxlength="12"></label><p class="hint">정산 받을 계좌가 맞는지 결제대행사에서 확인할 때만 쓰고 저장하지 않습니다.</p></div>`:''}${dealBox(B)}<div class="acts"><button type="button" data-close>취소</button><button class="go">저장</button></div></form>`)
 const R=$('[data-real]',d),needs=()=>!!R&&(!cash||$('[name=both]',d).checked);if(R){const sync=()=>{R.hidden=!needs();$('[name=info]',d).required=needs()};$('[name=both]',d).addEventListener('change',sync);sync()}
 $('form',d).onsubmit=e=>{e.preventDefault();const f=e.target,x={bank:f.bank.value,no:f.no.value,name:f.name.value,...(needs()?{kind:f.kind.value,info:f.info.value}:{})};busy($('.go',d),async()=>{await save({...(f.deal?{deal:true}:{}),[what]:x,...(f.both.checked?{[cash?'account':'deposit']:x}:{})});d.close();toast('계좌를 저장했습니다.')})}
}
export const acct=a=>a?h(a.bank+' '+a.no+' '+a.name):'아직 넣지 않았습니다.'
// 페이앱 연결. 사장님이 가입한 페이앱의 연동 값을 넣으면 서버가 확인 요청을 만들었다가 바로 거두고, 맞을 때만 켠다
export function askPhone(B,save){
 const d=dialog(`<form class="dlg"><h2>페이앱 연결</h2><p>손님이 휴대폰 요금으로 결제한 돈을 페이앱이 사장님 통장으로 보냅니다.</p>${B.mode==='mock'?'<p class="hint">시험용 화면입니다. 실제 값 대신 아무 영문이나 여섯 글자 넘게 넣어 보세요.</p>':''}<ol class="sh-o"><li><a href="https://www.payapp.kr" target="_blank" rel="noopener noreferrer">페이앱</a>에 판매자로 가입하고 휴대폰결제 심사를 받습니다.</li><li>페이앱 관리자의 설정, 연동 정보에서 값을 복사해 아래에 붙여 넣습니다.</li></ol><label>판매자 아이디<input name="userid" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><label>연동 KEY<input name="linkkey" maxlength="300" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><label>결제 KEY<input name="paykey" maxlength="300" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><label>페이앱에 가입한 휴대폰 번호<input name="tel" type="tel" inputmode="numeric" maxlength="13" required value="${h(tel(B.tel))}"></label><p class="hint" style="margin-top:12px">값이 맞는지 보려고 1,000원짜리 요청을 만들었다가 바로 취소합니다. 돈이 나가거나 문자가 가지 않습니다.</p>${dealBox(B)}<div class="acts"><button type="button" data-close>취소</button><button class="go">연결하기</button></div></form>`)
 $('form',d).onsubmit=e=>{e.preventDefault();const f=e.target;busy($('.go',d),async()=>{await save({userid:f.userid.value.trim(),linkkey:f.linkkey.value.trim(),paykey:f.paykey.value.trim(),tel:f.tel.value,...(f.deal?{deal:true}:{})});d.close()})}
}
export const phoneText=P=>!P?'사장님이 페이앱에 가입해 연결하면 손님이 휴대폰 요금으로 결제할 수 있습니다. 돈은 페이앱이 사장님 통장으로 보냅니다.':P.wait?h(P.wait.id)+' 계정의 확인 신호를 기다리고 있습니다. 길면 5분쯤 걸립니다. 그래도 켜지지 않으면 다시 연결해 주세요.':'페이앱 '+h(P.id)+' 계정에 연결됐습니다.'+(P.on?'':' (꺼 둠)')
export const KIND={M:'회원',G:'비회원',X:'탈퇴한 회원'}
export const spent={unpaid:'내야 함',paying:'확인 중',paid:'냈음',cut:'정산에서 뺌',waived:'받지 않음'}

// ---- 대표: 이번 주 보낼 돈과 보낸 돈
export async function openSettle(app,{bar}){
 let O;const go=async(op='office',d={})=>{O=await shopApi(op,d);draw()}
 app.innerHTML=bar('판매 정산','#/')+'<main class="page"><p class="hint">불러오는 중입니다.</p></main>'
 try{await go()}catch(e){app.innerHTML=bar('판매 정산','#/')+`<main class="page"><h1>판매 정산</h1><p>${h(e.message)}</p></main>`;return}
 function draw(){
  const months=Array.from({length:13},(_,i)=>{const d=new Date(Date.now()+324e5);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-i);return d.toISOString().slice(0,7)}),owed=(O.dues||[]).filter(d=>['unpaid','paying'].includes(d.state)),got=(O.dues||[]).filter(d=>!owed.includes(d)).slice(0,20)
  const T=O.totals.reduce((a,x)=>({g:a.g+x.gross,f:a.f+x.fee,c:a.c+(x.bank||0)}),{g:0,f:0,c:0}),mode={live:'실제 결제',test:'페이플 시험 결제',mock:'모의 결제',off:'꺼짐 (페이플 키가 없음)'}[O.mode]
  const row=(r,x)=>`<li><div class="sh-r"><span class="sh-s ${r.state==='지급 완료'?'':'on'}">${h(r.state||(r.account?'금요일 정산':'계좌 없음'))}</span><span class="sh-w"><b>${h(r.shop)}</b><small>${r.account?h(r.account.bank+' '+r.account.no+' '+r.account.name):'판매자가 아직 계좌를 넣지 않았습니다.'}<br>주문 ${r.orders.length}건, 카드 결제 ${won(r.gross)}${r.bank?', 휴대폰·무통장 '+won(r.bank)+'(판매자가 바로 받음)':''}, 구조픽 수수료 ${won(r.fee)}, 부가세 ${won(r.vat)}, 카드사 수수료 ${won(r.pg)}${r.cuts?', 밀린 수수료 '+won(r.cuts.reduce((n,c)=>n+c.won,0))+' 뺌':''}</small>${r.pay?.msg?`<small class="bad">${h(r.pay.msg)}</small>`:''}</span><strong>${r.net<0?'받을 돈 '+won(-r.net):won(r.net)}</strong>${x&&r.state!=='지급 완료'&&['asked','running','unknown'].includes(r.pay?.st)?`<span class="sh-s on">${r.pay.st==='unknown'?'확인 필요':'보내는 중'}</span>${r.pay.st==='unknown'?`<button type="button" data-pay="${h(x)}" data-site="${h(r.site)}" data-sure>보낸 것 확인함</button>`:''}`:x&&r.state!=='지급 완료'&&r.account?`<button type="button" data-copy="${h(r.account.bank+' '+r.account.no+' '+r.net)}">복사</button><button type="button" class="go" data-pay="${h(x)}" data-site="${h(r.site)}">보냈습니다</button>`:''}</div></li>`
  app.innerHTML=bar('판매 정산','#/')+`<main class="page sh"><h1>판매 정산</h1><p>고객사 홈페이지에서 결제된 금액입니다. 매주 금요일 아침에 구매 확정된 주문을 저절로 모읍니다.</p>
  <dl class="sh-m"><div><dt>결제 금액 합계${T.c?`<br><small>이 중 판매자가 바로 받은 금액 ${won(T.c)}</small>`:''}</dt><dd>${won(T.g)}</dd></div><div><dt>구조픽 수수료 합계</dt><dd>${won(T.f)}</dd></div><div><dt>카드 결제 상태</dt><dd>${mode}</dd></div></dl>
  <section><h2>보낼 돈</h2>${O.hub?`<p class="hint">계좌를 확인한 판매자에게는 페이플 잔액에서 바로 보냅니다. 확인하지 않은 계좌는 직접 보내고 ‘보냈습니다’를 눌러 주세요.</p><div class="acts" style="justify-content:flex-start;margin:10px 0 4px"><button type="button" class="go" data-send>페이플로 한꺼번에 보내기</button></div><label class="tog"><input type="checkbox" data-auto ${O.config.auto===true?'checked':''}> 금요일마다 저절로 보내기</label>`:''}${O.batches.some(b=>b.rows.some(r=>r.state!=='지급 완료'))?O.batches.filter(b=>b.rows.some(r=>r.state!=='지급 완료')).map(b=>`<h3>${date(b.date)} 정산</h3><ul class="sh-l">${b.rows.filter(r=>r.state!=='지급 완료').map(r=>row(r,b.date)).join('')}</ul>`).join(''):'<p class="hint">지금 보낼 돈이 없습니다.</p>'}</section>
  <section><h2>다음 정산에 모일 돈</h2>${O.next.length?`<ul class="sh-l">${O.next.map(r=>row(r)).join('')}</ul><p><button type="button" data-now>지금 바로 마감하기</button></p>`:'<p class="hint">구매가 확정된 새 주문이 없습니다.</p>'}</section>
  <section><h2>받을 수수료</h2><p class="hint">휴대폰결제와 무통장입금은 돈이 판매자에게 바로 들어갑니다. 카드 정산에서 못 뺀 수수료를 매달 1일에 저절로 청구하고, 10일까지 내지 않으면 그 판매자의 두 결제 수단이 잠깁니다. 1,000원보다 적으면 다음 달로 넘깁니다.</p>${owed.length?`<ul class="sh-l">${owed.map(d=>`<li><div class="sh-r"><span class="sh-s ${d.late?'bad':'on'}">${d.state==='paying'?'확인 중':d.late?'밀림, 잠금':'받을 돈'}</span><span class="sh-w"><b>${h(d.shop)}</b><small>${date(d.upto)}까지, 주문 ${d.n}건, 공급가액 ${won(d.fee)}, 부가세 ${won(d.vat)}${d.over?', 정산한 뒤 환불된 금액 '+won(d.over):''}<br>${date(d.until)}까지, 청구번호 ${h(d.id)}</small></span><strong>${won(d.won)}</strong>${d.state==='unpaid'?`<button type="button" data-due="waive" data-i="${h(d.id)}" data-site="${h(d.site)}">받지 않기</button><button type="button" class="go" data-due="paid" data-i="${h(d.id)}" data-site="${h(d.site)}">받았습니다</button>`:''}</div></li>`).join('')}</ul>`:'<p>지금 받을 수수료가 없습니다.</p>'}<p><button type="button" data-bill>쌓인 수수료 지금 청구하기</button></p>${got.length?`<details class="sh-g"><summary>지난 청구 ${got.length}건</summary><ul>${got.map(d=>`<li><small>${h(d.id)} · ${spent[d.state]}${d.how?' · '+h(d.how):''}</small>${h(d.shop)} ${won(d.won)}</li>`).join('')}</ul></details>`:''}<label class="tog"><input type="checkbox" data-direct ${O.config.direct===false?'':'checked'}> 휴대폰결제와 무통장입금에도 수수료 받기</label></section>
  <section><h2>휴대폰결제 열기</h2><p class="hint">꺼 두면 손님, 사장님, 견본 화면 어디에도 보이지 않습니다. 켜면 모든 사장님이 자기 페이앱을 연결할 수 있습니다. 한 곳만 먼저 해 보려면 그 홈페이지의 주문 관리, 정산에서 켜세요.</p><label class="tog"><input type="checkbox" data-cell ${O.config.phone===true?'checked':''}> 모든 홈페이지에 휴대폰결제 열기</label></section>
  <section><h2>이메일 안내</h2><p class="hint">손님의 주문 안내와, 휴대폰 알림을 켜지 않은 사장님의 주문 알림을 이메일로 보냅니다.</p><p><button type="button" data-mailtest>내 메일로 시험 발송</button></p></section>
  <section><h2>세무용 엑셀</h2><p class="hint">결제한 달을 기준으로 모든 판매자의 판매, 환불, 수수료, 정산액을 받습니다. 판매자별 합계로 수수료 세금계산서를 끊을 수 있습니다.</p><form class="sh-f sh-x"><label>달<select name="m">${months.map((m,i)=>`<option value="${m}">${ym(m)}</option>`).join('')}</select></label><button class="go">엑셀 받기</button></form></section>
  <section><h2>카드사(PG) 수수료율</h2><p class="hint">페이플 계약서에 적힌 요율을 부가세까지 넣어 적어 주세요. 이후 결제부터 판매자 정산에서 뺍니다. 0이면 구조픽이 부담합니다.</p><form class="sh-f"><label>요율 (%)<input name="pg" inputmode="decimal" maxlength="5" value="${(O.config.pg||0)/100}"></label><button class="go">저장</button></form></section>
  <section><h2>홈페이지별 합계</h2>${O.totals.length?`<ul class="sh-l">${O.totals.map(x=>`<li><a class="sh-r" href="#/desk/${h(x.site)}/orders"><span class="sh-w"><b>${h(x.shop)}</b><small>주문 ${x.orders}건, 수수료 ${won(x.fee)}${x.account?'':', 계좌 없음'}${x.deal?'':', 수수료 동의 전'}</small></span><strong>${won(x.gross)}</strong></a></li>`).join('')}</ul>`:'<p class="hint">아직 주문이 없습니다.</p>'}</section>
  <section><h2>보낸 돈</h2>${O.batches.some(b=>b.rows.some(r=>r.state==='지급 완료'))?O.batches.map(b=>[b,b.rows.filter(r=>r.state==='지급 완료')]).filter(x=>x[1].length).map(([b,L])=>`<h3>${date(b.date)} 정산</h3><ul class="sh-l">${L.map(r=>row(r)).join('')}</ul>`).join(''):'<p class="hint">아직 없습니다.</p>'}</section></main>`
  $$('[data-copy]').forEach(b=>b.onclick=()=>navigator.clipboard.writeText(b.dataset.copy).then(()=>toast('계좌와 금액을 복사했습니다.'),()=>toast('복사하지 못했습니다.')))
  $$('[data-pay]').forEach(b=>b.onclick=async()=>{if(await ask('송금을 마쳤나요?','판매자 화면에 지급 완료로 표시됩니다. 되돌릴 수 없습니다.','보냈습니다'))busy(b,()=>go('payout',{date:b.dataset.pay,site:b.dataset.site,...('sure' in b.dataset?{sure:true}:{})}))})
  $('[data-now]')?.addEventListener('click',async e=>{const b=e.target;if(await ask('지금 마감할까요?','구매가 확정된 주문을 오늘 날짜로 모읍니다.','마감하기'))busy(b,()=>go('close'))})
  $('[data-send]')?.addEventListener('click',async e=>{const b=e.target;if(await ask('정산금을 보낼까요?','계좌를 확인한 판매자에게 지금 이체합니다. 보낸 돈은 되돌릴 수 없습니다.','보내기'))busy(b,async()=>{await go('send');const s=O.sent||{};toast([s.sent&&s.sent+'건을 보냈습니다.',s.running>0&&s.running+'건을 확인하고 있습니다.',s.waiting>0&&!s.note&&s.waiting+'건은 페이플에 돈이 들어오면 보냅니다.',s.failed&&s.failed+'건은 보내지 못했습니다.',s.note].filter(Boolean).join(' ')||'보낼 정산이 없습니다.')})})
  $('[data-auto]')?.addEventListener('change',async e=>{const b=e.target,on=b.checked;if(on&&!await ask('금요일마다 저절로 보낼까요?','매주 금요일 아침에 마감한 정산금을 확인 없이 바로 이체합니다. 언제든 끌 수 있습니다.','켜기')){b.checked=false;return}go('config',{auto:on}).then(()=>toast(on?'자동 송금을 켰습니다.':'자동 송금을 껐습니다.')).catch(x=>{toast(x.message);b.checked=!on})})
  $('[data-mailtest]').onclick=e=>busy(e.target,async()=>{const r=await shopApi('mailtest');toast(r.ok?r.to+'로 보냈습니다. 안 보이면 스팸함을 확인해 주세요.':'보내지 못했습니다. 발송 기능이 켜져 있는지 확인해 주세요.')})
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
 ${P.on?`<h3 style="margin-top:18px">무통장입금 계좌</h3>${site?'<div data-depbox><p class="hint">확인하는 중입니다.</p></div><div data-phonebox></div>':'<p class="hint">내 홈페이지로 저장한 뒤 넣을 수 있습니다.</p>'}`:''}${live?`<div class="acts"><a class="btnlike sm sub" href="#/desk/${h(site)}/orders">주문과 정산 보기</a></div>`:''}</div>`
}
// 수정 화면의 운영 메뉴: 손님 회원가입 켜고 끄기. 게시할 때 반영된다
export const memPanel=(on,site,live)=>`<div class="bellbox" data-mem><h3>손님 회원가입</h3><p class="hint">켜면 홈페이지 아래쪽에 로그인 단추가 생기고, 누르면 로그인, 회원가입, 내 주문이 나옵니다. 손님은 주문과 배송을 한곳에서 보고, 사장님은 손님 목록을 관리합니다. 회원은 이 홈페이지에만 가입됩니다.</p><label class="tog"><input type="checkbox" ${on?'checked':''}> 손님 회원가입 받기</label>${live?`<div class="acts"><a class="btnlike sm sub" href="#/desk/${h(site)}/people">손님 관리 열기</a></div>`:''}</div>`
// 수정 화면에서 사장님이 입금 계좌를 넣는 자리. 계좌는 홈페이지 문서가 아니라 주문 장부에만 두고, 주문한 손님에게만 보인다
export async function depositBox(box,site){
 if(!box)return
 const draw=B=>{if(!box.isConnected)return;const D=B.deposit,X=box.parentElement.querySelector('[data-phonebox]'),P=B.phone;if(X){X.innerHTML=B.phoneOpen?`<h3 style="margin-top:18px">휴대폰결제</h3><p class="hint">${phoneText(P)}</p><div class="acts"><button type="button">${P?'다시 연결하기':'페이앱 연결하기'}</button></div>`:'';$('button',X)?.addEventListener('click',()=>askPhone(B,async v=>{const N=await shopApi('phone',{site,...v});draw(N);toast(N.phone?.wait?'페이앱의 확인 신호를 기다립니다.':'휴대폰결제를 켰습니다.')}))}box.innerHTML=`<p class="hint">${D?acct(D)+(D.on?'':' (꺼 둠)'):'계좌를 넣으면 손님이 결제할 때 무통장입금을 고를 수 있습니다. 정식 운영부터 받을 수 있습니다.'}</p><div class="acts"><button type="button" class="${D?'':'go'}">${D?'계좌 바꾸기':'계좌 넣기'}</button></div>`;$('button',box).onclick=()=>askAccount('deposit',B,async x=>draw(await shopApi('setup',{site,...x})))}
 try{draw(await shopApi('board',{site}))}catch(e){box.innerHTML='<p class="hint">'+h(e.message)+'</p>'}
}
export function readSales(el,pay={}){
 const k=el.name,v=el.type==='checkbox'?el.checked:k==='rule'?el.value.trim():Number(el.value.replace(/\D/g,''))||0;return {...pay,[k]:v}
}
