import {chromium} from 'playwright-core'
import fs from 'node:fs'
import http from 'node:http'
const root=process.argv[2]
const server=http.createServer((req,res)=>{
 let path=decodeURI(req.url.split('?')[0])
 if(path.startsWith('/api/')||path.startsWith('/@')){res.writeHead(200,{'content-type':'application/json'});res.end('{}');return}
 if(path.includes('..')){res.writeHead(400);res.end();return}
 let f=root+({'/':'/index.html','/me':'/me-service.html','/me/editor':'/me.html','/photo':'/booth.html'}[path]||path)
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()) f+=path.endsWith('/')?'index.html':'.html'
 if(!fs.existsSync(f)){res.writeHead(404);res.end();return}
 const mime={js:'text/javascript',css:'text/css',html:'text/html',woff2:'font/woff2',jpg:'image/jpeg',webp:'image/webp',png:'image/png'}
 res.writeHead(200,{'Content-Type':(mime[f.split('.').pop()]||'application/octet-stream')})
 fs.createReadStream(f).pipe(res)
}).listen(0,'127.0.0.1')
await new Promise(r=>server.once('listening',r))
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']})
const base='http://127.0.0.1:'+server.address().port
const paths=[...fs.readFileSync(root+'/sitemap.xml','utf8').matchAll(/<loc>https:\/\/gujopick.com([^<]+)/g)].map(m=>m[1])
const pathsCount=paths.length
let records=[]
async function worker(){
 const pg=await b.newPage({viewport:{width:390,height:844}})
 await pg.route('**/*',r=>r.request().url().startsWith(base)&&!['image','media','font'].includes(r.request().resourceType())?r.continue():r.abort())
 let errors=[]
 pg.on('pageerror',e=>errors.push(e.message.slice(0,80)))
 while(paths.length){
  let p=paths.shift()
  errors=[]
  try{
   const resp=await pg.goto(base+p,{waitUntil:'domcontentloaded',timeout:12000})
   await pg.waitForTimeout(p==='/'||p.startsWith('/me')||p==='/profile'||p==='/order.html'?450:75)
   const d=await pg.evaluate(()=>[document.title,document.querySelector('link[rel=canonical]')?.href,document.querySelectorAll('h1').length,document.body.innerText.trim().length,document.body.scrollWidth])
   records.push({p,status:resp.status(),d,errors})
  }catch(e){records.push({p,error:e.message.slice(0,100)})}
 }
 await pg.close()
}
await Promise.all([worker(),worker(),worker()])
if(records.length!==pathsCount||records.some(x=>x.error||x.status!==200||x.errors.length||!x.d[2]||x.d[1]!=='https://gujopick.com'+x.p))process.exitCode=1
console.log(records.length,records.filter(x=>x.error||x.status!==200||x.errors.length||!x.d[2]||x.d[1]!=='https://gujopick.com'+x.p||x.d[4]>391).slice(0,10))
await b.close();server.close()
