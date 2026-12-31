let db={},user=null,busy=false,attempt=null,planKey=null
try{for(const k of ['users','user'])localStorage.removeItem('gp-photo-'+k)}catch{}
const credits=()=>db.credits||0
// 이 화면은 photo.gujo.me 에 있고 로그인은 gujo.me 에 남는다. 사진을 photo.gujo.me 에서 부르면 로그인하지 않은 것으로 보고 막으므로 gujo.me 주소로 부른다.
const HOME=/\.gujo\.me$/.test(location.hostname)?'https://gujo.me':''
const imageUrl=id=>HOME+'/api/studio?id='+encodeURIComponent(id)
// 주소가 다르면 브라우저가 download 를 무시하고 사진을 화면에 열어 버린다. 사진을 받아 온 뒤 저장한다. 받지 못하면 예전처럼 화면에 연다.
document.addEventListener('click',async e=>{
 const a=e.target.closest?.('a[download]')
 if(!a||!a.href.includes('/api/studio?id='))return
 e.preventDefault()
 try{
  const r=await fetch(a.href,{credentials:'include'})
  if(!r.ok)throw Error()
  const b=await r.blob(),url=URL.createObjectURL(b),l=document.createElement('a')
  l.href=url;l.download=a.download+(b.type==='image/png'?'.png':'.jpg');document.body.append(l);l.click();l.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
 }catch{location.assign(a.href)}
})
const api=window.studioRequest
async function refresh(){
 const state=await api({op:'state'})
 db=state;user=state.user
 for(const o of db.orders||[])for(const p of o.photos){
  p.dataUrl=imageUrl(p.dataUrl)
  if(p.result)p.result=imageUrl(p.result)
 }
}
function error(e){
 const msg=document.createElement('p');msg.className='error';msg.role='alert';msg.textContent=e.message
 app.querySelector('[role=alert]')?.remove();app.prepend(msg);msg.scrollIntoView({block:'center'})
}
async function run(fn){
 if(busy)return
 busy=true; app.setAttribute('aria-busy','true')
 try{await fn()}catch(e){error(e)}finally{busy=false;app.removeAttribute('aria-busy')}
}
const mutate=b=>run(async()=>{await api(b);await refresh();render()})
window.buyPlan=id=>run(async()=>{
 if(!user||user.role==='guest'){returnTo='#/pricing';location.hash='#/auth';return}
 const pack=PLANS.find(p=>p.id===id)
 if(!pack||!db.creditBank)throw Error('계좌 안내를 확인할 수 없습니다.')
 if(db.creditOrders.some(o=>o.bankCode&&!o.paid&&o.plan===pack.name&&o.status!=='취소됨')){location.hash='#/my';return}
 if(!confirm(pack.name+' · '+won(pack.price)+' 무통장 충전을 신청할까요?'+(db.test?' 시험용입니다. 송금하지 마세요.':'')))return
 if(planKey?.plan!==id)planKey={plan:id,key:crypto.randomUUID()}
 await api({op:'buy',...planKey});planKey=null
 await refresh();location.hash='#/my';render();window.scrollTo(0,0)
})
// 예전 로그인 링크(?next=)로 온 경우 원래 화면으로 돌려보낸다. 돌아갈 곳도 gujo.me 로 적는다.
function toMaker(){
 const next=new URLSearchParams(location.search).get('next')
 if(next==='hot'){if(user?.role!=='owner')return false;location.replace(HOME+'/order.html?hot=1#structures');return true} // '지금 뜨는 HOT' 바꾸러 온 관리자
 if(next!=='maker')return false
 let back='';try{back=sessionStorage.getItem('gp-maker-next')||'';sessionStorage.removeItem('gp-maker-next')}catch{}
 location.replace(HOME+'/maker.html'+(/^#\/[a-zA-Z0-9\/-]{0,80}$/.test(back)?back:HOME?'#/new':''));return true
}
window.doAuth=(e,mode)=>{
 e.preventDefault()
 const data=Object.fromEntries(new FormData(e.target))
 return run(async()=>{
  const op=mode==='join'?'register':'login'
  const d=db.test?await api({...data,op}):await gpCall(op,{...data,name:data.shopName||data.email.split('@')[0]})
  if(!d?.user||typeof d.user!=='object')throw Error('인증을 완료하지 못했습니다.')
  await refresh()
  if(!user||user.email?.toLowerCase()!==data.email.trim().toLowerCase())throw Error('로그인 상태를 확인해 주세요.')
  if(toMaker())return
  location.hash=user.role==='owner'?'#/admin':returnTo;returnTo='#/studio';render()
 })
}
window.logout=()=>run(async()=>{
 if(db.test)await api({op:'logout'});else await gpCall('logout')
 photos=[];attempt=null;planKey=null;user=null;db={test:db.test};request='';txt={menu:'',price:'',event:''};props=''
 location.hash='#/';render()
})
window.submitOrder=()=>run(async()=>{
 if(!photos.length||!opts.size)throw Error('사진과 옵션을 선택해 주세요.')
 if(!user||user.role==='guest'){returnTo='#/studio';location.hash='#/auth';return}
 const use=photos.length
 if(use>credits()){location.hash='#/pricing';return}
 const files=[]
 for(const p of photos){
  if(!p.upload||p.upload.user!==user.id||Date.now()-p.upload.at>=86400000){
   const {key}=await api({op:'file',src:p.dataUrl})
   p.upload={user:user.id,key,at:Date.now()}
  }
  files.push({id:p.upload.key,menu:p.menu})
 }
 const payload={op:'order',photos:files,options:[...opts],theme,bright,props,txt,font,ratio,request,use}
 const signature=JSON.stringify(payload)
 if(attempt?.signature!==signature)attempt={signature,key:crypto.randomUUID()}
 const {receipt}=await api({...payload,key:attempt.key})
 if(!receipt)throw Error('접수번호를 확인하지 못했습니다.')

 photos=[];attempt=null
 await refresh()
 app.innerHTML='<section><div class="card" style="text-align:center;padding:48px 16px"><h2>신청이 접수됐어요</h2><p style="overflow-wrap:anywhere">접수번호 <b>'+esc(receipt)+'</b></p><p>크레딧 사용 '+use+'장 · 남은 크레딧 '+credits()+'장</p><a class="btn" href="#/my">마이페이지에서 진행 상태 보기</a></div></section>'
 head()
})
window.cancelOrder=id=>mutate({op:'cancel',id})
window.revision=id=>mutate({op:'revision',id,message:document.getElementById('rev-'+id).value})
window.confirmCredit=i=>{
 const o=db.creditOrders[i]
 if(o.paid||busy)return
 if(confirm((db.test?'시험용 입금 확인':'실제 입금 내역을 확인하세요')+'\n'+(o.bankCode||o.receipt)+' · '+won(o.price)+' · '+o.credits+'장\n'+o.email+' 계정에 지급할까요?'))return mutate({op:'paid',id:o.receipt})
}
window.setStatus=(i,status)=>mutate({op:'status',id:db.orders[i].receipt,status})
window.enhance=(i,index)=>mutate({op:'enhance',id:db.orders[i].receipt,index})
window.uploadResult=(i,index,input)=>run(async()=>{
 const file=input.files[0],id=db.orders[i].receipt
 if(!file)return
 if(file.size>2500000)throw Error('완성본은 2.5MB 이하로 올려주세요.')
 const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})
 const {key}=await api({op:'file',src})
 await api({op:'result',id,index,file:key});await refresh();render()
})
function extras(o){
  if(o.expired)return '<p>사진 보관 기간이 끝났습니다.</p>'
  return (o.keepUntil?'<p>사진 보관 기한 '+new Date(o.keepUntil).toLocaleString('ko-KR')+'</p>':'')+baseExtras(o)
}
function baseExtras(o){
  if(o.status==='취소됨')return o.use?'<p>크레딧 '+o.use+'장 복구</p>':''
  if(o.kind==='photo'&&o.use&&!o.pay)return '<p class="ok">크레딧 '+o.use+'장 사용</p>'
  if(o.bankCode){
   if(o.paid)return '<p class="ok">크레딧 '+o.credits+'장 지급 · '+esc(o.bankCode)+'</p>'
   if(o.status==='입금 대기')return deposit(o)
   return ''
  }
  return ''
}
function deposit(o){
   const card=!db.pay||user?.role==='owner'?'':'<p><a class="btn" href="/checkout.html?main='+encodeURIComponent(o.receipt)+'">'+(o.paying?'결제 확인하기':'카드로 결제')+'</a></p>'
   const bank=db.creditBank
   if(!bank)return card||'<p>계좌 확인이 필요합니다. 송금하지 마세요.</p>'
   return card+'<p><b>'+esc(bank.bank)+' '+esc(bank.account)+'</b> · 예금주 '+esc(bank.holder)+'</p><p>입금액 '+won(o.price)+' · 입금자명 <b>'+esc(o.bankCode)+'</b></p><p class="muted">'+(db.test?'시험용입니다. 실제 송금하지 마세요.':'받는 분 통장 표시란에 위 입금자명을 입력해 주세요. 관리자가 입금을 확인하면 충전됩니다.')+'</p>'
}
async function load(){
 try{
  if(!user&&!db.user&&['#/admin','#/my','#/jobs'].includes(location.hash))returnTo=location.hash
  await refresh()
  if(user&&user.role!=='guest'&&toMaker())return
  if(!user&&['#/admin','#/my','#/jobs'].includes(location.hash)){location.hash='#/auth';return}
  render()
  if(db.test&&!document.getElementById('studio-notice')){
   const note=document.createElement('div')
   note.id='studio-notice';note.style='background:#edf5ff;color:#205599;padding:9px 14px;text-align:center;font-size:13px'
   note.textContent='시험 전용 · 실제 사진과 개인정보를 입력하거나 송금하지 마세요.'
   app.before(note)
  }

 }catch(e){app.innerHTML='';error(e)}
}
addEventListener('hashchange',load);addEventListener('pageshow',e=>{if(e.persisted)load()})
async function shrink(file){
 const bmp=await createImageBitmap(file)
 try{
  const scale=Math.min(1,1440/Math.max(bmp.width,bmp.height))
  const c=document.createElement('canvas')
  c.width=Math.max(1,Math.round(bmp.width*scale));c.height=Math.max(1,Math.round(bmp.height*scale))
  const ctx=c.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bmp,0,0,c.width,c.height)
  return c.toDataURL('image/jpeg',.88)
 }finally{bmp.close()}
}
let returnTo='#/studio'

