import {check,digest} from './workflow.mjs'
export const day=(at=Date.now())=>new Date(at+32400000).toISOString().slice(0,10)
export function later(iso,anchor){
 const [y,m,d]=iso.split('-').map(Number)
 return new Date(Date.UTC(y,m,Math.min(anchor||d,new Date(Date.UTC(y,m+1,0)).getUTCDate()))).toISOString().slice(0,10)
}
const ok=(v,msg)=>check(v,msg||'갱신 정보를 다시 확인하세요.',409)
export function cycle(o,today=day()){
 if(!o.plan||!o.paid||o.status==='취소됨')return null
 const left=Math.round((Date.parse(o.plan.end)-Date.parse(today))/86400000)
 return {end:o.plan.end,price:o.plan.price,left,phase:o.plan.stop?(left<0?'종료':'종료 예정'):left<0?'미납 · 만료':left<=7?'갱신 대기':'이용 중',paid:o.plan.bills.map(({price,end,date})=>({price,end,date}))}
}
export function subscription(s,o,b,admin,today=day()){
 ok(o.paid&&!['환불 검토','취소됨'].includes(o.status))
 if(b.action==='plan'){
  ok(admin&&!o.plan&&Number.isSafeInteger(b.price)&&b.price>0&&b.price<=1e9)
  ok(/^\d{4}-\d{2}-\d{2}$/.test(b.until)&&Number.isFinite(Date.parse(b.until))&&new Date(b.until).toISOString().slice(0,10)===b.until&&b.until>=today)
  o.plan={price:b.price,end:b.until,anchor:Number(b.until.slice(-2)),bills:[]}
  o.until=b.until
  return '월 관리 등록'
 }
 const p=o.plan,z=cycle(o,today)
 ok(p&&b.end===p.end)
 if(b.action==='stopPlan'){
  ok(!admin&&!p.stop&&!p.request,'갱신 신청 후에는 담당자에게 입금 상태를 먼저 확인하세요.')
  p.stop=true;p.request=false;return '기간 종료 후 갱신 중단'
 }
 if(b.action==='requestPlan'){
  ok(!admin&&z.left<=7&&!p.request&&p.price===b.price)
  p.request=true;p.stop=false;return '한 달 갱신 신청'
 }
 ok(admin&&b.action==='payPlan'&&p.request&&!p.stop&&b.price===p.price)
 const reference=String(b.reference||'').trim()
 ok(reference&&reference.length<=80&&!s.orders.some(j=>j.deposit===reference||j.plan?.bills?.some(k=>k.reference===reference)),'중복되지 않은 입금 확인번호를 입력하세요.')
 if(p.end<today)p.anchor=Number(today.slice(-2))
 p.end=later(p.end<today?today:p.end,p.anchor);p.request=false
 p.bills.push({previous:b.end,price:p.price,end:p.end,date:today,reference})
 o.until=p.end;o.renewal=false
 return '입금 확인 · 한 달 연장'
}
export function snapshot(o,signer,now){
 const name=String(signer||'').trim().normalize('NFC')
 ok(name.length>=2&&name.length<=45&&!/[\u0000-\u001f]/.test(name),'서명할 이름을 2~45자로 입력하세요.')
 const contract={receipt:o.receipt,test:o.test,shop:o.shop,email:o.email,service:o.service,quote:{...o.quote},choice:o.choice,...(o.single?{single:true}:{}),signer:name,accepted:now}
 return {...contract,fingerprint:digest(JSON.stringify(contract))}
}
