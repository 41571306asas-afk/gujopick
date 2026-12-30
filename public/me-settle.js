// 구조픽 ME 사장님 정산 화면. 금액과 날짜는 모두 서버(/api/settle)가 정하고, 여기서는 보여 주기만 한다.
(()=>{
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),won=n=>Number(n||0).toLocaleString('ko-KR')+'원'
const base=['gujo.me','127.0.0.1','localhost'].includes(location.hostname)?'':'https://gujo.me'
const date=v=>{const d=new Date(String(v).slice(0,10)+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일('+'일월화수목금토'[d.getUTCDay()]+')'}
const time=v=>new Date(v).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'})
const banks=[['004','국민은행'],['088','신한은행'],['020','우리은행'],['081','하나은행'],['090','카카오뱅크'],['092','토스뱅크'],['089','케이뱅크'],['011','농협은행'],['012','지역농축협'],['003','기업은행'],['023','SC제일은행'],['027','씨티은행'],['002','산업은행'],['007','수협은행'],['031','iM뱅크'],['032','부산은행'],['039','경남은행'],['034','광주은행'],['037','전북은행'],['035','제주은행'],['045','새마을금고'],['048','신협'],['071','우체국'],['050','저축은행'],['064','산림조합']]
const holds={ship:['발송하면 입금일이 정해져요','아래 판매 목록에서 발송으로 바꿔 주세요.'],use:['이용일이 지나면 입금돼요','예약한 날이 지난 뒤 금요일에 보내요.'],refund:['환불 요청을 처리해 주세요','받아들이거나 거절하면 다음 단계로 넘어가요.'],stopped:['취소한 주문이에요. 환불해 주세요','접수를 취소했지만 받은 돈이 남아 있어요.']}
const css=`:host{display:block}.gs{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;font-variant-numeric:tabular-nums;line-height:1.5;color:#161a20}.gs *{box-sizing:border-box}.gs [hidden]{display:none!important}.gs button{letter-spacing:inherit}.gs p,.gs h4{margin:0}.gs .box{border-radius:18px;background:#f5f7fa;padding:20px}.gs .k{font-size:14px;color:#5c6573;font-weight:550}.gs .sum{font-size:32px;font-weight:760;letter-spacing:-.045em;line-height:1.25;margin:2px 0}.gs small{display:block;font-size:13.5px;color:#5c6573;font-weight:450;line-height:1.55;margin:0}
.gs .ln{display:flex;justify-content:space-between;gap:14px;padding:9px 0;font-size:15px}.gs .ln+.ln{border-top:1px solid #e6e9ee}.gs .ln b{white-space:nowrap}.gs .due{background:#fdecea}.gs .due .sum{color:#b3301e}
.gs button.b{display:block;width:100%;min-height:50px;padding:12px 16px;border:0;border-radius:14px;background:#1f62f2;color:#fff;font:inherit;font-size:16px;font-weight:700;text-align:center;cursor:pointer;margin:14px 0 0}.gs button.b:hover{background:#184fc6}.gs button.b:disabled{opacity:.5;cursor:default}.gs button.g{background:#e9ecf1;color:#38414f}.gs button.g:hover{background:#dfe3ea}.gs button.s{display:inline-block;width:auto;min-height:40px;padding:0 14px;margin:0;font-size:14.5px;border-radius:11px}.gs a.go{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:11px;background:#1f62f2;color:#fff;font-size:14.5px;font-weight:700;text-decoration:none}.gs .duo{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
.gs .seg{display:flex;padding:3px;border-radius:13px;background:#eef1f5}.gs .seg button{flex:1;min-height:40px;border:0;border-radius:11px;background:none;font:inherit;font-size:15px;font-weight:650;color:#5c6573;cursor:pointer}.gs .seg button[aria-selected=true]{background:#fff;color:#161a20;box-shadow:0 1px 3px #10182826}
.gs .row{padding:14px 2px;border-bottom:1px solid #eceef2}.gs .row:last-child{border:0}.gs .top{display:flex;justify-content:space-between;gap:12px;align-items:baseline}.gs .top b{font-weight:680;font-size:15.5px;overflow-wrap:anywhere}.gs .top span{white-space:nowrap;font-weight:700}.gs .tag{display:inline-block;border-radius:7px;padding:2px 8px;font-size:13px;font-weight:650;background:#eef1f5;color:#4a5463;margin-right:6px}.gs .tag.d{background:#e4f5ee;color:#0a7a53}.gs .tag.w{background:#fff2dc;color:#8f5600}.gs .tag.x{background:#fdecea;color:#b3301e}
.gs label{display:grid;gap:6px;font-size:14px;font-weight:600;color:#38414f;margin:14px 0 0}.gs :is(input,select):not([type=checkbox]){width:100%;height:50px;border:0;border-radius:13px;background:#eef1f5;padding:0 14px;font:inherit;font-size:16px;font-weight:500;color:#161a20;margin:0}.gs .box :is(input,select):not([type=checkbox]){background:#fff}.gs :is(input,select,button):focus-visible{outline:2px solid #1f62f2;outline-offset:2px}.gs label.c{display:flex;gap:10px;align-items:flex-start;font-weight:500;line-height:1.5}.gs label.c input{width:22px;height:22px;flex:none;margin:0;accent-color:#1f62f2}
.gs .no{color:#b3301e;font-weight:600;font-size:14.5px;margin-top:10px}.gs .no:empty{display:none}.gs .none{padding:26px 8px;text-align:center;color:#5c6573;font-size:15px}.gs .scroll{overflow-x:auto}.gs table{width:100%;border-collapse:collapse;font-size:14px;text-align:right;white-space:nowrap}.gs :is(th,td){padding:10px 8px;border-bottom:1px solid #eceef2}.gs th{color:#5c6573;font-weight:600}.gs :is(th,td):first-child{text-align:left;padding-left:2px}.gs ul{margin:12px 0 0;padding:0 0 0 18px;font-size:14px;color:#4a5463;line-height:1.6}`
// 결제 키가 없을 때 보여 주는 예시. 이 브라우저 안에서만 바뀌고 서버로 아무것도 보내지 않는다
let sample=null
function makeSample(){
 const D=86400000,kst=t=>new Date(t+32400000).toISOString().slice(0,10),now=Date.now(),day=v=>new Date(v+'T00:00:00Z'),add=(v,n)=>new Date(day(v).getTime()+n*D).toISOString().slice(0,10)
 const pd=v=>{const f=add(v,9);return add(f,(12-day(f).getUTCDay())%7)},today=kst(now),fri=add(today,(12-day(today).getUTCDay())%7),after=v=>v>fri?v:fri
 let n=0;const mk=(label,kind,amount,ago,x={})=>({id:'s'+(++n),label,kind,amount,left:amount,paid:new Date(now-ago*D).toISOString(),refunds:[],...x})
 const list=[mk('수제 라벤더 캔들','goods',28000,.1,{hold:'ship'}),mk('제주 스냅 보정본','digital',50000,1),mk('원데이 꽃꽂이 클래스','reservation',45000,2,{hold:'use',use:add(today,12)}),mk('봄맞이 튤립 꽃다발','goods',32000,3,{refunds:[{id:'r1',state:'requested',amount:32000,reason:'색이 사진과 달라요',created:new Date(now-D).toISOString()}]}),mk('겨울 리스 만들기 키트','goods',39000,5),mk('레시피 모음 PDF','digital',12000,20,{released:true})]
 let account={bank:'예시은행',tail:'1234',holder:'김예시',ok:true,company:'예시 꽃집',kind:'0'},cut=0
 const past=[1,2].map(k=>({payday:add(fri,-7*k),amount:[184000,97000][k-1],state:'sent',sent_at:add(fri,-7*k)+'T01:20:00Z',bank_name:'예시은행',tail:'1234'}))
 const desk=()=>{
  const open=list.filter(o=>!o.released&&o.left>0),why=o=>o.refunds.some(r=>r.state==='requested')?'refund':o.hold,by=new Map(),holds=new Map()
  for(const o of open){const w=why(o);if(w){const h=holds.get(w)||{why:w,n:0,net:0};h.n++;h.net+=o.left;holds.set(w,h)}else{const k=after(pd(kst(Date.parse(o.paid)))),x=by.get(k)||{day:k,n:0,net:0};x.n++;x.net+=o.left;by.set(k,x)}}
  const m=today.slice(0,7),b=day(m+'-01');b.setUTCMonth(b.getUTCMonth()-1);const sale=list.reduce((s,o)=>s+o.amount,0),back=list.reduce((s,o)=>s+o.amount-o.left,0)
  return {open:true,sample:true,account,ready:-cut,coming:0,kept:0,owed:0,rate:{fee:false,pg:0},next:[...by.values()].sort((x,y)=>x.day<y.day?-1:1),holds:[...holds.values()],payouts:past,months:[{month:m,n:list.length,sale,refund:back,fee:0,pg:0,net:sale-back},{month:b.toISOString().slice(0,7),n:11,sale:312000,refund:31000,fee:0,pg:0,net:281000}],orders:list.map(o=>({...o,hold:o.released?null:why(o)||null,payday:after(pd(kst(Date.parse(o.paid)))),needs:null}))}
 }
 return async(op,d)=>{
  const o=list.find(o=>o.id===d.order)
  if(op==='ship'){delete o.hold;return {ok:true}}
  if(op==='refund'){if(!(d.amount>0)||d.amount>o.left)throw Error('환불할 수 있는 금액은 '+won(o.left)+'까지예요.');if(o.released)cut+=d.amount;o.left-=d.amount;const r=o.refunds.find(r=>r.state==='requested');if(r)Object.assign(r,{state:'completed',amount:d.amount});else o.refunds.push({id:'r'+Date.now(),state:'completed',amount:d.amount,reason:'판매자 환불',created:new Date().toISOString()});return {ok:true}}
  if(op==='deny'){for(const x of list)for(const r of x.refunds)if(r.id===d.id)r.state='rejected';return {ok:true}}
  if(op==='account'){account={...account,company:d.company||'예시 꽃집',ok:true};return {ok:true}}
  return desk()
 }
}
async function api(op,d={}){
 if(sample)return sample(op,d)
 const r=await fetch(base+'/api/settle',{method:'POST',credentials:base?'include':'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...d})}),x=await r.json().catch(()=>({error:'응답을 읽지 못했어요. 잠시 후 다시 해 주세요.'}))
 if(x.error)throw Error(x.error);if(x.login)throw Error('다시 로그인해 주세요.')
 if(x.off&&op==='desk'){sample=makeSample();return sample(op,d)}
 return x
}
async function openPay(r){
 if(r.mock){location.href=r.mock;return new Promise(()=>{})}
 const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('결제창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'));document.head.append(s)})
 const m=document.querySelector('meta[name=referrer]');if(m)m.content='strict-origin-when-cross-origin'
 if(!window.PaypleCpayAuthCheck){if(!window.jQuery)await load('https://ajax.googleapis.com/ajax/libs/jquery/3.4.1/jquery.min.js');await load(r.script)}
 if(!window.PaypleCpayAuthCheck)throw Error('결제창을 열지 못했어요. 새로고침 후 다시 해 주세요.')
 window.PaypleCpayAuthCheck(r.form)
}
const state=o=>o.left<=0?['환불 완료','']:o.refunds.some(r=>r.state==='requested')?['환불 요청','x']:o.refunds.some(r=>r.state==='approved')?['환불 처리 중','w']:o.released?['정산 완료','d']:o.hold?[{ship:'발송 전',use:'이용 전',stopped:'취소됨'}[o.hold],'w']:[date(o.payday)+' 입금','']
function file(name,rows){
 const cell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s)&&!/^-?\d+$/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function accountForm(d,edit){
 const a=d.account||{},corp=a.kind==='6',rate=d.sample?'정해진 수수료':(d.rate.fee?'ME는 판매자별로 환불액을 뺀 누적 결제액에 3.5%를 적용합니다. 1천만 원, 1억 원, 10억 원, 30억 원 초과분에는 각각 3%, 2%, 1.5%, 1%를 적용하며 매월 초기화하지 않습니다. 수수료 부가세 별도. ':'')+'카드 수수료 '+(d.rate.pg/100)+'%(부가세 포함)'
 return '<form class="box" data-form novalidate>'+(edit?'<p class="k">입금받을 계좌 바꾸기</p>':'<p style="font-size:19px;font-weight:720;letter-spacing:-.03em">계좌만 등록하면 카드로 팔 수 있어요</p><small style="margin-top:4px">손님이 결제하면 매주 금요일에 이 계좌로 입금해요.</small>')+
 '<label>누구 계좌인가요<select name="kind"><option value="0">개인, 개인사업자</option><option value="6"'+(corp?' selected':'')+'>법인</option></select></label><label>은행<select name="bank"><option value="">골라 주세요</option>'+banks.map(b=>'<option value="'+b[0]+'">'+b[1]+'</option>').join('')+'</select></label><label>계좌번호<input name="num" inputmode="numeric" autocomplete="off" maxlength="20" placeholder="숫자만"></label><label data-person'+(corp?' hidden':'')+'>예금주 생년월일 6자리<input name="info" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="예: 900101"></label>'+
 '<label>손님에게 보일 판매자 이름<input name="company" maxlength="40" value="'+esc(a.company||'')+'" placeholder="상호나 이름"></label><label>사업자등록번호<input name="biz" inputmode="numeric" maxlength="12" value="'+esc(a.biz||'')+'" placeholder="없으면 비워 두세요"></label>'+
 '<div data-biz'+(a.biz||corp?'':' hidden')+'><label>대표자 이름<input name="boss" maxlength="30" value="'+esc(a.boss||'')+'"></label><label>손님이 연락할 번호<input name="tel" inputmode="tel" maxlength="20" value="'+esc(a.tel||'')+'"></label><label>사업장 주소<input name="addr" maxlength="120" value="'+esc(a.addr||'')+'"></label><small style="margin-top:8px">사업자 정보는 법에 따라 결제 화면에 보여요.</small></div>'+
 '<ul><li>목요일부터 수요일까지 판 금액을 다음 주 금요일에 보내요.</li><li>'+esc(rate)+'를 빼고 보내요. 환불하면 그만큼 돌려드려요.</li><li>입금한 뒤 환불하면 다음 입금액에서 빼고, 모자란 금액은 판매자가 내야 환불돼요.</li><li>낼 돈이 남아 있으면 새 카드 결제와 페이지 삭제가 멈춰요.</li></ul>'+
 '<label class="c"><input type="checkbox" name="agree"><span>위 조건과 <a href="/terms" target="_blank" rel="noopener">이용약관</a>에 동의하고, 계좌 확인을 위해 페이플에 계좌번호와 생년월일(또는 사업자번호)을 보내는 데 동의해요. 구조픽은 이 두 가지를 저장하지 않아요.</span></label><p class="no" role="alert"></p><button class="b">'+(edit?'계좌 바꾸기':'계좌 확인하고 시작')+'</button>'+(edit?'<button type="button" class="b g" data-close>그만두기</button>':'')+'</form>'
}
function orders(d){
 if(!d.orders.length)return '<p class="none">아직 카드로 결제한 주문이 없어요.</p>'
 return d.orders.map(o=>{
  const [t,c]=state(o),ask=o.refunds.find(r=>['requested','approved'].includes(r.state)),need=ask&&o.needs?.[ask.id]
  return '<div class="row" data-order="'+esc(o.id)+'"><div class="top"><b>'+esc(o.label)+'</b><span>'+won(o.left||o.amount)+'</span></div><small><span class="tag '+c+'">'+t+'</span>'+time(o.paid)+' 결제'+(o.left>0&&o.left<o.amount?', '+won(o.amount-o.left)+' 환불함':'')+'</small>'+
  (ask?.state==='requested'?'<small style="margin-top:8px;color:#38414f">손님이 '+won(ask.amount)+' 환불을 요청했어요. '+esc(ask.reason)+'</small>'+(need>0?'<small style="margin-top:4px">남은 판매 대금이 모자라 '+won(need)+'을 내야 환불할 수 있어요.</small>':'')+'<div class="duo"><button class="b s" data-refund="'+ask.amount+'">환불하기</button><button class="b s g" data-deny="'+esc(ask.id)+'">거절</button></div>':ask?'<small style="margin-top:8px">'+(need>0?won(need)+'을 내면 바로 환불돼요. 위쪽에서 낼 수 있어요.':'카드사에 취소를 보내고 있어요.')+'</small>':o.left>0?'<div class="duo">'+(o.hold==='ship'?'<button class="b s" data-ship>발송했어요</button>':'')+'<button class="b s g" data-back>환불</button></div>'+(o.hold==='ship'?'<div data-shipform hidden><label>택배사<input data-carrier maxlength="32" placeholder="직접 전했으면 비워 두세요"></label><label>송장번호<input data-tracking maxlength="40" autocomplete="off"></label><button class="b" data-doship>발송으로 바꾸기</button></div>':'')+'<div data-backform hidden><label>환불할 금액<input inputmode="numeric" value="'+o.left+'" maxlength="12"></label><button class="b" data-dorefund>환불하기</button></div>':'')+'<p class="no" role="alert"></p></div>'}).join('')
}
const sentWord={sent:['입금 완료','d'],failed:['보내지 못함','x'],waiting:['페이플 확인 중','w'],ready:['보낼 준비 중','w'],asked:['보내는 중','w'],running:['보내는 중','w'],unknown:['확인 중','w']}
const payouts=d=>d.payouts.length?d.payouts.map(p=>{const [t,c]=sentWord[p.state];return '<div class="row"><div class="top"><b>'+date(p.payday)+'</b><span>'+won(p.amount)+'</span></div><small><span class="tag '+c+'">'+t+'</span>'+esc(p.bank_name)+' '+esc(p.tail)+(p.state==='sent'&&p.sent_at?', '+time(p.sent_at)+' 보냄':'')+(p.state==='waiting'?', 돈이 들어오면 바로 보내요':'')+(p.state==='failed'?', 계좌를 확인해 주세요':'')+'</small></div>'}).join(''):'<p class="none">아직 입금한 내역이 없어요.</p>'
const months=d=>d.months.length?'<div class="scroll"><table><thead><tr><th>달</th><th>판매</th><th>환불</th>'+(d.rate.fee?'<th>구조픽 수수료</th>':'')+(d.sample?'':'<th>카드 수수료</th>')+'<th>받을 돈</th></tr></thead><tbody>'+d.months.map(m=>'<tr><td>'+m.month.replace('-','년 ').replace(/ 0?/,' ')+'월</td><td>'+won(m.sale)+'</td><td>'+won(m.refund)+'</td>'+(d.rate.fee?'<td>'+won(m.fee)+'</td>':'')+(d.sample?'':'<td>'+won(m.pg)+'</td>')+'<td><b>'+won(m.net)+'</b></td></tr>').join('')+'</tbody></table></div><small style="margin-top:10px">세금 신고에는 판매에서 환불을 뺀 금액을 써요. 수수료는 비용이에요.</small><button class="b g" data-csv>매출표 받기 (엑셀)</button>':'<p class="none">판매가 생기면 달마다 정리해 드려요.</p>'
let tab='orders'
async function draw(el,note=''){
 let d;try{d=await api('desk')}catch(e){if(!el.firstChild)return;el.innerHTML='<div class="gs"><p class="none">'+esc(e.message)+'</p></div>';return}
 if(!d.open&&!d.account)return false
 const a=d.account,wait=d.payouts.filter(p=>!['sent','failed'].includes(p.state)).reduce((n,p)=>n+p.amount,0),first=d.next[0],stay=d.ready-d.kept
 let h=d.sample?'<div class="box" style="background:#fff2dc;color:#7a4a00"><b>예시 화면이에요</b><small style="color:#7a4a00">눌러 봐도 실제 돈은 움직이지 않아요. 결제대행사 심사가 끝나면 이 자리에 실제 주문과 입금이 나와요.</small><div class="duo"><a class="go" href="'+base+'/me-order.html?demo=1" target="_blank" rel="noopener">손님 결제 화면 보기</a><button class="b s g" data-edit>계좌 등록 화면 보기</button></div></div><div data-editor hidden></div>':''
 if(note)h+='<div class="box" role="status" style="background:#e8efff"><b>'+esc(note)+'</b></div>'
 if(!d.open)h+='<div class="box"><b>지금은 카드 결제를 잠시 받지 않아요.</b><small>이미 판 금액은 그대로 입금돼요.</small></div>'
 if(d.owed>0)h+='<div class="box due"><p class="k">환불하려면 내야 할 돈</p><p class="sum">'+won(d.owed)+'</p><small>이미 입금한 판매를 환불하는데 남은 판매 대금이 모자라요. 내면 손님에게 바로 환불되고, 그동안 새 카드 결제는 멈춰요.</small><label class="c"><input type="checkbox" data-agree><span>'+won(d.owed)+'을 카드로 내는 데 동의해요.</span></label><p class="no" role="alert"></p><button class="b" data-topup>'+won(d.owed)+' 내기</button></div>'
 if(!a)h+=accountForm(d)
 else{
  h+='<div class="box">'+(first?'<p class="k">'+date(first.day)+' 입금 예정</p><p class="sum">'+won(first.net+(stay<0?stay:0)>0?first.net+(stay<0?stay:0):0)+'</p><small>'+first.n+'건 판매'+(d.sample?', 실제로는 수수료를 뺀 금액이 입금돼요.':', 수수료를 뺀 금액이에요.')+(stay<0?' 지난 환불 '+won(-stay)+'을 뺐어요.':'')+'</small>':'<p class="k">입금 예정</p><p class="sum">0원</p><small>카드로 팔리면 입금일과 금액이 여기에 나와요.</small>')+
  d.next.slice(1).map(n=>'<div class="ln"><span>'+date(n.day)+'</span><b>'+won(n.net)+'</b></div>').join('')+(wait?'<div class="ln"><span>보내는 중</span><b>'+won(wait)+'</b></div>':'')+(stay>0?'<div class="ln"><span>'+(a.ok?'다음 영업일에 보낼 돈':'계좌를 확인하면 보낼 돈')+'</span><b>'+won(stay)+'</b></div>':'')+
  d.holds.map(x=>'<div class="ln"><span>'+holds[x.why][0]+'<small>'+x.n+'건, '+holds[x.why][1]+'</small></span><b>'+won(x.net)+'</b></div>').join('')+'</div>'
  h+='<div class="box'+(a.ok?'':' due')+'"><div class="top"><span style="font-weight:600;white-space:normal">'+(a.ok?esc(a.bank)+' '+esc(a.tail)+' '+esc(a.holder):'계좌를 다시 확인해 주세요')+'</span>'+(d.sample?'':'<button class="b s g" data-edit>'+(a.ok?'바꾸기':'다시 등록')+'</button>')+'</div>'+(a.ok?'':'<small>은행에서 이 계좌로 보낼 수 없다고 알려 왔어요.</small>')+'</div>'+(d.sample?'':'<div data-editor hidden></div>')
  h+='<div class="seg" role="tablist">'+[['orders','판매'],['payouts','입금'],['months','달마다']].map(([k,t])=>'<button type="button" role="tab" data-tab="'+k+'" aria-selected="'+(k===tab)+'">'+t+'</button>').join('')+'</div><div data-list></div>'
 }
 el.innerHTML='<div class="gs">'+h+'</div>'
 const $=s=>el.querySelector(s)
 const busy=async(b,no,fn)=>{if(b.disabled)return;b.disabled=true;if(no)no.textContent='';try{await fn()}catch(e){if(no){no.textContent=e.message;no.scrollIntoView({block:'nearest'})}}finally{b.disabled=false}}
 const wire=(box,edit)=>{
  const f=box.querySelector('[data-form]');if(!f)return
  const show=()=>{const corp=f.kind.value==='6';f.querySelector('[data-person]').hidden=corp;f.querySelector('[data-biz]').hidden=!corp&&!f.biz.value.trim()};f.kind.onchange=f.biz.oninput=show
  const close=f.querySelector('[data-close]');if(close)close.onclick=()=>{box.hidden=true}
  f.onsubmit=e=>{e.preventDefault();busy(f.querySelector('.b'),f.querySelector('.no'),async()=>{
   if(!f.agree.checked)throw Error('조건에 동의해 주세요.')
   await api('account',{kind:f.kind.value,bank:f.bank.value,num:f.num.value,info:f.info.value,biz:f.biz.value,company:f.company.value,boss:f.boss.value,tel:f.tel.value,addr:f.addr.value,agree:true});await draw(el,sample?'예시라서 적은 내용은 저장하거나 보내지 않았어요. 실제로는 이 뒤에 카드 판매가 열려요.':'계좌를 확인했어요. 이제 상품을 카드로 팔 수 있어요.')
  })}
 }
 wire(el)
 const top=$('[data-topup]');if(top)top.onclick=()=>busy(top,top.previousElementSibling,async()=>{if(!$('[data-agree]').checked)throw Error('동의 항목을 확인해 주세요.');await openPay(await api('topup',{agree:true}))})
 const edit=$('[data-edit]');if(edit)edit.onclick=()=>{const b=$('[data-editor]');b.hidden=false;b.innerHTML=accountForm(d,true);wire(b,true);b.scrollIntoView({block:'nearest'})}
 const list=$('[data-list]')
 const fill=()=>{
  list.innerHTML={orders,payouts,months}[tab](d)
  const csv=list.querySelector('[data-csv]');if(csv)csv.onclick=()=>file('구조픽ME_매출표.csv',[['달','판매 건수','판매 금액','환불 금액','판매-환불','구조픽 수수료(부가세 포함)','카드 수수료(부가세 포함)','받을 돈'],...d.months.map(m=>[m.month,m.n,m.sale,m.refund,m.sale-m.refund,m.fee,m.pg,m.net])])
  for(const row of list.querySelectorAll('[data-order]')){
   const no=row.querySelector('.no'),id=row.dataset.order,q=s=>row.querySelector(s)
   const back=async amount=>{const r=await api('refund',{order:id,amount});await draw(el,r.need?won(r.need)+'을 내면 손님에게 바로 환불돼요.':r.ok?won(amount)+'을 환불했어요.':'환불을 처리하고 있어요.')}
   if(q('[data-ship]')){q('[data-ship]').onclick=()=>{const f=q('[data-shipform]');f.hidden=!f.hidden};q('[data-doship]').onclick=e=>busy(e.target,no,async()=>{await api('ship',{order:id,carrier:q('[data-carrier]').value,tracking:q('[data-tracking]').value});await draw(el,'발송으로 바꿨어요. 입금일이 정해졌어요.')})}
   if(q('[data-back]'))q('[data-back]').onclick=()=>{const f=q('[data-backform]');f.hidden=!f.hidden}
   if(q('[data-dorefund]'))q('[data-dorefund]').onclick=e=>busy(e.target,no,async()=>{const n=Number(q('[data-backform] input').value.replace(/\D/g,''));if(!n)throw Error('환불할 금액을 적어 주세요.');if(confirm(won(n)+'을 손님 카드로 환불할까요? 되돌릴 수 없어요.'))await back(n)})
   if(q('[data-refund]'))q('[data-refund]').onclick=e=>busy(e.target,no,async()=>{const n=+e.target.dataset.refund;if(confirm(won(n)+'을 손님 카드로 환불할까요? 되돌릴 수 없어요.'))await back(n)})
   if(q('[data-deny]'))q('[data-deny]').onclick=e=>busy(e.target,no,async()=>{if(confirm('환불 요청을 거절할까요? 손님에게 이유를 따로 알려 주세요.')){await api('deny',{id:e.target.dataset.deny});await draw(el)}})
  }
 }
 if(list){fill();el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;el.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-selected',x===b));fill()})}
 return true
}
// 편집기 화면의 스타일과 섞이지 않게 따로 떼어 그린다
window.GPSettle={async mount(el){
 const host=document.createElement('div'),root=host.attachShadow({mode:'open'}),box=document.createElement('div'),st=document.createElement('style')
 st.textContent=css;root.append(st,box)
 const q=new URLSearchParams(location.search),back=q.get('settle')
 const on=await draw(box,back==='paid'?'돈을 받았어요. 손님에게 바로 환불했어요.':back==='no'?'결제하지 않았어요. 다시 시도해 주세요.':'')
 if(!on||!el.isConnected)return false
 el.replaceChildren(host)
 if(back){q.delete('settle');history.replaceState(null,'',location.pathname+'?'+q)}
 return {back:!!back,sample:!!sample}
}}
})()
