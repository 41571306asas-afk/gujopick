// 하루 무료 공개가 끝나기 전에 한 번, 끝난 뒤에 한 번 고객에게 알린다.
// 이메일은 늘 보내고, 구조픽 카톡(알림톡)은 연결과 심사가 끝난 뒤부터 함께 보낸다(supabase/functions/gp-tm/talk.js).
import {change,read,preview} from '../database.mjs'
import {expired} from '../ops.mjs'
import {tellCustomer} from '../office.mjs'
import {FREE,FREE_MS} from './price.mjs'
import {getVercelOidcToken} from '@vercel/oidc'
const HOUR=36e5,KST=9*HOUR,won=n=>Number(n||0).toLocaleString('ko-KR')+'원'
// 한국 시간 오전 9시부터 오후 9시 전까지만 보낸다
export const awake=t=>{const h=new Date(t+KST).getUTCHours();return h>=9&&h<21}
const nextRun=t=>{let n=t+HOUR;while(!awake(n))n+=HOUR;return n}
export const when=t=>{const d=new Date(t+KST),h=d.getUTCHours(),m=d.getUTCMinutes();return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일 '+(h<12?'오전':'오후')+' '+(h%12||12)+'시'+(m?' '+m+'분':'')}
// 지금 보낼 안내. soon: 다음 차례까지 미루면 두 시간도 안 남을 때. end: 끝난 지 하루 반 안일 때(그보다 오래된 것은 뒤늦게 보내지 않는다)
export function due(o,at){
 if(o?.kind!=='service'||!o.trial?.start||!o.email||o.paid||o.paying||['입금 대기','취소됨'].includes(o.status)||expired(o,at))return ''
 const end=Date.parse(o.trial.end);if(!Number.isFinite(end))return ''
 if(end>at)return o.told?.soon!==o.trial.end&&end-nextRun(at)<2*HOUR?'soon':''
 return o.told?.end!==o.trial.end&&at-end<36*HOUR?'end':''
}
export function words(o,kind){
 const shop=o.shop||'내 홈페이지',at=when(Date.parse(o.end)),pay='결제는 '+won(o.price)+' 한 번이고 월 이용료는 없습니다.',day=o.long?'':FREE+' '
 return kind==='soon'
  ?{subject:'무료 공개가 '+at+'에 끝납니다 · '+shop,label:'홈페이지 관리하기',lines:[shop+' 홈페이지의 '+day+'무료 공개가 '+at+'에 끝납니다.','끝난 뒤에는 손님에게 홈페이지가 보이지 않습니다. 만든 내용은 지워지지 않고 그대로 보관됩니다.','계속 열어 두려면 그 전에 결제해 주세요. '+pay]}
  :{subject:'무료 공개가 끝났습니다 · '+shop,label:'홈페이지 다시 열기',lines:[shop+' 홈페이지의 '+day+'무료 공개가 '+at+'에 끝나, 지금은 손님에게 보이지 않습니다.','만든 내용은 그대로 보관되어 있습니다. 결제를 확인하면 같은 주소로 다시 열립니다.',pay]}
}
async function kakao(o,kind){
 if(preview||process.env.VERCEL_ENV!=='production'||!o.site)return false
 try{
  const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-tm',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await getVercelOidcToken()},body:JSON.stringify({op:'talkSend',sid:'',staff:'',p:{uid:o.uid,kind,key:o.receipt+'|'+kind+'|'+o.end,vars:{가게:o.shop||'내',시각:when(Date.parse(o.end)),번호:o.site}}}),signal:AbortSignal.timeout(40000)})
  return r.ok&&(await r.json()).ok===true
 }catch(e){console.warn('expiry kakao',String(e.message).slice(0,60));return false}
}
const mail=(o,kind)=>{const w=words(o,kind);return tellCustomer({to:o.email,...w,kind:'notice',url:o.site?'/maker.html#/edit/'+encodeURIComponent(o.site)+'/pay':'/projects.html'})}
export async function expiryNotices({now=Date.now(),send={mail,kakao}}={}){
 if(!awake(now))return {sent:0,night:true}
 if(!(await read()).value.orders.some(o=>due(o,now)))return {sent:0}
 // 먼저 보냈다고 적고 보낸다. 같은 안내가 두 번 가지 않는다
 const {list}=await change(s=>{
  const list=[]
  for(const o of s.orders){const kind=due(o,now);if(!kind||list.length>=30)continue
   o.told={...o.told,[kind]:o.trial.end};list.push({kind,receipt:o.receipt,uid:o.uid,email:o.email,shop:o.shop,site:o.site,price:o.quote?.price,end:o.trial.end,long:Date.parse(o.trial.end)-Date.parse(o.trial.start)>FREE_MS+HOUR})}
  return {list}
 })
 const R=await Promise.all(list.map(async o=>{const [m,k]=await Promise.all([send.mail(o,o.kind).catch(()=>false),send.kakao(o,o.kind).catch(()=>false)]);return {...o,mail:!!m,kakao:!!k}}))
 // 둘 다 못 보낸 것은 다음 차례에 다시 보낸다
 const lost=R.filter(x=>!x.mail&&!x.kakao)
 if(lost.length)await change(s=>{for(const x of lost){const o=s.orders.find(y=>y.receipt===x.receipt);if(o?.told?.[x.kind]===x.end)delete o.told[x.kind]}return {}})
 return {sent:R.length-lost.length,mail:R.filter(x=>x.mail).length,kakao:R.filter(x=>x.kakao).length,failed:lost.length}
}
