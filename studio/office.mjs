// 구조픽이 할 일(상담신청, 입금 신청, 사진 신청)과 고객에게 알릴 일(입금 확인, 사진 완성)을 이메일로 보낸다.
// 휴대폰 알림은 켜 둔 기기에만 가므로 이메일을 함께 보낸다. 보내지 못해도 접수와 처리는 그대로 끝난다.
import {mail} from '../shop/mail.mjs'
import {preview} from './database.mjs'
import {homeUrl} from './site/address.mjs'
export const officeMail=()=>process.env.GP_ALERT_MAIL||process.env.NOTIFY_EMAIL||'isk7136@nate.com'
const won=n=>Number(n||0).toLocaleString('ko-KR')+'원',HOME='https://gujo.me'
const now=t=>Date.now()-Date.parse(t||0)<90000 // 방금 일어난 일만 알린다. 같은 단추를 다시 눌러도 메일이 또 가지 않는다
// 보내는 회사(Resend)가 멈췄을 때만 쓰는 예비 길
async function spare(subject,lines,files){
 if(preview||process.env.VERCEL_ENV!=='production')return false
 try{
  const f=new FormData();f.append('_subject',subject);f.append('_template','table');lines.filter(Boolean).forEach((x,i)=>f.append(String(i+1),x));for(const x of files)f.append('attachment',new Blob([Buffer.from(x.content,'base64')]),x.name)
  const r=await fetch('https://formsubmit.co/ajax/'+officeMail(),{method:'POST',headers:{Accept:'application/json',Referer:'https://gujopick.vercel.app/',Origin:'https://gujopick.vercel.app'},body:f,signal:AbortSignal.timeout(7000)});return r.ok&&String((await r.json()).success)==='true'
 }catch{return false}
}
// 긴 글은 메일 한 줄 길이에 맞춰 나눈다. 다섯 줄이 넘으면 관리자 화면에서 이어 본다
const cut=(t,n=380,max=5)=>{t=String(t??'').replace(/\s+/g,' ').trim();const L=[];for(let i=0;i<t.length&&L.length<max;i+=n)L.push(t.slice(i,i+n));if(t.length>n*max)L[max-1]=L[max-1].slice(0,n-1)+'…';return L}
export async function tellOffice({subject,lines,url,label='관리자에서 보기',reply='',files=[]}){
 subject='[구조픽] '+subject;const m={to:officeMail(),shop:'구조픽',subject,lines,link:HOME+url,label,reply,kind:'office',files}
 const ok=await mail(m).catch(()=>false)||await spare(subject,lines,files);if(!ok&&!preview)console.warn('office mail failed');return ok
}
export const tellCustomer=({to,subject,lines,url,label='열어 보기',kind='service'})=>mail({to,shop:'구조픽',subject,lines,link:/^https:/.test(url)?url:HOME+url,label,kind}).catch(()=>false)

// 상담신청과 수정 요청(api/account.js)
export const inquiryMail=(p,receipt)=>tellOffice({subject:'새 상담신청 · '+(p.shop||p.shopName||p.name||''),reply:p.email,url:'/#/admin',lines:[
 '새 상담신청이 들어왔습니다.','접수번호: '+receipt,p.type&&'신청: '+p.type,'이름: '+(p.name||''),'연락처: '+(p.phone||''),(p.shop||p.shopName)&&'업체: '+(p.shop||p.shopName)+(p.industry?' · '+p.industry:''),p.email&&'이메일: '+p.email,p.structure&&'고른 디자인: '+p.structure,p.estimate&&'예상 금액: '+p.estimate,...cut(p.message)]})
export const fixMail=(who,p,receipt)=>tellOffice({subject:'수정 요청 · '+(who?.shopName||who?.name||''),reply:who?.email,url:'/#/admin',lines:[
 '고객이 수정을 요청했습니다.','접수번호: '+receipt,'고객: '+[who?.shopName,who?.name].filter(Boolean).join(' · '),who?.phone&&'연락처: '+who.phone,...cut(p.content)]})

