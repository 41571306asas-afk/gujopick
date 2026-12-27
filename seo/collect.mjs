// Never publish feed content automatically. Produce a review queue outside public/.
import {norm} from '../guide/topics.mjs'
import fs from 'node:fs'
import {XMLParser} from 'fast-xml-parser'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const feeds=['https://developers.google.com/search/blog/feed.xml','https://blog.google/products/ads-commerce/rss/','https://web.dev/feed.xml']
const queue='review-queue.json'
const articles=JSON.parse(fs.readFileSync('seo/articles.json'))
const known=new Set(articles.flatMap(a=>a.sources.map(x=>x[1])))
const queueData=fs.existsSync(queue)?JSON.parse(fs.readFileSync(queue)):[]
const titles=new Set(queueData.concat(articles).map(x=>norm(x.title)))
const topics=[
 [/search console|indexing|structured data|search central|ranking|AI search/i,'검색 노출','변경 전후에 같은 기간의 검색 노출과 상담 건수를 비교하고, 검색 방식별로 분리해 확인하세요.'],
 [/ads\b|advertis|campaign|merchant|shopping/i,'광고 운영','예산을 늘리기 전에 캠페인별 상담 접수와 실제 결제를 구분해 비교하세요.'],
 [/performance|LCP|speed|image|CSS|web vitals/i,'홈페이지 성능','모바일에서 첫 화면과 예약 버튼이 표시되는 시간을 먼저 점검하세요.'],
 [/youtube|video|creator|social/i,'영상과 SNS','유입 링크에 캠페인 이름을 붙이고 영상별로 문의 전환을 비교하세요.'],
 [/business|retail|store|local/i,'매장 운영','매장 안내 화면에서 영업시간과 예약 경로가 최신인지 확인하세요.']
]
let total=0,added=0,success=0
for(const feed of feeds){
 try{
 const xml=execFileSync('curl',['-fsSL','--proto','=https','--max-time','25','--max-filesize','2000000',feed],{encoding:'utf8',maxBuffer:2100000})
 const doc=new XMLParser({processEntities:false,ignoreAttributes:false}).parse(xml)
 const raw=doc.rss?.channel?.item||doc.feed?.entry
 const items=raw?[raw].flat().map(x=>({...x,link:typeof x.link==='string'?x.link:[x.link].flat().find(i=>i?.['@_href']&&(!i['@_rel']||i['@_rel']==='alternate'))?.['@_href'],pubDate:x.pubDate||x.published||x.updated})) : null
 if(!Array.isArray(items))throw Error('Missing items')
 success++;total+=items.length
 for(const item of items){
 if(!item.link||!item.title||!/^https:\/\//.test(item.link))continue
 const link=new URL(item.link)
 if(link.origin!==new URL(feed).origin)continue
 link.search='';link.hash=''
 const title=String(item.title).trim(),key=norm(title)
 const topic=topics.find(([r])=>r.test(title)),ts=Date.parse(item.pubDate)
 if(!topic||!key||!Number.isFinite(ts)||ts>Date.now()||Date.now()-ts>120*86400000||known.has(link.href)||titles.has(key)||queueData.some(x=>x.url===link.href))continue
 const id=createHash('sha256').update(link.href).digest('hex').slice(0,14)
 queueData.push({id,status:'needs_review',title,url:link.href,excerpt:String(item.description||item.summary||item.content||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").slice(0,1400),feed,date:new Date(ts).toISOString().slice(0,10),category:topic[1],draft:topic[2],checks:['원문과 적용 국가 확인','실제 적용일 확인','직접 확인한 사례와 근거 작성','중복 및 요금 검토']})
 titles.add(key);added++
 }
 }catch(e){console.error(feed,e.message.slice(0,100))}
}
if(!success)throw Error('No feeds')
fs.writeFileSync(queue,JSON.stringify(queueData,null,2)+'\n')
console.log({success,total,added,queued:queueData.length})
