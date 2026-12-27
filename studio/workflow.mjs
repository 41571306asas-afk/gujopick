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
const mine=(u,t)=>t.uid===u.id
function scope(u,t){check(t&&(owner(u)||mine(u,t)),'접근 권한이 없습니다.',403)}
export function view(s,u){
 if(!u)return {user:null}
 const admin=owner(u)
 const list=rows=>rows.filter(t=>admin||mine(u,t))
 const orders=list(s.orders).map(o=>({...o,photos:o.photos.map(p=>({...p,result:admin||o.status==='완료'?p.result:''}))}))
 const listings=(s.listings||[]).filter(t=>admin||t.seller===u.id)
 const settlements=(s.settlements||[]).filter(t=>admin||t.seller===u.id)
 const sales=s.orders.filter(t=>t.seller===u.id).map(({receipt,date,request,pay,status,paid})=>({receipt,date,request,pay,status,paid}))
 return {user:u,listings,settlements,sales,credits:s.wallet[u.id]||0,orders,creditOrders:list(s.creditOrders),reports:list(s.reports)}
}
export function fileAccess(s,u,id){
 const f=s.files.find(x=>x.id===id)
 check(f&&(owner(u)||mine(u,f)||s.orders.some(o=>mine(u,o)&&o.status==='완료'&&o.photos.some(p=>p.result===id))),'파일을 열 수 없습니다.',403)
}
export function apply(s,u,b){
 check(u,'로그인이 필요합니다.',401)
 const admin=owner(u),uid=u.id,email=u.email,shop=u.shopName||'',date=now()
 const {op,id}=b,credits=s.wallet[uid]||0
 const log=(key)=>s.audit.push({op,key,uid,date})
 const isAdmin=()=>check(admin,'관리자 전용입니다.',403)
 s.listings ||= [];s.settlements ||= []
 if(op==='list'){
  check(u.role==='customer'&&text(b.title,60)&&Number.isSafeInteger(b.price)&&b.price>=100&&b.price<=10000000)
  const listing={id:randomUUID(),seller:uid,title:text(b.title,60),price:b.price,shop,active:false,date}
  s.listings.unshift(listing);log(listing.id);return {listing:listing.id}
 }
 if(op==='activate'){
  isAdmin()
  const l=s.listings.find(t=>t.id===id)
  check(l&&typeof b.active==='boolean')
  l.active=b.active;log(id);return {}
 }
 if(op==='file'){
  if(!s.files.some(f=>f.id===b.key))s.files.push({uid,id:b.key,date})
  return {key:b.key}
 }
 if(['me','order','buy','website'].includes(op)){
  check(/^[a-f0-9-]{36}$/.test(b.key),'신청 번호 오류')
  const key=digest(uid+op+b.key)
  const old=[...s.orders,...s.creditOrders].find(x=>x.key===key)
  if(old)return {receipt:old.receipt}
  const receipt='GP-'+randomUUID()
  const common={uid,email,shop,date,receipt,key,paid:false,phone:u.phone||''}
  if(op==='buy'){
   check(Object.hasOwn(plans,b.plan))
   const [qty,price,plan]=plans[b.plan]
   const pending=s.creditOrders.find(x=>mine(u,x)&&x.bankCode&&!x.paid&&x.plan===plan&&x.status!=='취소됨')
   if(pending)return {receipt:pending.receipt}
   const bankCode='GP'+receipt.slice(3,11).toUpperCase()
   check(!s.creditOrders.some(x=>x.bankCode===bankCode),'충전 신청을 다시 시도해 주세요.',409)
   s.creditOrders.unshift({...common,bankCode,plan,credits:qty,price,status:'입금 대기'})
  }else if(op==='me'){
   check(Number.isInteger(b.qty)&&b.qty>=1&&b.qty<=10)
   const l=b.listing?s.listings.find(t=>t.id===b.listing&&t.active):{title:'데모 상품',price:2900}
   check(l&&l.seller!==uid,'판매가 중지됐거나 본인 상품입니다.')
   s.orders.unshift({...common,kind:'me',seller:l.seller,listing:l.id,status:'접수됨',options:['ME 주문'],request:l.title+' · '+b.qty+'개',photos:[],count:b.qty,use:0,pay:l.price*b.qty})
  }else if(op==='website'){
   check(text(b.shop),'가게명을 입력해 주세요.')
   const name=text(b.shop,70),industry=text(b.industry,50)||'매장'
   s.orders.unshift({...common,shop:name,industry,phone:text(b.phone),status:'접수됨',kind:'website',
    options:[text(b.structure)],request:text(b.message,1800),estimate:text(b.estimate),photos:[],count:0,use:0,pay:0,
    drafts:[{layout:'split',headline:name,caption:industry+' 소개',action:'상담 문의하기'},
     {layout:'cover',headline:name,caption:industry+' 이용 안내',action:'예약 문의하기'}]})
  }else{
   check(Array.isArray(b.photos)&&b.photos.length>0&&b.photos.length<=10,'사진은 1~10장입니다.')
   check(Array.isArray(b.options)&&b.options.length&&b.options.every(k=>['bg','bright','props','cutout','poster','text','upscale'].includes(k)),'옵션을 확인해 주세요.')
   const photos=b.photos.map(p=>{
    check(s.files.some(f=>f.uid===uid&&f.id===p.id),'사진 저장을 확인해 주세요.')
    return {dataUrl:p.id,menu:text(p.menu),result:''}
   })
   const count=photos.length,use=count,pay=0
   check(credits>=count,'크레딧이 부족합니다. 마이페이지에서 충전해 주세요.',409)
   check(use===b.use,'잔액이 변경됐습니다. 새로 확인해 주세요.',409)
   s.wallet[uid]=credits-use
   s.orders.unshift({...common,kind:'photo',options:b.options,theme:text(b.theme),bright:Number(b.bright)||0,
    props:text(b.props),font:text(b.font),ratio:text(b.ratio),txt:['menu','price','event'].map(k=>text(b.txt?.[k])),
    request:text(b.request,1500),status:'접수됨',photos,count,use,pay,paid:pay===0})
  }
  log(receipt);return {receipt}
 }
 const o=[...s.orders,...s.creditOrders].find(t=>t.receipt===id)
 scope(u,o)
 if(o.linked)check(op==='report','기존 관리자에서 상태를 변경하세요.')
 if(op==='settle'||op==='reconcile'){
  isAdmin();check(o.kind==='me'&&o.seller&&o.paid&&o.status==='완료','결제와 납품을 확인하세요.')
  const existing=s.settlements.find(t=>t.receipt===id)
  if(op==='settle'){
   check(!existing,'이미 정산 내역이 있습니다.')
   check([b.pg,b.fee,b.refund].every(f=>Number.isSafeInteger(f)&&f>=0)&&o.pay>=b.pg+b.fee+b.refund,'공제 금액을 확인하세요.')
   s.settlements.unshift({receipt:id,seller:o.seller,gross:o.pay,pg:b.pg,fee:b.fee,refund:b.refund,net:o.pay-b.pg-b.fee-b.refund,date,status:'검토 대기'})
  }else{
   check(existing&&existing.status==='검토 대기'&&text(b.reference)&&!s.settlements.some(t=>t.reference===text(b.reference)),'중복 또는 누락된 확인 번호입니다.')
   existing.reference=text(b.reference);existing.status='대조 완료';existing.checked=date
  }
  log(id);return {}
 }
 if(op==='paid'||op==='confirmed'){
  if(op==='paid')isAdmin()
  check(o.status!=='취소됨'&&(o.price||o.pay)>0)
  if(o.paid){check(o.method===b.method,'결제 수단을 다시 확인해 주세요.');return {}}
  if(op==='confirmed')check(o.paymentId===b.paymentId&&b.amount===(o.price||o.pay))
  else check(!o.paymentId,'진행 중인 결제를 확인하세요.')
  o.paid=true;o.method=b.method;o.paidAt=date
  if(o.price){o.status='지급 완료';s.wallet[o.uid]=(s.wallet[o.uid]||0)+o.credits}
 }else if(op==='prepare'){
  check(!o.bankCode&&mine(u,o)&&!o.paid&&o.status!=='취소됨'&&(o.price||o.pay)>0)
  o.paymentId ||= randomUUID()
  return {orderId:o.paymentId,amount:o.price||o.pay,orderName:o.plan||(o.kind==='me'?'구조픽 ME 데모':'구조픽 포토')}
 }else if(op==='report'){
  isAdmin();check(o.kind==='website'&&o.status!=='취소됨')
  const {month,clicks,impressions,source}=b
  check(/^20\d\d-(0[1-9]|1[012])$/.test(month)&&[clicks,impressions].every(v=>Number.isSafeInteger(v)&&v>=0)&&['Google','Naver'].includes(source),'검색 통계를 확인하세요.')
  s.reports=s.reports.filter(r=>r.id!==id||r.month!==month||r.source!==source)
  s.reports.unshift({uid:o.uid,id,month,source,clicks,impressions,date,verified:b.verified===true})
 }else if(op==='cancel'||(op==='status'&&b.status==='취소됨')){
  if(op==='status')isAdmin()
  check(!o.price&&o.status!=='취소됨'&&(admin||o.status==='접수됨')&&o.status!=='완료'&&!o.paymentId&&!(o.pay&&o.paid),'취소 또는 환불 확인이 필요합니다.')
  s.wallet[o.uid]=(s.wallet[o.uid]||0)+o.use;o.status='취소됨'
 }else if(op==='revision'){
  check(mine(u,o)&&o.status==='완료'&&text(b.message))
  o.status='수정 요청';o.revision=text(b.message,1200)
 }else if(op==='result'){
  isAdmin()
  check(o.kind==='photo'&&!['완료','취소됨'].includes(o.status)&&Number.isInteger(b.index)&&o.photos[b.index]&&s.files.some(f=>f.id===b.file&&f.uid===uid))
  o.photos[b.index].result=b.file;o.status='제작 중'
 }else if(op==='status'){
  isAdmin()
  check(!o.price&&!['완료','취소됨'].includes(o.status)&&['접수됨','제작 중','완료'].includes(b.status))
  if(b.status==='완료')check((o.kind==='me'&&o.paid)||(o.kind==='photo'&&o.paid&&o.photos.every(p=>p.result))||(o.kind==='website'&&o.drafts.length===2),'입금과 모든 완성본을 먼저 확인해 주세요.')
  o.status=b.status
 }else check(false)
 log(id);return {}
}
