// Final build pass, after existing SEO and UI generation. Preserve their source.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {apex,names,hosts,entries,owner,canonicalURL,canonicalPath,corsApis} from '../studio/service-domains.mjs'
const read=p=>fs.readFileSync('public/'+p,'utf8')
function write(p,s){fs.mkdirSync('public/'+p.split('/').slice(0,-1).join('/'),{recursive:true});fs.writeFileSync('public/'+p,s)}
const xml=read('sitemap.xml'),header=xml.slice(0,xml.indexOf('<url>')).trimEnd()
const sets=Object.fromEntries(['root',...names].map(n=>[n,[]]))
const urlMap={}
const urls=[...xml.matchAll(/<url>[\s\S]*?<\/url>/g)]
for(const row of urls){
 const loc=row[0].match(/<loc>([^<]+)<\/loc>/)?.[1]
 if(!loc)throw Error('Missing sitemap loc')
 const old=new URL(loc);if(old.hostname!==apex)throw Error('Unexpected original host')
 const kind=owner(old.pathname)||'root',next=canonicalURL(old.pathname)
 urlMap[loc]=next
 sets[kind].push(row[0].replace('<loc>'+loc+'</loc>','<loc>'+next+'</loc>'))
}
const emit=rows=>header+'\n'+rows.join('\n')+'\n</urlset>\n'
write('sitemap.xml',emit(sets.root))
const sourceLLMS=read('llms.txt'),sourceFull=read('llms-full.txt')
const mapURLs=s=>s.replace(/https:\/\/gujo\.me(?=\/)[a-zA-Z0-9_./%-]*/g,u=>urlMap[u]||u)
write('llms.txt',mapURLs(sourceLLMS))
write('llms-full.txt',mapURLs(sourceFull))
const titles={me:'구조픽 ME · 인스타 프로필 링크 및 개인 홈페이지',ad:'구조픽 AD · 소상공인 광고 및 마케팅',photo:'구조픽 PHOTO · AI 프로필·네컷·메뉴 사진',shop:'구조픽 SHOP · 쇼핑몰 홈페이지 및 입점 지원',dm:'구조픽 DM · 인스타 자동 디엠과 TikTok 댓글 DM 안내'}
for(const n of names){
 const host=n+'.'+apex,dir='_service/'+n+'/'
 if(n==='admin'){write(dir+'robots.txt','User-agent: *\nDisallow: /\n');write(dir+'sitemap.xml',emit([]));write(dir+'llms.txt','');write(dir+'llms-full.txt','');continue}
 if(!sets[n].length)throw Error('No public URLs for '+n)
 write(dir+'sitemap.xml',emit(sets[n]))
 write(dir+'robots.txt','User-agent: *\nAllow: /\nDisallow: /api/\n'+(n==='me'?'Disallow: /me/editor\nDisallow: /me/dashboard\n':'')+'Sitemap: https://'+host+'/sitemap.xml\n')
 const subset=mapURLs(sourceLLMS).split('\n').filter(l=>l.startsWith('- [')&&l.includes('https://'+host+'/'))
 write(dir+'llms.txt','# '+titles[n]+'\n\n> 운영: 애디랩컴퍼니 · 구조픽 플랫폼.\n\n'+subset.join('\n')+'\n\n- [구조픽 본사이트](https://gujo.me/)\n')
 write(dir+'llms-full.txt',read(dir+'llms.txt'))
}
// The legacy runtime SEO renderer updates canonical/title after load and hash changes.
// Translate its internal page key from the final canonical URL, not the hostname root.
let routes=read('search/routes.js')
const canonicalByPath=Object.fromEntries(Object.entries(urlMap).map(([old,next])=>[new URL(old).pathname,next]))
const routeAnchors=['const initial=new URL(base.href).pathname',"base.href='https://gujo.me'+path",'const [name,summary,img]=info[path]']
for(const a of routeAnchors)if(!routes.includes(a))throw Error('SEO runtime anchor missing: '+a)
routes=routes.replace(routeAnchors[0],()=> 'const canonicalByPath='+JSON.stringify(canonicalByPath)+'\nconst initial=Object.keys(canonicalByPath).find(p=>canonicalByPath[p]===base.href)||new URL(base.href).pathname')
routes=routes.replace(routeAnchors[1],"base.href=canonicalByPath[path]||'https://gujo.me'+path")
routes=routes.replace(routeAnchors[2],"if(!info[path])return\n "+routeAnchors[2])
write('search/routes.js',routes)
const version=s=>createHash('sha256').update(s).digest('hex').slice(0,12)
const routeVersion=version(routes),clientVersion=version(read('service-domains.js'))
write('robots.txt',read('robots.txt').replace(/^Sitemap: https:\/\/gujo\.me\/me-sitemap\.xml\s*$/gm,'Sitemap: https://gujo.me/profiles-sitemap.xml'))
// Only modify explicit URL annotations and links; never rewrite user content or asset URLs.
function mappedLink(raw){
 if(raw.startsWith('#')||raw.startsWith('//'))return raw
 let u
 try{u=new URL(raw,'https://'+apex)}catch{return raw}
 if(![apex,'www.'+apex].includes(u.hostname)||!raw.startsWith('/')&&!raw.startsWith('https://'))return raw
 const decided=urlMap['https://'+apex+u.pathname]|| (owner(u.pathname)?canonicalURL(u.pathname):null)
 // new URL() encodes ${t.id} inside inline-script templates; put the slot back or every card links to a 404.
 if(decided)return (decided+u.search+u.hash).replace(/\$%7B(.*?)%7D/gi,(m,slot)=>'${'+decodeURIComponent(slot)+'}')
 return raw
}
for(const p of fs.readdirSync('public',{recursive:true})){
 if(!p.endsWith('.html')||p.startsWith('_next/')||p.startsWith('_service/'))continue
 let body=read(p)
 // Re-map links without rewriting JS or code samples. Only known marketing paths.
 body=body.replace(/(<a\b[^>]*?\bhref\s*=\s*)(["'])([^"']*)\2/gi,(m,a,q,u)=>a+q+mappedLink(u)+q)
 body=body.replace(/(<link\b[^>]*?\brel=["']canonical["'][^>]*?\bhref=["'])([^"']+)/gi,(m,a,u)=>a+mappedLink(u))
 body=body.replace(/(<meta\b[^>]*?\bproperty=["']og:url["'][^>]*?\bcontent=["'])([^"']+)/gi,(m,a,u)=>a+mappedLink(u))
 body=body.replace(/(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi,(m,a,json,b)=>a+mapURLs(json)+b)
 if(/<head\b[^>]*>/i.test(body))body=body.replace(/<head\b[^>]*>/i,m=>m+'<script src="/service-domains.js?v='+clientVersion+'"></script>')
 body=body.replace(/(src=["\x27]\/search\/routes\.js)(?:\?v=[^\r\n"\x27]*)?(?=["\x27])/g,'$1?v='+routeVersion)
 write(p,body)
}
// Admin uses the existing protected admin SPA, not a second user database.
let admin=read('index.html')
admin=admin.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi,'').replace(/<meta\b[^>]*(?:name|property)=["'](?:robots|description|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi,'').replace(/<title>[\s\S]*?<\/title>/i,'<title>구조픽 관리자</title>')
admin=admin.replace(/<head\b[^>]*>/i,m=>m+'<meta name="robots" content="noindex,nofollow"><script>if(!location.hash)history.replaceState(null,"","/#/admin")</script>')
write('service-admin.html',admin)
// Vercel static filesystem routing has precedence over configured rewrites. Do not emit these files at the output root.
for(const f of ['index.html','sitemap.xml','robots.txt','llms.txt','llms-full.txt']){write('_service/root/'+f,read(f));fs.unlinkSync('public/'+f)}
console.log('Service sitemap coverage:',Object.entries(sets).map(([k,v])=>k+':'+v.length).join(', '))
