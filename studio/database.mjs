import {initial,digest} from './workflow.mjs'
import {getVercelOidcToken} from '@vercel/oidc'
let db
async function local(op,b){
 if(!db){
  const {DatabaseSync}=await import('node:sqlite')
  db=new DatabaseSync(process.env.GP_TEST_DB||'/tmp/gp-studio-v1.sqlite')
  db.exec('PRAGMA busy_timeout=5000;CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, rev INTEGER, data TEXT);')
 }
 if(op==='remove'){db.prepare("DELETE FROM records WHERE id=?").run(b.id);return true}
 if(op==='read')return db.prepare('SELECT rev,data FROM records WHERE id=?').get(b.id)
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
export async function change(fn,id='state'){
 for(let i=0;i<10;i++){
  const {value,rev}=await read(id)
  const result=fn(value)
  if(await storage('write',{id,rev,data:JSON.stringify(result.value??value)}))return result
  // Only retry a rejected compare-and-swap. Never replay an ambiguous network failure.
  if(i<9)await new Promise(done=>setTimeout(done,Math.floor(Math.random()*Math.min(600,40*2**i))))
 }
 throw Error('Busy')
}
export async function saveImage(id,src){
 const ok=await storage('write',{id,rev:0,data:JSON.stringify(src)})
 if(!ok&&!(await read(id)).value)throw Error('Upload failed')
}
import {sweep} from './ops.mjs'
export async function cleanup(){
 let wipe=[]
 const {ids}=await change(s=>{const ids=sweep(s);wipe=s.orders.filter(o=>o.kind==='site'&&o.expired&&!o.wiped).map(o=>o.receipt).slice(0,20);for(const o of s.orders)if(wipe.includes(o.receipt))o.wiped=true;return {ids}})
 for(const id of wipe)for(const kind of ['site','leads'])await change(()=>({value:{gone:new Date().toISOString()}}),'doc-'+digest(kind+'|'+id))
 const done=[]
 for(let i=0;i<ids.length;i+=5){
  await Promise.all(ids.slice(i,i+5).map(async id=>{
   if(/^img-[a-f0-9]{64}$/.test(id)&&await storage('remove',{id}).catch(()=>false))done.push(id)
  }))
 }
 if(done.length)await change(s=>{
  for(const f of s.files)if(f.removing&&done.includes(f.id)){f.deleted=new Date().toISOString();delete f.removing}
  return {}
 })
 return {removed:done.length,failed:ids.length-done.length}
}
