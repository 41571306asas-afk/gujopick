import {business,slots} from './self.mjs'
import {randomUUID} from 'node:crypto'
import {FREE_MS,priceOf,termsOf} from './site/price.mjs'
const need=(ok,msg)=>{if(!ok)throw Object.assign(Error(msg),{status:409})}
export function editBusiness(s,u,o,b,now){
 const p=business(b.profile||{})
 need(b.consent===true,'공개 동의가 필요합니다.')
 if(o.profile)need(o.shop===p.shop&&sameNumber(o.profile,p.registration),'상호와 사업자번호는 게시 후 변경할 수 없습니다.')
 const images={}
 for(const name of slots){
  const key=b.images?.[name]
  if(!key)continue
  need(/^img-[a-f0-9]{64}$/.test(key)&&s.files.some(f=>f.id===key&&f.uid===u.id&&!f.deleted&&!f.removing)&&!s.orders.some(x=>x!==o&&x.photos?.some(f=>f.dataUrl===key||f.result===key)),'직접 업로드한 홈페이지 사진만 사용하세요.')
  images[name]=key
 }
 Object.assign(o,{shop:p.shop,profile:p,images,edited:now,design:{one:p.shop},request:p.tagline||'셀프 홈페이지',photos:Object.values(images).map(dataUrl=>({dataUrl,result:''}))})
}
// 무료 공개는 고객이 처음 외부에 공개한 시각부터 서버 시계로 딱 하루(24시간)다. 다시 게시하거나 새로고침해도 늘어나지 않는다.
export const openTrial=now=>({start:now,end:new Date(Date.parse(now)+FREE_MS).toISOString()})
// 주문의 공통 틀. 기존 셀프 제작과 새 편집기가 같은 공개 시간, 가격, 중복 확인을 쓴다. open 이 아니면 공개하지 않고 결제만 신청한 상태다.
export function freshOrder(u,test,now,{way='sample',open=true}={}){
 return {kind:'service',test:!!test,receipt:'PJ-'+randomUUID(),date:now,uid:u.id,email:u.email,service:'홈페이지',source:'셀프 제작',staff:{cost:0},log:[],revisions:0,consentAt:now,way,trial:{key:randomUUID(),...(open?openTrial(now):{start:null,end:now})},quote:quoteOf(way,now)}
}
export const quoteOf=(way,now)=>({price:priceOf(way),discount:0,limit:0,date:now,terms:termsOf(way)})
// 무료 공개는 사업자번호 하나에 한 번이다. 번호가 없는 개인은 계정 하나에 한 번이고, 같은 전화번호로 만든 다른 계정도 함께 본다.
// 공개하지 않고 결제만 신청한 주문은 세지 않는다.
const digits=v=>String(v||'').replace(/\D/g,'')
export const triedBefore=(s,{uid,registration,phone},except)=>s.orders.some(x=>x!==except&&!x.hub&&x.profile&&x.trial?.start!==null&&(registration?x.profile.registration===registration:x.uid===uid||!!digits(phone)&&digits(x.profile.phone)===digits(phone)))
export const TRIED=registration=>registration?'이미 무료로 공개해 본 사업자번호입니다.':'사업자번호 없이는 한 사람당 한 번만 무료로 공개할 수 있습니다.'
// 게시한 뒤에는 사업자번호를 바꾸거나 지울 수 없다. 번호 없이 시작한 개인이 나중에 넣는 것은 된다.
export const sameNumber=(profile,registration)=>!profile.registration||profile.registration===registration
export function trialLimits(s,u,profile,now,{open=true}={}){
 need(!open||!triedBefore(s,{...profile,uid:u.id}),TRIED(profile.registration)+' 기존 홈페이지를 이어서 쓰거나, 결제하고 바로 공개해 주세요.')
 need(s.orders.filter(x=>x.profile&&x.uid===u.id&&Date.parse(now)-Date.parse(x.date)<86400000).length<5,'오늘 만들 수 있는 주문 수를 넘었습니다. 내일 다시 시도하거나 문의해 주세요.')
}
export function startBusiness(s,u,b,test,now){
 const o=freshOrder(u,test,now)
 editBusiness(s,u,o,b,now)
 trialLimits(s,u,o.profile,now)
 return o
}
export function businessOrder(s,u,profile,test,now,o={}){
 trialLimits(s,u,profile,now,o)
 return {...freshOrder(u,test,now,o),shop:profile.shop,profile,images:{},photos:[]}
}
export function domainRequest(o,b){
 const host=String(b.domain||'').toLowerCase().trim()
 need(o.profile&&o.paid&&o.status==='정식 운영'&&!o.custom?.active,'정식 운영 중인 홈페이지에서 신청하세요.')
 need(host.length<250&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)&&!/(^|\.)(gujopick\.com|gujo\.me|vercel\.app|localhost|local|internal)$/.test(host),'소유한 도메인만 입력하세요.')
 o.custom={host,token:randomUUID()}
}
