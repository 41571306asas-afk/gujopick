// 주문 결제와 월 관리 자동결제 화면. 금액과 주문 상태는 모두 서버(/api/pay)가 정하고, 여기서는 보여 주기만 한다.
const app=document.querySelector('#app'),err=document.querySelector('#err')
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';'),won=n=>Number(n||0).toLocaleString('ko-KR')+'원'
const day=v=>{const d=new Date(String(v).slice(0,10)+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일'}
const time=v=>new Date(v).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})
const css=`body{background:#f3f4f7;color:#161a20;font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:-.015em}header{background:none;border:0}main,header div{max-width:560px}
.pay{display:grid;gap:12px;font-variant-numeric:tabular-nums}.pay h1{font-size:28px;font-weight:750;letter-spacing:-.035em;margin:14px 4px 4px}.pay section{background:#fff;border-radius:24px;padding:26px}.pay h2{font-size:18px;font-weight:700;letter-spacing:-.025em;margin:0 0 10px}
.pay .sum{font-size:38px;font-weight:760;letter-spacing:-.05em;line-height:1.2;margin:2px 0 4px}.pay .k{color:#5c6573;font-size:15px;margin:0}.pay dl{margin:0;display:grid}.pay dl div{display:flex;justify-content:space-between;gap:16px;padding:9px 0}.pay dt{color:#5c6573;white-space:nowrap}.pay dd{margin:0;text-align:right;font-weight:650;overflow-wrap:anywhere}
.pay button,.pay .go{display:block;width:100%;min-height:56px;padding:15px;border:0;border-radius:16px;background:#1f62f2;color:#fff;font:inherit;font-size:17px;font-weight:700;text-align:center;cursor:pointer;margin-top:14px;transition:background .15s}.pay button:hover,.pay .go:hover{background:#184fc6;filter:none}.pay button:disabled{opacity:.5}.pay .sub{background:#f1f3f6;color:#38414f}.pay .sub:hover{background:#e6e9ee}.pay .quiet{background:none;color:#5c6573;font-weight:600;font-size:15px;min-height:44px;margin-top:4px}.pay .quiet:hover{background:#f1f3f6}
.pay label{display:flex;gap:10px;align-items:flex-start;margin:16px 0 0;font-size:15px;color:#38414f;cursor:pointer}.pay label input{width:22px;height:22px;flex:none;margin:0;accent-color:#1f62f2}.pay small{color:#5c6573;font-size:14px;line-height:1.55}.pay .bad{background:#fff2dc;color:#7a4a00;border-radius:16px;padding:14px 16px;font-weight:600}.pay .ok{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:#1f62f2;margin-bottom:14px}.pay .ok svg{width:26px;height:26px;fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.pay summary{font-weight:650;cursor:pointer}.pay details{margin:0}
.pay .test{background:#fff2dc;color:#7a4a00;border-radius:14px;padding:10px 14px;font-size:14px;font-weight:650;text-align:center}.pay hr{border:0;border-top:1px solid #eceef2;margin:14px 0}:focus-visible{outline:2px solid #1f62f2;outline-offset:2px}@media(max-width:540px){.pay section{padding:22px 20px}.pay .sum{font-size:34px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}`
const lines=a=>'<dl>'+a.filter(Boolean).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
const card=c=>[c.name,/(\d{4})$/.exec(c.num||'')?.[1]].filter(Boolean).map(esc).join(' ')
async function api(p){const r=await fetch('/api/pay',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)}),d=await r.json().catch(()=>({}));if(!r.ok||d.error)throw Error(d.error||'주문을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.');return d}
const busy=async(b,fn)=>{if(b.disabled)return;b.disabled=true;err.textContent='';try{await fn()}catch(e){err.textContent=e.message}finally{b.disabled=false}}
let id,plan,last,shown
export async function open(order,isPlan,pay,fallback){
 id=order;plan=isPlan;last=pay
 let d
 try{d=await api({op:'view',id,pay:last})}catch(e){const m=await api({op:'ready'}).catch(()=>({mode:'off'}));if(m.mode==='off')return fallback();throw e}
 if(d.login)return login()
 if(d.mode==='off'||d.owner)return fallback()
 if(!shown){shown=document.createElement('style');shown.textContent=css;document.head.append(shown)
  if(!document.querySelector('link[href*=pretendard]')){const f=document.createElement('link');f.rel='stylesheet';f.href='https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';document.head.append(f)}}
 draw(d)
}
function login(){
 app.innerHTML='<div class="pay"><h1>로그인이 필요합니다</h1><section><p>주문한 계정으로 로그인하면 결제를 이어서 할 수 있습니다.</p><a class="go" href="/#/login">로그인하기</a></section></div>'
 const s=document.createElement('style');s.textContent=css;document.head.append(s)
 app.querySelector('.go').onclick=()=>{try{sessionStorage.setItem('gp-login-back',JSON.stringify({to:location.pathname+location.search,at:Date.now()}))}catch{}}
}
const tick='<div class="ok"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.3 4.3 8.7-9.3"/></svg></div>'
const test=d=>d.mode==='mock'?'<p class="test" style="margin:0">미리보기 화면입니다. 모의 결제창이 열리고 실제로 결제되지 않습니다.</p>':d.mode==='test'?'<p class="test" style="margin:0">페이플 테스트 환경입니다. 카드는 실제로 승인된 뒤 24시간 안에 자동 취소됩니다.</p>':''
function draw(d){
 const back=d.type==='credit'?['/menu-photo#/my','내 크레딧 보기']:d.hub?['/platform#mine','내 플랫폼 보기']:d.site?['/maker.html#/edit/'+encodeURIComponent(d.site),d.card?'홈페이지 이어서 고치기':'만들던 홈페이지로 돌아가기']:['/projects.html','내 프로젝트 보기'],l=d.last
 const note=l&&l.returned?'결제한 금액을 돌려드렸습니다. 주문 상태가 바뀌어 결제를 취소했습니다.':l?.state==='failed'?(l.closed?'결제를 마치지 않고 창을 닫았습니다. 결제되지 않았습니다.':'결제되지 않았습니다. '+(l.msg||'카드 정보를 확인해 주세요.')):''
 let h=test(d)
 if(plan)h+=planView(d,note)
 else if(d.paying)h+='<h1>결제를 확인하고 있어요</h1><section><p>카드사 승인 결과를 확인하는 중입니다. 다시 결제하지 말고 잠시 기다려 주세요.</p><button data-again>지금 확인하기</button></section>'
 else if(d.card)h+='<h1>'+(d.url?(d.hub?'플랫폼이 계속 열려 있어요':'홈페이지가 열렸어요'):'결제가 끝났어요')+'</h1><section>'+tick+'<p class="k">'+esc(d.label)+'</p><p class="sum">'+won(d.price)+'</p><hr>'+lines([['주문 상태',esc(d.status)],['결제 수단',card(d.card)||'카드'],['결제 시각',time(d.card.at)],d.shop&&['업체명',esc(d.shop)],d.url&&!d.hub&&['홈페이지 주소',esc((location.host+d.url).replace(/([/-])/g,'$1\u200b'))]])+(d.url?'<a class="go" target="_blank" rel="noopener" href="'+esc(d.url)+'">'+(d.hub?'내 플랫폼':'내 홈페이지')+' 열어 보기</a>':'')+'<a class="go'+(d.url?' sub':'')+'" href="'+back[0]+'">'+back[1]+'</a>'+(d.card.receipt?'<a class="go sub" target="_blank" rel="noopener noreferrer" href="'+esc(d.card.receipt)+'">매출전표</a>':'')+'</section>'
 else if(d.payable){
  h+='<h1>결제하기</h1>'+(note?'<p class="bad" style="margin:0" role="alert">'+esc(note)+'</p>':'')+'<section><p class="k">'+esc(d.label)+(d.shop?', '+esc(d.shop):'')+'</p><p class="sum">'+won(d.price)+'</p><small>부가세 포함, 한 번만 결제됩니다.'+(d.site?' 결제하면 홈페이지가 바로 열립니다.':d.hub?' 결제하면 플랫폼이 계속 열려 있습니다.':'')+'</small>'+(d.site?'<hr><p style="margin:0"><b>환불 안내</b><br><small>완성된 화면을 확인한 뒤 결제하는 상품이라, 결제하고 홈페이지가 열린 뒤에는 단순 변심으로 환불되지 않습니다. 작동하지 않거나 안내와 다르면 구조픽이 먼저 고치고, 고치지 못하면 전액 환불합니다.</small></p>':d.terms?'<hr><details open><summary>작업 범위와 환불 조건</summary><p style="margin:10px 0 0"><small style="white-space:pre-line">'+esc(d.terms)+'</small></p></details>':'')+
  '<label><input type="checkbox" data-agree><span>주문 내용과 금액'+(d.site?', 환불 안내를':d.terms?', 환불 조건을':'을')+' 확인했고, <a href="/terms" target="_blank" rel="noopener">이용약관</a>과 결제 진행에 동의합니다.</span></label><button data-pay="pay">'+won(d.price)+' 카드로 결제</button></section>'+
  (d.bank?'<section><details><summary>계좌이체로 할게요</summary><div style="margin-top:10px">'+lines([['입금 계좌',esc(d.bank.bank)+' '+esc(d.bank.account)],['예금주',esc(d.bank.holder)],['입금액',won(d.price)],d.bank.code&&['입금자명',esc(d.bank.code)]])+'<small>'+(d.mode==='live'?'담당자가 입금을 확인하면 반영됩니다. 카드로 결제했다면 입금하지 마세요.':'미리보기입니다. 송금하지 마세요.')+'</small></div></details></section>':'')+(d.site?'<a class="go quiet" style="text-decoration:none" href="'+back[0]+'">'+back[1]+'</a>':'')
 }else h+='<h1>결제할 주문이 없어요</h1><section>'+lines([['상품',esc(d.label)],['상태',esc(d.status)]])+'<a class="go" href="'+back[0]+'">'+back[1]+'</a></section>'
 app.innerHTML='<div class="pay">'+h+'</div>';scrollTo(0,0)
 for(const b of app.querySelectorAll('[data-pay]'))b.onclick=()=>busy(b,()=>pay(b.dataset.pay))
 const again=app.querySelector('[data-again]');if(again)again.onclick=()=>busy(again,refresh)
 const stop=app.querySelector('[data-stop]');if(stop)stop.onclick=()=>{if(confirm('자동결제를 해지할까요? 이미 결제한 기간까지는 그대로 이용할 수 있습니다.'))busy(stop,async()=>{last='';draw(await api({op:'stopCard',id}))})}
 if(d.paying)setTimeout(()=>{if(app.querySelector('[data-again]')&&!document.hidden)refresh().catch(()=>{})},5000)
}
function planView(d,note){
 const p=d.plan
 if(!p)return '<h1>월 관리 내역이 없어요</h1><section><p>담당자가 월 관리를 등록하면 자동결제를 신청할 수 있습니다.</p><a class="go" href="/projects.html">내 프로젝트 보기</a></section>'
 const on=p.auto?.on,first=p.left<=0||p.up,name=p.name||'월 관리',back=p.host&&p.site?'<a class="go" href="/maker.html#/edit/'+encodeURIComponent(p.site)+'">내 홈페이지로 돌아가기</a>':''
 const past=p.paid.length?'<section><h2>결제 내역</h2>'+lines(p.paid.map(b=>[day(b.date)+(b.back?' (취소 '+won(b.back)+')':''),won(b.price)+(b.receipt?' <a target="_blank" rel="noopener noreferrer" href="'+esc(b.receipt)+'">전표</a>':'')]))+'</section>':''
 if(on)return '<h1>자동결제 이용 중</h1>'+(d.last?.type==='card'&&d.last.state==='done'?'<section>'+tick+'<b>카드를 등록했습니다.</b></section>':'')+'<section><p class="k">다음 결제</p><p class="sum">'+won(p.price)+'</p>'+lines([...(p.host?[['플랜',esc(name)]]:[]),['결제 예정일',p.auto.fail?.next?day(p.auto.fail.next):day(p.end)],['카드',card(p.auto)||'등록한 카드'],['이용 기간',day(p.end)+'까지']])+(p.auto.fail?'<p class="bad" style="margin:12px 0 0">지난 결제가 되지 않았습니다. '+esc(p.auto.fail.msg)+'</p>':'')+'<button class="sub" data-pay="card">다른 카드로 바꾸기</button><button class="quiet" data-stop>자동결제 해지</button>'+back+'</section>'+past
 return '<h1>'+esc(name)+' 자동결제</h1>'+(note||p.auto?.why?'<p class="bad" style="margin:0" role="alert">'+esc(note||p.auto.why)+'</p>':'')+'<section><p class="k">매달 결제 금액</p><p class="sum">'+won(p.price)+'</p>'+lines([['첫 결제',first?'카드 등록 직후':day(p.end)],['그 뒤로','매달 이용 종료일'],...(p.host&&first&&!p.up?[]:[['지금 이용 기간',day(p.end)+'까지']])])+'<small>'+(p.host?'홈페이지 아래 구조픽 표시가 빠지고 사진을 더 올릴 수 있습니다. 해지하면 결제한 날까지 쓰고 기본 용량 1GB로 돌아갑니다. ':'')+'결제하지 못하면 1일 뒤와 3일 뒤에 한 번씩 다시 시도합니다. 언제든 이 화면에서 해지할 수 있고, 해지하면 다음 달부터 결제하지 않습니다.</small><label><input type="checkbox" data-agree><span>'+(first?'지금 '+won(p.price)+'을 결제하고, ':'')+'매달 '+won(p.price)+'이 등록한 카드로 자동 결제되는 것에 동의합니다. <a href="/terms" target="_blank" rel="noopener">이용약관</a></span></label><button data-pay="card">카드 등록하고 자동결제 시작</button></section>'+past
}
async function refresh(){draw(await api({op:'view',id,pay:last}))}
async function pay(what){
 const box=app.querySelector('[data-agree]');if(box&&!box.checked){box.focus();throw Error('동의 항목을 확인해 주세요.')}
 if(!box&&!confirm('새 카드를 등록할까요? 등록이 끝나면 다음 결제부터 새 카드로 결제됩니다.'))return
 const r=await api({op:'start',id,what,agree:true});if(r.login)return login()
 if(r.mock){location.href=r.mock;return new Promise(()=>{})}
 // 결제창은 등록한 도메인인지 Referer 로 확인하므로 이 화면의 no-referrer 를 풀고 연다
 const m=document.querySelector('meta[name=referrer]');if(m)m.content='strict-origin-when-cross-origin'
 // 페이플 공식 예제와 같은 순서로 jQuery 다음에 결제창 스크립트를 부른다
 const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('결제창을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'));document.head.append(s)})
 if(!window.PaypleCpayAuthCheck){if(!window.jQuery)await load('https://ajax.googleapis.com/ajax/libs/jquery/3.4.1/jquery.min.js');await load(r.script)}
 if(!window.PaypleCpayAuthCheck)throw Error('결제창을 열지 못했습니다. 새로고침 후 다시 시도해 주세요.')
 window.PaypleCpayAuthCheck(r.form)
}
