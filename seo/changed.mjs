// 운영 빌드 맨 끝: 지금 열려 있는 사이트와 견주어 내용이 바뀐 주소만 적어 둔다. seo/announce.mjs 가 이 목록을 검색 회사에 알린다.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const O='https://gujo.me',cfg=JSON.parse(fs.readFileSync('vercel.json')),paths=new Map(cfg.rewrites.filter(r=>!r.has).map(r=>[r.source,r.destination.slice(1)]))
const xml=fs.readFileSync('public/_service/root/sitemap.xml','utf8'),pages={}
for(const [,url] of xml.matchAll(/<loc>(https:\/\/gujo\.me[^<]*)<\/loc>/g)){
 const p=new URL(url).pathname,f=[p==='/'?'_service/root/index.html':p.endsWith('/')?p.slice(1)+'index.html':paths.get(p)||p.slice(1)+(p.endsWith('.html')?'':'.html')].find(f=>fs.existsSync('public/'+f))
 if(!f)throw Error('사이트맵에 있는 화면이 없습니다: '+p)
 const html=fs.readFileSync('public/'+f,'utf8').replace(/<script\b(?![^>]*ld\+json)[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<link\b[^>]*>/gi,'').replace(/\?v=\w+/g,'').replace(/\s+/g,' ')
 pages[url]=createHash('sha256').update(html).digest('hex').slice(0,16)
}
let old={},was={urls:[]}
if(process.env.VERCEL_ENV==='production')try{
 const get=async f=>{const r=await fetch(O+f,{signal:AbortSignal.timeout(8000)});return r.ok?r.json():null}
 old=(await get('/seo-pages.json'))||{};const c=await get('/seo-changed.json');if(c&&Date.now()-Date.parse(c.at)<26*3600000)was=c
}catch(e){console.warn('바뀐 주소 비교를 건너뜀',e.message)}
const urls=[...new Set([...Object.keys(pages).filter(u=>pages[u]!==old[u]),...was.urls.filter(u=>pages[u])])]
fs.writeFileSync('public/seo-pages.json',JSON.stringify(pages))
fs.writeFileSync('public/seo-changed.json',JSON.stringify({at:new Date().toISOString(),urls}))
console.log('검색 회사에 알릴 주소',urls.length,'/',Object.keys(pages).length)
