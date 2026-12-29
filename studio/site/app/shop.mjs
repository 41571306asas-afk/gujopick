// 대표의 정산(#/settle), 계좌 넣기, 수정 화면의 결제 설정. 사장님이 주문과 정산을 보는 화면은 desk.mjs 에 있다.
import {$,$$,h,toast,dialog,ask} from './kit.mjs'
import {won} from '../price.mjs'
export async function shopApi(op,data={}){
 const r=await fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...data})}),v=await r.json().catch(()=>({}))
 if(!r.ok)throw Error(v.error||'잠시 후 다시 시도해 주세요.');return v
}
const date=v=>new Date(v+'T12:00:00').toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'short'})
export const FEES='수수료는 한 달 결제 금액 1,000만 원까지 3.5%, 1억 원까지 3%, 10억 원까지 2%, 30억 원까지 1.5%, 그 위는 1%입니다. 부가세와 카드사 수수료는 따로 뺍니다.'
const LABEL={asked:'결제 전 주문',bank:'입금 대기',paid:'결제 완료',ready:'준비 중',sent:'배송 중',done:'배송 완료',closed:'구매 확정',cancelled:'취소됨'}
export const label=r=>r.claim?'취소 요청':r.type==='stay'&&r.state==='ready'?'예약 확정':r.type==='stay'&&r.state==='closed'?'이용 완료':r.type==='pass'&&r.state==='closed'?'확정됨':r.how==='pickup'&&r.state==='done'?'전달 완료':LABEL[r.state]||''
const busy=async(b,fn)=>{const t=b.textContent;b.disabled=true;try{return await fn()}catch(e){toast(e.message)}finally{b.disabled=false;b.textContent=t}}
const BANKS=['국민은행','신한은행','우리은행','하나은행','농협은행','기업은행','카카오뱅크','토스뱅크','케이뱅크','새마을금고','우체국','신협','수협은행','SC제일은행','부산은행','대구은행(iM뱅크)','광주은행','전북은행','경남은행','제주은행']

// 계좌 넣기. what: deposit 손님이 입금할 계좌, account 카드 결제를 정산 받을 계좌. 하나만 넣고 둘 다 쓸 수 있다
export function askAccount(what,B,save){
 const cash=what==='deposit',a=cash?B.deposit:B.account,other=cash?B.account:B.deposit
 const d=dialog(`<form class="dlg"><h2>${cash?'무통장입금 받을 계좌':'정산 받을 계좌'}</h2><p>${cash?'손님이 주문한 뒤에만 보입니다. 입금된 돈은 이 계좌로 바로 들어옵니다.':'카드로 결제된 금액을 매주 금요일에 모아 보내 드립니다.'} 사업자는 사업자 명의, 개인은 본인 명의 계좌를 넣어 주세요.</p><label>은행<select name="bank" required><option value="">고르기</option>${BANKS.map(b=>`<option ${b===a?.bank?'selected':''}>${b}</option>`).join('')}</select></label><label>계좌번호<input name="no" inputmode="numeric" maxlength="24" autocomplete="off" required placeholder="${h(a?.no||'숫자만')}"></label><label>예금주<input name="name" maxlength="30" required value="${h(a?.name||'')}"></label><label class="tog"><input type="checkbox" name="both" ${other?'':'checked'}> ${cash?'카드 결제 정산도 이 계좌로 받기':'무통장입금도 이 계좌로 받기'}</label><div class="acts"><button type="button" data-close>취소</button><button class="go">저장</button></div></form>`)
 $('form',d).onsubmit=e=>{e.preventDefault();const f=e.target,x={bank:f.bank.value,no:f.no.value,name:f.name.value};busy($('.go',d),async()=>{await save({[what]:x,...(f.both.checked?{[cash?'account':'deposit']:x}:{})});d.close();toast('계좌를 저장했습니다.')})}
}
export const acct=a=>a?h(a.bank+' '+a.no+' '+a.name):'아직 넣지 않았습니다.'

