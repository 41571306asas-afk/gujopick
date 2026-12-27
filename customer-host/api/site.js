// Dedicated tenant host. Never forward customer cookies or expose account endpoints.
export default async function site(req,res){
 const host=req.headers.host, path=req.url.split('?')[0]
 res.setHeader('Cache-Control','private,no-store')
 if(req.method!=='GET'||!/^[a-z0-9.-]+$/.test(host))return res.status(404).end()
 const url=new URL('https://gujopick.com/api/projects')
 url.searchParams.set('website',host)
 if(/^\/frame-(0[1-9]|1[0-6])\.js$/.test(path)||['/assets/index-j7k4jy51.css','/customer-layout.js','/industry-motion.js','/photo-motion.js'].includes(path)){url.pathname=path;url.search=''}
 else if(path==='/sitemap.xml')url.searchParams.set('map','1')
 else if(/^\/image\/[a-z0-9]+$/.test(path))url.searchParams.set('asset',path.slice(7))
 else if(path==='/robots.txt')return res.setHeader('Content-Type','text/plain').end('User-agent: *\nAllow: /\nSitemap: https://'+host+'/sitemap.xml')
 else if(path!=='/')return res.status(404).end()
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000)})
 for(const key of ['content-type','content-security-policy','x-robots-tag','referrer-policy','x-content-type-options','access-control-allow-origin'])if(r.headers.has(key))res.setHeader(key,r.headers.get(key))
 return res.status(r.status).end(Buffer.from(await r.arrayBuffer()))
}
