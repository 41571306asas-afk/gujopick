import {randomUUID} from 'node:crypto'
import {read,change} from './database.mjs'
import {check,digest} from './workflow.mjs'
import {mutate,quoteBooking} from './booking.mjs'
import {products,services,DEMO_SHOP,DEMO_STAY} from './demo-catalog.mjs'
const KEY='doc-'+digest('public-demo-commerce-v1'),TTL=86400000
const clean=(v,now)=>({orders:(v?.orders||[]).filter(r=>r.created+TTL>now),bookings:(v?.bookings||[]).filter(r=>r.created+TTL>now)})
const identity=b=>{check(typeof b.demoToken==='string'&&/^[a-f0-9]{64}$/.test(b.demoToken),'체험 브라우저를 다시 열어 주세요.',403);check(JSON.stringify(b).length<15000,'요청이 너무 큽니다.');return digest('visitor|'+b.demoToken)}
const own=(v,u)=>({orders:v.orders.filter(r=>r.visitor===u),bookings:v.bookings.filter(r=>r.buyer===u)})
const safeOrder=({visitor,key,...x})=>x
const safeBooking=({buyer,key,contact,...x})=>x
const available=(p,orders)=>Math.max(0,p.available-orders.reduce((n,r)=>n+r.items.filter(x=>x.id===p.id).reduce((a,x)=>a+x.qty,0),0))
const catalog=orders=>products.map(p=>({...p,available:available(p,orders)}))
const quote=(b,orders)=>{
 check(Array.isArray(b.items)&&b.items.length>0&&b.items.length<=30,'상품을 선택하세요.')
 const seen=new Set(),lines=b.items.map(x=>{
  const p=products.find(p=>p.id===x?.id)
  check(p&&!seen.has(p.id)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=available(p,orders)&&p.options.includes(x.choice),'상품·옵션·재고를 확인하세요.',409)
  seen.add(p.id);return {id:p.id,label:p.label+' / '+x.choice,qty:x.qty,price:p.price,rev:p.rev,lineTotal:p.price*x.qty}
 })
 const sum=lines.reduce((n,l)=>n+l.lineTotal,0),fee=sum>=70000?0:3000
 lines.push({id:'delivery',label:'배송비',qty:1,price:fee,lineTotal:fee})
 return {lines,amount:sum+fee}
}
const capacity=(v,u)=>check(v.orders.length+v.bookings.length<450&&u.orders.length+u.bookings.length<12,'체험 접수 한도에 도달했습니다. 24시간 후 다시 이용하세요.',429)
export async function demoShopAction(b){
 const u=identity(b),now=Date.now(),v=clean((await read(KEY)).value,now),mine=own(v,u)
 check(b.source===DEMO_SHOP&&b.channel==='shop','잘못된 체험 요청입니다.')
 if(b.op==='store')return {items:catalog(mine.orders),fee:3000,threshold:70000,shop:'모노 옷장 · 체험'}
 if(b.op==='demoList')return {orders:mine.orders.map(safeOrder),bookings:mine.bookings.map(safeBooking)}
 if(b.op==='quote')return quote(b,mine.orders)
 check(b.op==='request'&&b.consent===true&&typeof b.key==='string'&&/^[a-f0-9-]{36}$/.test(b.key),'체험 주문을 확인하세요.')
 const result=await change(raw=>{
  const value=clean(raw,now),m=own(value,u),old=m.orders.find(r=>r.key===b.key)
  if(old){check(JSON.stringify(old.items)===JSON.stringify(b.items)&&old.amount===b.amount,'이미 사용된 주문번호입니다.',409);return {value,id:old.id}}
  capacity(value,m)
  const q=quote(b,m.orders)
  check(q.amount===b.amount&&JSON.stringify(q.lines)===JSON.stringify(b.expected),'가격 또는 상품이 변경되었습니다.',409)
  const r={id:'DEMO-'+randomUUID(),visitor:u,key:b.key,items:b.items.map(x=>({id:x.id,qty:x.qty,choice:x.choice})),...q,created:now,status:'requested'}
  value.orders.push(r);return {value,id:r.id}
 },KEY)
 return {id:result.id}
}
export async function demoBookingAction(b){
 const u=identity(b),now=Date.now(),op=b.action.slice(8)
 check(b.project===DEMO_STAY,'잘못된 체험 요청입니다.')
 const row=v=>({services:structuredClone(services),reservations:own(v,u).bookings,version:own(v,u).bookings.length})
 const v=clean((await read(KEY)).value,now),r=row(v)
 if(op==='list')return {...r,reservations:r.reservations.map(safeBooking),owner:false,shop:'솔결 스테이 · 체험',open:true}
 if(op==='slots'||op==='quote')return quoteBooking(r,op,b,now)
 check(op==='request','지원하지 않는 체험 예약 요청입니다.')
 const result=await change(raw=>{
  const value=clean(raw,now),m=own(value,u),r=row(value)
  if(!r.reservations.some(x=>x.key===b.key))capacity(value,m)
  const out=mutate(r,op,{...b,contact:'demo@example.invalid'},{id:u,role:'customer'},now)
  value.bookings=[...value.bookings.filter(x=>x.buyer!==u),...out.value.reservations]
  return {value,reservation:safeBooking(out.reservation)}
 },KEY)
 return {reservation:result.reservation}
}
export async function purgePublicDemo(now=Date.now()){
 if(!(await read(KEY)).value)return
 await change(v=>({value:clean(v,now)}),KEY)
}
