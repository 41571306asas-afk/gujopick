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
 try{const smsInfo=await api('smsOverview').catch(e=>({error:e.message}));db=await api('list');db.gateway=smsInfo}catch(e){if(!db&&$('form.login'))return; if(!db)login();throw e}
 $('#user').innerHTML=esc(db.who)+(db.owner?'　<a href="/#/admin">대표 관리자</a>':'　<button id="logout">로그아웃</button>')
 if(!db.owner)$('#logout').onclick=run(async()=>{await api('logout');login()})
 list()
}
async function inbox(phone='',notice=''){
 const view=db
 const data=await api('mailList',{phone})
 if(view!==db)return
 const title=phone||'1555 문자함'
 app.innerHTML='<div class="bar"><h1>'+esc(title)+'</h1><div><button id="return">← '+(phone?'문자함':'영업관리')+'</button> <button id="refresh">새로고침</button></div></div>'+
 '<p>대표번호 '+esc(data.line)+' · '+(phone?'최근 대화부터 표시':'받은 문자와 답장을 최신순으로 표시')+'</p>'+
 '<p role="status" id="mailNotice"></p><section class="panel" id="mail"></section><button id="more">이전 문자 보기</button>'
 $('#mailNotice').textContent=notice
 $('#return').onclick=run(()=>phone?inbox():list())
 $('#refresh').onclick=run(()=>inbox(phone))
 const box=$('#mail'),more=$('#more')
 let before
 function renderMail(rows){
  if(!box.childElementCount&&!rows.length)box.textContent='문자가 없습니다.'
  for(const m of rows){
   const b=document.createElement(phone?'article':'button')
   b.style.cssText='display:block;width:100%;text-align:left;margin:0 0 12px;padding:12px;overflow-wrap:anywhere;white-space:pre-wrap'
   const meta=document.createElement('small')
   meta.textContent=(m.actor?m.actor+' → ':'')+m.phone+' · '+time(m.created)+' · '+m.state
   b.append(meta,document.createElement('br'),document.createTextNode(m.body))
   if(!phone)b.onclick=run(()=>inbox(m.phone))
   box.append(b)
   before=m.seq
  }
  more.hidden=rows.length<50
 }
 renderMail(data.rows)
 more.onclick=run(async()=>renderMail((await api('mailList',{phone,before})).rows))
 const latest=data.rows[0]
 if(!phone||!latest||latest.actor)return
 const form=document.createElement('form')
 form.innerHTML='<label>문의 답장<textarea required maxlength="1000" rows="3" placeholder="고객이 문의한 내용에만 답장해 주세요."></textarea></label><small>광고 발송 금지 · 문의 한 건당 답장 한 번 · 문자 요금 별도</small> <button class="primary">답장 보내기</button>'
 box.before(form)
 form.onsubmit=run(async e=>{
  const btn=form.querySelector('button'),body=form.querySelector('textarea').value.trim()
  if(btn.disabled||!body||!confirm(data.line+' → '+phone+'\n'+body+'\n\n이 내용으로 답장을 발송할까요?'))return
  btn.disabled=true
  try{
   const out=await api('mailReply',{id:latest.seq,body})
   await inbox(phone,out.state==='접수'?'답장을 접수했어요.':'결과 미확인 · 발송 기록을 확인해 주세요.')
  }catch(ex){if(form.isConnected)btn.disabled=false;throw ex}
 })
}
function list(){
 err.textContent=''
 const today=time(Date.now()).slice(0,10),now=time(Date.now()).replace(" ","T")
 const conditions=[()=>true,d=>d.next?.startsWith(today),d=>d.next&&d.next<now,d=>['계약','입금 완료'].includes(d.deal)]
 const g=db.gateway
 const groups=conditions.map(f=>db.rows.filter(r=>f(r.data)))
 app.innerHTML='<div class="bar"><h1>TM 영업관리</h1><div>'+(db.inbox?'<button id="inbox">1555 문자함</button> ':'')+'<button id="reload">새로고침</button> <button id="new" class="primary">＋ 업체 등록</button></div></div>'+
 '<div class="stats">'+['전체 업체','오늘 재통화','기한 지남','계약·입금'].map((v,i)=>'<button data-mode="'+i+'" class="'+(mode===i?'active':'')+'">'+v+'<strong>'+groups[i].length+'</strong></button>').join('')+'</div>'+
 '<p><small>한국 시간 기준 · 계약 및 입금 합계 '+groups[3].reduce((n,r)=>n+Number(r.data.amount),0).toLocaleString()+'원 · 수동 기록</small></p>'+
 '<p class="panel">'+(g.error?esc(g.error):'솔라피 · '+(g.enabled?'연결됨':'발송 꺼짐')+'　'+esc(g.month)+' 한도 사용 '+Number(g.used).toLocaleString()+' / 50,000원<br><small>장문 1건 50원 기준 · 실패 및 결과 미확인 포함 · 공용 080-500-4233<br>차단 목록 확인 '+esc(time(g.sync)||'대기')+'</small>')+'</p>'+
 '<div class="filters"><input id="q" placeholder="업체명, 번호, 업종, 지역" value="'+esc(query)+'"><select id="call">'+opt(['통화 전체',...calls],call)+'</select><select id="deal">'+opt(['계약 전체',...deals],deal)+'</select><select id="sms">'+opt(['문자 전체','미동의','1회 동의','발송 기록','수신거부'],sms)+'</select></div><section class="panel" id="rows"></section>'+
 (db.owner?'<details><summary>직원 계정 및 문자 설정</summary><p id="account">유상덕 · 7127 · '+esc(db.account)+'</p><button id="issue">일회용 코드 발급</button> <button id="stop">계정 정지</button><p id="code"></p><form class="grid" autocomplete="off"><label>솔라피 등록 발신번호<input required name="from" pattern="0[0-9]{8,10}" value="'+esc(g.from)+'"></label><label>API Key<input required type="password" name="key" autocomplete="off"></label><label>API Secret<input required type="password" name="secret" autocomplete="off"></label><button>인증 확인 후 자동 발송 켜기</button></form><button id="off">자동 발송 중지</button></details>':'')
 if(db.inbox)$('#inbox').onclick=run(()=>inbox())
 function render(){
  let rows=groups[mode].filter(({data:d})=>(!call||call===d.call)&&(!deal||deal===d.deal)&&(!sms||sms===d.sms)&&[d.name,d.phone,d.industry,d.region].join(' ').toLowerCase().includes(query.trim().replaceAll('-','').toLowerCase()))
  if(mode===1||mode===2)rows.sort((a,b)=>a.data.next.localeCompare(b.data.next))
  $('#rows').innerHTML=rows.map(({data:d},i)=>'<button class="line" data-row="'+i+'"><span>'+esc(d.name)+'<small>'+esc(d.phone)+' · '+esc(d.industry)+'</small></span><span>'+esc(d.call)+'<small>문자 '+esc(d.sms)+' · '+esc(g.log?.[rows[i].id]?.state||'발송 이력 없음')+'</small></span><span>'+esc(d.deal)+'<small>'+Number(d.amount).toLocaleString()+'원</small></span><span class="'+(d.next&&d.next<now?'red':'')+'"><small>다음 통화</small>'+esc(d.next?.replace('T',' ')||'미정')+'</span></button>').join('')||'<p>표시할 업체가 없습니다.</p>'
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
  $('form').onsubmit=run(async e=>{await api('smsSetup',Object.fromEntries(new FormData(e.target)));await load()})
  $('#off').onclick=run(async()=>{await api('smsSetup',{off:'yes'});await load()})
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
 '<label class="wide">상담 메모<textarea rows="3" name="memo" maxlength="1500">'+esc(d.memo)+'</textarea></label><label class="wide" id="hint" hidden><input style="width:auto;display:inline" id="auto" type="checkbox"> 저장과 동시에 구조픽 제작 안내 장문 1건 발송 (한도 50원 사용)</label><button class="primary wide">저장</button></form><section id="send"></section><section id="history"></section>'
 window.scrollTo(0,0);$('#back').onclick=list
 $('form').onsubmit=run(async e=>{
  const data=Object.fromEntries(new FormData(e.target));data.amount=data.amount||'0'
  if(!blocked&&(['거절','수신거부'].includes(data.call)||data.sms==='수신거부')&&!confirm('이 번호를 수신거부로 등록하고 재통화 일정을 삭제합니다. 계속할까요?'))return
  const sendNow=eligible()&&$('#auto').checked
  const saved=await api('save',{...ref,data})
  let msg='저장 완료'
  if(sendNow){
   try{
    const result=await api('smsSend',{id:saved.id,version:(r.version||0)+1})
    msg+=' · 문자 '+result.state
   }catch(ex){msg+=' · '+ex.message+' 재발송 전 내역을 확인하세요.'}
  }
  await load();edit(db.rows.find(x=>x.id===saved.id));err.textContent=msg
 })
 const f=$('form'),g=db.gateway
 const eligible=()=>!!g.enabled&&f.elements.sms.value==='1회 동의'&&['통화 완료','자료 요청','재통화','관심'].includes(f.elements.call.value)&&/^010[0-9]{8}$/.test(f.elements.phone.value.replace(/[^0-9]/g,''))&&f.elements.proof.value.trim().length>=3
 const update=()=>{
  const yes=eligible()
  $('#hint').style.display=yes?'block':'none'
  if(!yes)$('#auto').checked=false
  else if(d.sms!=='1회 동의'&&!$('#auto').dataset.changed)$('#auto').checked=true
  $('.primary.wide').textContent=yes&&$('#auto').checked?'저장 및 문자 발송':'저장'
  $('#send').textContent=(g.log?.[r.id]?.state||'')+' '+(yes?'09~20시 · 99,000원 홈페이지 안내 및 무료 수신거부 번호 포함':g.enabled?'010 번호, 통화 결과, 1회 동의와 동의 일시·경로를 입력하면 발송할 수 있습니다.':'자동 발송 꺼짐')
 }
 $('#auto').onchange=()=>{$('#auto').dataset.changed='1';update()}
 f.oninput=e=>{if(e.target.id==='auto')e.target.dataset.changed='1';update()}
 update()
 if(!r.id)return
 const h=$('#history')
 api('history',ref).then(({events})=>{
  h.className='panel';h.innerHTML='<h2>활동 이력</h2>'+events.map(e=>'<div class="history"><small>'+esc(time(e.created)+' · '+e.actor)+'</small><br>'+esc(['sent','auto'].includes(e.kind)?(e.kind==='auto'?'발송 요청 · '+e.data.proof+' / ':'')+e.data.body:[e.data.call,e.data.deal,Number(e.data.amount).toLocaleString()+'원',e.data.next,e.data.sms,e.data.proof].filter(Boolean).join(' · ')+'\n'+(e.data.memo||''))+'</div>').join('')
 }).catch(e=>h.textContent=e.message)
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
run(load)()
})()
