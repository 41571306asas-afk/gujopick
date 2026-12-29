import {createPrivateKey,createPublicKey,sign} from 'node:crypto'
import {check,digest} from './workflow.mjs'
import {cycle} from './cycles.mjs'
import {started} from './site/plans.mjs'
import {record} from './ops.mjs'
const base=v=>Buffer.from(JSON.stringify(v)).toString('base64url')
export function settings(){
 if(process.env.VERCEL_ENV!=='production'||process.env.GP_PUSH!=='enabled'||!process.env.GP_VAPID_KEY)return null
 try{
 const key=createPrivateKey(process.env.GP_VAPID_KEY.replaceAll('\\n','\n'))
 const {x,y,crv}=createPublicKey(key).export({format:'jwk'})
 if(crv!=='P-256')return null
 return {key,pub:Buffer.concat([Buffer.from([4]),Buffer.from(x,'base64url'),Buffer.from(y,'base64url')]).toString('base64url')}
 }catch{console.warn("Push configuration unavailable");return null}
}
function endpoint(value){
 const u=new URL(value)
 check(['https://fcm.googleapis.com','https://updates.push.services.mozilla.com','https://web.push.apple.com'].includes(u.origin)&&!u.username&&!u.password&&u.href.length<2000&&u.pathname.length>8,'지원하지 않는 알림 주소입니다.',400)
 return u
}
export function subscribe(s,u,value,remove){
 const address=endpoint(value).href,receipt='notify-'+digest(address)
 let row=s.orders.find(x=>x.receipt===receipt)
 if(remove){
  if(row&&row.uid===u.id)row.address=''
  return {}
 }
 if(!row){
  check(s.orders.filter(x=>x.kind==='device'&&x.uid===u.id&&x.address).length<6)
  row={kind:'device',receipt,photos:[]}
  s.orders.push(row)
 }
 Object.assign(row,{address,uid:u.id,admin:u.role==='owner'})
 return {}
}
export async function dispatch(value,key,send=fetch){
 const url=endpoint(value)
 const unsigned=base({alg:'ES256',typ:'JWT'})+'.'+base({aud:url.origin,exp:Math.floor(Date.now()/1000)+1800,sub:'https://gujo.me/'})
 const token=unsigned+'.'+sign('sha256',Buffer.from(unsigned),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')
 const {x,y}=createPublicKey(key).export({format:'jwk'})
 const pub=Buffer.concat([Buffer.from([4]),Buffer.from(x,'base64url'),Buffer.from(y,'base64url')]).toString('base64url')
 const r=await send(url,{method:'POST',redirect:'error',headers:{TTL:'600',Authorization:'vapid t='+token+', k='+pub},signal:AbortSignal.timeout(3500)})
 return r.status
}
export async function broadcast(s,uid,admins){
 const cfg=settings()
 if(!cfg)return []
 const devices=s.orders.filter(e=>e.kind==='device'&&e.address&&(admins?e.admin:e.uid===uid))
 return Promise.all(devices.map(async e=>({receipt:e.receipt,status:await dispatch(e.address,cfg.key).catch(()=>0)})))
}
export function reminders(s,today){
 const ids=[]
 for(const o of s.orders.filter(x=>x.kind==='service'&&x.plan)){
  const z=cycle(o,today)
  if(!z||o.plan.stop||z.left>7||!started(o,today))continue
  const tag=z.left<0?'미납 · 만료':z.left===0?'오늘 만료':'갱신 예정'
  const k='cycle:'+o.receipt+':'+z.end+':'+tag
  if(s.audit.some(x=>x.key===k))continue
  record(s,{id:'system'},o,'서비스 · '+tag,0,z.end,k)
  ids.push(o.uid)
 }
 return {ids:[...new Set(ids)]}
}
