import {live} from './trial.mjs'
import {qa,action,record,details,expired,spend,restore,days} from './ops.mjs'
import {randomUUID,createHash} from 'node:crypto'
export const digest=s=>createHash('sha256').update(s).digest('hex')
export function check(ok,message='요청을 처리할 수 없습니다.',code=400){
 if(!ok)throw Object.assign(new Error(message),{status:code})
}
const text=(s,n=160)=>String(s??'').trim().slice(0,n)
const plans={single:[1,2900,'1장'],pack10:[10,19900,'10장 팩'],monthly50:[50,29900,'50장 팩']}
export const initial=()=>({listings:[],settlements:[],orders:[],creditOrders:[],wallet:{},reports:[],audit:[],files:[]})
const now=()=>new Date().toISOString()
const owner=u=>u.role==='owner'
const hidden=['service','device','site','tpl'] // 사진 주문 화면에 섞이지 않는 기록
const mine=(u,t)=>t.uid===u.id
function scope(u,t){check(t&&(owner(u)||mine(u,t)),'접근 권한이 없습니다.',403)}
export function view(s,u){
 if(!u)return {user:null}
 const admin=owner(u)
 const list=rows=>rows.filter(t=>admin||mine(u,t)).map(({tries,paying,...t})=>({...t,...(paying?{paying:true}:{}),...(t.card?{card:{name:t.card.name,num:t.card.num,at:t.card.at,receipt:t.card.receipt}}:{})}))
 const orders=list(s.orders.filter(o=>!hidden.includes(o.kind))).map(o=>({...o,test:qa(o),expired:expired(o),photos:expired(o)?[]:o.photos.map(p=>({...p,result:admin||o.status==='완료'?p.result:''}))}))
 return {...details(s,u),user:u,credits:s.wallet[u.id]||0,orders,creditOrders:list(s.creditOrders).map(o=>({...o,test:qa(o)}))}
}
export function fileAccess(s,u,id){
 const linked=s.orders.filter(o=>o.photos.some(p=>p.dataUrl===id||p.result===id))
 check(!linked.length||linked.some(o=>!expired(o)),'사진 보관 기간이 끝났습니다.',403)
 const f=s.files.find(x=>x.id===id)
 check(f&&!f.removing&&!f.deleted&&(owner(u)||mine(u,f)||linked.some(o=>o.kind==='tpl')||linked.some(o=>o.kind==='service'&&mine(u,o)&&!expired(o)&&o.design?.hero===id&&(!o.trial||live(o)))||s.orders.some(o=>mine(u,o)&&!expired(o)&&o.status==='완료'&&o.photos.some(p=>p.result===id))),'파일을 열 수 없습니다.',403)
}
export function apply(s,u,b){
 check(u,'로그인이 필요합니다.',401)
 const admin=owner(u),uid=u.id,email=u.email,shop=u.shopName||'',date=now()
 const {op,id}=b,credits=s.wallet[uid]||0
 const log=(key)=>s.audit.push({op,key,uid,date})
 const isAdmin=()=>check(admin,'관리자 전용입니다.',403)
 if(['adjust','refund','refunded','denyRefund','voidBuy','seen'].includes(op)){
  if(['adjust','refunded','denyRefund'].includes(op))isAdmin()
  return action(s,u,b)
 }
 if(op==='file'){
  if(!s.files.some(f=>f.id===b.key))s.files.push({uid,id:b.key,date,...(Number.isSafeInteger(b.size)&&b.size>0?{size:b.size}:{}),...(typeof b.site==='string'&&b.site?{site:b.site}:{})})
  return {key:b.key}
 }
 if(['order','buy'].includes(op)){
  check(/^[a-f0-9-]{36}$/.test(b.key),'신청 번호 오류')
  const key=digest(uid+op+b.key)
  const old=[...s.orders,...s.creditOrders].find(x=>x.key===key)
  if(old)return {receipt:old.receipt}
  const receipt='GP-'+randomUUID()
  const common={test:!!u.test,uid,email,shop,date,receipt,key,paid:false,phone:u.phone||''}
  if(op==='buy'){
   check(Object.hasOwn(plans,b.plan))
   const [qty,price,plan]=plans[b.plan]
   const pending=s.creditOrders.find(x=>mine(u,x)&&x.bankCode&&!x.paid&&x.plan===plan&&x.status!=='취소됨')
   if(pending)return {receipt:pending.receipt}
   const bankCode='GP'+receipt.slice(3,11).toUpperCase()
   check(!s.creditOrders.some(x=>x.bankCode===bankCode),'충전 신청을 다시 시도해 주세요.',409)
   s.creditOrders.unshift({...common,bankCode,plan,credits:qty,price,status:'입금 대기'})
  }else{
   check(Array.isArray(b.photos)&&b.photos.length>0&&b.photos.length<=10,'사진은 1~10장입니다.')
   check(Array.isArray(b.options)&&b.options.length&&b.options.every(k=>['bg','bright','props','cutout','poster','text','upscale'].includes(k)),'옵션을 확인해 주세요.')
   const photos=b.photos.map(p=>{
    check(s.files.some(f=>f.uid===uid&&f.id===p.id&&!f.removing&&!f.deleted),'사진 저장을 확인해 주세요.')
    return {dataUrl:p.id,menu:text(p.menu),result:''}
   })
   const count=photos.length,use=count,pay=0
   check(credits>=count,'크레딧이 부족합니다. 마이페이지에서 충전해 주세요.',409)
   check(use===b.use,'잔액이 변경됐습니다. 새로 확인해 주세요.',409)
   s.wallet[uid]=credits-use
   s.orders.unshift({...common,sources:spend(s,uid,count),kind:'photo',options:b.options,theme:text(b.theme),bright:Number(b.bright)||0,
    props:text(b.props),font:text(b.font),ratio:text(b.ratio),txt:['menu','price','event'].map(k=>text(b.txt?.[k])),
    request:text(b.request,1500),status:'접수됨',photos,count,use,pay,paid:pay===0})
  }
  record(s,u,common,op==='buy'?'충전 신청':'사진 신청',op==='buy'?0:-b.photos.length);log(receipt);return {receipt}
 }
 const o=[...s.orders.filter(t=>!hidden.includes(t.kind)),...s.creditOrders].find(t=>t.receipt===id)
 scope(u,o)
 check(!expired(o),'사진 보관 기간이 끝났습니다.')
 if(op==='paid'){
  isAdmin();check(o.price&&o.bankCode&&!o.paymentId,'충전 신청을 확인하세요.')
  check(o.status!=='취소됨'&&(o.price||o.pay)>0)
  check(!o.paying,'고객이 카드로 결제하는 중입니다. 잠시 후 확인하세요.',409)
  if(o.paid){check(o.method===b.method,'결제 수단을 다시 확인해 주세요.');return {}}
  o.paid=true;o.method=b.method;o.paidAt=date
  o.available=o.credits;o.status='지급 완료';s.wallet[o.uid]=(s.wallet[o.uid]||0)+o.credits;record(s,u,o,'입금 확인 · 충전',o.credits)
 }else if(op==='cancel'||(op==='status'&&b.status==='취소됨')){
  if(op==='status')isAdmin()
  check(!o.price&&o.status!=='취소됨'&&(admin||o.status==='접수됨')&&o.status!=='완료'&&!o.paymentId&&!(o.pay&&o.paid),'취소 또는 환불 확인이 필요합니다.')
  s.wallet[o.uid]=(s.wallet[o.uid]||0)+o.use;o.status='취소됨';restore(s,o);record(s,u,o,'사진 취소 · 복구',o.use)
 }else if(op==='revision'){
  check(o.kind==='photo'&&mine(u,o)&&!expired(o)&&o.status==='완료'&&text(b.message))
  delete o.keepUntil;record(s,u,o,'수정 요청');o.status='수정 요청';o.revision=text(b.message,1200)
 }else if(op==='result'){
  isAdmin()
  check(o.kind==='photo'&&!['완료','취소됨'].includes(o.status)&&Number.isInteger(b.index)&&o.photos[b.index]&&s.files.some(f=>f.id===b.file&&f.uid===uid&&!f.removing&&!f.deleted))
  o.photos[b.index].result=b.file;o.status='제작 중'
 }else if(op==='status'){
  isAdmin()
  check(!o.price&&!['완료','취소됨'].includes(o.status)&&['접수됨','제작 중','완료'].includes(b.status))
  if(b.status==='완료')check(o.kind==='photo'&&o.paid&&o.photos.every(p=>p.result),'입금과 모든 완성본을 먼저 확인해 주세요.')
  o.status=b.status;record(s,u,o,b.status==='완료'?'제작 완료 · 다운로드 가능':b.status)
 }else check(false)
 if(['취소됨','완료'].includes(o.status))o.keepUntil=new Date(Date.now()+days*86400000).toISOString()
 log(id);return {}
}
