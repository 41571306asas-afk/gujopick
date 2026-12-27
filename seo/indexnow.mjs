import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {XMLParser} from 'fast-xml-parser'
import assert from 'node:assert/strict'
const host='gujopick.com',origin='https://'+host
const read=f=>fs.readFileSync('public/'+f,'utf8')
const get=url=>execFileSync('curl',['-fsS','--max-time','25',url],{maxBuffer:4000000,encoding:'utf8'})
const key=read('gujopick-indexnow-key.txt').trim()
assert.match(key,/^[a-zA-Z0-9-]{8,128}$/)
const keyLocation=origin+'/gujopick-indexnow-key.txt'
const xml=read('sitemap.xml')
const paths=new Map(JSON.parse(fs.readFileSync('vercel.json')).rewrites.map(r=>[r.source,r.destination.slice(1)]))
const state='indexnow-state.json',last=fs.existsSync(state)?JSON.parse(fs.readFileSync(state)):{}
const urlList=[],next={}
for(const {loc} of new XMLParser().parse(xml).urlset.url){
 const url=new URL(loc),p=url.pathname
 assert(url.origin===origin&&!url.hash&&!url.search&&!url.username&&!url.password)
 const html=read(p.endsWith('/')?p.slice(1)+'index.html':paths.get(p)||p.slice(1)+(p.endsWith('.html')?'':'.html'))
 next[loc]=createHash('sha256').update(html).digest('hex')
 if(last[loc]!==next[loc])urlList.push(loc)
}
for(const url of Object.keys(last))if(!next[url]&&new URL(url).origin===origin)urlList.push(url)
const body={host,key,keyLocation,urlList}
assert(urlList.length<=10000)
if(process.argv.includes('--send')&&urlList.length){
 assert.equal(process.env.VERCEL_ENV,'production')
 assert.equal(get(keyLocation).trim(),key)
 assert.equal(get(origin+'/sitemap.xml'),xml,'Live sitemap differs')
 for(const url of urlList)if(next[url])assert.equal(createHash('sha256').update(get(url)).digest('hex'),next[url],'Live HTML differs '+url)
 const response=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)})
 assert([200,202].includes(response.status),'IndexNow '+response.status)
 fs.writeFileSync(state,JSON.stringify(next))
 console.log('Submitted',response.status,urlList.length)
}else console.log('No submission. Pending URLs',urlList.length)
