import {createInterface} from 'node:readline'
import {randomUUID} from 'node:crypto'
import {pathToFileURL} from 'node:url'
if(process.env.VERCEL)process.exit(1)
process.env.GP_TEST_DB=':memory:'
global.fetch=()=>{throw Error('offline')}
const mod=f=>import(pathToFileURL(process.cwd()+'/'+f))
const {default:account}=await mod('api/account.js'),{default:projects}=await mod('api/projects.js')
const {change}=await mod('studio/database.mjs'),{digest}=await mod('studio/workflow.mjs')
const {default:studio}=await mod('api/studio.js')
const {default:tm}=await mod('api/tm.js')
const clients={}
async function request(who,body,fn){
 let status=200,d,type,csp
 const res={setHeader(k,v){if(k==='Content-Security-Policy')csp=v;if(k==='Content-Type')type=v;if(k==='Set-Cookie')clients[who]=v.split(';')[0]},status(v){status=v;return this},send(buf){if(body.trial&&!body.asset){d={html:buf,csp};return}d={pdf:buf.toString("base64"),type}},json(value){d=value}}
 await fn({headers:{origin:'https://desk.local',host:'desk.local','content-type':'application/json',cookie:clients[who]||''},method:body.trial||body.op==='image'?'GET':'POST',query:body,body},res)
 return {status,d}
}
for(const who of ['owner','customer','other']){
 const r=await request(who,{op:'register',p:{email:who+'@example.invalid',password:randomUUID()}},account)
 if(r.status!==200)throw Error('registration')
}
await change(s=>{s.user.role='owner';return {}},'session-'+digest(clients.owner.split('=')[1]))
for await(const row of createInterface({input:process.stdin})){
 const {who,b}=JSON.parse(row)
 console.log(JSON.stringify(await request(who,b,['image','file'].includes(b.op)?studio:b.op==='submit'?account:b.op?tm:projects)))
}
