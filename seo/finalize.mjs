import {business,companyFooter,updateApp,updateLegal,updateCheckout} from './business.mjs'
import fs from 'node:fs'
import {parseHTML} from 'linkedom'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
const read=f=>fs.readFileSync('public/'+f,'utf8'),write=(f,s)=>fs.writeFileSync('public/'+f,s)
const config=JSON.parse(fs.readFileSync('vercel.json'))
const paths=new Map(config.rewrites.map(r=>[r.source,r.destination.slice(1)]))
function file(path){
 if(path.endsWith('/'))return path.slice(1)+'index.html'
 return paths.get(path)||path.slice(1)+(path.endsWith('.html')?'':'.html')
}
const index='pension/index.html',pension=read(index)
const grid={}
runInNewContext(pension.split('<script>')[1].split('</script>')[0],{document:{getElementById:()=>grid}})
if(!grid.innerHTML?.includes('/pension/'))throw Error('Missing pension links')
write(index,pension.replace('<div class="grid" id="grid"></div>',()=>'<div class="grid" id="grid">'+grid.innerHTML+'</div>'))
const {homeGuides}=await import('../guide/pages.mjs')
if(!homeGuides)throw Error('Guide cards missing')
const homeAnchor='s(vA,{}),s(yA,{})'
const homeSection='s(vA,{}),s("section",{id:"gp-home-guides","aria-labelledby":"gp-home-guide-title",dangerouslySetInnerHTML:{__html:'+JSON.stringify(homeGuides)+'}}),s(yA,{})'
const main='assets/index-vf1xhrg0.js'
let bundle=updateApp(read(main))
write('checkout.html',updateCheckout(read('checkout.html')))
const title=parseHTML(read('index.html')).document.title
for(const [a,b] of [
 [homeAnchor,homeSection],
 ['var OR=[{label:"대표 서비스",href:"#services"},','var OR=[{label:"대표 서비스",href:"#services"},{label:"포트폴리오",href:"/portfolio"},'],
 ['{label:"자주 묻는 질문",href:"#faq"}];function TR','{label:"자주 묻는 질문",href:"#faq"},{label:"가이드",href:"/insights"}];function TR'],
 ['"구조픽 — 소상공인 홈페이지·플레이스·로고·릴스 제작"},[i,H,l,o,h,U]',JSON.stringify(title)+'},[i,H,l,o,h,U]'],
 ['children:["시안 먼저 보고"','children:[s("span",{className:"sr-only",children:"소상공인 홈페이지 제작 · "}),"시안 먼저 보고"'],
 ['src:t,alt:"",className:"absolute inset-0 h-full w-full object-cover",style:l?', 'src:t,loading:c?"eager":"lazy",fetchPriority:c?"high":"low",alt:"",className:"absolute inset-0 h-full w-full object-cover",style:l?'],
 ['poster:t,autoPlay:c','poster:c?t:void 0,autoPlay:c'],
]){
 if(bundle.split(a).length!==2)throw Error('Check bundle anchor '+a)
 bundle=bundle.replace(a,()=>b)
}
write(main,bundle)
// Changed JS/CSS needs a fresh key even for returning visitors with immutable assets.
const revisions=new Map([main,'assets/index-e56e1dsf.js','search/guide.css','search/browse.js','site-visits.js'].map(f=>[f,createHash('sha256').update(read(f)).digest('hex').slice(0,12)]))
const poster=bundle.match(/assets\/video-brand-poster-[\w-]+\.jpg/)[0]
write('index.html',read('index.html')
 .replace('</head>',()=>'<style>'+fs.readFileSync('guide/home.css','utf8')+'</style></head>')
 .replace('<div class="gp-prerender">',x=>x+'<section id="gp-home-guides" aria-labelledby="gp-home-guide-title">'+homeGuides+'</section>')
 .replace('<head>','<head><link rel="preload" as="image" fetchpriority="high" href="/'+poster+'">'))
const brand={...(process.env.GP_PUBLIC_BUSINESS==='yes'?JSON.parse(process.env.GP_BUSINESS_JSON||'{}'):{}),...business}
if(brand&&!brand.social)brand.social=[]
if(brand&&(!brand.name||!brand.owner||!/^\d{3}-\d{2}-\d{5}$/.test(brand.number)||!brand.social?.every(s=>/^https:\/\/[a-z0-9.-]+\//i.test(s))))throw Error('Check approved business fields')
let map=read('sitemap.xml')
const dates=fs.existsSync('seo/dates.json')?JSON.parse(fs.readFileSync('seo/dates.json')):{}
const next={},esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const articles=JSON.parse(fs.readFileSync('seo/articles.json'))
for(const [,url,path] of map.matchAll(/<loc>(https:\/\/gujopick.com(\/[^<]*))<\/loc>/g)){
 const f=file(path)
 let html=updateLegal(read(f)).replace(/((?:src|href)="[.]?\/)(assets\/index-(?:vf1xhrg0|e56e1dsf)[.]js|search\/guide[.]css|search\/browse[.]js|site-visits[.]js)(?:[?]v=[a-f0-9]+)?"/g,(_,prefix,asset)=>prefix+asset+'?v='+revisions.get(asset)+'"')
 write(f,html)
 if(brand&&html.includes('class="gp-links"')){
  const footer=(html.includes('index-vf1xhrg0.js')?'':companyFooter)+brand.social.map(u=>'<a href="'+esc(u)+'">'+esc(new URL(u).hostname)+'</a>').join('')
  html=html.replace(/(<nav class="gp-links".*?)(<\/nav>)/s,(_,head,end)=>head+footer+end).replace(/<script type="application\/ld\+json">(.*?)<\/script>/s,(_,raw)=>{
   const graph=JSON.parse(raw)
   const org=graph['@graph']?.find(x=>x['@type']==='Organization')
   if(org)Object.assign(org,{legalName:brand.name,taxID:brand.number,telephone:brand.phone||undefined,address:brand.address||undefined,sameAs:brand.social})
   return '<script type="application/ld+json">'+JSON.stringify(graph).replaceAll('<','\\u003c')+'</script>'
  })
  write(f,html)
 }
 const {document:d}=parseHTML(html)
 for(const e of d.querySelectorAll('script:not([type="application/ld+json"]),style,nav'))e.remove()
 const hash=createHash('sha256').update(d.title+d.body.textContent.replace(/\s+/g,' ')+[...d.querySelectorAll('script,a,img,meta[name=description]')].map(n=>n.outerHTML).join('')).digest('hex')
 const date=dates[path]?.hash===hash?dates[path].date:articles.find(t=>t.status==='approved'&&'/insights/'+t.slug===path)?.date||null
 next[path]={hash,date}
 if(date)map=map.replace('<loc>'+url+'</loc>','<loc>'+url+'</loc><lastmod>'+date+'</lastmod>')
}
write('sitemap.xml',map)
if(process.env.GP_RECORD_DATES==='yes')fs.writeFileSync('seo/dates.json',JSON.stringify(next,null,2)+'\n')
for(const f of ['llms-full.txt'])write(f,read(f)+'\n'+articles.filter(t=>t.status==='approved').map(t=>'## '+t.title+'\n'+t.sections.map(x=>x.join('\n')).join('\n')+'\nhttps://gujopick.com/insights/'+t.slug).join('\n'))
