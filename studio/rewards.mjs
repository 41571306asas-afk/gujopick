import {digest,check} from './workflow.mjs'
const fail=(v,msg)=>check(v,msg,409)
const tag=(p,id)=>p+'-'+digest(p+id).slice(0,12).toUpperCase()
export const referral=id=>tag('REF',id)
const codeFor=o=>tag('BONUS',o.receipt)
const active=o=>o.status!=='취소됨'
const list=s=>s.orders.filter(o=>o.kind==='service'&&o.test)
export function offers(s,u){
 const orders=list(s)
 const first=!orders.some(o=>o.uid===u.id&&active(o)&&(o.paid||o.reward?.first))
 const coupons=orders.filter(o=>o.reward?.sponsor===u.id&&o.status==='완료'&&o.paid&&!o.refund&&!orders.some(x=>active(x)&&x.reward?.code===codeFor(o))).map(codeFor)
 return {ref:referral(u.id),first,coupons}
}
export function reserve(s,o){
 if(!o.test)return
 const code=o.campaign.toUpperCase()
 if(!/^(FIRST$|REF-|BONUS-)/.test(code))return
 const eligible=offers(s,{id:o.uid})
 if(code.startsWith('BONUS-')){
  fail(eligible.coupons.includes(code),'발급된 미사용 쿠폰을 확인하세요.')
  return {code,won:5000}
 }
 fail(eligible.first,'첫 구매 쿠폰은 한 번만 사용할 수 있습니다.')
 if(code==='FIRST')return {code,won:5000,first:true}
 const sponsor=list(s).find(x=>x.uid!==o.uid&&referral(x.uid)===code&&active(x))
 fail(sponsor,'자기 추천 또는 사용할 수 없는 추천 코드입니다.')
 return {code,won:5000,first:true,sponsor:sponsor.uid}
}
export function validateReward(s,o){
 if(!o.reward)return
 const orders=list(s)
 if(o.reward.first)fail(!orders.some(x=>x.uid===o.uid&&x!==o&&x.paid),'첫 구매 혜택 조건을 다시 확인하세요.')
 else fail(orders.some(x=>codeFor(x)===o.reward.code&&x.reward?.sponsor===o.uid&&x.status==='완료'&&!x.refund),'추천 주문의 환불 여부를 확인하세요.')
}
