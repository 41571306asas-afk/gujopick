(()=>{
const $=s=>document.querySelector(s), app=$('#app'),err=$('#error')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const calls=['미통화','부재중','통화 완료','관심','자료 요청','재통화','거절','수신거부'],deals=['미정','상담','시안 신청','견적 전달','계약','입금 완료','보류','취소']
const opt=(ls,v)=>ls.map(x=>'<option '+(v===x?'selected':'')+'>'+x+'</option>').join('')
const time=v=>v?new Date(new Date(v).getTime()+32400000).toISOString().slice(0,16).replace('T',' '):''
let db,who=new URLSearchParams(location.search).get('staff')||'',mode=0,query='',call='',deal='',sms=''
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
 try{const [d,g]=await Promise.all([api('list'),api('smsStatus').catch(e=>({error:e.message}))]);db=d;db.gateway=g;turn++}catch(e){if(!db&&$('form.login'))return; if(!db)login();throw e}
 if(db.owner&&window.gpAdmin)gpAdmin.mount('tm')
 if(!db.staff?.some(s=>s.id===who))who=''
 $('#user').innerHTML=esc(db.who)+(db.owner?'　<a href="/#/admin">대표 관리자</a>':'　<button id="logout">로그아웃</button>')
 if(!db.owner)$('#logout').onclick=run(async()=>{await api('logout');login()})
 list();sync()
}
// 솔라피 수신거부 목록은 확인에 몇 초 걸린다. 목록을 먼저 보여 주고 뒤에서 확인한다.
// 문자를 보낼 때는 서버가 그때마다 다시 확인하므로, 확인이 끝나기 전에도 수신거부 번호로는 나가지 않는다.
let syncing=false,turn=0,after=()=>{}
async function sync(){
 if(syncing||!db?.gateway?.enabled)return
 syncing=true;gate()
 const began=turn,info=await api('smsOverview').catch(e=>({error:e.message})),fresh=info.error?null:await api('list').catch(()=>null)
 syncing=false;if(!db)return
 db.gateway=info
 const mark=d=>d.rows.map(r=>r.id+r.version).sort().join(),moved=fresh&&began===turn&&mark(fresh)!==mark(db)
 if(moved){db=fresh;db.gateway=info}
 after(moved)
}
// 수신거부 확인 상태 한 칸. 이 칸만 바꿔서 입력하던 내용이 지워지지 않게 한다
function gate(){
 const g=db.gateway,box=$('#gate');if(!box)return
 box.innerHTML=g.error?esc(g.error):'솔라피 · '+(g.enabled?'연결됨':'발송 꺼짐')+'　'+esc(g.month)+' 한도 사용 '+Number(g.used).toLocaleString()+' / 50,000원<br><small>장문 1건 50원 기준 · 실패 및 결과 미확인 포함 · 공용 080-500-4233<br>차단 목록 확인 '+esc(syncing?'하는 중…':time(g.sync)||'대기')+'</small>'
}
// 담당 직원. 대표에게만 직원 목록이 온다. 직원 화면에는 서버가 본인 업체만 보낸다.
const many=()=>db.owner&&(db.staff?.length||0)>1,name=id=>db.staff?.find(s=>s.id===id)?.label||id||'미지정'
const pick=v=>'<label>담당 직원<select name="staff" required><option value="">고르세요</option>'+db.staff.filter(s=>!s.left||s.id===v).map(s=>'<option value="'+esc(s.id)+'"'+(s.id===v?' selected':'')+'>'+esc(s.label)+' ('+esc(s.id)+')</option>').join('')+'</select></label>'
function csv(raw){
 const out=[],end=()=>{row.push(v.trim());if(row.some(Boolean))out.push(row);v='';row=[]}
 let quoted=false,row=[],v=''
 raw=raw.replace(/^\ufeff/,'')
 for(let i=0;i<raw.length;i++){
  const c=raw[i]
  if(c==='"'){
   if(quoted&&raw[i+1]==='"'){v+='"';i++}else quoted=!quoted
  }else if(!quoted&&c===','){row.push(v.trim());v=''}
  else if(!quoted&&c==='\n')end()
  else v+=c
 }
 if(quoted)throw Error('CSV 따옴표를 확인하세요.')
 end()
 return out
}
function batchTools(){
 const box=document.createElement('details')
 box.className='panel'
 box.innerHTML='<summary>Excel용 CSV 가져오기 · 내보내기</summary><p>UTF-8 CSV 첫 행은 업체명,전화번호,출처,업종,지역 순서입니다. 기존 번호와 중복 번호는 제외합니다. 연락 근거는 별도 입력하며 문자는 보내지 않습니다.</p><input type="file" accept=".csv"><p id="batchNote"></p><button id="commitBatch" disabled>검토한 업체 등록</button> <button id="leadsExport">전체 CSV</button>'
 $('#new').closest('.bar').after(box)
 const input=box.querySelector('input'),note=$('#batchNote'),send=$('#commitBatch')
 let items=[]
 input.onchange=run(async()=>{
  items=[];send.disabled=true
  if(!input.files[0]||input.files[0].size>500000)throw Error('500KB 이하 CSV를 선택하세요.')
  const [head,...rows]=csv(await input.files[0].text())
  if(head?.join(',')!=='업체명,전화번호,출처,업종,지역'||rows.length>200)throw Error('첫 행과 건수(최대 200건)를 확인하세요.')
  const seen=new Set(db.rows.map(r=>r.data.phone.replace(/\D/g,'')))
  for(const [name,number,source,industry='',region=''] of rows){
   const phone=number?.replace(/[- ]/g,'')
   if(!name||!source||!/^0\d{8,10}$/.test(phone)||seen.has(phone))continue
   seen.add(phone);items.push({name,phone,source,industry,region,call:'미통화',deal:'미정',sms:'미동의',amount:'0',next:'',proof:'',basis:'',memo:''})
  }
  note.textContent='등록 예정 '+items.length+'건 · 중복 및 입력 오류 제외 '+(rows.length-items.length)+'건 · '+items.map(x=>x.name).join(', ')
  send.disabled=!items.length
 })
 send.onclick=run(async()=>{
  if(many()&&!who)throw Error('위에서 담당 직원을 먼저 고르세요.')
  if(!items.length||!confirm((who?name(who)+' 담당으로 ':'')+items.length+'건을 문자 발송 없이 등록할까요?'))return
  let count=0
  input.disabled=true
  try{while(items.length){await api('save',{data:items[0],...(who?{staff:who}:{})});items.shift();note.textContent=++count+'건 등록됨. 남은 업체 '+items.length+'건'}}
  finally{input.disabled=false}
  await load()
 })
 $('#leadsExport').onclick=()=>{
  const body=[['업체명','전화번호','출처','업종','지역','계약 상태','금액','재통화','문자'],...db.rows.map(({data:d})=>[d.name,d.phone,d.source,d.industry,d.region,d.deal,d.amount,d.next,d.sms])].map(r=>r.map(v=>'"'+String(v??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+body]));a.download='contacts.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
}

function list(){
 err.textContent=''
 const today=time(Date.now()).slice(0,10),now=time(Date.now()).replace(" ","T")
 const conditions=[()=>true,d=>d.next?.startsWith(today),d=>d.next&&d.next<now,d=>['계약','입금 완료'].includes(d.deal)]
 const g=db.gateway
 const mine=who?db.rows.filter(r=>r.staff===who):db.rows,groups=conditions.map(f=>mine.filter(r=>f(r.data)))
 app.innerHTML='<div class="bar"><h1>TM 영업관리</h1><div><button id="reload">새로고침</button> <button id="new" class="primary">＋ 업체 등록</button></div></div>'+
 (many()?'<div class="who" role="group" aria-label="담당 직원">'+[{id:'',label:'모든 직원',leads:db.rows.length},...db.staff].map(s=>'<button data-who="'+esc(s.id)+'" aria-pressed="'+(who===s.id)+'">'+esc(s.label)+' '+Number(s.leads).toLocaleString()+'</button>').join('')+'</div>':'')+
 '<div class="stats">'+['전체 업체','오늘 재통화','기한 지남','계약·입금'].map((v,i)=>'<button data-mode="'+i+'" class="'+(mode===i?'active':'')+'">'+v+'<strong>'+groups[i].length+'</strong></button>').join('')+'</div>'+
 '<p><small>한국 시간 기준 · 계약 및 입금 합계 '+groups[3].reduce((n,r)=>n+Number(r.data.amount),0).toLocaleString()+'원 · 수동 기록</small></p>'+
 '<p class="panel" id="gate"></p>'+
 '<div class="filters"><input id="q" placeholder="업체명, 번호, 업종, 지역" value="'+esc(query)+'"><select id="call">'+opt(['통화 전체',...calls],call)+'</select><select id="deal">'+opt(['계약 전체',...deals],deal)+'</select><select id="sms">'+opt(['문자 전체','미동의','1회 동의','발송 기록','수신거부'],sms)+'</select></div><section class="panel" id="rows"></section>'+
 (db.owner?'<details><summary>직원 계정 및 문자 설정</summary>'+(db.staff||[]).map(s=>'<div class="person"><span><b>'+esc(s.label)+'</b><small>사번 '+esc(s.id)+', '+esc(s.account)+', 담당 '+Number(s.leads).toLocaleString()+'곳</small></span><span><button data-issue="'+esc(s.id)+'">일회용 코드 발급</button> <button data-stop="'+esc(s.id)+'">로그인 정지</button></span></div>').join('')+'<p id="code"></p><p><small>직원 추가와 퇴사일은 <a href="/sales.html#staff">직원별 실적</a>에서 합니다.</small></p><form class="grid" autocomplete="off"><label>솔라피 등록 발신번호<input required name="from" pattern="0[0-9]{8,10}" value="'+esc(g.from)+'"></label><label>API Key<input required type="password" name="key" autocomplete="off"></label><label>API Secret<input required type="password" name="secret" autocomplete="off"></label><button>인증 확인 후 자동 발송 켜기</button></form><button id="off">자동 발송 중지</button><section id="talk"><h2>구조픽 카톡 안내</h2><p id="talkState"></p></section></details>':'')
 function render(){
  let rows=groups[mode].filter(({data:d})=>(!call||call===d.call)&&(!deal||deal===d.deal)&&(!sms||sms===d.sms)&&[d.name,d.phone,d.industry,d.region].join(' ').toLowerCase().includes(query.trim().replaceAll('-','').toLowerCase()))
  if(mode===1||mode===2)rows.sort((a,b)=>a.data.next.localeCompare(b.data.next))
  $('#rows').innerHTML=rows.map(({data:d},i)=>'<button class="line" data-row="'+i+'"><span>'+esc(d.name)+'<small>'+esc(d.phone)+' · '+esc(d.industry)+(many()&&!who?' · 담당 '+esc(name(rows[i].staff)):'')+'</small></span><span>'+esc(d.call)+'<small>문자 '+esc(d.sms)+' · '+esc(db.gateway.log?.[rows[i].id]?.state||'발송 이력 없음')+'</small></span><span>'+esc(d.deal)+'<small>'+Number(d.amount).toLocaleString()+'원</small></span><span class="'+(d.next&&d.next<now?'red':'')+'"><small>다음 통화</small>'+esc(d.next?.replace('T',' ')||'미정')+'</span></button>').join('')||'<p>표시할 업체가 없습니다.</p>'
  document.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>edit(rows[b.dataset.row]))
 }
 $('#q').oninput=e=>{query=e.target.value;render()}
 $('#call').onchange=e=>{call=e.target.selectedIndex?e.target.value:'';render()}
 $('#deal').onchange=e=>{deal=e.target.selectedIndex?e.target.value:'';render()}
 $('#sms').onchange=e=>{sms=e.target.selectedIndex?e.target.value:'';render()}
 document.querySelectorAll('[data-who]').forEach(b=>b.onclick=()=>{who=b.dataset.who;mode=0;list()})
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=+b.dataset.mode;query=call=deal=sms='';list()})
 $('#new').onclick=()=>edit();$('#reload').onclick=run(load)
 if(db.owner){
  batchTools()
  for(const b of document.querySelectorAll('[data-issue],[data-stop]'))b.onclick=run(async()=>{
   const id=b.dataset.issue||b.dataset.stop
   if(!confirm(name(id)+' 직원의 비밀번호와 로그인이 즉시 해제됩니다. 계속할까요?'))return
   const r=await api(b.dataset.issue?'issue':'disable',{staff:id})
   $('#code').textContent=r.code?name(id)+' 일회용 코드 '+r.code+' (24시간 안에 직원에게 안전하게 전달하세요)':name(id)+' 로그인을 정지했습니다.'
  })
  $('form').onsubmit=run(async e=>{await api('smsSetup',Object.fromEntries(new FormData(e.target)));await load()})
  $('#off').onclick=run(async()=>{await api('smsSetup',{off:'yes'});await load()})
  $('#talk').closest('details').ontoggle=e=>{if(e.target.open&&!$('#talk').dataset.on){$('#talk').dataset.on='1';talk()}}
 }
 render();gate()
 after=moved=>{gate();if(!moved)return render();const at=document.activeElement;if(at?.closest('#app details'))return render();const q=at?.id==='q';list();if(q){const f=$('#q');f.focus();f.setSelectionRange(f.value.length,f.value.length)}}
}
// 무료 공개가 끝나기 전과 끝난 뒤에 고객에게 가는 카톡. 문구는 카카오 심사를 통과해야 나간다
const KIND={soon:'끝나기 전 안내',end:'끝난 뒤 안내'},STEP={PENDING:'심사 요청 전',INSPECTING:'카카오 심사 중',APPROVED:'승인됨',REJECTED:'반려됨'}
async function talk(op='talkLook',p={}){
 const box=$('#talkState');if(!box)return
 box.textContent=op==='talkLink'?'솔라피와 카카오에 확인하는 중입니다. 20초쯤 걸립니다.':'불러오는 중…'
 let d;try{d=await api(op,p)}catch(e){box.innerHTML=esc(e.message)+'<br><button id="talkLink">다시 확인</button>';$('#talkLink').onclick=()=>talk('talkLink');return}
 if(!$('#talkState'))return
 if(d.choose){box.innerHTML='안내를 보낼 채널을 고르세요.<br>'+d.choose.map(x=>'<button data-ch="'+esc(x.id)+'">'+esc(x.name)+'</button> ').join('');box.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>talk('talkLink',{channel:b.dataset.ch}));return}
 const T=Object.keys(KIND),ok=T.every(k=>d.templates?.[k]?.status==='APPROVED')
 box.innerHTML=(d.channel?'<b>'+esc(d.channel)+'</b> 채널 연결됨<br>'+T.map(k=>KIND[k]+': '+esc(STEP[d.templates?.[k]?.status]||'등록 전')+(d.templates?.[k]?.why?' ('+esc(d.templates[k].why)+')':'')).join('<br>')+'<br>이번 달 '+Number(d.used)+'건 발송, 한 달 최대 '+Number(d.cap).toLocaleString()+'건 (1건 13원, 부가세 별도)<br>지금 상태: '+(d.enabled?ok?'보내는 중':'켜 둠. 심사가 끝나면 저절로 보내기 시작합니다':'꺼짐'):'아직 연결하지 않았습니다. 지금은 이메일로만 안내합니다.')+
 '<br><button id="talkLink">'+(d.channel?'심사 상태 새로 확인':'구조픽 채널 연결하기')+'</button> '+(d.channel?'<button id="talkSwitch">'+(d.enabled?'카톡 안내 끄기':'카톡 안내 켜기')+'</button>':'')
 $('#talkLink').onclick=()=>talk('talkLink');if(d.channel)$('#talkSwitch').onclick=()=>talk('talkSwitch',{on:d.enabled?'no':'yes'})
}
function edit(r={}){
 const d=r.data||{}, ref={id:r.id,version:r.version}, blocked=d.sms==='수신거부'
 const inp=(n,label,attr='')=>'<label>'+label+'<input name="'+n+'" '+attr+' value="'+esc(d[n])+'"></label>'
 const sel=(n,label,ls)=>'<label>'+label+'<select name="'+n+'">'+opt(ls,d[n])+'</select></label>'
 app.innerHTML='<div class="bar"><h1>'+esc(d.name||'업체 등록')+'</h1><button id="back">목록</button></div>'+
 (blocked?'<p class="red">수신거부 · 연락 금지</p>':r.id&&d.basis?.trim()?'<a class="btn" href="tel:'+esc(d.phone)+'">전화 걸기</a>':'')+
 '<form class="grid">'+(many()?'<div class="wide">'+pick(r.id?r.staff:who)+'</div>':'')+inp('name','업체명','required maxlength=100')+inp('phone','전화번호','type=tel required '+(r.id?'readonly':''))+inp('industry','업종')+inp('region','지역')+inp('source','연락처 출처','required')+inp('basis','전화 가능 근거 · 상담 요청 시점 등')+
 sel('call','통화 결과',calls)+inp('next','재통화 일시 · 한국 시간','type=datetime-local')+sel('deal','계약 상태',deals)+inp('amount','계약 금액(원)','type=number min=0 max=99999999999')+
 sel('sms','광고 문자',blocked?['수신거부']:['미동의','1회 동의',...(d.sms==='발송 기록'?['발송 기록']:[]),'수신거부'])+inp('proof','문자 동의 일시 및 경로')+
 '<label class="wide">상담 메모<textarea rows="3" name="memo" maxlength="1500">'+esc(d.memo)+'</textarea></label><label class="wide" id="hint" hidden><input style="width:auto;display:inline" id="auto" type="checkbox"> 저장과 동시에 구조픽 제작 안내 장문 1건 발송 (한도 50원 사용)</label><button class="primary wide">저장</button></form><section id="send"></section><section id="history"></section>'
 window.scrollTo(0,0);$('#back').onclick=list
 $('form').onsubmit=run(async e=>{
  const data=Object.fromEntries(new FormData(e.target)),staff=data.staff;delete data.staff;data.amount=data.amount||'0'
  if(!blocked&&(['거절','수신거부'].includes(data.call)||data.sms==='수신거부')&&!confirm('이 번호를 수신거부로 등록하고 재통화 일정을 삭제합니다. 계속할까요?'))return
  const sendNow=eligible()&&$('#auto').checked
  const saved=await api('save',{...ref,data,...(staff&&!r.id?{staff}:{})})
  let msg='저장 완료'
  if(sendNow){
   try{
    const result=await api('smsSend',{id:saved.id,version:(r.version||0)+1})
    msg+=' · 문자 '+result.state
   }catch(ex){msg+=' · '+ex.message+' 재발송 전 내역을 확인하세요.'}
  }
  if(staff&&r.id&&staff!==r.staff){await api('move',{staff,ids:[r.id]});msg+=', 담당을 '+name(staff)+' 직원으로 변경'}
  await load();edit(db.rows.find(x=>x.id===saved.id));err.textContent=msg
 })
 const f=$('form')
 const eligible=()=>!!db.gateway.enabled&&f.elements.sms.value==='1회 동의'&&['통화 완료','자료 요청','재통화','관심'].includes(f.elements.call.value)&&/^010[0-9]{8}$/.test(f.elements.phone.value.replace(/[^0-9]/g,''))&&f.elements.proof.value.trim().length>=3
 const update=()=>{
  const g=db.gateway,yes=eligible()
  $('#hint').style.display=yes?'block':'none'
  if(!yes)$('#auto').checked=false
  else if(d.sms!=='1회 동의'&&!$('#auto').dataset.changed)$('#auto').checked=true
  $('.primary.wide').textContent=yes&&$('#auto').checked?'저장 및 문자 발송':'저장'
  $('#send').textContent=(g.log?.[r.id]?.state||'')+' '+(yes?'09~20시 · 99,000원 홈페이지 안내 및 무료 수신거부 번호 포함':g.enabled?'010 번호, 통화 결과, 1회 동의와 동의 일시·경로를 입력하면 발송할 수 있습니다.':'자동 발송 꺼짐')
 }
 $('#auto').onchange=()=>{$('#auto').dataset.changed='1';update()}
 f.oninput=e=>{if(e.target.id==='auto')e.target.dataset.changed='1';update()}
 update()
 // 보고 있던 업체가 방금 수신거부로 확인되면 전화도 걸지 않게 바로 알린다
 after=()=>{const now=db.rows.find(x=>x.id===r.id);if(now&&!blocked&&now.data.sms==='수신거부'){$('a[href^="tel:"]')?.remove();err.textContent='방금 수신거부로 확인된 번호입니다. 연락하지 마세요.'}update()}
 if(!r.id)return
 const h=$('#history')
 api('history',ref).then(({events})=>{
  h.className='panel';h.innerHTML='<h2>활동 이력</h2>'+events.map(e=>'<div class="history"><small>'+esc(time(e.created)+' · '+e.actor)+'</small><br>'+esc(['sent','auto'].includes(e.kind)?(e.kind==='auto'?'발송 요청 · '+e.data.proof+' / ':'')+e.data.body:[e.data.call,e.data.deal,Number(e.data.amount).toLocaleString()+'원',e.data.next,e.data.sms,e.data.proof].filter(Boolean).join(' · ')+'\n'+(e.data.memo||''))+'</div>').join('')
 }).catch(e=>h.textContent=e.message)
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
run(load)()
})()