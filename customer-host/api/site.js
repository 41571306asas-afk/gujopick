import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
// Dedicated tenant host. Never forward customer cookies or expose account endpoints.
export default async function site(req,res){
 const host=req.headers.host, path=req.url.split('?')[0]
 res.setHeader('Cache-Control','private,no-store')
 const lead=path==='/lead'&&['POST','OPTIONS'].includes(req.method)
 if(req.method!=='GET'&&!lead||!/^[a-z0-9.-]+$/.test(host))return res.status(404).end()
 const url=new URL('https://gujopick.com/api/projects')
 url.searchParams.set('website',host)
 if(/^\/(?:velora-libs\.js|forge13\.mp4|g63-mobile\.mp4|assets\/supercar-[a-z0-9-]+\.(?:glb|mp4)|dealer\/cars\/\d+\/[a-z0-9_-]+\.(?:json|webp|png))$/.test(path)){url.pathname=path;url.search=''}
 else if(/^\/bike\/img\/ride-[lp](?:-[01])?\.(?:webp|mp4)$/.test(path)||/^\/(?:site-color|wear-(?:mono|hood|used|knit|tailor|denim))\.js$/.test(path)||/^\/wear\/p\/[a-z0-9_-]+\.webp$/i.test(path)||/^\/frame-(0[1-9]|1[0-6])\.js$/.test(path)||['/assets/index-j7k4jy51.css','/customer-layout.js','/industry-motion.js','/photo-motion.js'].includes(path)){url.pathname=path;url.search=''}
 else if(lead)url.searchParams.set('lead','host')
 else if(/^\/tpl\/media\/[a-z0-9-]+\.webp$/.test(path)){url.pathname=path;url.search=''}
 else if(path==='/sitemap.xml')url.searchParams.set('map','1')
 else if(/^\/image\/[a-z0-9]+$/.test(path))url.searchParams.set('asset',path.slice(7))
 else if(path==='/robots.txt')return res.setHeader('Content-Type','text/plain').end('User-agent: *\nAllow: /\nSitemap: https://'+host+'/sitemap.xml')
 else if(path!=='/')return res.status(404).end()
 // Preserve video seeking without buffering a complete 20 MB clip in the tenant proxy.
 const media=!url.search&&/\.(mp4|glb)$/.test(path)
 const range=media&&req.headers.range
 if(range&&!/^bytes=(?:[0-9]{1,15}-[0-9]{0,15}|-[0-9]{1,15})$/.test(range))return res.status(416).end()
 const r=await fetch(url,{method:lead?req.method:'GET',...(lead&&req.method==='POST'?{headers:{'Content-Type':'text/plain'},body:typeof req.body==='string'?req.body:JSON.stringify(req.body??{})}:{}),...(range?{headers:{Range:range}}:{}),redirect:'error',signal:AbortSignal.timeout(media?60000:12000)})
 for(const key of ['content-type','content-security-policy','x-robots-tag','referrer-policy','x-content-type-options','access-control-allow-origin'])if(r.headers.has(key))res.setHeader(key,r.headers.get(key))
 if(media&&r.body){
  for(const key of ['accept-ranges','content-range','etag','last-modified'])if(r.headers.has(key))res.setHeader(key,r.headers.get(key))
  if(!r.headers.has('content-encoding')&&r.headers.has('content-length'))res.setHeader('content-length',r.headers.get('content-length'))
  res.status(r.status)
  return pipeline(Readable.fromWeb(r.body),res)
 }
 return res.status(r.status).end(Buffer.from(await r.arrayBuffer()))
}
