(()=>{
const $=s=>document.querySelector(s),app=$('#app'),err=$('#err'),dlg=$('#dlg')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const num=n=>Number(n||0).toLocaleString('ko-KR'),pt=n=>(n>0?'+':'')+num(n)+'P',won=n=>num(n)+'원'
const day=v=>v?String(v).slice(0,10).replaceAll('-','.'):'',kst=v=>v?new Date(Date.parse(v)+32400000).toISOString().slice(0,16).replace('T',' ').replaceAll('-','.'):''
const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
const shift=(d,m)=>{const x=new Date(d+'T00:00:00Z');x.setUTCMonth(x.getUTCMonth()+m);return x.toISOString().slice(0,10)}
const link=code=>'https://gujopick.com/r/'+code
const kinds={first:'신규 계약',repeat:'반복매출',refund:'환불 차감',cost:'외주비 반영',adjust:'수동 조정'},states={draft:['정산 예정',''],confirmed:['정산 확정',''],held:['지급 보류','h'],paid:['지급 완료','d']}
let me,tab,range='now',cache={}
const say=t=>{err.textContent=t;err.parentNode.classList.add('ok')}
async function api(op,p={}){
 const r=await fetch('/api/tm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'sales.'+op,p})}),d=await r.json()
 if(d.auth===false){login();throw Error('')}
 if(!r.ok||d.error)throw Error(d.error||'요청을 처리하지 못했습니다. 잠시 후 다시 시도하세요.')
 return d
}
const run=fn=>async e=>{
 e?.preventDefault?.();const b=e?.submitter||e?.currentTarget,off=b?.tagName==='BUTTON';if(off)b.disabled=true;err.textContent='';err.parentNode.classList.remove('ok')
 try{await fn(e)}catch(x){if(x.message){const box=dlg.open&&dlg.querySelector('[data-err]');if(box)box.textContent=x.message;else{err.textContent=x.message;scrollTo({top:0})}}}finally{if(off)b.disabled=false}
}
function login(){
 me=null;$('#nav').innerHTML='';$('#user').innerHTML=''
 app.innerHTML='<form class="login w"><h2>직원 로그인</h2><label>사번<input name="id" required autocomplete="username" inputmode="numeric"></label><label>비밀번호<input name="password" type="password" required minlength="12" autocomplete="current-password"></label><button class="b p">로그인</button><small>처음 로그인하거나 비밀번호를 잊었다면 <a href="/tm.html">TM 영업관리</a>에서 발급 코드로 설정하세요.</small></form>'
 $('.login').onsubmit=run(async e=>{const r=await fetch('/api/tm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'login',p:Object.fromEntries(new FormData(e.target))})}),d=await r.json();if(d.error)throw Error(d.error);await load()})
}
const tabs=()=>me.owner?[['todo','처리할 일',todo().length],['staff','직원'],['pay','정산'],['rule','기준 설정'],['log','변경 기록']]:[['home','내 실적'],['ledger','적립 내역'],['people','고객'],['sheets','정산서']]
async function load(){
 me=await api('me');cache={};$('#ex').hidden=!me.sample
 $('#user').innerHTML='<small>'+esc(me.who)+'</small>'+(me.owner?'':' <button class="b s" id="out">로그아웃</button>')
 if(!me.owner)$('#out').onclick=run(async()=>{await fetch('/api/tm',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"logout","p":{}}'});login()})
 if(!tabs().some(t=>t[0]===tab))tab=tabs()[0][0]
 await draw()
}
async function draw(){
 $('#nav').innerHTML='<div class="w">'+tabs().map(([k,t,n])=>'<button data-tab="'+k+'"'+(k===tab?' aria-current="page"':'')+'>'+t+(n?'<em>'+n+'</em>':'')+'</button>').join('')+'</div>'
 for(const b of document.querySelectorAll('[data-tab]'))b.onclick=run(async()=>{tab=b.dataset.tab;await draw();scrollTo(0,0)})
 await views[tab]()
}
// 입력 창 하나로 모든 처리를 받는다. 사유는 항상 필요하다.
function ask(title,fields,button,go,note=''){
 dlg.innerHTML='<form method="dialog"><h2>'+esc(title)+'</h2>'+(note?'<p>'+note+'</p>':'')+fields.map(f=>f.type==='check'?'<label class="c"><input type="checkbox" name="'+f.name+'"'+(f.value?' checked':'')+'>'+esc(f.label)+'</label>':'<label>'+esc(f.label)+(f.options?'<select name="'+f.name+'">'+f.options.map(([v,t])=>'<option value="'+esc(v)+'"'+(String(v)===String(f.value??'')?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>':'<input name="'+f.name+'" type="'+(f.type||'text')+'" value="'+esc(f.value??'')+'"'+(f.need===false?'':' required')+(f.type==='number'?' step="1" inputmode="numeric"':'')+' '+(f.attr||'')+'>')+'</label>').join('')+'<p data-err style="color:var(--red)" role="alert"></p><div class="end"><button type="button" class="b" data-x>닫기</button>'+(button?'<button class="b p">'+esc(button)+'</button>':'')+'</div></form>'
 dlg.querySelector('[data-x]').onclick=()=>dlg.close()
 dlg.querySelector('form').onsubmit=run(async e=>{
  const v=Object.fromEntries(new FormData(e.target))
  for(const f of fields){if(f.type==='check')v[f.name]=e.target.elements[f.name].checked;if(f.type==='number')v[f.name]=Number(v[f.name])}
  await go(v);dlg.close()
 })
 dlg.showModal()
}
const reason=(value='')=>({name:'reason',label:'사유 (기록에 남습니다)',value,attr:'minlength="2" maxlength="300"'})
const act=(op,p)=>async v=>{await api(op,{...p,...v});await load();say('저장했습니다.')}
async function save(op,p){
 const d=await api(op,p),a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(d.data),c=>c.charCodeAt(0))],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download=d.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
const holdRow=(h,extra='')=>'<div class="row"><div><span class="t">'+esc(h.shop||'상호 없음')+'</span> <span class="tag h">적립 대기</span><small>'+esc(h.product)+', 결제 '+won(h.amount)+', '+kst(h.at)+'</small><small>'+esc(h.why)+(h.kind?', 확인되면 '+h.rate+'% 적용':'')+'</small></div>'+extra+'</div>'
const ledgerRows=rows=>rows.length?'<div class="rows">'+rows.map(r=>{
 const [cls]=[r.kind==='refund'||r.kind==='cost'?'x':r.stage==='paid'?'d':r.stage==='held'?'h':'']
 return '<div class="row"><div><span class="t">'+esc(r.shop||(r.kind==='adjust'?'포인트 조정':'상호 없음'))+'</span> <span class="tag '+cls+'">'+esc(r.status)+'</span><small>'+[r.product&&esc(r.product),kinds[r.kind]+(r.nth&&r.kind==='first'?' '+r.nth+'번째':''),r.rate!=null&&'적용률 '+r.rate+'%',r.amount&&'결제 '+won(r.amount)].filter(Boolean).join(', ')+'</small>'+(r.reason?'<small>'+esc(r.reason)+'</small>':'')+(r.receipt?'<small title="'+esc(r.receipt)+'">주문 '+esc(r.receipt.slice(0,11))+'</small>':'')+'</div><div class="e"><span class="n'+(r.points<0?' m':'')+'">'+pt(r.points)+'</span><small>'+kst(r.at)+'</small><small>'+day(r.period)+' 정산</small></div></div>'
}).join('')+'</div>':'<p class="none">이 기간에는 적립 내역이 없습니다.</p>'
const facts=list=>'<dl>'+list.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
function cells(s){
 if(!s.rule)return '<p>인센티브율이 아직 등록되지 않았습니다. 등록 전 결제는 적립 대기로 보관됩니다.</p>'
 const {upto,low,high}=s.rule,left=upto-s.count
 return '<p>누적 신규 계약 '+num(s.count)+'건'+(left>0?' / '+upto+'건':'')+'</p>'+(upto&&upto<=100?'<div class="cells" style="--n:'+Math.min(upto,25)+'" role="img" aria-label="'+upto+'칸 중 '+Math.min(s.count,upto)+'칸 달성">'+Array.from({length:upto},(_,i)=>'<i'+(i<s.count?' class="on"':'')+'></i>').join('')+'</div>':'')+'<p>'+(left>0?'지금은 신규 '+low+'%. '+left+'건을 더 채우면 다음 계약부터 '+high+'%입니다.':'신규 계약에 '+high+'%를 적용하고 있습니다.')+'</p>'
}
function funnel(f){
 const rows=[['링크 클릭',f.clicks],['회원가입',f.joined],['제작 시작',f.started],['결제 완료',f.paid]],top=Math.max(1,...rows.map(r=>r[1]))
 return '<ul class="flow">'+rows.map(([t,n],i)=>'<li><div>'+t+'</div><span style="width:'+(n/top*100).toFixed(1)+'%"></span><b>'+num(n)+'</b>'+(i?'<small>'+(rows[i-1][1]?'앞 단계의 '+Math.round(n/rows[i-1][1]*100)+'%':'앞 단계 기록 없음')+'</small>':'')+'</li>').join('')+'</ul>'
}
function bindLinks(){
 for(const b of document.querySelectorAll('[data-copy]'))b.onclick=run(async()=>{await navigator.clipboard.writeText(link(b.dataset.copy));const t=b.textContent;b.textContent='복사했습니다';setTimeout(()=>b.textContent=t,1500)})
 for(const b of document.querySelectorAll('[data-qr]'))b.onclick=run(async()=>{const {src}=await api('qr',{code:b.dataset.qr});ask('영업 링크 QR',[],'',()=>{},'<img class="qr" alt="영업 링크 QR코드" src="'+src+'"><br><a download="구조픽_영업링크_QR.png" href="'+src+'">그림으로 저장</a>')})
 for(const b of document.querySelectorAll('[data-send]')){b.hidden=!navigator.share;b.onclick=run(async()=>{try{await navigator.share({title:'구조픽 홈페이지 제작',text:'구조픽 홈페이지 제작 안내입니다.',url:link(b.dataset.send)})}catch(e){if(e.name!=='AbortError')throw e}})}
}
const linkBox=code=>'<div class="url"><code>'+esc(link(code).replace('https://',''))+'</code><button class="b p" data-copy="'+code+'">링크 복사</button><button class="b" data-send="'+code+'">카카오톡·문자로 보내기</button><button class="b" data-qr="'+code+'">QR코드</button></div>'
const spans=s=>({day:['오늘',today(),today()],now:['이번 정산기간',s.from,s.to],last:['지난 정산기간',shift(s.from,-1),shift(s.to,-1)],m3:['최근 3개월',shift(today(),-3),today()],m6:['최근 6개월',shift(today(),-6),today()],all:['전체','2000-01-01','2999-01-01']})
async function ledger(box,s,p={}){
 const sp=spans(s),[,from,to]=sp[range]||['',cache.from,cache.to],d=await api('ledger',{...p,from,to})
 box.innerHTML='<div class="bar">'+Object.entries(sp).map(([k,[t]])=>'<button class="b s" data-range="'+k+'" aria-pressed="'+(k===range)+'">'+t+'</button>').join('')+'<button class="b s" data-range="own" aria-pressed="'+(range==='own')+'">직접 설정</button><button class="b s r" id="xl">엑셀 받기</button></div>'+(range==='own'?'<p><small>'+day(from)+'부터 '+day(to)+'까지</small></p>':'')+'<p style="margin-bottom:10px">합계 <b>'+num(d.rows.reduce((n,r)=>n+r.points,0))+'P</b>, '+num(d.rows.length)+'건</p>'+(p.staff?'':me.holds.map(h=>holdRow(h)).join(''))+ledgerRows(d.rows)
 for(const b of box.querySelectorAll('[data-range]'))b.onclick=run(async()=>{
  if(b.dataset.range==='own')return ask('기간 설정',[{name:'from',label:'시작일',type:'date',value:s.from},{name:'to',label:'종료일',type:'date',value:today()}],'보기',async v=>{if(v.from>v.to)throw Error('종료일이 시작일보다 빠릅니다.');Object.assign(cache,v);range='own';await ledger(box,s,p)})
  range=b.dataset.range;await ledger(box,s,p)
 })
 box.querySelector('#xl').onclick=run(()=>save('xlsx',{...p,from,to}))
}
const people=rows=>rows.length?'<div class="rows">'+rows.map(c=>'<div class="row"><div><span class="t">'+esc(c.shop||c.name)+'</span> <span class="tag '+(c.stage==='결제 완료'?'d':c.stage==='미결제'?'h':'')+'">'+esc(c.stage)+'</span>'+(c.state==='review'?' <span class="tag h">담당자 확인 중</span>':'')+'<small>'+esc(c.name)+(c.phone?', <a href="tel:'+esc(c.phone)+'">'+esc(c.phone)+'</a>':'')+', '+day(kst(c.joined).replaceAll('.','-'))+' 연결</small>'+(c.call?'<small>통화 '+esc(c.call)+(c.deal?', 계약 '+esc(c.deal):'')+(c.next?', 재통화 '+esc(c.next.replace('T',' ')):'')+'</small>':'')+(c.memo?'<small>'+esc(c.memo.slice(0,120))+'</small>':'')+'</div><div class="e"><span class="n">'+(c.spent?won(c.spent):'')+'</span></div></div>').join('')+'</div>':'<p class="none">해당하는 고객이 없습니다.</p>'
const sheetRows=(rows,extra=()=>'')=>rows.length?'<div class="rows">'+rows.map(x=>'<div class="row"><div><span class="t">'+day(x.period)+' 정산</span> <span class="tag '+states[x.state][1]+'">'+states[x.state][0]+'</span>'+(x.label?'<small>'+esc(x.label)+'</small>':'')+'<small>세전 '+won(x.payable)+', 원천징수 '+won(x.tax+x.local_tax)+(x.paid&&x.state!=='paid'?', 지금까지 '+won(x.paid)+' 지급':'')+(x.carry_out?', 다음 달로 '+num(x.carry_out)+'P 이월':'')+'</small>'+(x.note?'<small>'+esc(x.note)+'</small>':'')+'</div><div class="e"><span class="n">'+won(x.net)+'</span><small>실지급액</small></div><div class="act"><button class="b s" data-sheet="'+x.id+'">명세서 보기</button>'+extra(x)+'</div></div>').join('')+'</div>':'<p class="none">아직 만들어진 정산서가 없습니다. 매월 20일 0시 5분에 자동으로 만들어집니다.</p>'
async function sheet(id){
 const x=await api('sheet',{id})
 app.innerHTML='<div class="w sheet"><section><div class="bar noprint"><button class="b" id="back">목록으로</button><button class="b p" id="pdf">인쇄 또는 PDF 저장</button><button class="b" id="xl">엑셀 받기</button></div><h2>인센티브 정산명세서</h2><p>'+esc(x.label)+'<br><small>'+day(x.from)+'부터 '+day(x.to)+'까지, 지급 예정일 '+day(x.period)+', '+states[x.state][0]+'</small></p></section><section><table><tbody>'+[['적립 합계',x.plus],['취소 및 차감',x.minus],['지난달에서 이월',x.carry_in],['지급 대상 (세전)',x.payable],['소득세',-x.tax],['지방소득세',-x.local_tax]].map(([k,v])=>'<tr><td>'+k+'</td><td class="r">'+won(v)+'</td></tr>').join('')+'</tbody></table><div class="total"><span>실지급액</span><b>'+won(x.net)+'</b></div>'+(x.carry_out?'<p><small>'+num(x.carry_out)+'P는 다음 정산에서 차감합니다.</small></p>':'')+'</section>'+(x.payouts.length?'<section><h3>지급 기록</h3><table><tbody>'+x.payouts.map(p=>'<tr><td>'+day(p.date)+'</td><td>'+esc(p.memo)+'</td><td class="r">'+won(p.amount)+'</td></tr>').join('')+'</tbody></table></section>':'')+'<section><h3>상세 내역 '+x.items.length+'건</h3><div class="scroll"><table><thead><tr><th>일시</th><th>고객과 상품</th><th>구분</th><th class="r">결제금액</th><th class="r">포인트</th></tr></thead><tbody>'+x.items.map(r=>'<tr><td>'+kst(r.at)+'</td><td>'+esc(r.shop||'')+'<br><small>'+esc(r.product||r.reason)+'</small></td><td>'+kinds[r.kind]+(r.rate!=null?' '+r.rate+'%':'')+'</td><td class="r">'+(r.amount?num(r.amount):'')+'</td><td class="r">'+num(r.points)+'</td></tr>').join('')+'</tbody></table></div><p style="margin-top:14px"><small>포인트는 부가세와 외주비를 뺀 금액에 적용률을 곱한 값입니다. 1P는 1원이며, 원천징수세액은 지급일의 세율로 계산했습니다.</small></p></section></div>'
 scrollTo(0,0);$('#back').onclick=run(draw);$('#pdf').onclick=()=>print();$('#xl').onclick=run(()=>save('xlsx',{id}))
}
const bindSheets=()=>{for(const b of document.querySelectorAll('[data-sheet]'))b.onclick=run(()=>sheet(Number(b.dataset.sheet)))}
function todo(){return [...me.reviews.map(x=>({t:'review',...x})),...me.holds.filter(h=>h.why!=='담당자 확인').map(x=>({t:'hold',...x})),...me.candidates.map(x=>({t:'cand',...x})),...me.statements.filter(x=>x.state==='draft').map(x=>({t:'sheet',...x})),...me.errors.map(x=>({t:'error',...x}))]}
const who=id=>me.staff?.find(s=>s.id===id)?.label||id
const staffOptions=()=>me.staff.filter(s=>!s.left).map(s=>[s.id,s.label+' ('+s.id+')'])
const views={
 home(){
  const s=me.summary
  app.innerHTML='<div class="top"><div class="w two"><div><p>'+esc(me.who)+'님의 이번 정산 예정 금액</p><div class="sum">'+num(s.expected)+'P</div><p>'+day(s.payday)+' 지급, '+day(s.from).slice(5)+'부터 '+day(s.to).slice(5)+'까지 확인된 결제</p>'+(s.expected<0?'<p>환불 차감이 적립보다 커서 이번에는 지급액이 없고, 부족분은 다음 정산에서 뺍니다.</p>':'')+'</div><div>'+cells(s)+'</div></div></div><div class="w"><section><h2>한눈에 보기</h2>'+facts([['현재 보유 포인트',num(s.balance)+'P'],['누적 지급금액',won(s.paidOut)],['이번 기간 신규 계약',num(s.firstNow)+'건'],['이번 기간 반복매출',num(s.repeatNow)+'P']])+(s.rule?'<p style="margin-top:12px"><small>반복매출은 '+s.rule.again+'%입니다. '+(s.rule.vat?'부가세와 외주비를 뺀 금액':'외주비를 뺀 금액')+'을 기준으로 계산하고, 지급할 때 세금을 원천징수합니다.</small></p>':'')+'</section>'+(me.holds.length?'<section><h2>확인을 기다리는 적립 '+me.holds.length+'건</h2><div class="rows">'+me.holds.map(h=>holdRow(h)).join('')+'</div></section>':'')+'<section><h2>나의 영업 링크</h2>'+(s.link?linkBox(s.link.code)+'<p style="margin-top:10px"><small>이 링크로 들어와 '+(s.rule?.days||30)+'일 안에 가입한 고객은 자동으로 내 고객이 됩니다.</small></p>':'<p class="none">아직 발급된 링크가 없습니다. 관리자에게 요청하세요.</p>')+'</section><section><h2>업체별 링크</h2><form class="url" id="find"><input name="q" placeholder="TM에 등록한 업체명이나 전화번호" style="flex:1 1 220px;width:auto;margin:0" aria-label="업체 찾기"><button class="b">업체 찾기</button></form><p style="margin:8px 0"><small>업체마다 다른 링크를 보내면 어느 업체가 눌렀는지 고객 탭에서 볼 수 있습니다.</small></p><div id="found"></div></section><section><h2>링크에서 결제까지</h2>'+funnel(s.funnel)+'</section></div>'
  bindLinks()
  $('#find').onsubmit=run(async e=>{
   const {rows}=await api('leads',{q:new FormData(e.target).get('q')})
   $('#found').innerHTML=rows.length?'<div class="rows">'+rows.map(r=>'<div class="row"><div><span class="t">'+esc(r.name)+'</span><small>'+esc(r.phone)+'</small></div><button class="b s" data-lead="'+r.id+'">'+(r.code?'링크 보기':'링크 만들기')+'</button><div class="act" id="l'+r.id+'" style="grid-column:1/-1"></div></div>').join('')+'</div>':'<p class="none">담당 업체 중에 찾는 곳이 없습니다. TM 영업관리에 먼저 등록하세요.</p>'
   for(const b of document.querySelectorAll('[data-lead]'))b.onclick=run(async()=>{const {code}=await api('leadLink',{lead:b.dataset.lead});document.getElementById('l'+b.dataset.lead).innerHTML=linkBox(code);b.hidden=true;bindLinks()})
  })
 },
 async ledger(){app.innerHTML='<div class="w"><section><h2>적립 내역</h2><div id="box"></div></section></div>';await ledger($('#box'),me.summary)},
 async people(){
  const d=await api('customers'),now=new Date(Date.now()+32400000).toISOString().slice(0,16)
  const groups={all:['전체',d.rows],join:['가입만',d.rows.filter(c=>c.stage==='가입')],make:['제작 중',d.rows.filter(c=>c.stage==='제작 중')],wait:['미결제',d.rows.filter(c=>c.stage==='미결제')],paid:['결제 완료',d.rows.filter(c=>c.stage==='결제 완료')],call:['재통화 필요',d.rows.filter(c=>c.next&&c.next<=now)]}
  let g='all';const show=()=>{
   app.innerHTML='<div class="w"><section><h2>내 고객</h2><div class="bar">'+Object.entries(groups).map(([k,[t,r]])=>'<button class="b s" data-g="'+k+'" aria-pressed="'+(k===g)+'">'+t+' '+r.length+'</button>').join('')+'<a class="r" href="/tm.html">통화 기록과 메모 쓰기</a></div>'+people(groups[g][1])+'</section><section><h2>링크를 눌렀지만 가입하지 않은 업체</h2>'+(d.visits.length?'<div class="rows">'+d.visits.map(v=>'<div class="row"><div><span class="t">'+esc(v.shop)+'</span><small><a href="tel:'+esc(v.phone)+'">'+esc(v.phone)+'</a>'+(v.call?', 통화 '+esc(v.call):'')+(v.next?', 재통화 '+esc(v.next.replace('T',' ')):'')+'</small></div><div class="e"><b>'+num(v.hits)+'회</b><small>'+kst(v.last)+'</small></div></div>').join('')+'</div>':'<p class="none">업체별 링크를 보내면 여기에 표시됩니다.</p>')+'</section></div>'
   for(const b of document.querySelectorAll('[data-g]'))b.onclick=()=>{g=b.dataset.g;show()}
  };show()
 },
 sheets(){app.innerHTML='<div class="w"><section><h2>정산서</h2>'+sheetRows(me.statements)+'</section></div>';bindSheets()},

 todo(){
  const list=todo()
  app.innerHTML='<div class="w"><section><h2>처리할 일 '+list.length+'건</h2>'+(list.length?'<div class="rows">'+list.map((x,i)=>{
   const row=(t,tag,lines,btns)=>'<div class="row"><div><span class="t">'+esc(t)+'</span> <span class="tag h">'+tag+'</span>'+lines.map(l=>'<small>'+l+'</small>').join('')+'</div><div class="act">'+btns.map(([k,b,p])=>'<button class="b s'+(p?' p':'')+'" data-do="'+i+':'+k+'">'+b+'</button>').join('')+'</div></div>'
   if(x.t==='review')return row(x.shop||x.name,'담당자 확인',[esc(x.why),who(x.staff)+' 링크로 '+kst(x.at)+' 가입'],[['yes','이 직원 고객으로 승인',1],['no','담당자 없음으로 처리']])
   if(x.t==='cand')return row(x.shop||x.name,'담당자 후보',['가입 전화번호가 TM 업체 '+esc(x.leadName)+'와 같습니다.',who(x.staff)+' 담당, '+kst(x.joined)+' 가입'],[['yes','이 직원 고객으로 연결',1],['no','후보에서 빼기']])
   if(x.t==='sheet')return row(who(x.staff)+' '+day(x.period)+' 정산','정산 확정 전',['실지급액 '+won(x.net)],[['sheet','명세서 보기'],['confirm','금액 확정',1]])
   if(x.t==='error')return row('자동 적립 오류','확인 필요',[esc(x.src),esc(x.msg),kst(x.at)],[])
   return row(x.shop||'상호 없음','적립 대기',[esc(x.product)+', 결제 '+won(x.amount)+(x.staff?', '+who(x.staff):''),esc(x.why)],x.why==='외주비 확인'?[['cost','외주비 입력하고 적립',1]]:x.why==='상품 확인'?[['product','상품 기준 정하기',1]]:[['rule','인센티브율 등록',1]])
  }).join('')+'</div>':'<p class="none">지금 처리할 일이 없습니다.</p>')+'</section></div>'
  for(const b of document.querySelectorAll('[data-do]'))b.onclick=run(async()=>{
   const [i,k]=b.dataset.do.split(':'),x=list[i]
   if(k==='sheet')return sheet(x.id)
   if(k==='rule'){tab='rule';return draw()}
   if(k==='confirm')return ask('정산 금액 확정',[reason('금액 확인')],'금액 확정',act('confirm',{id:x.id}),esc(who(x.staff))+' '+day(x.period)+' 정산, 실지급액 '+won(x.net)+'입니다. 확정한 뒤 생긴 환불은 다음 정산에서 차감합니다.')
   if(k==='cost')return ask('외주비 확인',[{name:'cost',label:'외주비·광고비·도메인비 합계 (부가세 포함, 없으면 0)',type:'number',value:x.cost??0,attr:'min="0" max="'+x.amount+'"'},reason()],'외주비 저장하고 적립',act('cost',{key:x.key}),esc(x.shop)+' '+esc(x.product)+', 결제 '+won(x.amount))
   if(k==='product')return ask('상품 기준',productFields({name:x.product,first:false,cost:false,active:true}),'기준 저장',act('product',{name:x.product}),esc(x.product))
   ask(k==='yes'?'담당자 연결':'담당자 없음으로 처리',[...(k==='yes'&&x.t==='cand'?[{name:'past',label:'이미 결제한 금액도 적립하기',type:'check',value:true}]:[]),reason()],k==='yes'?'연결':'처리',k==='yes'?act('assign',{member:x.member,staff:x.staff,...(x.lead?{lead:x.lead}:{})}):act('assign',{member:x.member,staff:'',...(x.lead?{lead:x.lead}:{})}),esc(x.shop||x.name)+', '+esc(who(x.staff)))
  })
 },
 staff(){
  app.innerHTML='<div class="w"><section><h2>영업 직원</h2><div class="rows">'+me.staff.map(s=>'<div class="row"><div><span class="t">'+esc(s.label)+'</span> <span class="tag'+(s.left?' x':'')+'">'+(s.left?day(s.left)+' 퇴사':'사번 '+esc(s.id))+'</span><small>이번 예정 '+num(s.expected)+'P, 신규 누적 '+num(s.count)+'건'+(s.rate!=null?' (현재 '+s.rate+'%)':'')+', 반복매출 '+num(s.repeatNow)+'P</small><small>클릭 '+num(s.funnel.clicks)+', 가입 '+num(s.funnel.joined)+', 결제 '+num(s.funnel.paid)+'</small></div><div class="e"><span class="n">'+won(s.paidOut)+'</span><small>누적 지급</small></div><div class="act">'+(s.link?'<button class="b s" data-copy="'+s.link.code+'">링크 복사</button><button class="b s" data-qr="'+s.link.code+'">QR코드</button>':'')+[['view','실적 보기'],['link',s.link?'링크 새로 발급':'링크 발급'],...(s.link?[['off','링크 중지']]:[]),['adjust','포인트 조정'],['info','연락처·퇴사일']].map(([k,t])=>'<button class="b s" data-s="'+s.id+':'+k+'">'+t+'</button>').join('')+'</div></div>').join('')+'</div></section></div>'
  bindLinks()
  for(const b of document.querySelectorAll('[data-s]'))b.onclick=run(async()=>{
   const [id,k]=b.dataset.s.split(':'),s=me.staff.find(x=>x.id===id)
   if(k==='link')return ask(s.link?'링크 새로 발급':'링크 발급',[reason(s.link?'':'첫 발급')],'발급',act('link',{staff:id}),s.link?'지금 링크는 바로 멈춥니다. 이미 누른 고객의 기록은 유지됩니다.':'')
   if(k==='off')return ask('링크 중지',[reason()],'중지',act('linkOff',{code:s.link.code}),'업체별 링크는 따로 멈추지 않습니다. 퇴사일을 넣으면 모두 멈춥니다.')
   if(k==='adjust')return ask('포인트 조정',[{name:'points',label:'더하거나 뺄 포인트 (빼려면 앞에 - )',type:'number'},reason()],'조정 기록',act('adjust',{staff:id}),esc(s.label)+'의 이번 정산에 새 줄로 기록됩니다.')
   if(k==='info')return ask('연락처와 퇴사일',[{name:'phone',label:'직원 휴대전화 (본인 추천 확인용)',value:s.phone,need:false,type:'tel'},{name:'email',label:'직원 이메일 (본인 추천 확인용)',value:s.email,need:false,type:'email'},{name:'left',label:'퇴사일 (재직 중이면 비워 두기)',value:s.left,need:false,type:'date'},reason()],'저장',act('staff',{staff:id}),'퇴사일 다음 날부터 확인된 결제는 적립하지 않습니다.')
   app.innerHTML='<div class="w"><section><div class="bar"><button class="b" id="back">직원 목록으로</button></div><h2>'+esc(s.label)+' 적립 내역</h2><div id="box"></div></section><section><h2>유치 고객</h2><div id="who"></div></section></div>'
   $('#back').onclick=run(draw);await ledger($('#box'),s,{staff:id});$('#who').innerHTML=people((await api('customers',{staff:id})).rows)
  })
 },
 pay(){
  const rows=me.statements.map(x=>({...x,label:who(x.staff)}))
  app.innerHTML='<div class="w"><section><h2>월별 정산</h2><div class="bar"><button class="b" id="close">빠진 정산서 만들기</button><small>매월 20일 0시 5분에 자동으로 만들어집니다. 송금은 직접 한 뒤 지급 처리를 눌러 주세요.</small></div>'+sheetRows(rows,x=>(x.state==='draft'?[['confirm','금액 확정'],['hold','지급 보류']]:x.state==='confirmed'?[['pay','지급 처리'],['hold','지급 보류'],...(x.paid?[['payCancel','지급 기록 취소']]:[])]:x.state==='held'?[['resume','보류 해제']]:x.net?[['payCancel','지급 기록 취소']]:[]).map(([k,t])=>'<button class="b s'+(k==='confirm'||k==='pay'?' p':'')+'" data-p="'+x.id+':'+k+'">'+t+'</button>').join(''))+'</section></div>'
  bindSheets();$('#close').onclick=run(async()=>{const {made}=await api('close');await load();say(made?'정산서 '+made+'장을 만들었습니다.':'새로 만들 정산서가 없습니다.')})
  for(const b of document.querySelectorAll('[data-p]'))b.onclick=run(async()=>{
   const [id,k]=b.dataset.p.split(':'),x=rows.find(r=>r.id===Number(id)),text=esc(x.label)+' '+day(x.period)+' 정산, 실지급액 '+won(x.net)
   if(k==='pay')return ask('지급 처리',[{name:'amount',label:'보낸 금액 (남은 금액 '+won(x.net-x.paid)+')',type:'number',value:x.net-x.paid,attr:'min="1" max="'+(x.net-x.paid)+'"'},{name:'date',label:'보낸 날짜',type:'date',value:today()},{...reason(),label:'이체 메모 (기록에 남습니다)'}],'지급 완료로 기록',act('pay',{id:x.id}),text+'. 이 화면은 돈을 보내지 않고 기록만 합니다.')
   ask({confirm:'정산 금액 확정',hold:'지급 보류',resume:'보류 해제',payCancel:'지급 기록 취소'}[k],[reason(k==='confirm'?'금액 확인':'')],{confirm:'금액 확정',hold:'보류',resume:'해제',payCancel:'기록 취소'}[k],act(k,{id:x.id}),text)
  })
 },
 rule(){
  const now=me.policies[0]
  app.innerHTML='<div class="w"><section><h2>인센티브율</h2>'+(now?facts([['신규 '+now.upto+'건까지',now.low+'%'],['그 다음부터',now.high+'%'],['반복매출',now.again+'%'],['클릭 후 인정 기간',now.days+'일']])+'<p style="margin:10px 0"><small>'+(now.vat?'결제금액에서 부가세를 뺀 뒤 계산합니다.':'결제금액 그대로 계산합니다.')+(now.staff?' '+esc(who(now.staff))+' 전용입니다.':' 모든 직원에게 적용합니다.')+' 바꾸면 그 뒤에 확인된 결제부터 적용되고, 지난 적립은 그대로입니다.</small></p>':'<p class="none">아직 등록하지 않았습니다. 등록 전 결제는 적립 대기로 보관됩니다.</p>')+'<button class="b p" id="set">'+(now?'새 비율 적용':'인센티브율 등록')+'</button></section><section><h2>담당자 직접 지정</h2><form class="url" id="find"><input name="q" minlength="2" required placeholder="회원 상호, 이름, 이메일, 전화번호" aria-label="회원 찾기" style="flex:1 1 220px;width:auto;margin:0"><button class="b">회원 찾기</button></form><div id="found"></div></section><section><h2>상품별 기준</h2><div class="scroll"><table><thead><tr><th>상품</th><th>최초 계약</th><th>외주비 확인</th><th>인센티브</th><th></th></tr></thead><tbody>'+me.products.map((p,i)=>'<tr><td>'+esc(p.name)+'</td><td>'+(p.first?'인정':'반복매출로 계산')+'</td><td>'+(p.cost?'확인 후 적립':'바로 적립')+'</td><td>'+(p.active?'지급':'제외')+'</td><td class="r"><button class="b s" data-prod="'+i+'">변경</button></td></tr>').join('')+'</tbody></table></div></section></div>'
  $('#set').onclick=()=>ask('인센티브율',[{name:'low',label:'신규 계약 첫 구간 (%)',type:'number',value:now?.low,attr:'min="0" max="100"'},{name:'upto',label:'첫 구간에 넣을 누적 건수',type:'number',value:now?.upto,attr:'min="0"'},{name:'high',label:'그 다음 건부터 (%)',type:'number',value:now?.high,attr:'min="0" max="100"'},{name:'again',label:'반복매출 (%)',type:'number',value:now?.again,attr:'min="0" max="100"'},{name:'days',label:'링크 클릭 후 가입 인정 기간 (일)',type:'number',value:now?.days??30,attr:'min="1" max="180"'},{name:'vat',label:'결제금액에 부가세가 들어 있으니 빼고 계산',type:'check',value:now?.vat??true},{name:'staff',label:'적용할 직원',options:[['','모든 직원'],...staffOptions()]},reason()],'저장',v=>act('policy',{})({...v,staff:v.staff||null}))
  for(const b of document.querySelectorAll('[data-prod]'))b.onclick=()=>{const p=me.products[b.dataset.prod];ask('상품 기준',productFields(p),'기준 저장',act('product',{name:p.name}),esc(p.name))}
  $('#find').onsubmit=run(async e=>{
   const {rows}=await api('members',{q:new FormData(e.target).get('q')})
   $('#found').innerHTML=rows.length?'<div class="rows" style="margin-top:14px">'+rows.map((r,i)=>'<div class="row"><div><span class="t">'+esc(r.shop||r.name)+'</span><small>'+esc(r.name)+', '+esc(r.phone)+', '+kst(r.joined)+' 가입</small><small>담당 '+(r.staff&&r.state!=='rejected'?esc(who(r.staff)):'없음')+'</small></div><button class="b s" data-m="'+i+'">담당자 지정</button></div>').join('')+'</div>':'<p class="none">찾는 회원이 없습니다.</p>'
   for(const b of document.querySelectorAll('[data-m]'))b.onclick=()=>{const r=rows[b.dataset.m];ask('담당자 지정',[{name:'staff',label:'담당 직원',value:r.staff,options:[['','담당자 없음'],...staffOptions()]},{name:'past',label:'담당자 없이 이미 결제한 금액도 적립하기',type:'check'},reason()],'지정',act('assign',{member:r.id}),esc(r.shop||r.name)+'. 담당자를 바꾸면 앞으로의 결제부터 새 담당자에게 적립됩니다.')}
  })
 },
 log(){
  app.innerHTML='<div class="w"><section><h2>변경 기록</h2>'+(me.audit.length?'<div class="rows">'+me.audit.map(a=>'<div class="row"><div><span class="t">'+esc(a.act)+'</span> <small style="display:inline">'+esc(a.after?.shop||a.target.replace(/^(\S+) (\d{4}-\d\d-\d\d)$/,(_,s,d)=>who(s)+' '+day(d)+' 정산').replace(/^\d+$/,who))+'</small><small>사유: '+esc(a.reason)+'</small>'+diff(a.before,a.after)+'</div><div class="e"><small>'+kst(a.at)+'</small></div></div>').join('')+'</div>':'<p class="none">아직 변경한 기록이 없습니다.</p>')+'</section></div>'
 }
}
const productFields=p=>[{name:'first',label:'첫 결제면 최초 계약으로 인정',type:'check',value:p.first},{name:'cost',label:'외주비를 확인한 뒤 적립',type:'check',value:p.cost},{name:'active',label:'인센티브 지급 대상',type:'check',value:p.active},reason()]
const words={low:'신규 첫 구간(%)',upto:'첫 구간 건수',high:'신규 다음 구간(%)',again:'반복매출(%)',vat:'부가세 빼고 계산',days:'인정 기간(일)',staff:'담당 직원',state:'상태',points:'포인트',cost:'외주비',left:'퇴사일',phone:'전화',email:'이메일',first:'최초 계약',active:'지급 대상',code:'링크 코드',paid:'지급한 금액'}
const tell=(k,v)=>v===null||v===undefined||v===''?'없음':v===true?'예':v===false?'아니요':k==='state'?({active:'연결',review:'확인 중',rejected:'담당자 없음'}[v]||states[v]?.[0]||v):k==='staff'?who(v):typeof v==='number'?num(v):String(v)
function diff(a,b){
 const out=Object.keys(words).filter(k=>JSON.stringify(a?.[k]??null)!==JSON.stringify(b?.[k]??null)).map(k=>words[k]+' '+(a?esc(tell(k,a[k]))+' → ':'')+esc(tell(k,b?.[k])))
 return out.length?'<small>'+out.join(', ')+'</small>':''
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
run(load)()
})()
