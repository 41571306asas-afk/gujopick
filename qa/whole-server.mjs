// 파트너, 가게 사장님, 가게 손님, 구조픽이 함께 쓰는 길을 한 번에 확인하는 서버. 운영과 같은 서버 코드와 같은 DB 함수를 로컬 시험 DB에 붙인다. 외부 주소는 모두 막는다.
// 빌드한 폴더에서 띄운다: PGHOST=/tmp PGPORT=5499 PGDATABASE=gp_whole TLS_KEY=.. TLS_CERT=.. node --import ./qa/whole-stubs.mjs qa/whole-server.mjs
import https from 'node:https'
import fs from 'node:fs'
import {execFile} from 'node:child_process'
if(process.env.VERCEL||!/^(\/|localhost$|127\.)/.test(process.env.PGHOST||''))process.exit(1)
process.env.VERCEL_ENV='production'
const quote=v=>v==null?'null':"'"+String(v).replaceAll("'","''")+"'"
const sql=q=>new Promise((ok,no)=>{const c=execFile('psql',['-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose'],{maxBuffer:2e8},(e,out,er)=>{if(!e)return ok(out.trim());const m=/ERROR:\s+(\w{5}): (.*)/.exec(er);no(Object.assign(Error(m?.[2]||er),{code:m?.[1]}))});c.stdin.end(q)})
const rpc=async(fn,args)=>JSON.parse(await sql('select public.'+fn+'('+args.map(a=>typeof a==='string'?quote(a):typeof a==='number'?a:a==null?'null':quote(JSON.stringify(a))+'::jsonb').join(',')+')')||'null')
const edge={},images=new Map(),mail=[]
for(const name of ['gp-sales','gp-tm']){globalThis.Deno={serve:fn=>edge[name]=fn,env:{get:k=>k==='SUPABASE_URL'?'http://db.local':'local-only'}};await import('../supabase/functions/'+name+'/index.ts')}
const json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json'}})
// 고객 저장소(studio/gateway.ts)와 같은 일
async function store({id,op,rev,data,key,host}){
 if(id==='bank')return {rev:1,data:JSON.stringify({bank:'시험은행',account:'000-000',holder:'구조픽'})}
 if(id==='site')throw Error('no site function')
 if(id==='state')return rpc('gp_studio_live_store',[op==='write'?'write':'read',rev??0,op==='write'?JSON.parse(data):null])
 if(id.startsWith('doc-')){if(op==='read'){const r=await sql('select json_build_object(\'rev\',rev,\'body\',body) from public.gp_studio_docs where id='+quote(id));if(!r)return null;const x=JSON.parse(r);return {rev:x.rev,data:JSON.stringify(x.body)}}return (await sql('select public.gp_studio_doc_write('+quote(id)+','+rev+','+quote(data)+'::jsonb)'))==='t'}
 if(op==='remove')return images.delete(id);if(op==='read')return images.has(id)?{rev:1,data:images.get(id)}:null;if(images.has(id))return false;images.set(id,data);return true
}
globalThis.fetch=async(url,o={})=>{
 url=String(url);const b=JSON.parse(o.body||'{}')
 try{
  if(url==='http://db.local/rest/v1/rpc/gp_sales')return json(await rpc('gp_sales',[b.op,b.p,b.sid,b.staff]))
  if(url==='http://db.local/rest/v1/rpc/gp_tm_v1')return json(await rpc('gp_tm_v1',[b.op,b.p,b.sid,b.staff]))
  const name=/^https:\/\/glwjgiqoozvvdztflwfp\.supabase\.co\/functions\/v1\/([a-z-]+)$/.exec(url)?.[1]
  if(edge[name])return await edge[name](new Request('http://edge.local/',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer local'},body:o.body}))
  if(name==='gp-studio-live')return json(await store(b))
  if(name==='gujopick'&&['getViewerAccess','getMyPage'].includes(b.op)){const r=await sql("select json_build_object('id',m.id,'email',m.email,'name',m.name,'shopName',m.shop,'phone',m.phone,'owner',m.owner,'role',case when m.owner then 'owner' else 'customer' end,'isActive',true) from gp.sessions s join gp.members m on m.id=s.member where s.digest=extensions.digest("+quote(b.sid||'')+",'sha256') and s.expires>now()");const u=r&&JSON.parse(r);return json({user:u||null,isOwner:!!u?.owner,...(b.op==='getMyPage'?Object.fromEntries(['applications','contracts','payments','customers','revisions','revisionRequests','reports','performanceRecords','metrics','activities'].map(k=>[k,[]])):{})})}
  if(name==='gujopick')return json(await rpc('gp_call',[b.op,b.p,b.sid||'','local']))
  if(name==='gp-mail'){mail.push(b);return json({ok:true,id:'local'})}
 }catch(e){if(process.env.LOUD)console.error(name_(url),b.id||b.op,e.message);return json({code:e.code,message:e.message},400)}
 throw Error('offline '+url)
}
const name_=u=>u.split('/').at(-1)
const api={};for(const f of fs.readdirSync('api'))if(/^[a-z][\w-]*\.js$/.test(f))try{api[f.slice(0,-3)]=(await import('../api/'+f)).default}catch(e){console.log('skip',f,e.message.slice(0,80))}
const C=JSON.parse(fs.readFileSync('vercel.json')).rewrites.filter(r=>!r.has||r.has.every(h=>h.type==='host'&&h.value==='gujo.me')).filter(r=>!/^\/:handle|^\/@/.test(r.source)).map(r=>{const k=[];return [new RegExp('^'+r.source.replace(/\./g,'\\.').replace(/:([a-zA-Z]+)(\([^()]*\))?(\*)?/g,(_,n,g,s)=>{k.push(n);return s?'(.*)':g||'([^/]+)'})+'$'),k,r.destination]})
const T={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',webp:'image/webp',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'}
https.createServer({key:fs.readFileSync(process.env.TLS_KEY),cert:fs.readFileSync(process.env.TLS_CERT)},async(req,res)=>{
 const u=new URL(req.url,'https://'+req.headers.host);let path=decodeURIComponent(u.pathname)
 if(path==='/qa/mail'){res.setHeader('content-type','application/json');return res.end(JSON.stringify(mail))}
 const file=p=>{const f='public'+p;return !p.includes('..')&&fs.existsSync(f)&&fs.statSync(f).isFile()?f:fs.existsSync(f+'/index.html')?f+'/index.html':null}
 let f=path==='/'?'public/_service/root/index.html':file(path);if(path==='/'&&!fs.existsSync(f))f='public/index.html'
 if(!f)for(const [rx,k,to] of C){const m=rx.exec(path);if(m){let d=to;k.forEach((n,i)=>d=d.replace(':'+n+'*',m[i+1]).replace(':'+n,encodeURIComponent(m[i+1])));const x=new URL(d,'https://x');path=x.pathname;for(const [a,b] of x.searchParams)u.searchParams.set(a,b);f=path.startsWith('/api/')?null:file(path);break}}
 if(f){res.setHeader('Content-Type',T[f.split('.').at(-1)]||'application/octet-stream');return res.end(fs.readFileSync(f))}
 const fn=api[/^\/api\/([\w-]+)$/.exec(path)?.[1]];if(!fn){res.statusCode=404;return res.end('not found')}
 res.status=c=>{res.statusCode=c;return res};res.json=d=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(d));return res};res.send=v=>{if(!res.getHeader('content-type'))res.setHeader('Content-Type',typeof v==='string'?T.html:'application/octet-stream');res.end(v);return res};res.redirect=(c,to)=>{res.statusCode=to?c:307;res.setHeader('Location',to||c);res.end()}
 const L=[];for await(const c of req)L.push(c);const raw=Buffer.concat(L).toString();req.query=Object.fromEntries(u.searchParams);req.body=raw;if(/json/.test(req.headers['content-type']||''))try{req.body=JSON.parse(raw)}catch{}else if(/urlencoded/.test(req.headers['content-type']||''))req.body=Object.fromEntries(new URLSearchParams(raw))
 try{await fn(req,res)}catch(e){console.error(path,e);if(!res.headersSent)res.status(500).json({error:String(e.message)})}
}).listen(Number(process.env.PORT||8443),'127.0.0.1',()=>console.log('ready'))
