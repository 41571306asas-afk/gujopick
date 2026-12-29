import {picker} from './site-commerce-picker.mjs'
// Booking module for published customer sites. No payment is accepted here.
// The storage adapter's compare-and-swap serializes every mutation per site.
import {randomUUID} from 'node:crypto'
import {read,change,preview} from './database.mjs'
import {check,digest} from './workflow.mjs'
import {expired} from './ops.mjs'
const fail=(ok,msg='예약 정보를 확인하세요.',status=409)=>check(ok,msg,status)
const dayMs=86400000
const dateKey=ms=>new Date(ms+9*3600000).toISOString().slice(0,10)
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
const minute=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN
const time=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
const txt=(s,n)=>typeof s==='string'?s.trim().slice(0,n):''
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
const active=(x,now=Date.now())=>x.status==='confirmed'||x.status==='requested'&&x.created+24*3600000>now
const blank=()=>({services:[],reservations:[],version:0})
const key=id=>'doc-'+digest('booking|'+id)
const idValid=id=>typeof id==='string'&&/^PJ-[a-f0-9-]{36}$/.test(id)
export const bookingActive=(o,at=Date.now(),test=!!preview)=>Boolean(o?.profile&&!o.privacy&&o.paid&&o.status==='정식 운영'&&!expired(o,at)&&!!o.test===test&&idValid(o.receipt))
const find=(s,id)=>s.orders.find(o=>o.kind==='service'&&o.receipt===id)
const owner=(o,u)=>u?.id===o.uid&&u.role==='customer'
function cleanService(p,old){
 const label=txt(p.label,80),kind=p.kind,price=p.price,capacity=p.capacity
 fail(label&&['slot','stay'].includes(kind)&&integer(price,0,100000000)&&integer(capacity,1,30))
 const base={id:old?.id||randomUUID(),label,kind,price,capacity,enabled:p.enabled===true}
 if(kind==='stay')return {...base,minNights:integer(p.minNights,1,30)?p.minNights:1}
 const start=minute(p.open),end=minute(p.close),duration=p.duration,days=p.days
 fail(Number.isInteger(start)&&Number.isInteger(end)&&integer(duration,15,480)&&start+duration<=end&&Array.isArray(days)&&days.length>=1&&days.every(x=>integer(x,0,6)),'운영 시간과 요일을 확인하세요.')
 return {...base,start,end,duration,days:[...new Set(days)]}
}
const publicService=s=>({...s})
function interval(s,b,now){
 const today=dateKey(now)
 fail(validDate(b.date)&&b.date>=today&&Date.parse(b.date)-Date.parse(today)<=180*dayMs,'예약 가능한 날짜를 선택하세요.')
 const first=Date.parse(b.date)-9*3600000
 if(s.kind==='stay'){
  fail(validDate(b.end)&&b.end>b.date,'체크아웃 날짜를 선택하세요.')
  const nights=(Date.parse(b.end)-Date.parse(b.date))/dayMs
  fail(integer(nights,s.minNights,30),'숙박 기간을 확인하세요.')
  fail(first+15*3600000>now,'이미 지난 날짜입니다.')
  return {start:first,end:first+nights*dayMs,date:b.date,checkout:b.end,units:nights}
 }
 const t=minute(b.time),dow=new Date(b.date).getUTCDay()
 fail(s.days.includes(dow)&&Number.isInteger(t)&&t>=s.start&&t+s.duration<=s.end&&(t-s.start)%s.duration===0,'예약 가능한 시간을 선택하세요.')
 fail(first+t*60000>now,'이미 지난 시간입니다.')
 return {start:first+t*60000,end:first+(t+s.duration)*60000,date:b.date,time:b.time,units:1}
}
function availability(row,s,range,now){
 const hits=row.reservations.filter(r=>r.service===s.id&&active(r,now)&&r.start<range.end&&r.end>range.start)
 const points=[range.start,...hits.map(r=>Math.max(range.start,r.start))]
 return s.capacity-Math.max(...points.map(t=>hits.filter(r=>r.start<=t&&r.end>t).length))
}
function choices(row,s,day,now){
 if(s.kind==='stay')return []
 if(!validDate(day)||!s.days.includes(new Date(day).getUTCDay()))return []
 const a=[]
 for(let t=s.start;t+s.duration<=s.end;t+=s.duration)try{
  const r=interval(s,{date:day,time:time(t)},now)
  a.push({time:time(t),available:Math.max(0,availability(row,s,r,now))})
 }catch{}
 return a
}
// Pure mutation, executed within CAS (including on every retry).
export function mutate(row,op,b,u,now,asOwner=false){
 row=row||blank()
 for(const r of row.reservations){if(r.status==='requested'&&!active(r,now))r.status='cancelled';if(r.end+90*dayMs<now)delete r.contact}
 if(op==='save'){
  fail(asOwner,'권한이 없습니다.',403)
  const ix=row.services.findIndex(s=>s.id===b.service?.id),old=row.services[ix]
  fail(b.version===row.version,'다른 창에서 변경되었습니다. 다시 열어 주세요.')
  fail(!b.service?.id||old,'예약 상품을 찾을 수 없습니다.',404)
  fail(old||row.services.length<40,'예약 상품은 최대 40개입니다.')
  const next=cleanService(b.service||{},old)
  if(old&&row.reservations.some(r=>r.service===old.id&&active(r,now)&&r.end>now)){
   fail(old.kind===next.kind&&old.capacity===next.capacity&&old.duration===next.duration,'진행 중인 예약이 있어 유형·정원·소요시간을 바꿀 수 없습니다.')
  }
  if(old)row.services[ix]=next;else row.services.push(next)
  row.version++
  return {value:row,service:next}
 }
 if(op==='request'){
  fail(!asOwner&&u?.role==='customer','고객 계정으로 이용하세요.',403)
  fail(typeof b.key==='string'&&/^[a-f0-9-]{36}$/.test(b.key)&&b.consent===true,'예약 및 개인정보 제공 동의가 필요합니다.')
  const old=row.reservations.find(x=>x.buyer===u.id&&x.key===b.key)
  if(old){fail(old.service===b.service&&old.date===b.date&&old.time===b.time&&old.checkout===b.end&&old.amount===b.amount&&old.contact===txt(b.contact,100),'이미 사용된 요청 번호입니다.');return {value:row,reservation:buyerView(old)}}
  const s=row.services.find(x=>x.id===b.service&&x.enabled)
  fail(s,'현재 예약할 수 없는 상품입니다.',404)
  const contact=txt(b.contact,100)
  fail(contact&&(/^[0-9 ()+-]{8,22}$/.test(contact)||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)),'연락처를 확인하세요.')
  const r=interval(s,b,now),amount=s.price*r.units
  fail(b.amount===amount,'요금이 변경되었습니다. 다시 확인해 주세요.')
  fail(availability(row,s,r,now)>0,'해당 일정은 마감되었습니다.')
  fail(!row.reservations.some(x=>x.buyer===u.id&&x.service===s.id&&active(x,now)&&x.start<r.end&&x.end>r.start),'이미 같은 일정에 예약했습니다.')
  fail(row.reservations.filter(x=>x.buyer===u.id&&active(x,now)&&x.end>now).length<10,'진행 중인 예약은 최대 10개입니다.')
  fail(row.reservations.length<750,'예약함이 가득 찼습니다. 업체에 문의하세요.')
  const x={id:randomUUID(),key:b.key,buyer:u.id,service:s.id,label:s.label,kind:s.kind,contact,amount,status:'requested',...r,created:now,updated:now}
  row.reservations.push(x);row.version++
  return {value:row,reservation:buyerView(x)}
 }
 const r=row.reservations.find(x=>x.id===b.id)
 fail(r&&(asOwner||r.buyer===u?.id),'예약을 찾을 수 없습니다.',404)
 fail(b.version===row.version,'다른 창에서 변경되었습니다. 다시 열어 주세요.')
 if(op==='confirm'){fail(asOwner&&r.status==='requested'&&r.end>now,'확정할 수 없는 예약입니다.');r.status='confirmed'}
 else if(op==='cancel'){fail(active(r,now)&&(asOwner||r.start>now),'취소할 수 없는 예약입니다.');r.status='cancelled'}
 else if(op==='complete'){fail(asOwner&&r.status==='confirmed'&&r.end<=now,'완료할 수 없는 예약입니다.');r.status='completed'}
 else fail(false,'지원하지 않는 예약 요청입니다.',400)
 r.updated=now;row.version++
 return {value:row,reservation:buyerView(r)}
}
function buyerView(r){const {buyer,key,...out}=r;if(r.end+90*dayMs<Date.now())delete out.contact;if(r.status==='requested'&&!active(r))out.status='cancelled';return out}
function view(row,u,asOwner){return {version:row.version,services:row.services.filter(s=>asOwner||s.enabled).map(publicService),reservations:row.reservations.filter(r=>asOwner||r.buyer===u?.id).map(buyerView),owner:asOwner}}
export async function bookingAction(u,b){
 const id=b.project,op=b.action.slice(8),now=Date.now()
 fail(idValid(id),'홈페이지를 찾을 수 없습니다.',404)
 const o=find((await read()).value,id)
 fail(o,'홈페이지를 찾을 수 없습니다.',404)
 const asOwner=owner(o,u)
 // A seller may still manage existing bookings if their site is closed.
 const live=bookingActive(o,now)&&!o.privacy
 if(!live){
  const existing=(await read(key(id))).value
  fail(asOwner&&['list','cancel','complete'].includes(op)||u&&['list','cancel'].includes(op)&&existing?.reservations.some(r=>r.buyer===u.id),'현재 예약을 받지 않는 홈페이지입니다.',410)
 }
 if(op==='list'){
  const row=(await read(key(id))).value||blank(),data=view(row,u,asOwner)
  if(!live&&!asOwner)data.services=[]
  return {...data,shop:o.shop,open:live}
 }
 if(op==='payment'){
  fail(u?.role==='customer'&&!asOwner,'고객 계정으로 이용하세요.',403)
  const row=(await read(key(id))).value||blank(),r=row.reservations.find(x=>x.buyer===u.id&&x.id===b.id)
  fail(r&&active(r,now)&&r.start>now&&r.amount>0,'결제 준비 가능한 예약을 찾을 수 없습니다.',404)
  // Immutable reservation snapshot for a future certified PG adapter. No payment
  // or reconciliation is performed by this action; CAS booking remains separate.
  return {order:'BK-'+r.id,project:id,service:r.service,date:r.date,time:r.time,checkout:r.checkout,amount:r.amount,label:r.label,currency:'KRW',enabled:false}
 }
 if(op==='slots'||op==='quote')return quoteBooking((await read(key(id))).value||blank(),op,b,now)
 fail(u&&['customer','owner'].includes(u.role),'로그인 후 이용하세요.',401)
 fail(JSON.stringify(b).length<=6000,'예약 요청이 너무 큽니다.',400)
 const result=await change(row=>mutate(row,op,b,u,now,asOwner),key(id))
 const {value,...out}=result
 return out
}
// 총관리자 조회용. 예약 상태를 바꾸지 않고 읽기만 한다. 연락처는 예약일에서 90일이 지나면 빠진다.
export const bookingRows=async id=>idValid(id)?((await read(key(id))).value?.reservations||[]).map(buyerView):[]
export async function bookingLink(o){
 if(!bookingActive(o))return ''
 try {
  const row=(await read(key(o.receipt))).value
  if(!row?.services.some(s=>s.enabled))return ''
  return picker('booking',o.receipt,row.services,preview?'':'https://gujo.me')
 }catch{return ''}
}

export async function purgeBookingContacts(at=Date.now()){
 const state=(await read()).value
 for(const o of state.orders.filter(o=>o.kind==='service'&&o.profile&&idValid(o.receipt))){
  const doc=(await read(key(o.receipt))).value
  if(!doc?.reservations?.some(r=>r.contact&&r.end+90*dayMs<at||r.status==='requested'&&!active(r,at)))continue
  await change(row=>{for(const r of row.reservations){if(r.end+90*dayMs<at)delete r.contact;if(r.status==='requested'&&!active(r,at))r.status='cancelled'}row.version++;return {value:row}},key(o.receipt))
 }
}

export function quoteBooking(row,op,b,now=Date.now()){
 const s=row.services.find(x=>x.id===b.service&&x.enabled)
 fail(s,'예약 상품을 찾을 수 없습니다.',404)
 if(op==='slots')return {slots:choices(row,s,b.date,now)}
 const r=interval(s,b,now)
 return {amount:s.price*r.units,available:Math.max(0,availability(row,s,r,now)),...r}
}
