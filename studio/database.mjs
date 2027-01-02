import {initial,digest} from './workflow.mjs'
import {getVercelOidcToken} from '@vercel/oidc'
import {idOf} from './site/address.mjs'
let db
// 시험 저장소도 운영(studio/live.sql)과 같은 규칙을 따른다: 정해진 묶음만 저장, 줄 삭제 없음, 활동 기록은 내용이 곧 이름.
const steady=v=>Array.isArray(v)?v.map(steady):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,steady(v[k])])):v
export function liveRules(old,next){
 const out={wallet:{...old?.wallet}}
 for(const part of ['orders','creditOrders','files','audit']){
  const name=x=>part==='audit'?JSON.stringify(steady(x)):part==='files'?x.id:x.receipt
  const rows=new Map((old?.[part]||[]).map(x=>[name(x),x])),fresh=[]
  if(!Array.isArray(next[part]))throw Error('Live store: '+part)
  for(const x of next[part]){const k=name(x);if(!k)throw Error('Live store key: '+part);if(rows.has(k))rows.set(k,x);else{rows.set(k,x);fresh.push(k)}}
  const kept=[...rows].filter(([k])=>!fresh.includes(k)).map(x=>x[1]),added=fresh.map(k=>rows.get(k))
  out[part]=part==='audit'?[...kept,...added]:[...added,...kept]
 }
 for(const [k,v] of Object.entries(next.wallet||{})){if(!Number.isInteger(v)||v<0)throw Error('Live store wallet');out.wallet[k]=v}
 const codes=out.creditOrders.map(x=>x.bankCode).filter(Boolean);if(new Set(codes).size!==codes.length)throw Error('Live store bankCode')
 return out
}
async function local(op,b){
 if(!db){
  const {DatabaseSync}=await import('node:sqlite')
  db=new DatabaseSync(process.env.GP_TEST_DB||'/tmp/gp-studio-v1.sqlite')
  db.exec('PRAGMA busy_timeout=5000;CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, rev INTEGER, data TEXT);')
 }
 if(op==='remove'){db.prepare("DELETE FROM records WHERE id=?").run(b.id);return true}
 if(op==='read')return db.prepare('SELECT rev,data FROM records WHERE id=?').get(b.id)
 if(b.id==='state'){const row=db.prepare('SELECT data FROM records WHERE id=?').get('state');b={...b,data:JSON.stringify(liveRules(row&&JSON.parse(row.data),JSON.parse(b.data)))}}
 const stmt=b.rev===0?db.prepare('INSERT OR IGNORE INTO records VALUES(?,1,?)'):db.prepare('UPDATE records SET rev=rev+1,data=? WHERE id=? AND rev=?')
 return (b.rev===0?stmt.run(b.id,b.data):stmt.run(b.data,b.id,b.rev)).changes===1
}
export const preview=process.env.VERCEL_ENV==='preview'||(!process.env.VERCEL&&process.env.GP_TEST_DB)
export async function eraseLocalTrial(uid){
 if(process.env.VERCEL||process.env.GP_TEST_DB!==':memory:')throw Error('Only isolated test storage')
 const {purgeTrial}=await import('./membership.mjs')
 await read()
 db.exec('BEGIN IMMEDIATE')
 try{
  const row=db.prepare("SELECT data FROM records WHERE id='state'").get()
  const state=JSON.parse(row.data)
  const result=purgeTrial(state,uid)
  db.prepare("UPDATE records SET data=?,rev=rev+1 WHERE id='state'").run(JSON.stringify(state))
  db.prepare("DELETE FROM records WHERE (id LIKE 'session-%' OR id LIKE 'qa-%') AND json_extract(data,'$.user.id')=?").run(uid)
  db.exec('COMMIT')
  return result
 }catch(e){db.exec('ROLLBACK');throw e}
}
async function storage(op,b){
 if(!process.env.VERCEL&&process.env.GP_TEST_DB)return local(op,b)
 if(!preview&&process.env.VERCEL_ENV!=='production')throw Error('Invalid environment')
 // 문서 행(doc-)은 프리뷰에서 시험용 저장소의 qa- 이름을 빌려 쓴다. 운영은 gateway.ts 와 docs.sql 배포가 먼저 필요하다.
 if(preview&&b.id.startsWith('doc-'))b={...b,id:'qa-'+b.id.slice(4)}
 const url=preview&&(b.id==='state'||b.id.startsWith('img-'))?'https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-studio-ops-qa':preview?'https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-studio-preview':'https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-studio-live'
 if(!url||!url.startsWith('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/'))throw Error('Gateway unavailable')
 const token=await getVercelOidcToken()
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({op,...b}),redirect:'error',signal:AbortSignal.timeout(18000)})
 if(!r.ok)throw Error('Storage unavailable')
 return r.json()
}
export async function read(id='state'){
 const row=await storage('read',{id})
 return row?{rev:row.rev,value:JSON.parse(row.data)}:{rev:0,value:id==='state'?initial():null}
}
// 손님이 연 홈페이지의 주문 한 건만 읽는다. 전체 목록을 읽으면 고객이 늘수록 모든 홈페이지가 함께 느려지고 전송비가 든다.
// 서버 기능이나 함수가 아직 없는 곳(미리보기, 배포 순서가 어긋난 때)에서는 예전처럼 전체에서 찾는다.
export const siteOf=(orders,{key,host})=>orders.find(x=>x.kind==='service'&&(host?x.custom?.active&&x.custom.host===host||!!idOf(host)&&x.addrs?.includes(idOf(host)):x.trial?.key===key||x.publicKey===key))
export async function readSite({key,host}){
 if(process.env.VERCEL_ENV==='production')try{
  const row=await storage('read',{id:'site',...(host?{host}:{key})})
  if(row&&'order' in row)return row.order||undefined
 }catch{}
 return siteOf((await read()).value.orders,{key,host})
}
// 여러 사람이 같은 순간에 같은 문서를 저장하면 먼저 쓴 사람만 성공하고, 나머지는 다시 읽어 써야 한다.
// 같은 서버에 들어온 저장은 한 줄로 세워 서로 부딪치지 않게 하고, 다른 서버와 부딪치면 조금씩 다르게 쉬었다가 다시 한다.
const lanes=new Map()
function inLine(id,job){
 const mine=(lanes.get(id)||Promise.resolve()).then(job),tail=mine.then(()=>{},()=>{})
 lanes.set(id,tail);tail.then(()=>{if(lanes.get(id)===tail)lanes.delete(id)})
 return mine
}
export function change(fn,id='state'){
 const until=Date.now()+15000
 return inLine(id,async()=>{
  for(let i=0;i<6||Date.now()<until;i++){
   if(i)await new Promise(r=>setTimeout(r,Math.random()*Math.min(40*2**i,900)))
   const {value,rev}=await read(id)
   const result=fn(value)
   if(await storage('write',{id,rev,data:JSON.stringify(result.value??value)}))return result
  }
  throw Error('Busy')
 })
}
export async function saveImage(id,src){
 const ok=await storage('write',{id,rev:0,data:JSON.stringify(src)})
 if(!ok&&!(await read(id)).value)throw Error('Upload failed')
}
import {sweep} from './ops.mjs'
import {on as r2,drop} from './r2.mjs'
export async function cleanup(){
 let wipe=[]
 const {ids}=await change(s=>{const ids=sweep(s);wipe=s.orders.filter(o=>o.kind==='site'&&o.expired&&!o.wiped).map(o=>o.receipt).slice(0,20);for(const o of s.orders)if(wipe.includes(o.receipt))o.wiped=true;return {ids}})
 for(const id of wipe)for(const kind of ['site','leads','hits'])await change(()=>({value:{gone:new Date().toISOString()}}),'doc-'+digest(kind+'|'+id))
 const done=[]
 for(let i=0;i<ids.length;i+=5){
  await Promise.all(ids.slice(i,i+5).map(async id=>{
   if(/^img-[a-f0-9]{64}$/.test(id)&&await storage('remove',{id}).catch(()=>false))done.push(id)
   if(/^vid-[a-f0-9]{40}$/.test(id)&&r2()&&await drop('v/'+id.slice(4)+'.mp4').then(()=>true,()=>false))done.push(id) // 고객이 올린 영상은 R2에만 있다
  }))
 }
 if(done.length)await change(s=>{
  for(const f of s.files)if(f.removing&&done.includes(f.id)){f.deleted=new Date().toISOString();delete f.removing}
  return {}
 })
 return {removed:done.length,failed:ids.length-done.length}
}
