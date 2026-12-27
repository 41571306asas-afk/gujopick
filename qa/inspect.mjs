import {change,preview} from '../studio/database.mjs'
import account from '../api/account.js'
import projects from '../api/projects.js'
import {randomUUID} from 'node:crypto'
import fs from 'node:fs'
if(!preview||process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='preview/unified-studio-1228')throw Error('preview only')
const key=n=>'qa-abb041ef'+process.env.VERCEL_GIT_COMMIT_SHA+String(n).padStart(16,'0')
export async function record(n,value){
 await change(()=>({value}),key(n))
}
export async function exercise(){
 let cookie='',steps=[],stage=''
 const send=async(fn,body,trial)=>{
  stage=body?.op||body?.action||'trial'
  let result,status=200
  const res={setHeader(k,v){if(k.toLowerCase()==='set-cookie')cookie=v.split(';')[0]},status(n){status=n;return this},json(v){result=v},send(v){result=v},end(v){result=v}}
  await fn({method:trial?'GET':'POST',headers:{host:process.env.VERCEL_URL,origin:'https://'+process.env.VERCEL_URL,cookie:trial?'':cookie,'content-type':'application/json'},query:trial?{trial}:{},body},res)
  if(status!==200)throw Error(String(status))
  steps.push(stage);return result
 }
 const person={email:randomUUID()+'@example.invalid',password:randomUUID()}
 const login=op=>send(account,{op,p:person})
 const run=(action,data={})=>send(projects,{action,token:randomUUID(),...data})
 const visit=async(k,str)=>{if(!k||!String(await send(projects,null,k)).includes(str))throw Error('content mismatch')}
 try{
  await record(0,{steps})
  await login('register')
  const profile={shop:'비교검증',representative:'시험',phone:'01000000000',registration:'000'+String(Date.now()).slice(-7),industry:'바이크',template:'bike',items:'시티 | 120만원 | 안내 | 2025 | 1250 | 125'}
  const {id}=await run('selfPublish',{profile,consent:true})
  const row=async()=> (await run('list')).rows.find(x=>x.id===id||x.receipt===id)
  const a=await row(),k=a.trial.key
  await visit(k,'시티')
  await login('logout');await login('login')
  await run('selfEdit',{profile:{...profile,items:'로드 | 150만원 | 예시 | 2026 | 1000 | 400'},id,version:(await row()).version,consent:true})
  await visit(k,'로드')
  steps.push('bike-pass')
  const info={shop:'시험전자',owner:'시험대표',registration:'001'+profile.registration.slice(3),phone:'0200000000',address:'서울 중구',hours:'평일 10시'}
  const s=await run('site.create',{template:'mall',industry:'중고폰 매입',info})
  const open=()=>run('site.open',{id:s.id})
  const publish=rev=>run('site.publish',{id:s.id,rev,consent:true})
  const p=await publish((await open()).rev)
  await visit(p.order.key,info.shop)
  await login('logout');await login('login')
  const o=await open(),doc=o.draft;doc.sections[0].d.title='다시 확인한 견적'
  const save=await run('site.save',{id:s.id,rev:o.rev,doc})
  await publish(save.rev);await visit(p.order.key,doc.sections[0].d.title)
  steps.push('mall-pass')
 }catch(e){steps.push(stage+' failed '+(/^(\d{3}|content mismatch)$/.test(e.message)?e.message:'flow'))}
 finally{if(cookie)await login('logout').catch(()=>{});await record(0,{steps})}
}
export async function archive(dir){
 const rows=JSON.parse(fs.readFileSync('public/qa-results.json'))
 await record(1,{rows})
 for(let n=0;n<rows.length;n+=4){
  const group=rows.slice(n,n+4).map(([id,w])=>[id,w,...[0,1].map(i=>{const file=dir+'/'+id+'-'+w+'-'+i+'.jpg';return fs.existsSync(file)?fs.readFileSync(file,'base64'):''})])
  await record(2+n/4,{group})
 }
}