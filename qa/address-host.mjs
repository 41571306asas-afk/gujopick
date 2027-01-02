// 시험용 고객 주소 서버: *.gujo.me 는 customer-host/api/site.js 를 그대로 돌리고, gujo.me 는 시험 서버로 넘긴다.
// 실행: TLS_KEY=k.pem TLS_CERT=c.pem node qa/address-host.mjs 4443 http://localhost:4173   크롬은 --host-resolver-rules 로 이 서버에 붙인다(qa/address.py)
import fs from 'node:fs'
import https from 'node:https'
const port=Number(process.argv[2]||4443),to=process.argv[3]||'http://localhost:4173',real=globalThis.fetch
globalThis.fetch=(u,o)=>real(String(u).replace(/^https:\/\/(www\.)?gujo(pick\.com|\.me)/,to),o)
const {default:site}=await import('../customer-host/api/site.js')
// customer-host/vercel.json 의 넘겨주기 규칙도 똑같이 따른다
const rules=JSON.parse(fs.readFileSync(new URL('../customer-host/vercel.json',import.meta.url))).rewrites.filter(r=>/^https:/.test(r.destination)).map(r=>new RegExp('^/('+r.source.slice('/:file('.length,-1)+')$'))
https.createServer({key:fs.readFileSync(process.env.TLS_KEY),cert:fs.readFileSync(process.env.TLS_CERT)},async(q,r)=>{
 const parts=[];for await(const c of q)parts.push(c);const body=Buffer.concat(parts)
 if(/^(www\.)?gujo(\.me|pick\.com)$/.test(q.headers.host)||rules.some(r=>r.test(q.url.split('?')[0]))){
  const h={...q.headers,host:new URL(to).host};delete h['content-length'];delete h.connection;if(h.origin?.startsWith('https://gujo'))h.origin=to
  const x=await real(to+q.url,{method:q.method,headers:h,...(['GET','HEAD'].includes(q.method)?{}:{body}),redirect:'manual'}).catch(()=>null);if(!x){r.writeHead(502);return r.end()}
  const o={};x.headers.forEach((v,k)=>{if(!['content-encoding','content-length','transfer-encoding','connection','set-cookie'].includes(k))o[k]=v});const c=x.headers.getSetCookie();if(c.length)o['set-cookie']=c
  r.writeHead(x.status,o);return r.end(Buffer.from(await x.arrayBuffer()))
 }
 q.body=body.toString();const res={setHeader:(k,v)=>r.setHeader(k,v),status(c){r.statusCode=c;return this},redirect(c,l){r.writeHead(c,{Location:l});r.end()},end:x=>r.end(x)}
 try{await site(q,res)}catch(e){console.error('site',e.message);if(!r.headersSent)r.writeHead(502);r.end()}
}).listen(port,()=>console.log('address host',port))
