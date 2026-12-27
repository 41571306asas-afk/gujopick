import {business,slots} from './self.mjs'
import {randomUUID} from 'node:crypto'
const need=(ok,msg)=>{if(!ok)throw Object.assign(Error(msg),{status:409})}
export function editBusiness(s,u,o,b,now){
 const template=b.profile?.template
 const kit=o.profile?.template===template?o.profile?.kit:s.catalog?.find(r=>r.key===template&&r.status==='live')?.spec
 const p=business({...b.profile,kit})
 need(b.consent===true,'공개 동의가 필요합니다.')
 if(o.profile)need(o.shop===p.shop&&o.profile.registration===p.registration,'상호와 사업자번호는 게시 후 변경할 수 없습니다.')
 const images={}
 for(const name of slots){
  const key=b.images?.[name]
  if(!key)continue
  need(/^img-[a-f0-9]{64}$/.test(key)&&s.files.some(f=>f.id===key&&f.uid===u.id&&!f.deleted&&!f.removing)&&!s.orders.some(x=>x!==o&&x.photos?.some(f=>f.dataUrl===key||f.result===key)),'직접 업로드한 홈페이지 사진만 사용하세요.')
  images[name]=key
 }
 Object.assign(o,{shop:p.shop,profile:p,images,edited:now,design:{one:p.shop},request:p.tagline||'셀프 홈페이지',photos:Object.values(images).map(dataUrl=>({dataUrl,result:''}))})
}
// 무료 체험 주문의 공통 틀. 기존 셀프 제작과 새 편집기가 같은 체험 시간, 가격, 중복 확인을 쓴다.
export function freshOrder(u,test,now){
 return {kind:'service',test:!!test,receipt:'PJ-'+randomUUID(),date:now,uid:u.id,email:u.email,service:'홈페이지',source:'셀프 제작',staff:{cost:0},log:[],revisions:0,consentAt:now,trial:{key:randomUUID(),start:now,end:new Date(Date.parse(now)+3600000).toISOString()},quote:{price:99000,discount:0,limit:0,date:now,terms:'셀프 홈페이지 제작 1회 99,000원 · 직접 편집 포함 · 도메인 구매 별도 · 자동 결제 없음'}}
}
export function trialLimits(s,u,registration,now){
 need(!s.orders.some(x=>x.profile?.registration===registration),'이미 체험한 사업자번호입니다. 기존 홈페이지를 이용하거나 관리자에게 문의해 주세요.')
 need(s.orders.filter(x=>x.profile&&x.uid===u.id&&Date.parse(now)-Date.parse(x.date)<86400000).length<5,'오늘의 무료 게시 한도를 초과했습니다.')
}
export function startBusiness(s,u,b,test,now){
 const o=freshOrder(u,test,now)
 editBusiness(s,u,o,b,now)
 trialLimits(s,u,o.profile.registration,now)
 return o
}
export function businessOrder(s,u,profile,test,now){
 trialLimits(s,u,profile.registration,now)
 return {...freshOrder(u,test,now),shop:profile.shop,profile,images:{},photos:[]}
}
export function domainRequest(o,b){
 const host=String(b.domain||'').toLowerCase().trim()
 need(o.profile&&o.paid&&o.status==='정식 운영'&&!o.custom?.active,'정식 운영 중인 홈페이지에서 신청하세요.')
 need(host.length<250&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)&&!/(^|\.)(gujopick\.com|vercel\.app|localhost|local|internal)$/.test(host),'소유한 도메인만 입력하세요.')
 o.custom={host,token:randomUUID()}
}
