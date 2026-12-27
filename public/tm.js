(()=>{
const $=s=>document.querySelector(s), app=$('#app'),err=$('#error')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const calls=['미통화','부재중','통화 완료','관심','자료 요청','재통화','거절','수신거부'],deals=['미정','상담','시안 신청','견적 전달','계약','입금 완료','보류','취소']
const opt=(ls,v)=>ls.map(x=>'<option '+(v===x?'selected':'')+'>'+x+'</option>').join('')
const time=v=>v?new Date(new Date(v).getTime()+32400000).toISOString().slice(0,16).replace('T',' '):''
let db,mode=0,query='',call='',deal='',sms=''
const run=fn=>async e=>{
 e?.preventDefault();err.textContent=''
 const b=e?.currentTarget;if(b)b.disabled=true
 try{await fn(e)}catch(ex){err.textContent=ex.message;err.scrollIntoView({block:'nearest'})}finally{if(b)b.disabled=false}
}
async function api(op,p={}){
 const r=await fetch('/api/tm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,p})})
 const d=await r.json()
 if(d.auth===false){login();throw Error('로그인이 필요합니다.')}
 if(!r.ok||d.error)throw Error(d.error||'요청 실패')
 return d
}
function login(first=false){
 db=null;$('#user').innerHTML='';err.textContent=''
 app.innerHTML='<form class="login"><small>구조픽 직원 전용</small><h1>TM 영업관리 '+(first?'계정 설정':'로그인')+'</h1><label>사번<input required name="id" autocomplete="username"></label>'+
 (first?'<label>대표가 발급한 일회용 코드<input required name="code"></label>':'')+
 '<label>'+(first?'새 비밀번호 · 12자 이상':'비밀번호')+'<input type="password" required minlength="12" name="password" autocomplete="'+(first?'new':'current')+'-password"></label><button class="primary">'+(first?'비밀번호 설정 후 시작':'로그인')+'</button><button type="button">'+(first?'로그인으로 돌아가기':'처음 로그인 · 비밀번호 재설정')+'</button></form>'
 $('form button[type=button]').onclick=()=>login(!first)
 $('form').onsubmit=run(async e=>{await api(first?'activate':'login',Object.fromEntries(new FormData(e.target)));await load()})
}
async function load(){
 try{db=await api('list')}catch(e){if(!db&&$('form.login'))return; if(!db)login();throw e}
 $('#user').innerHTML=esc(db.who)+(db.owner?'　<a href="/#/admin">대표 관리자</a>':'　<button id="logout">로그아웃</button>')
 if(!db.owner)$('#logout').onclick=run(async()=>{await api('logout');login()})
 list()
}
function list(){
 err.textContent=''
 const today=time(Date.now()).slice(0,10),now=time(Date.now()).replace(" ","T")
 const conditions=[()=>true,d=>d.next?.startsWith(today),d=>d.next&&d.next<now,d=>['계약','입금 완료'].includes(d.deal)]
 const groups=conditions.map(f=>db.rows.filter(r=>f(r.data)))
 app.innerHTML='<div class="bar"><h1>TM 영업관리</h1><div><button id="reload">새로고침</button> <button id="new" class="primary">＋ 업체 등록</button></div></div>'+
 '<div class="stats">'+['전체 업체','오늘 재통화','기한 지남','계약·입금'].map((v,i)=>'<button data-mode="'+i+'" class="'+(mode===i?'active':'')+'">'+v+'<strong>'+groups[i].length+'</strong></button>').join('')+'</div>'+
 '<p><small>한국 시간 기준 · 계약 및 입금 합계 '+groups[3].reduce((n,r)=>n+Number(r.data.amount),0).toLocaleString()+'원 · 수동 기록</small></p>'+
 '<div class="filters"><input id="q" placeholder="업체명, 번호, 업종, 지역" value="'+esc(query)+'"><select id="call">'+opt(['통화 전체',...calls],call)+'</select><select id="deal">'+opt(['계약 전체',...deals],deal)+'</select><select id="sms">'+opt(['문자 전체','미동의','1회 동의','발송 기록','수신거부'],sms)+'</select></div><section class="panel" id="rows"></section>'+
 (db.owner?'<details><summary>직원 계정 및 문자 설정</summary><p id="account">유상덕 · 7127 · '+esc(db.account)+'</p><button id="issue">일회용 코드 발급</button> <button id="stop">계정 정지</button><p id="code"></p><form class="grid"><label>실제 발신 번호<input required name="sender" value="'+esc(db.sender)+'"></label><label>연결된 무료 수신거부 080 번호<input required name="optout" value="'+esc(db.optout)+'"></label><button>문자 설정 저장</button></form></details>':'')
 function render(){
  let rows=groups[mode].filter(({data:d})=>(!call||call===d.call)&&(!deal||deal===d.deal)&&(!sms||sms===d.sms)&&[d.name,d.phone,d.industry,d.region].join(' ').toLowerCase().includes(query.trim().replaceAll('-','').toLowerCase()))
  if(mode===1||mode===2)rows.sort((a,b)=>a.data.next.localeCompare(b.data.next))
  $('#rows').innerHTML=rows.map(({data:d},i)=>'<button class="line" data-row="'+i+'"><span>'+esc(d.name)+'<small>'+esc(d.phone)+' · '+esc(d.industry)+'</small></span><span>'+esc(d.call)+'<small>문자 '+esc(d.sms)+'</small></span><span>'+esc(d.deal)+'<small>'+Number(d.amount).toLocaleString()+'원</small></span><span class="'+(d.next&&d.next<now?'red':'')+'"><small>다음 통화</small>'+esc(d.next?.replace('T',' ')||'미정')+'</span></button>').join('')||'<p>표시할 업체가 없습니다.</p>'
  document.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>edit(rows[b.dataset.row]))
 }
 $('#q').oninput=e=>{query=e.target.value;render()}
 $('#call').onchange=e=>{call=e.target.selectedIndex?e.target.value:'';render()}
 $('#deal').onchange=e=>{deal=e.target.selectedIndex?e.target.value:'';render()}
 $('#sms').onchange=e=>{sms=e.target.selectedIndex?e.target.value:'';render()}
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=+b.dataset.mode;query=call=deal=sms='';list()})
 $('#new').onclick=()=>edit();$('#reload').onclick=run(load)
 if(db.owner){
  for(const id of ['issue','stop'])$('#'+id).onclick=run(async()=>{
   if(!confirm('기존 직원 비밀번호와 세션이 즉시 해제됩니다. 계속할까요?'))return
   const r=await api(id==='issue'?id:'disable')
   $('#code').textContent=r.code?'24시간 이내 직원에게 안전하게 전달하세요. 일회용 코드 '+r.code:'정지 완료'
   $('#account').textContent='유상덕 · 7127 · '+(r.code?'코드 발급됨':'비활성')
  })
  $('form').onsubmit=run(async e=>{await api('config',Object.fromEntries(new FormData(e.target)));await load()})
 }
 render()
}
function edit(r={}){
 const d=r.data||{}, ref={id:r.id,version:r.version}, blocked=d.sms==='수신거부'
 const inp=(n,label,attr='')=>'<label>'+label+'<input name="'+n+'" '+attr+' value="'+esc(d[n])+'"></label>'
 const sel=(n,label,ls)=>'<label>'+label+'<select name="'+n+'">'+opt(ls,d[n])+'</select></label>'
 app.innerHTML='<div class="bar"><h1>'+esc(d.name||'업체 등록')+'</h1><button id="back">목록</button></div>'+
 (blocked?'<p class="red">수신거부 · 연락 금지</p>':r.id&&d.basis?.trim()?'<a class="btn" href="tel:'+esc(d.phone)+'">전화 걸기</a>':'')+
 '<form class="grid">'+inp('name','업체명','required maxlength=100')+inp('phone','전화번호','type=tel required '+(r.id?'readonly':''))+inp('industry','업종')+inp('region','지역')+inp('source','연락처 출처','required')+inp('basis','전화 가능 근거 · 상담 요청 시점 등')+
 sel('call','통화 결과',calls)+inp('next','재통화 일시 · 한국 시간','type=datetime-local')+sel('deal','계약 상태',deals)+inp('amount','계약 금액(원)','type=number min=0 max=99999999999')+
 sel('sms','광고 문자',blocked?['수신거부']:['미동의','1회 동의',...(d.sms==='발송 기록'?['발송 기록']:[]),'수신거부'])+inp('proof','문자 동의 일시 및 경로')+
 '<label class="wide">상담 메모<textarea rows="3" name="memo" maxlength="1500">'+esc(d.memo)+'</textarea></label><button class="primary wide">저장</button></form><section id="send"></section><section id="history"></section>'
 window.scrollTo(0,0);$('#back').onclick=list
 $('form').onsubmit=run(async e=>{
  const data=Object.fromEntries(new FormData(e.target));data.amount=data.amount||'0'
  if(!blocked&&(['거절','수신거부'].includes(data.call)||data.sms==='수신거부')&&!confirm('이 번호를 수신거부로 등록하고 재통화 일정을 삭제합니다. 계속할까요?'))return
  const saved=await api('save',{...ref,data});await load();edit(db.rows.find(x=>x.id===saved.id));err.textContent='저장 완료'
 })
 if(!r.id)return
 $('form').oninput=()=>{$('#send').innerHTML='<p>수정 사항을 저장한 후 문자를 준비하세요.</p>'}
 const send=$('#send')
 if(d.sms==='1회 동의'&&db.sender&&db.optout&&/^010\d{8}$/.test(d.phone)){
  const body='(광고) 구조픽\n'+d.name+' 대표님, 요청하신 홈페이지 제작 안내입니다.\n제작비 99,000원 · 시안 2가지 확인 후 결제\n호스팅·도메인 별도 선택\nhttps://gujopick.com\n문의 '+db.sender+'\n무료수신거부 '+db.optout
  send.className='panel'
  send.innerHTML='<h2>문자 1회 발송</h2><textarea readonly rows="7"></textarea><p>등록한 발신 번호의 휴대폰에서 전송하세요. 통신 요금이 발생할 수 있습니다. 문자 앱에서 직접 보낸 뒤 기록하세요.</p><div class="bar"><a class="btn" id="draft">문자 앱 열기</a><button id="sent">발송 완료 기록</button></div>'
  $('#draft').href='sms:'+d.phone+'?body='+encodeURIComponent(body);$('#send textarea').value=body
  $('#sent').onclick=run(async()=>{if(confirm('휴대폰에서 실제로 전송했나요? 1회 동의가 소진됩니다.')){await api('sent',{...ref,body});await load()}})
 }else send.textContent=blocked?'':d.sms==='1회 동의'?'대표의 발신·080 번호 설정과 010 휴대폰 번호가 필요합니다.':'광고 문자 발송은 별도 1회 동의를 저장한 경우에만 가능합니다.'
 const h=$('#history')
 api('history',ref).then(({events})=>{
  h.className='panel';h.innerHTML='<h2>활동 이력</h2>'+events.map(e=>'<div class="history"><small>'+esc(time(e.created)+' · '+e.actor)+'</small><br>'+esc(e.kind==='sent'?e.data.body:[e.data.call,e.data.deal,Number(e.data.amount).toLocaleString()+'원',e.data.next,e.data.sms,e.data.proof].filter(Boolean).join(' · ')+'\n'+(e.data.memo||''))+'</div>').join('')
 }).catch(e=>h.textContent=e.message)
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
run(load)()
})()