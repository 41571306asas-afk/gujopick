// 고객이 적은 공개 주소만 안전하게 읽는다. 내부망, 로컬 주소, 로그인 화면은 열지 않고, 이동(리디렉션)과 하위 파일도 매번 같은 검사를 거친다.
// 고객의 쿠키, 로그인 정보, 접속 기록은 상대 사이트로 보내지 않는다.
import dns from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import zlib from 'node:zlib'
export class Stop extends Error{constructor(code,msg){super(msg);this.code=code;this.stop=true}}
export const WHY={
 address:'주소를 다시 확인해 주세요. 예: it49.kr',private:'공개된 인터넷 주소만 볼 수 있어요.',dns:'이 주소의 사이트를 찾지 못했어요. 철자를 확인해 주세요.',down:'사이트에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.',slow:'사이트가 제시간에 응답하지 않았어요.',
 login:'로그인해야 볼 수 있는 화면이라 분석할 수 없어요.',blocked:'사이트가 자동 접속을 막고 있어 분석할 수 없어요.',type:'홈페이지 화면이 아니에요. 첫 화면 주소를 적어 주세요.',big:'화면 용량이 너무 커서 분석할 수 없어요.',loop:'주소가 계속 다른 곳으로 이동해 분석할 수 없어요.',missing:'없는 화면이에요. 첫 화면 주소를 적어 주세요.',
 script:'화면을 프로그램으로 나중에 그리는 사이트라 구조를 읽지 못했어요.',empty:'분석할 만한 내용이 충분하지 않아요.',busy:'지금 다른 사이트를 분석하고 있어요. 잠시 뒤 다시 시도해 주세요.',limit:'오늘 분석할 수 있는 횟수를 모두 썼어요. 내일 다시 시도해 주세요.'}
