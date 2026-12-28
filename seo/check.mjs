import {meMarketingPaths} from './me-topics.mjs'
import fs from 'node:fs'
import {parseHTML} from 'linkedom'
import {XMLParser,XMLValidator} from 'fast-xml-parser'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync('public/'+f,'utf8')
const paths=new Map(JSON.parse(fs.readFileSync('vercel.json')).rewrites.map(r=>[r.source,r.destination.slice(1)]))
const map=read('sitemap.xml')
assert.equal(XMLValidator.validate(map),true)
assert.equal(XMLValidator.validate(read('feed.xml')),true)
const urls=new XMLParser().parse(map).urlset.url.map(row=>row.loc)
assert.equal(urls.length,new Set(urls).size)
const titles=new Set(),descs=new Set(),incoming=new Set(),miss=[],problems=[]
let faq=0,me=0
for(const url of urls){
 const p=new URL(url).pathname
 const f=p.endsWith('/')?p.slice(1)+'index.html':paths.get(p)||p.slice(1)+(p.endsWith('.html')?'':'.html')
 const {document:d}=parseHTML(read(f))
 const all=q=>[...d.querySelectorAll(q)]
 const check=(ok,key)=>{if(!ok)problems.push([p,key])}
 const desc=d.querySelector('meta[name=description]')?.content
 check(desc&&!descs.has(desc),'desc');descs.add(desc)
 check(d.title&&!titles.has(d.title),'title');titles.add(d.title)
 check(all('link[rel=canonical]').length===1&&d.querySelector('link[rel=canonical]').href===url,'canonical')
 check(d.querySelector('meta[property="og:url"]')?.content===url,'og')
 check(d.querySelector('meta[name=robots]')?.content.startsWith('index,'),'robots')
 check(read('llms.txt').includes(url+')'),'llms')
 const ld=all('script[type="application/ld+json"]')
 check(ld.filter(x=>JSON.parse(x.textContent)['@type']!=='VideoObject').length===1,'ld') // 포트폴리오 영상 페이지는 영상 정보가 하나 더 있다
 const graph=ld.flatMap(x=>JSON.parse(x.textContent)['@graph']||[])
 for(const tag of all('script,style'))tag.remove()
 for(const a of all('a[href]')){
  const u=new URL(a.href,url)
  if(u.origin==='https://gujo.me'&&u.pathname!==p){
   incoming.add(u.origin+u.pathname)
   if(!urls.includes(u.origin+u.pathname))miss.push(u.pathname)
  }
 }
 for(const q of graph.filter(x=>x['@type']==='FAQPage').flatMap(x=>x.mainEntity)){
  check(d.body.textContent.includes(q.name)&&d.body.textContent.includes(q.acceptedAnswer.text),'faq')
  faq++
 }
 if(p==='/me'||p.startsWith('/me/')){
  me++
  check(all('h1').length===1&&all('.gp-links').length===1&&d.querySelector('#app').textContent.trim().length>65,'me')
 }
}
const orphan=urls.filter(u=>!incoming.has(u))
console.log({pages:urls.length,faq,me,orphan,outside:[...new Set(miss)].slice(0,12),problems:problems.slice(0,12),count:problems.length})
assert.equal(me,meMarketingPaths.length)
assert.equal(problems.length+orphan.length,0)
