// Dedicated tenant host. Never forward customer cookies or expose account endpoints.
// 웹플랫폼(hub/)만 예외다. 그 플랫폼의 로그인 쿠키(__Host-gph_ 로 시작) 하나만 주고받고, 다른 쿠키는 넘기지 않는다.
const HUB='https://gujo.me',own=v=>/^__Host-gph_[a-f0-9]{10}=/.test(v.trim())
async function hub(req,res,host,path,none){
 const u=new URL(HUB+(path==='/'||path==='/sitemap.xml'?'/api/hub':path)),q=new URL(req.url,'http://x').searchParams
 if(path==='/'||path==='/sitemap.xml'){u.searchParams.set('app','');if(path!=='/')u.searchParams.set('file','sitemap')}
 for(const k of ['pic','file','v','i','p','look','so','invite','size'])if(q.has(k))u.searchParams.set(k,q.get(k).slice(0,120))
 if(path==='/api/hub'&&req.method==='GET'&&!q.has('pic'))u.searchParams.set('app','')
 const post=req.method==='POST',cookie=(req.headers.cookie||'').split(';').filter(own).join(';'),head={'x-hub-host':host,'x-hub-ip':String(req.headers['x-real-ip']||'').slice(0,45),...(cookie?{Cookie:cookie}:{})}
 if(post){head['Content-Type']='application/json';head.Origin=String(req.headers.origin||'')}
 const r=await fetch(u,{method:post?'POST':'GET',headers:head,...(post?{body:typeof req.body==='string'?req.body:JSON.stringify(req.body??{})}:{}),redirect:'manual',signal:AbortSignal.timeout(28000)})
 if(r.status===404&&none)return none() // 웹플랫폼도 아니면 홈페이지 쪽 안내를 보여 준다
 for(const k of ['content-type','content-security-policy','x-robots-tag','referrer-policy','x-content-type-options','x-frame-options','cache-control','etag','location'])if(r.headers.has(k))res.setHeader(k,r.headers.get(k))
 const set=(r.headers.getSetCookie?.()||[]).filter(own);if(set.length)res.setHeader('Set-Cookie',set)
 return res.status(r.status).end(Buffer.from(await r.arrayBuffer()))
}
export default async function site(req,res){
 const host=req.headers.host, path=req.url.split('?')[0]
 res.setHeader('Cache-Control','private,no-store')
 const lead=path==='/lead'&&['POST','OPTIONS'].includes(req.method)
 if(/^[a-z0-9.-]+$/.test(host)&&(path==='/api/hub'&&['GET','POST'].includes(req.method)||req.method==='GET'&&(path==='/hub-sw.js'||/^\/hub-app\/[\w./-]+\.(js|css|webp|woff2)$/.test(path)&&!path.includes('..'))))return hub(req,res,host,path)
 if(req.method!=='GET'&&!lead||!/^[a-z0-9.-]+$/.test(host))return res.status(404).end()
 const url=new URL('https://gujo.me/api/projects')
 url.searchParams.set('website',host)
 if(/^\/frame-(0[1-9]|1[0-6])\.js$/.test(path)||['/assets/index-j7k4jy51.css','/customer-layout.js','/industry-motion.js','/photo-motion.js'].includes(path)){url.pathname=path;url.search=''}
 else if(lead)url.searchParams.set('lead','host')
 else if(/^\/tpl\/media\/[a-z0-9-]+\.webp$/.test(path)){url.pathname=path;url.search=''}
 // 원본 견본이 쓰는 사진·영상·스크립트·글꼴은 구조픽 주소의 정적 파일로 바로 넘긴다.
 else if(/^\/(assets|wear\/p|bike\/img|stay\/img|dealer|originals|velora)\/[\w./-]+\.(webp|jpe?g|png|svg|mp4|js|mjs|css|glb|woff2|ttf|json)$|^\/(forge|g63)[\w-]*\.(webp|mp4)$/.test(path)&&!path.includes('..')){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Cache-Control','public, max-age=3600');return res.redirect(302,'https://gujo.me'+path)}
 else if(path==='/sitemap.xml')url.searchParams.set('map','1')
 else if(/^\/image\/[a-z0-9]+$/.test(path))url.searchParams.set('asset',path.slice(7))
 else if(path==='/robots.txt')return res.setHeader('Content-Type','text/plain').end('User-agent: *\nAllow: /\nSitemap: https://'+host+'/sitemap.xml')
 else if(path!=='/')return res.status(404).end()
 // 외국어 화면(studio/site/lang.mjs): 고른 언어와 휴대폰 언어, 접속한 나라를 함께 넘긴다
 const q=new URL(req.url,'http://x').searchParams,say=/^(ko|en|ja|zh|tw)$/,far={}
 if(path==='/'&&say.test(q.get('lang')||''))url.searchParams.set('lang',q.get('lang'))
 if(lead&&say.test(q.get('l')||''))url.searchParams.set('l',q.get('l'))
 if(path==='/'){const a=req.headers['accept-language'],c=req.headers['x-vercel-ip-country'];if(a)far['Accept-Language']=String(a).slice(0,200);if(/^[A-Z]{2}$/.test(c||''))far['X-Gp-Country']=c}
 const r=await fetch(url,{method:lead?req.method:'GET',...(lead?{}:{headers:far}),...(lead&&req.method==='POST'?{headers:{'Content-Type':'text/plain'},body:typeof req.body==='string'?req.body:JSON.stringify(req.body??{})}:{}),redirect:'manual',signal:AbortSignal.timeout(12000)})
 // 주소를 바꾼 홈페이지는 새 주소로 보낸다
 if(r.status===302&&/^https:\/\//.test(r.headers.get('location')||''))return res.redirect(302,r.headers.get('location'))
 if(r.status>300&&r.status<400)return res.status(502).end()
 const show=async()=>{
 for(const key of ['content-type','content-security-policy','x-robots-tag','referrer-policy','x-content-type-options','access-control-allow-origin'])if(r.headers.has(key))res.setHeader(key,r.headers.get(key))
 return res.status(r.status).end(Buffer.from(await r.arrayBuffer()))
 }
 return r.status===404&&req.method==='GET'&&['/','/sitemap.xml'].includes(path)?hub(req,res,host,path,show):show() // 홈페이지가 아니면 웹플랫폼인지 본다
}