export const stop=code=>{throw new Stop(code,WHY[code]||WHY.down)}
const V4=[['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]]
const num=ip=>ip.split('.').reduce((n,x)=>n*256+ +x,0),LIST=V4.map(([ip,b])=>[num(ip),2**(32-b)])
export function isPublic(ip){
 if(net.isIPv4(ip)){const n=num(ip);return !LIST.some(([a,s])=>n>=a&&n<a+s)}
 if(!net.isIPv6(ip))return false
 const v=ip.toLowerCase();const m=/^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(v);if(m)return isPublic(m[1])
 const first=parseInt(v.split(':')[0]||'0',16);return first>=0x2000&&first<=0x3fff&&!/^2001:(0?db8|0{0,4}:|:)/.test(v)&&!v.startsWith('2002:')
}
// 화면 주소 정리. 앞의 https:// 는 없어도 된다.
export function address(raw){
 let t=String(raw??'').trim().replace(/\s+/g,'');if(!t||t.length>500)stop('address');if(!/^[a-z][a-z0-9+.-]*:/i.test(t)||/^[^/]+:\d+(\/|$)/.test(t))t='https://'+t
 let u;try{u=new URL(t)}catch{stop('address')}
 allowed(u);u.hash='';for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid|n_media|n_query)/.test(k))u.searchParams.delete(k)
 return u
}
export function allowed(u){
 if(!/^https?:$/.test(u.protocol))stop('address');if(u.username||u.password)stop('private');if(u.port&&!['80','443'].includes(u.port))stop('private')
 const h=u.hostname.toLowerCase().replace(/\.$/,'');if(net.isIP(h.replace(/^\[|\]$/g,'')))stop('private')
 if(!h.includes('.')||/(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|example|invalid|onion|arpa)$/.test(h))stop('private');if(!/^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,63}|xn--[a-z0-9-]+)$/.test(h))stop('address')
 if(/(^|\.)(gujopick\.com|vercel\.app)$/.test(h)&&/^\/(api|site)\//.test(u.pathname))stop('private')
}
// 이름을 풀어 얻은 주소가 모두 공개 주소일 때만, 바로 그 주소로 연결한다(확인한 뒤 주소가 바뀌는 속임수를 막는다).
async function resolve(host,look){
 let list;try{list=await look(host,{all:true,verbatim:true})}catch{stop('dns')}
 if(!list?.length)stop('dns');if(!list.every(x=>isPublic(x.address)))stop('private');return list.find(x=>x.family===4)||list[0]
}
const AGENT='Mozilla/5.0 (compatible; GujopickDesign/1.0; +https://gujopick.com)'
function once(u,to,{max,accept,left,open}){
 return new Promise((ok,no)=>{
  const fail=c=>{try{stop(c)}catch(e){no(e)}},M=u.protocol==='https:'?https:http;let done=false
  const req=(open||M.request)({protocol:u.protocol,hostname:u.hostname,port:u.port||(u.protocol==='https:'?443:80),path:u.pathname+u.search,method:'GET',agent:false,servername:u.hostname,timeout:Math.min(6000,left),lookup:(h,o,cb)=>{if(typeof o==='function'){cb=o;o={}}o?.all?cb(null,[{address:to.address,family:to.family}]):cb(null,to.address,to.family)},
   headers:{Host:u.host,'User-Agent':AGENT,Accept:accept,'Accept-Language':'ko-KR,ko;q=0.9,en;q=0.5','Accept-Encoding':'gzip, deflate, br'}},res=>{
   const s=res.statusCode;if(s>=300&&s<400&&res.headers.location){done=true;res.destroy();return ok({to:res.headers.location})}
   const enc=res.headers['content-encoding']||'',out=/br/.test(enc)?res.pipe(zlib.createBrotliDecompress()):/gzip|deflate/.test(enc)?res.pipe(zlib.createUnzip()):res,chunks=[];let n=0
   out.on('data',c=>{n+=c.length;if(n>max){done=true;req.destroy();return fail('big')}chunks.push(c)});out.on('end',()=>{done=true;ok({status:s,type:String(res.headers['content-type']||''),body:Buffer.concat(chunks),mitigated:!!res.headers['cf-mitigated']})});out.on('error',()=>{if(!done)fail('down')})
  })
  const clock=setTimeout(()=>{done=true;req.destroy();fail('slow')},Math.max(1,left));req.on('close',()=>clearTimeout(clock))
  req.on('timeout',()=>{done=true;req.destroy();fail('slow')});req.on('error',()=>{if(!done)fail('down')});req.end()
 })
}
const decode=(buf,type)=>{const head=buf.subarray(0,2048).toString('latin1'),c=(/charset=["']?([\w-]+)/i.exec(type)||/charset=["']?([\w-]+)/i.exec(head)||[])[1]||'utf-8';try{return new TextDecoder(/euc-kr|ks_c|cp949|ms949/i.test(c)?'euc-kr':c).decode(buf)}catch{return buf.toString('utf8')}}
// 한 번의 분석에서 쓰는 시간, 용량, 호출 수를 함께 센다.
export function budget({ms=12000,bytes=5000000,calls=20,look=dns.lookup,open}={}){
 const end=Date.now()+ms;let used=0,n=0;const log=[]
 const left=()=>end-Date.now()
 async function get(url,{accept='text/html,application/xhtml+xml',max=2500000}={}){
  let u=url instanceof URL?url:new URL(url)
  for(let hop=0;hop<6;hop++){
   allowed(u);if(++n>calls)stop('big');if(left()<=0)stop('slow')
   const to=await resolve(u.hostname,look),r=await once(u,to,{max:Math.min(max,bytes-used),accept,left:left(),open});log.push(u.hostname)
   if(r.to){let v;try{v=new URL(r.to,u)}catch{stop('loop')}u=v;continue}
   used+=r.body.length;return {url:u,status:r.status,type:r.type,mitigated:r.mitigated,text:decode(r.body,r.type)}
  }
  stop('loop')
 }
 return {get,left,stats:()=>({ms:ms-left(),bytes:used,calls:n,hosts:[...new Set(log)]})}
}