function panel(admin){
 const a=db.accounts||[],h=db.history||[],s=db.sums
 const summary=(name,x)=>name+' 충전 '+won(x.gross)+' · 환불 '+won(x.refund)+' · 순입금 '+won(x.net)
 return `<div style="overflow-wrap:anywhere">
 <div id="opsAlerts" aria-live="polite">${notifications(db.alerts||[])}</div>
 ${admin&&s?`<div class="card"><b>${summary('실제',s.live)}</b><p class="muted">${summary('시험',s.test)} · 시험 신청 ${db.orders.filter(o=>o.test).length}건</p>
 <details><summary>회원 크레딧 지급·회수</summary>
 <form onsubmit="manual(event)" class="field"><select required name="member" style="width:100%"><option value="">회원 선택</option>${a.map((x,i)=>`<option value="${i}">${esc(x.email)} · ${x.credits}장</option>`).join('')}</select>
 <select name="direction"><option value="1">지급</option><option value="-1">회수</option></select>
 <input name="qty" type="number" placeholder="수량" min="1" max="10000" required>
 <input name="reason" maxlength="120" placeholder="사유 (회원에게 표시)" required><button class="btn">확인</button></form></details></div>`:''}
 <details class="card"><summary>크레딧 변동 내역 · ${h.length}건</summary>${h.map(e=>`<p>${esc(e.label)} ${e.delta>0?'+':''}${e.delta}장 · 잔액 ${e.balance}장<br><small>${admin?esc(e.email):''} ${new Date(e.date).toLocaleString('ko-KR')} · ${esc(e.reason)} ${esc(e.receipt)}</small></p>`).join('')}</details></div>`
}
function notifications(list){
 return list.length?`<div class="card"><b>새 알림 ${list.length}건</b> <button class="chip" onclick="load()">목록 갱신</button> <button class="chip" onclick="markRead()">읽음 처리</button>${list.map(x=>`<p>${esc(x.label)} · ${esc(x.receipt?.slice(0,11))} · ${new Date(x.date).toLocaleString('ko-KR')}</p>`).join('')}</div>`:''
}
window.markRead=()=>mutate({op:'seen',events:db.alerts.map(e=>e.event)})
let polling=false
async function poll(){
 const el=document.getElementById('opsAlerts')
 if(!el||!user||busy||polling||document.hidden)return
 polling=true
 try{
  const {alerts}=await api({op:'alerts'})
  if(el.isConnected&&!busy){
   db.alerts=alerts
   el.innerHTML=notifications(alerts)
  }
 }catch{if(el.isConnected)el.textContent='알림 연결을 다시 시도하고 있습니다.'}
 finally{polling=false}
}
setInterval(poll,20000)
document.addEventListener('visibilitychange',poll)
window.manual=e=>{
 e.preventDefault()
 const f=Object.fromEntries(new FormData(e.target)),a=db.accounts[f.member],amount=Number(f.qty)*Number(f.direction)
 if(a&&confirm(a.email+' · '+a.credits+'장 → '+(a.credits+amount)+'장으로 변경할까요?'))mutate({op:'adjust',id:a.uid,balance:a.credits,amount,reason:f.reason,key:crypto.randomUUID()})
}
function controls(o,admin){
 if(!o.bankCode)return ''
 const btn=(op,label)=>`<button class="chip" onclick="settle(${db.creditOrders.indexOf(o)},'${op}')">${label}</button>`
 const tag=o.test?' <span class="status">시험</span> ':''
 if(!o.paid)return tag+(o.status==='입금 대기'?btn('voidBuy','입금 전 취소'):'')
 const h=o.hold
 return tag+(o.refunded?' 반환 완료 '+won(o.refunded):'')+(h?`<p>환불 대기 ${h.n}장 · ${won(h.won)} · ${esc(h.reason)}</p>`+(admin?(o.card?`<button class="btn" onclick="cardBack(${db.creditOrders.indexOf(o)})">카드 ${won(h.won)} 취소</button> `:'')+btn('refunded','송금 후 환불 확정')+btn('denyRefund','거절·복구'):''):admin?'':o.available?btn('refund','환불 요청 · 최대 '+o.available+'장'):o.available==null?' 기존 충전은 관리자 문의':'')
}
window.cardBack=i=>{
 const o=db.creditOrders[i]
 if(!o.hold||!confirm(o.email+' · 카드 결제 '+won(o.hold.won)+'을 취소할까요? 취소하면 되돌릴 수 없습니다.'))return
 return run(async()=>{const r=await fetch('/api/pay',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'refund',id:o.receipt,amount:o.hold.won})}),d=await r.json();if(!r.ok||d.error)throw Error(d.error||'카드 취소를 확인하지 못했습니다.');await refresh();render()})
}
window.settle=(i,op)=>{
 const o=db.creditOrders[i],b={op,id:o.receipt,key:crypto.randomUUID()}
 let msg='입금하지 않은 신청만 취소하세요. 계속할까요?'
 if(op==='refund'){
  b.amount=Number(prompt('미사용 크레딧 중 환불할 수량',o.available))
  if(!Number.isInteger(b.amount)||b.amount<1||b.amount>o.available)return
  const sum=Math.floor(o.price*((o.returned||0)+b.amount)/o.credits)-(o.refunded||0)
  msg=won(sum)+' 환불을 요청할까요? 해당 수량은 즉시 사용이 보류되며 관리자가 확인 후 직접 송금합니다.'
 }else if(op!=='voidBuy'){
  b.request=o.hold.key;b.won=o.hold.won
  msg=op==='refunded'?o.email+' · '+won(b.won)+'을 이미 송금했나요? 이 버튼은 송금하지 않습니다.':'거절하고 사용 보류를 해제할까요?'
 }
 if(op!=='voidBuy'){
  b.reason=prompt(op==='refunded'?'송금 완료한 이체 확인번호':'사유 입력 (회원에게 표시)')?.trim()
  if(!b.reason)return
 }
 if(confirm(msg))mutate(b)
}
