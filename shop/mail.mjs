// 주문 안내 이메일. 운영은 Supabase 의 gp-mail 이 보내고(발송 키는 그쪽에만 있다), 프리뷰와 시험은 보내지 않고 보관함에만 적는다.
// 하루에 보낼 수 있는 수를 넘기지 않는다. 비밀번호 인증번호(code)는 세지 않고 언제나 보낸다. 보내지 못해도 주문은 그대로 진행된다.
import {read,change,preview} from '../studio/database.mjs'
import {digest} from '../studio/workflow.mjs'
import {getVercelOidcToken} from '@vercel/oidc'
const doc=k=>'doc-'+digest(k),env=process.env,day=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
export const CAP=()=>Math.max(0,Number(env.GP_MAIL_DAY)||80),box=doc('mail|box')
export const isMail=v=>/^[^\s@"'<>()\\,;:]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(String(v||''))&&!/@example\.invalid$/.test(env.VERCEL_ENV==='production'?v:'')
export async function mail({to,shop='',subject,lines=[],link='',label='',reply='',kind='order'}){
 if(!isMail(to))return false
 const m={to,name:String(shop).replace(/[^0-9A-Za-z가-힣 .&-]/g,'').slice(0,30),subject:String(subject).replace(/[\r\n]+/g,' ').slice(0,120),lines:lines.filter(Boolean).map(x=>String(x).slice(0,400)).slice(0,14),link,label,...(isMail(reply)?{reply}:{})}
 try{
  if(kind!=='code'){let ok=true;await change(v=>{v=v?.d===day()?v:{d:day(),n:0};ok=v.n<CAP();if(ok)v.n++;return {value:v}},doc('mail|count'));if(!ok){console.warn('mail cap');return false}}
  if(preview){await change(v=>({value:{list:[{...m,kind,at:new Date().toISOString()},...(v?.list||[])].slice(0,60)}}),box);return true}
  if(env.VERCEL_ENV!=='production')return false
  const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-mail',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await getVercelOidcToken()},body:JSON.stringify(m),signal:AbortSignal.timeout(6000)});return r.ok&&(await r.json()).ok===true
 }catch(e){console.warn('mail',String(e.message).slice(0,60));return false}
}
export const outbox=async()=>preview?(await read(box)).value?.list||[]:[]
