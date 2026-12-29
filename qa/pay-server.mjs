// 카드 결제 화면 시험 서버. 메모리 저장소와 모의 페이플만 쓰고 외부로 나가지 않는다.
// PUBLIC=빌드폴더/public TLS_KEY=k.pem TLS_CERT=c.pem node qa/pay-server.mjs
import https from 'node:https'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
if(process.env.VERCEL)process.exit(1)
Object.assign(process.env,{GP_TEST_DB:':memory:',CRON_SECRET:'local',GP_QA_OWNER:createHash('sha256').update('boss@example.invalid').digest('hex')})
globalThis.fetch=async u=>{throw Error('offline '+u)}
const api={};for(const f of ['pay','projects','studio'])api[f]=(await import('../api/'+f+'.js')).default
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css'}
https.createServer({key:fs.readFileSync(process.env.TLS_KEY),cert:fs.readFileSync(process.env.TLS_CERT)},async(req,res)=>{
 const u=new URL(req.url,'https://'+req.headers.host),n=/^\/api\/(\w+)$/.exec(u.pathname)?.[1]
 res.status=c=>{res.statusCode=c;return res};res.json=d=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(d))};res.send=d=>res.end(d)
 if(api[n]){
  let raw='';for await(const c of req)raw+=c
  req.query=Object.fromEntries(u.searchParams);try{req.body=/json/.test(req.headers['content-type']||'')?JSON.parse(raw):Object.fromEntries(new URLSearchParams(raw))}catch{}
  return api[n](req,res)
 }
 let f=(process.env.PUBLIC||'public')+(u.pathname==='/'?'/index.html':u.pathname);if(!fs.existsSync(f)&&fs.existsSync(f+'.html'))f+='.html'
 if(!/^\/[\w./-]*$/.test(u.pathname)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type',types[f.split('.').at(-1)]||'application/octet-stream');res.end(fs.readFileSync(f))
}).listen(Number(process.env.PORT||8444),'127.0.0.1',()=>console.log('ready'))