// 홈페이지 신청과 입금(api/projects.js). 우리가 움직여야 하는 고객의 행동만 고른다
const ASK={create:'새 제작 신청',accept:'입금 신청',revise:'수정 요청',message:'고객 문의',dispute:'확인 요청',requestDomain:'도메인 연결 신청',requestPlan:'월 관리 신청',privacy:'개인정보 요청'}
export async function projectMail(o,action,admin,text=''){
 if(!o||!now(o.log?.at(-1)?.date))return false
 if(!admin&&Object.hasOwn(ASK,action)){
  const wait=action==='accept'
  return tellOffice({subject:ASK[action]+' · '+(o.shop||o.email||''),reply:o.email,url:'/projects.html',lines:[
   wait?'고객이 결제를 신청했습니다. 통장을 확인한 뒤 입금 확인을 눌러 주세요.':'고객이 신청 내역에 새 내용을 남겼습니다. 확인하고 답해 주세요.',
   '접수번호: '+o.receipt,'업체: '+(o.shop||'-'),'서비스: '+(o.service||'-'),wait&&'입금할 금액: '+won(o.quote?.price),wait&&'신청한 분: '+(o.contract?.signer||'-'),'이메일: '+(o.email||'-'),o.profile?.phone&&'연락처: '+o.profile.phone,...(wait?[]:cut(text||(action==='create'?o.request:'')))]})
 }
 if(admin&&action==='paid'&&o.email){
  const open=o.publicKey&&(o.site||o.profile)
  return tellCustomer({to:o.email,subject:'입금을 확인했습니다 · '+(o.shop||'구조픽'),url:open?homeUrl(o)||'/site/'+o.publicKey:'/projects.html',label:open?'홈페이지 열기':'신청 내역 보기',lines:[
   won(o.quote?.price)+' 입금을 확인했습니다. 고맙습니다.',open?'홈페이지가 정식으로 열렸습니다. 손님에게 아래 주소를 알려 주세요.':'이제 제작을 시작합니다. 진행 상황은 신청 내역에서 볼 수 있습니다.','접수번호: '+o.receipt]})
 }
 return false
}

// 메뉴 사진 변환(api/studio.js)
export async function photoMail(o,op,status=''){
 if(!o||['buy','order'].includes(op)&&!now(o.date)||op==='paid'&&!now(o.paidAt))return false
 const MY='/menu-photo#/my',BOSS='/menu-photo#/admin',who='고객: '+[o.shop,o.email].filter(Boolean).join(' · ')
 if(op==='buy')return tellOffice({subject:'사진 충전 입금 신청 '+won(o.price),reply:o.email,url:BOSS,lines:['사진 크레딧 충전 신청이 들어왔습니다. 통장을 확인한 뒤 입금 확인을 눌러 주세요.',who,'충전: '+o.plan+' · '+won(o.price),'입금자명: '+o.bankCode]})
 if(op==='order')return tellOffice({subject:'사진 변환 신청 '+(o.photos?.length||0)+'장',reply:o.email,url:BOSS,lines:['메뉴 사진 변환 신청이 들어왔습니다.',who,'사진: '+(o.photos?.length||0)+'장',o.phone&&'연락처: '+o.phone,...cut(o.request)]})
 if(op==='revision')return tellOffice({subject:'사진 수정 요청 · '+(o.shop||o.email||''),reply:o.email,url:BOSS,lines:['완성한 사진의 수정 요청이 들어왔습니다.',who,...cut(o.revision)]})
 if(op==='paid')return tellCustomer({to:o.email,subject:'사진 크레딧이 충전됐습니다',url:MY,label:'사진 변환 신청하기',lines:['입금을 확인하고 크레딧 '+o.credits+'장을 넣어 드렸습니다.','이제 사진을 올리고 변환을 신청할 수 있습니다.']})
 if(op==='status'&&status==='완료')return tellCustomer({to:o.email,subject:'맡기신 메뉴 사진이 완성됐습니다',url:MY,label:'사진 내려받기',lines:['메뉴 사진 '+(o.photos?.length||0)+'장이 완성됐습니다.','마이페이지에서 내려받아 주세요. 사진은 30일 동안 보관합니다.','고칠 곳이 있으면 같은 화면에서 수정 요청을 남겨 주세요.']})
 return false
}
