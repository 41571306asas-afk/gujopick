// 영업 링크부터 정산까지 로컬에서 확인하는 서버. 로컬 시험 DB(tests/sales.sh와 같은 구성)만 쓰고 외부 주소는 모두 막는다.
// 관리자 메뉴(admin-nav.js)는 빌드할 때 만들어지므로 PUBLIC에 빌드한 public 폴더를 넣는다.
// PUBLIC=빌드폴더/public PGHOST=/tmp PGPORT=5499 PGDATABASE=gp_sales_flow node --import ./qa/sales-stubs.mjs qa/sales-server.mjs
import https from 'node:https'
import fs from 'node:fs'
import {execFile} from 'node:child_process'
if(process.env.VERCEL)process.exit(1)
process.env.VERCEL_ENV='production'
const quote=v=>"'"+String(v).replaceAll("'","''")+"'"
const sql=q=>new Promise((ok,no)=>{const c=execFile('psql',['-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose'],{maxBuffer:3e7},(e,out,er)=>{if(!e)return ok(out.trim());const m=/ERROR:\s+(\w{5}): (.*)/.exec(er);no(Object.assign(Error(m?.[2]||er),{code:m?.[1]}))});c.stdin.end(q)})
const rpc=async(fn,args)=>JSON.parse(await sql('select public.'+fn+'('+args.map(a=>typeof a==='string'?quote(a):quote(JSON.stringify(a))+'::jsonb').join(',')+')')||'{}')
const edge={}
for(const name of ['gp-sales','gp-tm']){
 globalThis.Deno={serve:fn=>edge[name]=fn,env:{get:k=>k==='SUPABASE_URL'?'http://db.local':'local-only'}}
 await import('../supabase/functions/'+name+'/index.ts')
}
const json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json'}})
globalThis.fetch=async(url,o={})=>{
 url=String(url);const b=JSON.parse(o.body||'{}')
 try{
  if(url==='http://db.local/rest/v1/rpc/gp_sales')return json(await rpc('gp_sales',[b.op,b.p,b.sid,b.staff]))
  if(url==='http://db.local/rest/v1/rpc/gp_tm_v1')return json(await rpc('gp_tm_v1',[b.op,b.p,b.sid,b.staff]))
  const name=/^https:\/\/glwjgiqoozvvdztflwfp\.supabase\.co\/functions\/v1\/([a-z-]+)$/.exec(url)?.[1]
  if(edge[name])return await edge[name](new Request('http://edge.local/',{method:'POST',headers:{'content-type':'application/json'},body:o.body}))
  if(name==='gujopick')return json(await rpc('gp_call',[b.op,b.p,b.sid,'local']))
  if(name==='gujopick-kakao'){ // 카카오 서버 대신: 처음 온 사람은 가입표를, 가입하면 세션을 준다
   if(b.intent==='start')return json({url:'https://kauth.kakao.com/oauth/authorize?state='+b.state})
   if(b.intent==='login')return json({ticket:'a'.repeat(64)})
   if(b.intent==='signup')return json({session:(await rpc('gp_call',['register',{email:'k'+Date.now()+'@kakao.test',password:'x'.repeat(20),name:b.details.name,phone:b.details.phone,shopName:b.details.shopName},'','local'])).session})
  }
 }catch(e){return json({code:e.code,message:e.message},400)}
 throw Error('offline '+url)
}
const api={}
for(const f of ['tm','account','kakao'])api[f]=(await import('../api/'+f+'.js')).default
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css'}
https.createServer({key:fs.readFileSync(process.env.TLS_KEY),cert:fs.readFileSync(process.env.TLS_CERT)},async(req,res)=>{
 const u=new URL(req.url,'https://'+req.headers.host);let path=u.pathname
 const r=/^\/r\/([^/]+)$/.exec(path);if(r){path='/api/tm';u.searchParams.set('sale',r[1])}
 res.status=c=>{res.statusCode=c;return res};res.json=d=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(d))}
 const fn=/^\/api\/(\w+)$/.exec(path)?.[1]
 if(api[fn]){
  let raw='';for await(const c of req)raw+=c
  req.query=Object.fromEntries(u.searchParams);try{req.body=raw?JSON.parse(raw):undefined}catch{}
  return api[fn](req,res)
 }
 if(path==='/'){res.setHeader('Content-Type',types.html);return res.end('<!doctype html><title>메인</title><h1>구조픽 메인</h1>')}
 if(path==='/partner/my')path+='.html'
 const file=(process.env.PUBLIC||'public')+path
 if(/^(\/[\w-][\w.-]*)+$/.test(path)&&fs.existsSync(file)&&fs.statSync(file).isFile()){res.setHeader('Content-Type',types[path.split('.').at(-1)]||'application/octet-stream');return res.end(fs.readFileSync(file))}
 res.statusCode=404;res.end()
}).listen(Number(process.env.PORT||8443),'127.0.0.1',()=>console.log('ready'))