// ---- 대표: 이번 주 보낼 돈과 보낸 돈
export async function openSettle(app,{bar}){
 let O;const go=async(op='office',d={})=>{O=await shopApi(op,d);draw()}
 app.innerHTML=bar('판매 정산','#/')+'<main class="page"><p class="hint">불러오는 중입니다.</p></main>'
 try{await go()}catch(e){app.innerHTML=bar('판매 정산','#/')+`<main class="page"><h1>판매 정산</h1><p>${h(e.message)}</p></main>`;return}
 function draw(){
  const T=O.totals.reduce((a,x)=>({g:a.g+x.gross,f:a.f+x.fee,c:a.c+(x.bank||0)}),{g:0,f:0,c:0}),mode={live:'실제 결제',test:'페이플 시험 결제',mock:'모의 결제',off:'꺼짐 (페이플 키가 없음)'}[O.mode]
  const row=(r,x)=>`<li><div class="sh-r"><span class="sh-s ${r.state==='지급 완료'?'':'on'}">${h(r.state||(r.account?'금요일 정산':'계좌 없음'))}</span><span class="sh-w"><b>${h(r.shop)}</b><small>${r.account?h(r.account.bank+' '+r.account.no+' '+r.account.name):'판매자가 아직 계좌를 넣지 않았습니다.'}<br>주문 ${r.orders.length}건, 카드 결제 ${won(r.gross)}${r.bank?', 무통장입금 '+won(r.bank)+'(판매자가 직접 받음)':''}, 구조픽 수수료 ${won(r.fee)}, 부가세 ${won(r.vat)}, 카드사 수수료 ${won(r.pg)}</small></span><strong>${r.net<0?'넘김 '+won(-r.net):won(r.net)}</strong>${x&&r.state!=='지급 완료'&&r.account?`<button type="button" data-copy="${h(r.account.bank+' '+r.account.no+' '+r.net)}">복사</button><button type="button" class="go" data-pay="${h(x)}" data-site="${h(r.site)}">보냈습니다</button>`:''}</div></li>`
  app.innerHTML=bar('판매 정산','#/')+`<main class="page sh"><h1>판매 정산</h1><p>고객사 홈페이지에서 결제된 금액입니다. 매주 금요일 아침에 구매 확정된 주문을 저절로 모읍니다.</p>
  <dl class="sh-m"><div><dt>결제 금액 합계${T.c?`<br><small>이 중 무통장입금 ${won(T.c)}</small>`:''}</dt><dd>${won(T.g)}</dd></div><div><dt>구조픽 수수료 합계</dt><dd>${won(T.f)}</dd></div><div><dt>카드 결제 상태</dt><dd>${mode}</dd></div></dl>
  <section><h2>보낼 돈</h2>${O.batches.some(b=>b.rows.some(r=>r.state!=='지급 완료'))?O.batches.filter(b=>b.rows.some(r=>r.state!=='지급 완료')).map(b=>`<h3>${date(b.date)} 정산</h3><ul class="sh-l">${b.rows.filter(r=>r.state!=='지급 완료').map(r=>row(r,b.date)).join('')}</ul>`).join(''):'<p class="hint">지금 보낼 돈이 없습니다.</p>'}</section>
  <section><h2>다음 금요일에 모일 돈</h2>${O.next.length?`<ul class="sh-l">${O.next.map(r=>row(r)).join('')}</ul><p><button type="button" data-now>지금 바로 마감하기</button></p>`:'<p class="hint">구매가 확정된 새 주문이 없습니다.</p>'}</section>
  <section><h2>무통장입금 수수료</h2><p class="hint">무통장입금은 돈이 판매자 통장으로 바로 들어갑니다. 켜 두면 카드와 같은 수수료를 매겨 그 판매자의 다음 카드 정산에서 뺍니다. 카드 매출이 없으면 빼지 못하고 쌓입니다.</p><label class="tog"><input type="checkbox" data-direct ${O.config.direct===false?'':'checked'}> 무통장입금 주문에도 수수료 받기</label></section>
  <section><h2>카드사(PG) 수수료율</h2><p class="hint">페이플 계약서에 적힌 요율을 부가세까지 넣어 적어 주세요. 이후 결제부터 판매자 정산에서 뺍니다. 0이면 구조픽이 부담합니다.</p><form class="sh-f"><label>요율 (%)<input name="pg" inputmode="decimal" maxlength="5" value="${(O.config.pg||0)/100}"></label><button class="go">저장</button></form></section>
  <section><h2>홈페이지별 합계</h2>${O.totals.length?`<ul class="sh-l">${O.totals.map(x=>`<li><a class="sh-r" href="#/desk/${h(x.site)}/orders"><span class="sh-w"><b>${h(x.shop)}</b><small>주문 ${x.orders}건, 수수료 ${won(x.fee)}${x.account?'':', 계좌 없음'}</small></span><strong>${won(x.gross)}</strong></a></li>`).join('')}</ul>`:'<p class="hint">아직 주문이 없습니다.</p>'}</section>
  <section><h2>보낸 돈</h2>${O.batches.some(b=>b.rows.some(r=>r.state==='지급 완료'))?O.batches.map(b=>[b,b.rows.filter(r=>r.state==='지급 완료')]).filter(x=>x[1].length).map(([b,L])=>`<h3>${date(b.date)} 정산</h3><ul class="sh-l">${L.map(r=>row(r)).join('')}</ul>`).join(''):'<p class="hint">아직 없습니다.</p>'}</section></main>`
  $$('[data-copy]').forEach(b=>b.onclick=()=>navigator.clipboard.writeText(b.dataset.copy).then(()=>toast('계좌와 금액을 복사했습니다.'),()=>toast('복사하지 못했습니다.')))
  $$('[data-pay]').forEach(b=>b.onclick=async()=>{if(await ask('송금을 마쳤나요?','판매자 화면에 지급 완료로 표시됩니다. 되돌릴 수 없습니다.','보냈습니다'))busy(b,()=>go('payout',{date:b.dataset.pay,site:b.dataset.site}))})
  $('[data-now]')?.addEventListener('click',async e=>{const b=e.target;if(await ask('지금 마감할까요?','구매가 확정된 주문을 오늘 날짜로 모읍니다.','마감하기'))busy(b,()=>go('close'))})
  $('[data-direct]').onchange=e=>go('config',{direct:e.target.checked}).then(()=>toast('저장했습니다. 지금부터 확인하는 입금에 적용합니다.')).catch(x=>toast(x.message))
  $('.sh-f').onsubmit=e=>{e.preventDefault();const v=Math.round(parseFloat(e.target.pg.value)*100);busy($('.go',e.target),async()=>{await go('config',{pg:v});toast('저장했습니다.')})}
 }
}

