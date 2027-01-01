// 주문 안내 이메일. 운영은 Supabase 의 gp-mail 이 보내고(발송 키는 그쪽에만 있다), 프리뷰와 시험은 보내지 않고 보관함에만 적는다.
// 하루에 보낼 수 있는 수를 넘기지 않는다. 비밀번호 인증번호(code)는 세지 않고 언제나 보낸다. 구조픽이 받는 알림(office)과 새 문의 알림(lead), 무료 공개 종료 안내(notice)는 저마다 한도의 절반까지만 써서, 장난 신청이 몰려도 주문 메일이 막히지 않는다. 보내지 못해도 주문은 그대로 진행된다.
import {read,change,preview} from '../studio/database.mjs'
import {digest} from '../studio/workflow.mjs'
import {getVercelOidcToken} from '@vercel/oidc'
const doc=k=>'doc-'+digest(k),env=process.env,day=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
export const CAP=()=>Math.max(0,Number(env.GP_MAIL_DAY)||80),box=()=>doc('mail|box')
export const isMail=v=>/^[^\s@"'<>()\\,;:]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(String(v||''))&&!/@example\.invalid$/.test(env.VERCEL_ENV==='production'?v:'')
export async function mail({to,shop='',subject,lines=[],link='',label='',reply='',kind='order',files=[]}){
 if(!isMail(to))return false
 const m={to,name:String(shop).replace(/[^0-9A-Za-z가-힣 .&-]/g,'').slice(0,30),subject:String(subject).replace(/[\r\n]+/g,' ').slice(0,120),lines:lines.filter(Boolean).map(x=>String(x).slice(0,400)).slice(0,14),link,label,...(isMail(reply)?{reply}:{}),...(kind==='notice'?{kind:'service'}:['office','service'].includes(kind)?{kind}:{}),...(files.length?{files}:{})}
 try{
  if(kind!=='code'){const half={office:'o',lead:'l',notice:'t'}[kind];let ok=true,near=0;await change(v=>{v=v?.d===day()?v:{d:day(),n:0};ok=v.n<CAP()&&(!half||(v[half]||0)<CAP()/2);if(ok){v.n++;if(half)v[half]=(v[half]||0)+1}near=ok&&v.n===Math.ceil(CAP()*.8)?v.n:0;return {value:v}},doc('mail|count'));if(near)await mail({to:env.GP_ALERT_MAIL||'hello@gujopick.com',shop:'구조픽',kind:'code',subject:'오늘 안내 메일이 '+near+'통 나갔어요',lines:['하루에 보낼 수 있는 '+CAP()+'통 가운데 '+near+'통을 썼어요. 다 쓰면 오늘은 주문과 견적 안내 메일이 나가지 않아요. 휴대폰 알림과 비밀번호 인증 메일은 계속 나가요.','자주 넘으면 메일 발송 회사(Resend)의 유료 요금제로 바꾸고, Vercel 환경변수 GP_MAIL_DAY 에 새 한도를 넣으면 돼요.']});if(!ok){console.warn('mail cap');return false}}
  if(preview){await change(v=>({value:{list:[{...m,files:files.map(f=>f.name),kind,at:new Date().toISOString()},...(v?.list||[])].slice(0,60)}}),box());return true}
  if(env.VERCEL_ENV!=='production')return false
  const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-mail',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await getVercelOidcToken()},body:JSON.stringify(m),signal:AbortSignal.timeout(files.length?25000:6000)});return r.ok&&(await r.json()).ok===true
 }catch(e){console.warn('mail',String(e.message).slice(0,60));return false}
}
export const outbox=async()=>preview?(await read(box())).value?.list||[]:[]
