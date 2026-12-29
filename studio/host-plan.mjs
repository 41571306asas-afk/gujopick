// 용량 플랜 신청과 변경. 돈을 받는 일은 pay/ 의 월 자동결제가 그대로 맡고, 여기서는 무엇을 얼마에 결제할지만 정한다.
import {check} from './workflow.mjs'
import {PLANS,PAID,tierOf,lastBill,gap,hostName} from './site/plans.mjs'
import {later,day} from './cycles.mjs'
const ok=(v,msg)=>check(v,msg||'플랜 상태가 바뀌었습니다. 새로고침한 뒤 다시 확인해 주세요.',409)
const won=n=>n.toLocaleString('ko-KR')+'원'
// 남은 날의 값만큼 새 플랜을 더 쓴다. 이미 낸 돈이 사라지지 않는다
export const bonus=(p,next,today)=>Math.max(0,Math.floor(Math.max(0,gap(today,p.end))*p.price/next.price))
export function pickPlan(o,b,today=day()){
 ok(o.site&&o.paid&&o.status==='정식 운영','정식 운영 중인 홈페이지에서 신청할 수 있습니다.')
 ok(!o.paying,'결제를 확인하고 있습니다. 잠시 후 다시 시도해 주세요.')
 ok(!o.plan||o.plan.tier,'월 관리를 이용 중인 홈페이지입니다. 문의해 주시면 함께 바꿔 드립니다.')
 ok(PAID.includes(b.tier)&&b.price===PLANS[b.tier].price,'금액이 바뀌었습니다. 새로고침한 뒤 다시 확인해 주세요.')
 const now=tierOf(o,today),want=PLANS[b.tier],p=o.plan
 if(now==='base'){ // 처음이거나 끊겼다가 다시 시작. 카드를 등록하면 바로 첫 달을 결제한다
  o.plan={tier:b.tier,price:want.price,end:today,anchor:Number(today.slice(-2)),at:new Date().toISOString(),bills:p?.bills||[]}
  return {label:'용량 플랜 신청',note:hostName(b.tier)+' · 월 '+won(want.price),card:true}
 }
 if(b.tier===p.tier&&!p.next){ok(!p.auto?.on,'이미 이용 중인 플랜입니다.');delete p.stop;return {label:'용량 플랜 계속',note:p.end+'까지 이용 중',card:true}}
 if(b.tier===p.tier){delete p.next;return {label:'용량 플랜 변경 취소',note:hostName(p.tier)+' 유지',card:!p.auto?.on}}
 const up=want.price>p.price
 p.next={tier:b.tier,price:want.price,at:new Date().toISOString(),...(up?{now:true}:{})};delete p.stop
 return {label:'용량 플랜 변경 신청',note:up?hostName(b.tier)+' · 바로 바꾸고 남은 기간은 '+bonus(p,want,today)+'일로 더함':hostName(b.tier)+' · '+p.end+'부터',card:!p.auto?.on,charge:up&&!!p.auto?.on}
}
// 카드 결제를 전부 취소하면 그 전에 쓰던 플랜과 날짜로 돌아간다. 더 결제하지 않도록 자동결제는 부르는 쪽에서 멈춘다
export function backPlan(o){const b=lastBill(o.plan);o.plan.at=new Date().toISOString(); // 다시 켜면 새 주문번호로 결제하도록 시작 시각을 바꾼다
 if(b)Object.assign(o.plan,{tier:b.tier,price:PLANS[b.tier].price})}
// 결제가 끝난 뒤 플랜을 적는다. 올리면 오늘부터 새로 한 달에 남은 날을 더하고, 내리면 다음 결제부터 바뀐다
export function settlePlan(o,p,today){
 const plan=o.plan,next=plan.next,old=plan.end
 if(next){const more=next.now?bonus(plan,next,today):0;Object.assign(plan,{tier:next.tier,price:next.price});if(plan.auto)plan.auto.price=next.price;delete plan.next
  if(next.now){plan.anchor=Number(today.slice(-2));plan.end=new Date(Date.parse(later(today,plan.anchor))+more*86400000).toISOString().slice(0,10);if(more)plan.anchor=Number(plan.end.slice(-2));return old}}
 if(plan.end<today)plan.anchor=Number(today.slice(-2))
 plan.end=later(plan.end<today?today:plan.end,plan.anchor);return old
}