// ---- 수정 화면의 운영 메뉴: 온라인 결제 설정. pay 값은 홈페이지 문서에 함께 저장되고 게시할 때 반영된다.
export function salesPanel(P,site,live){
 const num=n=>Number(n||0).toLocaleString('ko-KR')
 if(!P.can)return P.why==='design'?'':`<div class="bellbox"><h3>온라인 결제</h3><p class="hint">${P.why==='law'?'온라인 결제가 막힌 업종이라 문의로 받습니다.':'금액이 적힌 상품이 없어 문의로 받습니다. 상품 금액을 원 단위로 적으면 결제를 켤 수 있습니다.'}</p></div>`
 const cart=P.type==='cart'
 return `<div class="bellbox" data-sales><h3>온라인 결제</h3><p class="hint">손님이 홈페이지에서 ${P.type==='stay'?'날짜를 고르고':P.type==='pass'?'이용권을 고르고':'상품을 담고'} 무통장입금, 신용카드, 카카오페이, 네이버페이로 결제합니다.</p>
 <label class="tog"><input type="checkbox" name="on" ${P.on?'checked':''}> 온라인 결제 받기</label>${P.on?`${cart?`<label class="tog"><input type="checkbox" name="ship" ${P.ship?'checked':''}> 택배로 보내기</label><label class="tog"><input type="checkbox" name="pickup" ${P.pickup?'checked':''}> 매장에서 직접 받기</label>`:''}${cart&&P.ship?`<label>배송비 (원)<input name="fee" inputmode="numeric" maxlength="7" value="${num(P.fee)}"></label>${P.keys.nofree?'':`<label>무료배송 기준 (원)<input name="free" inputmode="numeric" maxlength="9" value="${num(P.free)}"><small>0이면 언제나 배송비를 받습니다.</small></label>`}<label>제주·섬 지역 추가 배송비 (원)<input name="far" inputmode="numeric" maxlength="7" value="${num(P.far)}"></label>`:''}<label>취소와 환불 안내<textarea name="rule" maxlength="400">${h(P.rule)}</textarea></label>`:''}
 ${P.on?`<h3 style="margin-top:18px">무통장입금 계좌</h3>${site?'<div data-depbox><p class="hint">확인하는 중입니다.</p></div>':'<p class="hint">내 홈페이지로 저장한 뒤 넣을 수 있습니다.</p>'}`:''}${live?`<div class="acts"><a class="btnlike sm sub" href="#/desk/${h(site)}/orders">주문과 정산 보기</a></div>`:''}</div>`
}
// 수정 화면에서 사장님이 입금 계좌를 넣는 자리. 계좌는 홈페이지 문서가 아니라 주문 장부에만 두고, 주문한 손님에게만 보인다
export async function depositBox(box,site){
 if(!box)return
 const draw=B=>{if(!box.isConnected)return;const D=B.deposit;box.innerHTML=`<p class="hint">${D?acct(D)+(D.on?'':' (꺼 둠)'):'계좌를 넣으면 손님이 결제할 때 무통장입금을 고를 수 있습니다. 정식 운영부터 받을 수 있습니다.'}</p><div class="acts"><button type="button" class="${D?'':'go'}">${D?'계좌 바꾸기':'계좌 넣기'}</button></div>`;$('button',box).onclick=()=>askAccount('deposit',B,async x=>draw(await shopApi('setup',{site,...x})))}
 try{draw(await shopApi('board',{site}))}catch(e){box.innerHTML='<p class="hint">'+h(e.message)+'</p>'}
}
export function readSales(el,pay={}){
 const k=el.name,v=el.type==='checkbox'?el.checked:k==='rule'?el.value.trim():Number(el.value.replace(/\D/g,''))||0;return {...pay,[k]:v}
}
