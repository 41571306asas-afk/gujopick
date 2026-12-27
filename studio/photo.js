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
 await refresh();location.hash='#/my';render();window.scrollTo(0,0)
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
 if(!user||user.role==='guest'){returnTo='#/studio';location.hash='#/auth';return}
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
 if(o.paid||busy)return
 if(confirm((db.test?'시험용 입금 확인':'실제 입금 내역을 확인하세요')+'\n'+(o.bankCode||o.receipt)+' · '+won(o.price)+' · '+o.credits+'장\n'+o.email+' 계정에 지급할까요?'))return mutate({op:'paid',id:o.receipt})
}
window.setStatus=(i,status)=>mutate({op:'status',id:db.orders[i].receipt,status})
window.uploadResult=(i,index,input)=>run(async()=>{
 const file=input.files[0],id=db.orders[i].receipt
 if(!file)return
 if(file.size>2500000)throw Error('완성본은 2.5MB 이하로 올려주세요.')
 const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})
 const {key}=await api({op:'file',src})
 await api({op:'result',id,index,file:key});await refresh();render()
})
function extras(o){
  if(o.status==='취소됨')return o.use?'<p>크레딧 '+o.use+'장 복구</p>':''
  if(o.kind==='photo'&&o.use&&!o.pay)return '<p class="ok">크레딧 '+o.use+'장 사용</p>'
  if(o.bankCode){
   if(o.paid)return '<p class="ok">크레딧 '+o.credits+'장 지급 · '+esc(o.bankCode)+'</p>'
   const bank=db.creditBank
   if(!bank)return '<p>계좌 확인이 필요합니다. 송금하지 마세요.</p>'
   return '<p><b>'+esc(bank.bank)+' '+esc(bank.account)+'</b> · 예금주 '+esc(bank.holder)+'</p><p>입금액 '+won(o.price)+' · 입금자명 <b>'+esc(o.bankCode)+'</b></p><p class="muted">'+(db.test?'시험용입니다. 실제 송금하지 마세요.':'받는 분 통장 표시란에 위 입금자명을 입력해 주세요. 관리자가 입금을 확인하면 충전됩니다.')+'</p>'
  }
  return ''
}
async function load(){
 try{
  if(!user&&!db.user&&['#/admin','#/my','#/jobs'].includes(location.hash))returnTo=location.hash
  await refresh()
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
