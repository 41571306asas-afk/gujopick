let db={},user=null,busy=false,attempt=null,planKey=null
try{for(const k of ['users','user'])localStorage.removeItem('gp-photo-'+k)}catch{}
const credits=()=>db.credits||0
const imageUrl=id=>'/api/studio?id='+encodeURIComponent(id)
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
 await refresh();location.hash='#/my';render()
})
window.doAuth=(e,mode)=>{
 e.preventDefault()
 const data=Object.fromEntries(new FormData(e.target))
 return run(async()=>{
  const op=mode==='join'?'register':'login'
  const d=db.test?await api({...data,op}):await gpCall(op,{...data,name:data.shopName||data.email.split('@')[0]})
  if(!d?.user||typeof d.user!=='object')throw Error('인증을 완료하지 못했습니다.')
  await refresh()
  if(!user||user.email?.toLowerCase()!==data.email.trim().toLowerCase())throw Error('로그인 상태를 확인해 주세요.')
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
 if(!user||user.role==='guest'){location.hash='#/auth';return}
 const use=photos.length
 if(use>credits()){location.hash='#/pricing';return}
 const files=[]
 for(const p of photos){
  const {key}=await api({op:'file',src:p.dataUrl})
  files.push({id:key,menu:p.menu})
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
 if(o.paid)return
 if(confirm((db.test?'시험용 입금 확인':'실제 입금 내역을 확인하세요')+'\n'+(o.bankCode||o.receipt)+' · '+won(o.price)+' · '+o.credits+'장\n'+o.email+' 계정에 지급할까요?'))return mutate({op:'paid',id:o.receipt})
}
window.markPaid=id=>{if(confirm('입금 금액과 접수번호를 확인했나요?'))return mutate({op:'paid',id})}
window.setStatus=(i,status)=>mutate({op:'status',id:db.orders[i].receipt,status})
window.uploadResult=(i,index,input)=>run(async()=>{
 const file=input.files[0],id=db.orders[i].receipt
 if(!file)return
 if(file.size>2500000)throw Error('완성본은 2.5MB 이하로 올려주세요.')
 const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})
 const {key}=await api({op:'file',src})
 await api({op:'result',id,index,file:key});await refresh();render()
})
window.syncReport=(form,id)=>mutate({op:'sync',id,month:form.elements.month.value})
window.report=(e,id)=>{
 e.preventDefault()
 const f=Object.fromEntries(new FormData(e.target))
 return mutate({...f,op:'report',id,clicks:Number(f.clicks),impressions:Number(f.impressions)})
}
function extras(o,admin=false){
 if(o.kind!=='website'){
  if(o.status==='취소됨')return o.use?'<p>크레딧 '+o.use+'장 복구</p>':''
  if(o.kind==='photo'&&o.use&&!o.pay)return '<p class="ok">크레딧 '+o.use+'장 사용</p>'
  if(o.bankCode){
   if(o.paid)return '<p class="ok">크레딧 '+o.credits+'장 지급 · '+esc(o.bankCode)+'</p>'
   const bank=db.creditBank
   if(!bank)return '<p>계좌 확인이 필요합니다. 송금하지 마세요.</p>'
   return '<p><b>'+esc(bank.bank)+' '+esc(bank.account)+'</b> · 예금주 '+esc(bank.holder)+'</p><p>입금액 '+won(o.price)+' · 입금자명 <b>'+esc(o.bankCode)+'</b></p><p class="muted">'+(db.test?'시험용입니다. 실제 송금하지 마세요.':'받는 분 통장 표시란에 위 입금자명을 입력해 주세요. 관리자가 입금을 확인하면 충전됩니다.')+'</p>'
  }
  if(o.paid)return '<p class="ok">결제 완료</p>'
  if(admin)return '<button class="btn" onclick="markPaid(\''+o.receipt+'\')">입금 확인 · '+won(o.pay)+'</button>'
  return '<p class="muted">무통장 입금 대기 · '+won(o.price||o.pay)+'</p>'+(db.clientKey?'<button class="btn" onclick="payCard(\''+o.receipt+'\')">토스 카드 테스트</button>':'')
 }
 const id=o.receipt
 const reports=db.reports.filter(r=>r.id===id).map(r=>'<p>'+esc(r.month)+' '+esc(r.source)+(r.verified?' API':' 직접 입력')+' · 노출 '+r.impressions+' · 클릭 '+r.clicks+' · 클릭률 '+(r.impressions?(100*r.clicks/r.impressions).toFixed(1)+'%':'—')+'</p>').join('')
 return '<p>'+esc(o.industry)+' · '+esc(o.estimate)+'</p>'+design(o)+'<h3>검색 성적표</h3>'+(reports||'<p>등록된 검색 통계가 없습니다.</p>')+(admin?'<form class="field" onsubmit="report(event,\''+id+'\')"><input type="month" name="month" required><select name="source"><option>Google</option><option>Naver</option></select><input type="number" name="impressions" required min="0" placeholder="노출 수"><input type="number" name="clicks" required min="0" placeholder="클릭 수"><button type="button" class="btn ghost" onclick="syncReport(this.form,\''+id+'\')">Google 통계 불러오기</button><button class="btn">월별 통계 저장</button></form>':'')
}
window.payCard=id=>run(async()=>{
 if(!window.TossPayments)await new Promise((resolve,reject)=>{
  const tag=document.createElement('script');tag.src='https://js.tosspayments.com/v2/standard';tag.onload=resolve;tag.onerror=()=>reject(Error('결제창 연결 실패'));document.head.append(tag)
 })
 const t=await api({op:'prepare',id}),base=location.origin+'/menu-photo'
 await TossPayments(db.clientKey).payment({customerKey:TossPayments.ANONYMOUS}).requestPayment({method:'CARD',amount:{currency:'KRW',value:t.amount},orderId:t.orderId,orderName:t.orderName,successUrl:base+'?checkout=ok',failUrl:base+'?checkout=fail'})
})
async function load(){
 try{
  const params=Object.fromEntries(new URLSearchParams(location.search))
  if(params.checkout){
   history.replaceState(null,'','/menu-photo#/my')
   if(params.checkout==='ok')await api({op:'confirm',orderId:params.orderId,paymentKey:params.paymentKey,amount:params.amount})
  }
  await refresh();render()
  if(db.google&&location.hash==='#/admin'&&!window.gpMonthStarted){
   window.gpMonthStarted=true
   const r=await api({op:'monthly'})
   if(r.saved&&location.hash==='#/admin'){await refresh();render()}
   if(r.failed)error(Error(r.month+' Google 통계를 가져오지 못한 신청이 있습니다.'))
  }
  if(db.test&&!document.getElementById('studio-notice')){
   const note=document.createElement('div')
   note.id='studio-notice';note.style='background:#edf5ff;color:#205599;padding:9px 14px;text-align:center;font-size:13px'
   note.textContent='시험 전용 · 실제 사진과 개인정보를 입력하거나 송금하지 마세요.'
   app.before(note)
  }
  if(params.checkout==='fail')error(Error('결제가 완료되지 않았습니다.'))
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
async function meCheckout(){
 if(!user||user.role==='guest'){returnTo=location.hash;location.hash='#/auth';return}
 const listing=location.hash.split('/')[2]
 let item={title:'데모 상품',price:2900}
 if(listing)try{item=await api({op:'listing',id:listing})}catch(e){error(e);return}
 app.innerHTML='<section><div class="card"><h2>구조픽 ME · '+esc(item.title)+'</h2><p>1개 '+won(item.price)+' · 결제 연동 시험용</p><form class="field"><label>수량<input name="qty" type="number" min="1" max="10" value="1" required></label><p>무통장 입금은 관리자가 확인합니다. 실제 입금은 하지 마세요.</p><button class="btn">시험 주문하기</button></form></div></section>'
 const key=crypto.randomUUID()
 app.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const qty=Number(e.target.elements.qty.value)
  run(async()=>{await api({op:'me',key,qty,listing});location.hash='#/my'})
 }
}
