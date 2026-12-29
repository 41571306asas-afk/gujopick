import {randomUUID} from 'node:crypto'
export const days=30
const day=86400000
const terminal=o=>o.status==='완료'||o.status==='취소됨'
export const qa=o=>o.test===true||o.email==='qa-nosale-e31c591eba@example.invalid'
const safe=(x,n=120)=>String(x??'').trim().slice(0,n)
const need=(ok,msg)=>{if(!ok)throw Object.assign(Error(msg),{status:409})}
export function expired(o,at=Date.now()){return !!o.expired||!!(terminal(o)&&o.keepUntil&&Date.parse(o.keepUntil)<=at)}
export function record(s,u,o,label,delta=0,reason='',key=''){
 const balance=s.wallet[o.uid]||0
 need(Number.isSafeInteger(balance)&&balance>=0,'잔액을 확인하세요.')
 s.audit.push({op:'activity',event:randomUUID(),key,actor:u.id,uid:o.uid,email:o.email,receipt:o.receipt,label,delta,balance,reason,date:new Date().toISOString(),test:qa(o)})
}
export function spend(s,uid,n){
 let rest=n
 const sources=[]
 for(const p of s.creditOrders.slice().reverse()){
  if(p.uid!==uid||!p.paid||!p.available)continue
  const count=Math.min(rest,p.available)
  sources.push({receipt:p.receipt,count});p.available-=count;rest-=count
  if(!rest)break
 }
 return sources
}
export function restore(s,o){
 for(const x of o.sources||[]){
  const p=s.creditOrders.find(t=>t.uid===o.uid&&t.receipt===x.receipt)
  if(p)p.available+=x.count
 }
}
export function registrations(s){
 const map=new Map()
 for(const o of [...s.orders,...s.creditOrders,...s.audit.filter(a=>a.op==='member')]){
  if(o.uid&&o.email)map.set(o.uid,{uid:o.uid,email:o.email,credits:s.wallet[o.uid]||0})
 }
 return [...map.values()]
}
export function details(s,u){
 const admin=u.role==='owner'
 const events=s.audit.filter(x=>x.op==='activity'&&(admin||x.uid===u.id)).map(({actor,key,...e})=>e)
 const seen=new Set(s.audit.filter(x=>x.op==='seen'&&x.uid===u.id).map(x=>x.event))
 const alerts=events.filter(e=>!seen.has(e.event)&&(admin?e.label.startsWith('서비스 · ')||['사진 신청','충전 신청','수정 요청','사진 취소 · 복구','환불 요청 · 사용 보류','충전 신청 취소'].includes(e.label):true)).slice(-40).reverse()
 const extras={alerts,history:events.filter(e=>e.delta||e.label.includes('환불')).reverse()}
 if(admin){
  const sums={live:{gross:0,refund:0,net:0},test:{gross:0,refund:0,net:0}}
  for(const o of s.creditOrders)if(o.paid){
   const a=sums[qa(o)?'test':'live'];a.gross+=o.price;a.refund+=o.refunded||0;a.net=a.gross-a.refund
  }
  Object.assign(extras,{sums,accounts:registrations(s)})
 }
 return extras
}
export function action(s,u,b){
 const admin=u.role==='owner'
 const {op,id,key}=b
 if(op==='seen'){
  const {alerts}=details(s,u)
  for(const a of alerts)if(b.events?.includes(a.event))s.audit.push({op,uid:u.id,event:a.event,date:new Date().toISOString()})
  return {}
 }
 need(/^[a-f0-9-]{36}$/.test(key),'요청 번호를 확인하세요.')
 if(s.audit.some(x=>x.op==='activity'&&x.key===key&&x.actor===u.id))return {repeat:true}
 const reason=safe(b.reason)
 if(op==='adjust'){
  need(admin&&reason,'권한과 사유를 확인하세요.')
  const account=registrations(s).find(x=>x.uid===id)
  const n=b.amount
  need(account&&Number.isSafeInteger(n)&&n!==0&&Math.abs(n)<=10000&&account.credits+n>=0&&account.credits===b.balance,'회원과 잔액을 다시 확인하세요.')
  if(n<0)spend(s,id,-n)
  s.wallet[id]=account.credits+n
  record(s,u,{...account,receipt:'ADJ-'+key},n>0?'관리자 지급':'관리자 회수',n,reason,key)
  return {}
 }
 const o=s.creditOrders.find(x=>x.receipt===id)
 need(o&&(admin||o.uid===u.id),'충전 내역을 확인하세요.')
 if(op==='voidBuy'){
  need(!o.paid&&!o.paying&&o.status==='입금 대기','입금 전 신청만 취소 가능합니다.')
  o.status='취소됨';record(s,u,o,'충전 신청 취소',0,reason,key);return {}
 }
 need(o.paid&&o.bankCode,'입금 확인된 충전만 환불할 수 있습니다.')
 if(op==='refund'){
  need(!admin&&o.uid===u.id,'고객이 직접 환불을 요청해 주세요.')
  const n=b.amount
  need(reason&&!o.hold&&Number.isInteger(n)&&n>0&&n<=o.available&&n<=s.wallet[o.uid],'미사용 수량과 환불 사유를 확인하세요.')
  const won=Math.floor(o.price*((o.returned||0)+n)/o.credits)-(o.refunded||0)
  o.hold={n,won,reason,key,date:new Date().toISOString()}
  s.wallet[o.uid]-=n;o.available-=n
  record(s,u,o,'환불 요청 · 사용 보류',-n,reason,key);return {won}
 }
 need(admin&&o.hold&&o.hold.key===b.request&&reason,'처리할 환불 요청과 근거를 확인하세요.')
 const {n,won}=o.hold
 if(op==='refunded'){
  need(b.won===won&&!s.audit.some(x=>x.op==='transfer'&&x.reference===reason),'반환 금액과 중복되지 않은 이체 확인번호가 필요합니다.')
  s.audit.push({op:'transfer',reference:reason,receipt:id,actor:u.id,amount:won,date:new Date().toISOString()})
  o.returned=(o.returned||0)+n;o.refunded=(o.refunded||0)+won
  o.status=o.returned===o.credits?'전액 환불':'부분 환불'
  record(s,u,o,'환불 완료',0,n+'장 · '+won+'원',key)
 }else{
  need(op==='denyRefund','처리 유형을 확인하세요.')
  s.wallet[o.uid]+=n;o.available+=n
  record(s,u,o,'환불 거절 · 복구',n,reason,key)
 }
 delete o.hold;return {}
}
// 게시하지 않은 작성본은 30일, 취소된 홈페이지는 주문 보관 기간이 끝나면 비운다.
function siteGone(s,o,at){
 if(o.kind!=='site')return false
 if(!o.order)return Date.parse(o.touched||o.date)+days*day<=at
 const x=s.orders.find(y=>y.receipt===o.order)
 return !x||expired(x,at)
}
export function sweep(s,at=Date.now()){
 const keep=new Set(),expiredIds=new Set()
 for(const o of s.orders){
  if(terminal(o)&&!o.keepUntil&&!o.expired)o.keepUntil=new Date(at+days*day).toISOString()
  const gone=expired(o,at)||siteGone(s,o,at)
  for(const p of o.photos||[]){
   for(const id of [p.dataUrl,p.result])if(id)(gone?expiredIds:keep).add(id)
   if(gone){p.dataUrl='';p.result=''}
  }
  if(gone){o.expired=true;delete o.delivery;delete o.samples;delete o.design;delete o.draft}
 }
 for(const f of s.files){
  if(!f.deleted&&!keep.has(f.id)&&(expiredIds.has(f.id)||Date.parse(f.date)+day<=at))f.removing=true
 }
 return s.files.filter(f=>f.removing&&!f.deleted).map(f=>f.id).slice(0,50)
}
