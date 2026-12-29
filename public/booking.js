import {DEMO_STAY,demoToken,demoNav} from './demo-commerce-client.js'
// Shared calendar for every published customer template. Payment stays explicitly off.
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const money=n=>Number(n).toLocaleString('ko-KR')+'원'
const today=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10)
const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
const label={requested:'예약 요청',confirmed:'확정',cancelled:'취소',completed:'완료'}
export async function bookingPage(project,manage){
 const demo=project===DEMO_STAY
 const app=document.querySelector('#app'),error=document.querySelector('#err')
 const call=async(action,b={})=>{
  const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'booking.'+action,project,...b,...(demo?{demoToken:demoToken()}:{} )})})
  const d=await r.json()
  if(!r.ok||d.error)throw Error(d.error||'예약 정보를 확인할 수 없습니다.')
  return d
 }
 const btn=(label,fn)=>{
  const x=document.createElement('button');x.type='button';x.textContent=label
  x.onclick=async()=>{x.disabled=true;error.textContent='';try{await fn()}catch(e){error.textContent=e.message}finally{x.disabled=false}}
  return x
 }
 let state,requestKey
 const incoming=new URLSearchParams(location.search);let auto=true
 const load=async()=>{state=await call('list');render();if(auto){auto=false;const s=state.services.find(x=>x.id===incoming.get('service'));if(!manage&&state.open&&s)choose(s,incoming)}}
 function render(){
  error.textContent=''
  app.innerHTML='<nav><a href="/checkout.html">내 주문 · 관리</a><a href="/#/login" target="_blank" rel="noopener">로그인</a></nav><h1>'+esc(state.shop)+(manage?' 예약 관리':' 예약하기')+'</h1><p class="muted">예약 요청 후 업체가 확정합니다. 카드 결제·예약금 결제는 아직 제공하지 않습니다.</p>'
  if(demo){app.querySelector('nav').outerHTML=demoNav;app.querySelector('h1').nextElementSibling.textContent='체험용 예약만 접수됩니다. 실제 숙박 및 결제는 발생하지 않습니다.'}
  if(manage&&!state.owner){app.insertAdjacentHTML('beforeend','<article><p>사이트 소유자만 설정할 수 있습니다. 로그인 후 다시 열어 주세요.</p></article>');return}
  if(manage){
   const summary=document.createElement('article')
   summary.innerHTML='<h2>예약 현황</h2><div class="row"><span>확정 대기</span><b>'+state.reservations.filter(r=>r.status==='requested').length+'</b></div><div class="row"><span>확정</span><b>'+state.reservations.filter(r=>r.status==='confirmed').length+'</b></div>'
   app.append(summary)
   state.services.forEach(s=>{const a=document.createElement('article');a.innerHTML='<h2>'+esc(s.label)+'</h2><p>'+money(s.price)+' · '+(s.kind==='stay'?'1박':'1회')+' · '+s.capacity+'개 · '+(s.enabled?'예약 가능':'숨김')+'</p>';a.append(btn('설정 변경',()=>edit(s)));app.append(a)})
   if(state.open)app.append(btn('예약 상품 추가',()=>edit()))
  }else if(state.open){
   if(!state.services.length)app.insertAdjacentHTML('beforeend','<article><p>현재 예약 가능한 상품이 없습니다.</p></article>')
   for(const s of state.services){const a=document.createElement('article');a.innerHTML='<h2>'+esc(s.label)+'</h2><p>'+money(s.price)+' / '+(s.kind==='stay'?'1박':s.duration+'분')+'</p>';a.append(btn('일정 선택',()=>choose(s)));app.append(a)}
  }
  const list=document.createElement('article')
  list.innerHTML='<h2>'+ (manage?'접수된 예약':'내 예약')+'</h2><label>일정 필터<input type="date" id="bk-filter"></label><div id="bk-rows"></div>'
  app.append(list)
  const draw=()=>{
   const rows=list.querySelector('#bk-rows'),d=list.querySelector('#bk-filter').value
   rows.replaceChildren()
   const records=state.reservations.filter(r=>!d||(r.date<=d&&(r.checkout?r.checkout>d:r.date===d))).sort((a,b)=>a.start-b.start)
   if(!records.length)rows.textContent='예약이 없습니다.'
   for(const r of records){
    const a=document.createElement('div');a.style.cssText='border-top:1px solid #e3e9f1;padding:14px 0'
    a.innerHTML='<b>'+esc(r.label)+' · '+esc(label[r.status])+'</b><p>'+esc(r.date)+(r.checkout?' ~ '+esc(r.checkout):' '+esc(r.time))+' · '+money(r.amount)+'</p><small>예약번호 '+esc(r.id)+'</small>'+(manage&&r.contact?'<p>연락처 '+esc(r.contact)+'</p>':'')
    const action=(op,message)=>async()=>{if(!confirm(message))return;await call(op,{id:r.id,version:state.version});await load()}
    if(manage&&state.open&&r.status==='requested')a.append(btn('확정',action('confirm','예약을 확정할까요?')))
    if(!demo&&['requested','confirmed'].includes(r.status)&&(manage||r.start>Date.now()))a.append(btn('취소',action('cancel','예약을 취소할까요? 결제는 진행되지 않았습니다.')))
    if(manage&&r.status==='confirmed'&&r.end<=Date.now())a.append(btn('완료',action('complete','이용 완료 처리할까요?')))
    if(!demo&&!manage&&r.amount>0&&['requested','confirmed'].includes(r.status)&&r.start>Date.now())a.append(btn('결제 예정 내역 확인',async()=>{const x=await call('payment',{id:r.id});a.querySelector('[data-payment-info]')?.remove();const p=document.createElement('p');p.dataset.paymentInfo='';p.textContent=x.label+' · '+x.date+(x.checkout?' ~ '+x.checkout:x.time?' '+x.time:'')+' · '+money(x.amount)+' · 카드 결제 준비 중';a.append(p)}))
    rows.append(a)
   }
  }
  list.querySelector('#bk-filter').onchange=draw;draw()
 }
 function edit(s={}){
  const a=document.createElement('article')
  a.innerHTML='<h2>예약 상품 설정</h2><form><label>상품·객실 이름<input name="label" required maxlength="80" value="'+esc(s.label)+'"></label><label>예약 유형<select name="kind"><option value="slot">시간 예약</option><option value="stay" '+(s.kind==='stay'?'selected':'')+'>숙박 예약</option></select></label><label>예약 요금 (원, 무료는 0)<input name="price" type="number" min="0" max="100000000" required value="'+(s.price??0)+'"></label><label>동시 예약 가능 수<input name="capacity" type="number" min="1" max="30" required value="'+(s.capacity??1)+'"></label><div id="bk-slot"><label>시작 시간<input name="open" type="time" value="'+clock(s.start??540)+'"></label><label>종료 시간<input name="close" type="time" value="'+clock(s.end??1080)+'"></label><label>예약 단위 (분)<input name="duration" type="number" min="15" max="480" value="'+(s.duration??60)+'"></label><fieldset><legend>예약 가능 요일</legend>'+['일','월','화','수','목','금','토'].map((x,i)=>'<label><input type="checkbox" name="day" value="'+i+'" '+((s.days??[0,1,2,3,4,5,6]).includes(i)?'checked':'')+'> '+x+'</label>').join('')+'</fieldset></div><label id="bk-stay" hidden>최소 숙박일<input name="minNights" type="number" min="1" max="30" value="'+(s.minNights??1)+'"></label><label><input name="enabled" type="checkbox" '+(s.enabled?'checked':'')+'> 공개 예약 받기</label><button class="primary">저장</button></form>'
  app.replaceChildren(a);a.prepend(btn('‹ 돌아가기',load))
  const f=a.querySelector('form'),toggle=()=>{a.querySelector('#bk-slot').hidden=f.kind.value==='stay';a.querySelector('#bk-stay').hidden=f.kind.value!=='stay'}
  f.kind.onchange=toggle;toggle()
  f.onsubmit=async e=>{
   e.preventDefault();const b=f.querySelector('button');b.disabled=true
   try{await call('save',{version:state.version,service:{id:s.id,label:f.label.value,kind:f.kind.value,price:+f.price.value,capacity:+f.capacity.value,open:f.open.value,close:f.close.value,duration:+f.duration.value,days:[...f.querySelectorAll('[name=day]:checked')].map(x=>+x.value),minNights:+f.minNights.value,enabled:f.enabled.checked}});await load()}catch(e){error.textContent=e.message}finally{b.disabled=false}
  }
 }
 function choose(s,initial){
  const a=document.createElement('article')
  a.innerHTML='<h2>'+esc(s.label)+'</h2><form><label>'+(s.kind==='stay'?'체크인 날짜':'예약 날짜')+'<input name="date" type="date" min="'+today()+'" value="'+today()+'" required></label>'+(s.kind==='stay'?'<label>체크아웃 날짜<input name="end" type="date" min="'+today()+'" required></label>':'<label>예약 시간<select name="time" required><option value="">날짜를 선택하세요</option></select></label>')+'<p id="bk-quote"></p>'+(demo?'<label><input name="consent" type="checkbox" required> 체험 예약 접수에 동의합니다. 실제 숙박이나 결제는 없습니다.</label>':'<label>연락 가능한 전화번호 또는 이메일<input required name="contact" maxlength="100" autocomplete="tel"></label><label><input name="consent" type="checkbox" required> 예약 처리를 위해 연락처가 업체에 제공되는 데 동의합니다. 예약 요금은 아직 결제하지 않습니다.</label>')+'<button class="primary" disabled>예약 요청</button></form>'
  app.replaceChildren(a);a.prepend(btn('‹ 돌아가기',load));const f=a.querySelector('form'),b=f.querySelector('button'),q=a.querySelector('#bk-quote')
  if(initial){for(const k of ['date','end'])if(f[k]&&/^\d{4}-\d{2}-\d{2}$/.test(initial.get(k)||''))f[k].value=initial.get(k)}
  let amount=null,rev=0
  requestKey=crypto.randomUUID()
  const params=()=>({service:s.id,date:f.date.value,...(s.kind==='stay'?{end:f.end.value}:{time:f.time.value})})
  async function quote(slots){
   const v=++rev;b.disabled=true;amount=null;q.textContent=''
   try{
    if(s.kind==='slot'&&slots){
     const r=await call('slots',{service:s.id,date:f.date.value});if(v!==rev)return
     f.time.innerHTML='<option value="">시간 선택</option>'+r.slots.map(x=>'<option '+(!x.available?'disabled':'')+' value="'+esc(x.time)+'">'+esc(x.time)+(x.available?'':' · 마감')+'</option>').join('')
     if(initial?.get('time')&&r.slots.some(x=>x.available&&x.time===initial.get('time')))f.time.value=initial.get('time');initial=null
    }
    if(!(f.time||f.end).value)return
    const r=await call('quote',params());if(v!==rev)return
    q.textContent=money(r.amount)+(r.available?' · 예약 가능':' · 마감')
    if(r.available){amount=r.amount;b.disabled=false}
   }catch(e){if(v===rev)q.textContent=e.message}
  }
  f.date.onchange=()=>quote(true);(f.time||f.end).onchange=()=>quote(false);void quote(true)
  f.onsubmit=async e=>{
   e.preventDefault();if(amount===null)return;b.disabled=true
   try{const r=await call('request',{...params(),amount,contact:demo?"":f.contact.value,consent:f.consent.checked,key:requestKey});history.replaceState(null,'','/checkout.html?booking='+encodeURIComponent(project));await load();error.textContent=demo?'체험 예약을 접수했습니다. 접수번호는 아래 내 예약에서 확인하세요.':'예약 요청을 접수했습니다. 업체 확정 대기 중입니다.'}
   catch(e){error.textContent=e.message;b.disabled=false}
  }
 }
 await load()
}
