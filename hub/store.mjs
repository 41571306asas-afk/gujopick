// 플랫폼 저장소. 플랫폼 하나(hub)의 줄을 (hub, 종류 t, 이름 id) 로 둔다. 운영은 Supabase 의 gp-hub 함수, 시험은 기억 장치를 쓴다.
// 일 하나(op)는 한 묶음이다. 읽은 줄의 번호(rev)를 기억했다가 쓸 때 모두 그대로인지 확인하고, 하나라도 바뀌었으면 처음부터 다시 한다.
// 그래서 두 사람이 같은 순간에 눌러도 견적이 두 번 골라지거나 재고가 맞지 않는 일이 없다.
import {getVercelOidcToken} from '@vercel/oidc'
import {has,dayOf} from './app/core.js'
// 찾을 때 쓰는 칸. 여기 없는 칸으로는 찾지 않는다(db/hub.sql 의 k 열)
export const KEYS={members:['email','vid'],logins:['member'],vendors:['state','owner','biz'],requests:['user','state','field'],quotes:['req','vendor','user','state'],deals:['user','vendor','req','state','type','field','m','day','fighting'],rooms:['user','vendor'],msgs:['room'],reviews:['vendor','item','field','user'],posts:['type','field','vendor','user','tagi'],comments:['post','user'],likes:['post','user'],items:['vendor','type','field'],notices:['to','seen'],reports:['user','state'],asks:['to','state'],news:[],bills:['vendor','m','state'],sess:['u'],links:['u'],pend:[],pics:['by'],hubs:['owner','state','kind'],pays:['hub'],files:['by','deal'],staff:['uid']}
export const keysOf=(t,x)=>{const o={};for(const k of KEYS[t]||[]){const v=k==='fighting'?!!x.fight:k==='day'?x.day??x.data?.day:x[k];if(v!==undefined&&v!==null&&v!=='')o[k]=v}return o}
export const preview=process.env.VERCEL_ENV==='preview'||!process.env.VERCEL
const local=!process.env.VERCEL
// ---- 시험용. 한 프로세스 안의 기억 장치지만 운영 함수와 같은 규칙으로 움직인다
const mem=new Map(),K=(h,t,id)=>h+'\u0001'+t+'\u0001'+id
export const memAll=()=>mem
function readLocal(h,q){
 const rows=t=>{const p=h+'\u0001'+t+'\u0001',o=[];for(const [k,v] of mem)if(k.startsWith(p))o.push(v);return o}
 return q.map(x=>{
  if(x.o==='get'){const v=mem.get(K(h,x.t,x.id));return v?{rev:v.rev,body:structuredClone(v.body)}:null}
  const L=rows(x.t).filter(v=>Object.entries(x.w||{}).every(([a,b])=>Array.isArray(b)?b.every(y=>v.k[a]?.includes(y)):v.k[a]===b))
  if(x.o==='count')return L.length
  if(x.o==='sum')return L.reduce((n,v)=>n+(+v.body[x.f]||0),0)
  if(x.o==='days'){const o={};for(const v of L)if(v.at>=x.s){const d=dayOf(v.at);o[d]=(o[d]||0)+1}return o}
  return L.filter(v=>!x.b||v.at<x.b).sort((a,b)=>(b.at-a.at)*(x.a?-1:1)).slice(0,x.n||500).map(v=>({rev:v.rev,body:structuredClone(v.body)}))
 })
}
function commitLocal(h,reads,writes){
 for(const r of [...reads,...writes])if((mem.get(K(h,r.t,r.id))?.rev||0)!==r.rev)return false
 for(const w of writes){const k=K(h,w.t,w.id);if(w.body===null)mem.delete(k);else mem.set(k,{rev:w.rev+1,at:w.at||0,k:w.k,body:structuredClone(w.body)})}
 return true
}
async function remote(p){
 const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-hub',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await getVercelOidcToken()},body:JSON.stringify(p),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('Hub storage '+r.status)
 return r.json()
}
const doRead=async(h,q)=>local?readLocal(h,q):(await remote({op:'read',h,q})).r
const doCommit=async(h,reads,writes)=>local?commitLocal(h,reads,writes):(await remote({op:'commit',h,reads,writes})).ok===true
export const HUB=/^(?:_|[a-z0-9]{6,24})$/
// 일 한 묶음 동안 쓰는 저장소. 같은 순간에 부른 읽기는 모아서 한 번에 다녀온다
// sure: 한 번 부딪혀 다시 하는 중이면, 읽지 않고 쓰는 줄도 먼저 읽어 번호를 맞춘다
export function unit(h,sure=false){
 if(!HUB.test(h))throw Error('hub')
 const seen=new Map(),wrote=new Map(),key=(t,id)=>t+'\u0001'+id;let wait=[],set=false
 const flush=async()=>{const L=wait;wait=[];set=false;try{for(let i=0;i<L.length;i+=200){const part=L.slice(i,i+200),r=await doRead(h,part.map(x=>x.q));part.forEach((x,n)=>x.ok(r[n]))}}catch(e){L.forEach(x=>x.no(e))}}
 const ask=q=>new Promise((ok,no)=>{wait.push({q,ok,no});if(!set){set=true;setImmediate(flush)}})
 const inflight=new Map()
 async function fetchRow(t,id){const k=key(t,id);if(seen.has(k))return;if(!inflight.has(k))inflight.set(k,ask({o:'get',t,id}).then(v=>{if(!seen.has(k))seen.set(k,{rev:v?.rev||0,body:v?.body||null,got:true});else seen.get(k).got=true}));await inflight.get(k)}
 const okId=id=>typeof id==='string'&&id.length>0&&id.length<120
 const mine=t=>[...wrote.values()].filter(x=>x.t===t)
 const check=(t,w)=>{for(const k in w)if(!(KEYS[t]||[]).includes(k))throw Error('찾을 수 없는 칸 '+t+'.'+k)}
 const db={
  async get(t,id){id=String(id??'');if(!okId(id))return null;const k=key(t,id);if(wrote.has(k)){const b=wrote.get(k).body;return b?structuredClone(b):null}await fetchRow(t,id);const s=seen.get(k);s.got=true;return s.body?structuredClone(s.body):null},
  async list(t,w={},{n=500,before,asc}={}){check(t,w);const r=await ask({o:'list',t,w,n,...(before?{b:before}:{}),...(asc?{a:1}:{})}),out=new Map();for(const v of r){const k=key(t,v.body.id);if(!seen.has(k))seen.set(k,{rev:v.rev,body:v.body});out.set(v.body.id,seen.get(k).body)}
   for(const x of mine(t)){if(x.body&&has(x.body,w)&&(!before||x.body.at<before))out.set(x.id,x.body);else out.delete(x.id)}
   return [...out.values()].filter(Boolean).sort((a,b)=>((b.at||0)-(a.at||0))*(asc?-1:1)).slice(0,n).map(x=>structuredClone(x))},
  async put(t,v){const id=String(v.id);if(!okId(id))throw Error('id');if(sure)await fetchRow(t,id);wrote.set(key(t,id),{t,id,body:structuredClone(v)});return v},
  async del(t,id){id=String(id);await fetchRow(t,id);wrote.set(key(t,id),{t,id,body:null})},
  async count(t,w={}){check(t,w);let n=await ask({o:'count',t,w});for(const x of mine(t)){await fetchRow(t,x.id);const was=seen.get(key(t,x.id)).body;n+=(x.body&&has(x.body,w)?1:0)-(was&&has(was,w)?1:0)}return n},
  async sum(t,w,f){check(t,w);return Number(await ask({o:'sum',t,w,f}))},
  async days(t,s){return ask({o:'days',t,w:{},s})}
 }
 async function commit(){
  if(!wrote.size)return true
  const writes=[...wrote.values()].map(x=>({t:x.t,id:x.id,rev:seen.get(key(x.t,x.id))?.rev||0,body:x.body,at:Math.round(x.body?.at||0),k:x.body?keysOf(x.t,x.body):{}})).filter(w=>w.body||w.rev)
  const reads=[...seen].filter(([k,v])=>v.got&&!wrote.has(k)&&!k.startsWith('conf\u0001')).map(([k,v])=>{const [t,id]=k.split('\u0001');return {t,id,rev:v.rev}})
  return doCommit(h,reads,writes)
 }
 return {db,commit,wrote}
}
// fn 이 던진 거절은 아무것도 쓰지 않고 그대로 나간다. 다른 사람이 먼저 바꿨으면 새로 읽고 다시 한다
export async function run(h,fn){
 for(let i=0;i<9;i++){const u=unit(h,i>0),r=await fn(u.db);if(await u.commit())return {r,wrote:u.wrote};await new Promise(z=>setTimeout(z,8+Math.random()*30*(i+1)))}
 throw Object.assign(Error('지금 이용하는 사람이 많아요. 잠시 뒤에 다시 해 주세요.'),{code:503})
}
