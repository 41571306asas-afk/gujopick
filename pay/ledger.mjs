// 결제 결과를 주문에 적는 규칙. 기존 ‘입금 확인’, ‘한 달 연장’, ‘환불 확정’ 처리를 그대로 쓰므로 직원 인센티브도 같은 길로 적립되고 차감된다.
import {randomUUID} from 'node:crypto'
import {project} from '../studio/projects.mjs'
import {apply,check} from '../studio/workflow.mjs'
import {record} from '../studio/ops.mjs'
import {subscription,cycle,day} from '../studio/cycles.mjs'
import {settlePlan,backPlan} from '../studio/host-plan.mjs'
import {hostName} from '../studio/site/plans.mjs'
// 월마다 결제하는 상품은 월 관리와 홈페이지 용량 플랜 두 가지다. 플랜을 바꾸는 중이면 바뀔 금액으로 결제한다
export const monthly=o=>o.plan?.tier?hostName(o.plan.next?.tier||o.plan.tier):'월 관리'
export const charge=o=>o.plan.next?.price??o.plan.price
const sys={id:'payple',role:'owner',email:''}
const need=(ok,msg='주문 상태가 바뀌었습니다. 새로고침 후 다시 확인하세요.')=>check(ok,msg,409)
const won=n=>Number(n).toLocaleString('ko-KR')+'원'
const plain=v=>String(v||'').replace(/[^0-9A-Za-z가-힣 ]/g,' ').replace(/\s+/g,' ').trim().slice(0,40)
export function locate(s,id){
 const credit=s.creditOrders.find(o=>o.receipt===id&&o.bankCode);if(credit)return {type:'credit',o:credit,price:credit.price,goods:plain('구조픽 메뉴 사진 '+credit.plan),label:'메뉴 사진 '+credit.plan}
 const o=s.orders.find(o=>o.kind==='service'&&o.receipt===id);if(o)return {type:'order',o,price:o.quote?.price,goods:plain('구조픽 '+o.service),label:o.service}
 return null
}
export function payable(t){return !!t&&t.o.status==='입금 대기'&&!t.o.paid&&Number.isSafeInteger(t.price)&&t.price>=100&&(t.type==='credit'||!!t.o.contract)}
// 승인 직전에 주문을 잠근다. 두 창에서 동시에 결제해도 하나만 승인으로 넘어간다.
export function lock(s,p){
 const t=locate(s,p.order);need(t&&t.o.uid===p.uid)
 need(!t.o.paying||t.o.paying.oid===p.oid,'앞서 진행한 결제를 확인하고 있습니다. 잠시 후 다시 확인하세요.')
 if(p.type==='bill')need(billable(t.o)&&t.o.plan.end===p.end&&charge(t.o)===p.amount)
 else need(payable(t)&&t.price===p.amount,'주문 금액이나 상태가 바뀌었습니다. 결제하지 않았습니다.')
 t.o.paying={oid:p.oid,at:new Date().toISOString()};return {}
}
export function unlock(s,p){const o=locate(s,p.order)?.o;if(o?.paying?.oid===p.oid)delete o.paying;return {}}
const slip=(p,x)=>({oid:p.oid,name:x.card,num:x.num,no:x.no,receipt:x.receipt,at:x.paidAt})
function note(o,label,text,extra={}){o.log.push({token:randomUUID(),actor:sys.id,internal:false,label,note:text,by:'자동',date:new Date().toISOString(),...extra})}
export function settle(s,p){
 const t=locate(s,p.order);need(t&&t.o.uid===p.uid);const o=t.o,x=p.paid
 if(p.type==='bill'){
  if(o.plan?.bills.some(b=>b.reference===p.oid)){delete o.paying;return {}}
  need(o.plan&&o.paid&&o.plan.end===p.end&&charge(o)===p.amount&&!['환불 검토','취소됨'].includes(o.status))
  delete o.paying
  if(o.plan.tier){
   const today=p.day||day(),name=monthly(o),previous=settlePlan(o,p,today)
   o.plan.bills.push({previous,price:p.amount,end:o.plan.end,date:today,reference:p.oid,tier:o.plan.tier,card:slip(p,x)});o.until=o.plan.end;o.renewal=false;if(o.plan.auto)delete o.plan.auto.fail
   note(o,name+' 결제',won(p.amount)+' · '+o.plan.end+'까지');record(s,sys,o,'서비스 · 홈페이지 용량 결제');return {}
  }
  const stop=o.plan.stop;o.plan.request=true;o.plan.stop=false
  subscription(s,o,{action:'payPlan',end:p.end,price:p.amount,reference:p.oid},true)
  o.plan.bills.at(-1).card=slip(p,x);if(stop)o.plan.stop=true
  if(o.plan.auto)delete o.plan.auto.fail
  note(o,'월 관리 자동결제',won(p.amount)+' · '+o.plan.end+'까지');record(s,sys,o,'서비스 · 월 관리 자동결제');return {}
 }
 if(o.card?.oid===p.oid){delete o.paying;return {}}
 need(payable(t)&&t.price===p.amount);delete o.paying
 if(t.type==='credit')apply(s,sys,{op:'paid',id:o.receipt,method:'카드 결제'})
 else{
  project(s,sys,{action:'paid',token:randomUUID(),id:o.receipt,version:o.log.length,price:p.amount,note:p.oid},!!o.test)
  Object.assign(o.log.at(-1),{note:'카드 결제 · '+[x.card,won(p.amount)].filter(Boolean).join(' '),by:'자동'})
 }
 o.card=slip(p,x);return {}
}
// x={ref,amount,at}. 고객 환불 요청과 금액이 같으면 그 요청을 확정하고, 페이플 관리자에서 직접 취소한 건은 취소 기록을 바로 적는다.
export function refund(s,p,x){
 const t=locate(s,p.order);need(t);const o=t.o
 if(p.type==='bill'){
  const b=o.plan?.bills.find(b=>b.reference===p.oid);need(b)
  if(b.refunds?.some(r=>r.ref===x.ref))return {}
  ;(b.refunds??=[]).push({date:x.at,amount:x.amount,ref:x.ref})
  if(b.refunds.reduce((n,r)=>n+r.amount,0)>=b.price&&o.plan.bills.at(-1)===b&&o.plan.end===b.end){o.plan.end=b.previous;o.until=b.previous;if(b.tier){backPlan(o);if(o.plan.auto?.on)quit(s,o.receipt,'','결제를 취소해 자동결제를 멈췄습니다.')}}
  note(o,(b.tier?hostName(b.tier):'월 관리')+' 카드 취소',won(x.amount));record(s,sys,o,b.tier?'서비스 · 홈페이지 용량 카드 취소':'서비스 · 월 관리 카드 취소');return {}
 }
 if(t.type==='order'){
  if(o.transfer?.includes(x.ref))return {}
  if(o.status==='환불 검토'&&o.claim?.price===x.amount){
   project(s,sys,{action:'resolve',token:randomUUID(),id:o.receipt,version:o.log.length,approve:true,price:x.amount,note:x.ref},!!o.test)
   Object.assign(o.log.at(-1),{note:'카드 취소 '+won(x.amount),by:'자동'});return {}
  }
  ;(o.transfer??=[]).push(x.ref);(o.refundHistory??=[]).push({date:x.at,amount:x.amount});o.refund=(o.refund||0)+x.amount
  if(o.refund>=t.price){o.status='취소됨';delete o.claim;o.keepUntil??=new Date(Date.now()+30*86400000).toISOString()}
  else if(o.claim&&o.claim.price>t.price-o.refund){o.status=o.claim.status;delete o.claim}
  note(o,'카드 취소',won(x.amount));record(s,sys,o,'서비스 · 카드 취소');return {}
 }
 if(s.audit.some(a=>a.op==='transfer'&&a.reference===x.ref))return {}
 if(o.hold?.won===x.amount){apply(s,sys,{op:'refunded',id:o.receipt,key:randomUUID(),request:o.hold.key,won:x.amount,reason:x.ref});return {}}
 s.audit.push({op:'transfer',reference:x.ref,receipt:o.receipt,actor:sys.id,amount:x.amount,date:x.at})
 o.refunded=(o.refunded||0)+x.amount
 const all=o.refunded>=o.price,want=all?o.available:Math.min(o.available,Math.floor(o.credits*o.refunded/o.price)-(o.returned||0)),back=Math.max(0,Math.min(want,s.wallet[o.uid]||0))
 s.wallet[o.uid]=(s.wallet[o.uid]||0)-back;o.available-=back;o.returned=(o.returned||0)+back;o.status=all?'전액 환불':'부분 환불'
 record(s,sys,o,'카드 취소 · 크레딧 회수',-back,won(x.amount));return {}
}
// 월 관리 자동결제
export const billable=o=>!!(o.kind==='service'&&o.plan&&o.paid&&!o.plan.stop&&!['환불 검토','취소됨'].includes(o.status))
export function enroll(s,p,c){
 const o=locate(s,p.order)?.o;need(o&&o.uid===p.uid&&o.plan&&o.paid&&charge(o)===p.amount&&!['환불 검토','취소됨'].includes(o.status))
 o.plan.auto={on:true,price:o.plan.price,name:c.card,num:c.num,at:new Date().toISOString()};o.plan.stop=false;o.plan.request=false
 note(o,'카드 자동결제 등록',[c.card,'매달',won(p.amount)].filter(Boolean).join(' '));record(s,sys,o,'서비스 · 카드 자동결제 등록');return {}
}
export function quit(s,id,uid,why){
 const o=locate(s,id)?.o;need(o?.plan?.auto&&(!uid||o.uid===uid));if(!o.plan.auto.on)return {}
 o.plan.auto.on=false;if(why)o.plan.auto.why=why
 if(o.plan.tier){delete o.plan.next;if(uid)o.plan.stop=true} // 고객이 해지하면 결제한 날까지 쓰고 기본 용량으로 돌아간다
 note(o,'카드 자동결제 해지',why||'고객 해지');record(s,sys,o,'서비스 · 카드 자동결제 해지');return {}
}
// 이용 종료일에 결제하고, 실패하면 1일 뒤와 3일 뒤에 다시 한다. 세 번 모두 실패하면 자동결제를 멈춘다.
const again=[1,2]
export function due(o,today=day()){
 if(!billable(o)||!o.plan.auto?.on||o.paying||o.plan.auto.price!==o.plan.price)return null
 const z=cycle(o,today),f=o.plan.auto.fail
 // 더 큰 플랜으로 바꾸는 결제는 기다리지 않고 바로 한다. 바꿀 때마다 주문번호가 달라진다
 if(o.plan.next?.now)return {order:o.receipt,uid:o.uid,email:o.email,type:'bill',amount:charge(o),end:o.plan.end,n:0,swap:o.plan.next.at,run:o.plan.at,goods:plain('구조픽 '+monthly(o))}
 if(z.left>0||f?.end===o.plan.end&&f.next>today)return null
 return {order:o.receipt,uid:o.uid,email:o.email,type:'bill',amount:charge(o),end:o.plan.end,n:f?.end===o.plan.end?f.n:0,...(o.plan.at?{run:o.plan.at}:{}),goods:plain('구조픽 '+monthly(o))}
}
export function failed(s,p,r,today=p.day||day()){
 const o=locate(s,p.order)?.o;if(!o?.plan?.auto)return {}
 if(o.paying?.oid===p.oid)delete o.paying
 if(o.plan.auto.fail?.oid===p.oid)return {}
 // 플랜을 올리는 결제가 안 되면 쓰던 플랜을 그대로 둔다. 자동결제도 멈추지 않는다
 if(p.swap){if(o.plan.next?.at===p.swap){const name=monthly(o);delete o.plan.next;note(o,name+' 변경 실패',(r.msg||'카드사 거절')+' · 쓰던 플랜을 그대로 둡니다.');record(s,sys,o,'서비스 · 홈페이지 용량 변경 실패')}return {}}
 const n=(p.n||0)+1,dead=r.code==='SPCD1004'||r.code==='SPCD0001'
 o.plan.auto.fail={end:p.end,n,oid:p.oid,msg:r.msg,at:new Date().toISOString(),next:again[n-1]?new Date(Date.parse(today)+again[n-1]*86400000).toISOString().slice(0,10):''}
 note(o,monthly(o)+' 결제 실패',r.msg||'카드사 거절');record(s,sys,o,o.plan.tier?'서비스 · 홈페이지 용량 결제 실패':'서비스 · 월 관리 결제 실패')
 if(dead||n>again.length)quit(s,o.receipt,'',dead?'카드를 다시 등록해 주세요.':'세 번 결제하지 못해 멈췄습니다.')
 return {}
}
export function warn(s,p,msg){
 const o=locate(s,p.order)?.o,k='pay:'+p.oid;if(o&&!s.audit.some(a=>a.key===k))record(s,sys,o,'서비스 · 결제 확인 필요',0,msg,k);return {}
}
