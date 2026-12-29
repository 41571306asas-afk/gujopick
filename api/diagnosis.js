import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {resolve4} from 'node:dns/promises'
import {get} from 'node:https'
import {isIP} from 'node:net'
import {parseHTML} from 'linkedom'
export const config={maxDuration:25}

// Inspect only the public HTTPS homepage. Pin IPv4 on every hop, including robots.txt.
function target(raw){
 const u=new URL(raw)
 if(u.protocol!=='https:'||u.port||u.username||u.password||isIP(u.hostname)||!/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(u.hostname)||u.hostname.length>253)throw Error('domain')
 return u
}
function publicIP(ip){
 const [a,b,c]=ip.split('.').map(Number)
 return isIP(ip)===4&&a>0&&a<224&&![10,127].includes(a)&&!(a===100&&b>=64&&b<=127)&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&(b===168||b===0||b===88))&&!(a===198&&(b===18||b===19||b===51&&c===100))&&!(a===203&&b===0&&c===113)
}
async function read(u,signal,robots=false,hops=0){
 if(hops>3||signal.aborted)throw Error('timeout')
 const ips=await Promise.race([resolve4(u.hostname),new Promise((_,fail)=>signal.addEventListener('abort',()=>fail(Error('timeout')),{once:true}))])
 if(!ips.length||!ips.every(publicIP))throw Error('domain')
 const r=await new Promise((resolve,reject)=>get(u,{signal,agent:false,family:4,lookup:(_,opts,cb)=>cb(null,ips[0],4),headers:{'User-Agent':'Gujopick-HomepageCheck/1.0 (+https://gujo.me/diagnosis)','Accept-Encoding':'identity'}},resolve).on('error',reject))
 if([301,302,303,307,308].includes(r.statusCode)&&r.headers.location){
  r.destroy()
  const next=target(new URL(r.headers.location,u))
  if(next.search||next.hash||next.hostname.replace(/^www\./,'')!==u.hostname.replace(/^www\./,''))throw Error('redirect')
  return read(next,signal,robots,hops+1)
 }
 if(r.statusCode!==200||!(robots?/^text\/plain/i:/^(text\/html|application\/xhtml\+xml)/i).test(r.headers['content-type']||'')){r.destroy();throw Error('content')}
 let size=0
 const chunks=[]
 for await(const chunk of r){
  if((size+=chunk.length)>(robots?256000:1800000))throw Error('size')
  chunks.push(chunk)
 }
 return {u,html:Buffer.concat(chunks).toString('utf8'),header:r.headers['x-robots-tag']||''}
}
function inspect({u,html,header},robots){
 const {document:d}=parseHTML(html)
 const field=q=>d.querySelector(q)?.getAttribute('content')?.trim()
 const valid=q=>{try{return /^https?:$/.test(new URL(q||'invalid:').protocol)}catch{return false}}
 const items=[]
 function add(label,ok,hint){items.push({label,ok:ok===null?null:!!ok,hint})}
 add('페이지 제목',d.title.trim(),'제목에 브랜드와 대표 서비스를 적어주세요.')
 add('검색 설명',field('meta[name="description"]'),'페이지 내용을 요약하는 메타 설명을 추가하세요.')
 add('대표 제목',d.querySelector('h1')?.textContent.trim(),'가장 중요한 제목을 h1으로 표시하세요.')
 add('대표 URL',valid(d.querySelector('link[rel="canonical"]')?.getAttribute('href')),'대표 주소를 canonical 링크로 지정하세요.')
 add('모바일 화면 설정',field('meta[name="viewport"]')?.includes('width=device-width'),'모바일 화면 너비에 맞는 viewport를 설정하세요.')
 add('공유 제목',field('meta[property="og:title"]'),'공유할 때 보이는 제목을 설정하세요.')
 add('공유 이미지',valid(field('meta[property="og:image"]')),'공유용 대표 이미지의 전체 주소를 추가하세요.')
 add('구조화 데이터',[...d.querySelectorAll('script[type="application/ld+json"]')].some(x=>{try{const data=JSON.parse(x.textContent);return [data].flat().some(o=>o?.['@type']||o?.['@graph']?.some(z=>z?.['@type']))}catch{return false}}),'업체나 서비스 정보를 JSON-LD 형식으로 제공하세요.')
 add('일반 검색 색인 허용 신호',!/(^|[\s,:])(noindex|none)\b/i.test(header+' '+[...d.querySelectorAll('meta[name="robots"]')].map(m=>m.content).join(' ')),'의도하지 않은 noindex 설정이 있는지 확인하세요.')
 for(const x of d.querySelectorAll('script,style,template,noscript,svg'))x.remove()
 add('첫 응답의 본문',d.body.textContent.replace(/\s/g,'').length>=100,'스크립트 실행 전에도 읽히는 설명을 공백 제외 100자 이상 제공하세요.')
 add('사이트 내부 링크',[...d.querySelectorAll('a[href]')].some(x=>{try{const a=new URL(x.getAttribute('href'),u);return a.origin===u.origin&&a.pathname!==u.pathname}catch{return false}}),'서비스나 소개 페이지로 가는 링크를 제공하세요.')
 add('robots.txt의 사이트맵 안내',robots===null?null:/^\s*sitemap:\s*https?:\/\//im.test(robots),'robots.txt에서 사이트맵 주소를 안내하세요.')
 return {domain:u.hostname,items}
}
export default async function handler(req,res){
 if(serviceCors(req,res,'diagnosis'))return
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||(req.headers.origin&&!sameOrOfficial(req,'diagnosis')))return res.status(403).end()
 let u
 try{
  const input=String(req.body?.url||'').trim()
  if(!input||input.length>260)throw Error()
  u=target(/^https?:\/\//i.test(input)?input.replace(/^http:/i,'https:'):'https://'+input)
  u=new URL(u.origin)
 }catch{return res.status(400).json({error:'공개 홈페이지의 도메인을 입력해 주세요.'})}
 try{
  const data=await read(u,AbortSignal.timeout(11500))
  const rules=await read(new URL('/robots.txt',data.u),AbortSignal.timeout(4000),true).catch(()=>null)
  return res.status(200).json(inspect(data,rules?.html??null))
 }catch{return res.status(422).json({error:'공개 HTTPS 홈페이지를 읽지 못했어요. 주소, 접근 제한 또는 응답 시간을 확인해 주세요.'})}
}
