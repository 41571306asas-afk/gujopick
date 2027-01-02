// 고객 홈페이지 주소: 아이디.gujo.me. 웹플랫폼(hub/)도 같은 이름표를 쓰므로 둘이 겹치지 않게 본다.
// 받는 서버는 customer-host(Vercel 프로젝트 gujopick-sites)이고 *.gujo.me 가 그리로 간다. 예전 주소(gujo.me/site/열쇠)는 새 주소로 넘어간다.
import {domainToASCII,domainToUnicode} from 'node:url'
import {apex,names} from '../service-domains.mjs'
const env=process.env,end='.'+apex
// 운영에서, 로그인하지 않은 손님에게 *.gujo.me 가 실제로 열릴 때만 쓴다. 고객 주소 서버가 멈췄거나 막혀 있으면 예전 주소(gujo.me/site/열쇠)로 그대로 연다.
// 요청을 받는 곳(api/)에서 addrReady 를 먼저 부른다. 열려 있으면 10분, 막혀 있으면 1분 동안 기억한다. 미리보기와 시험 서버에는 이 주소가 없다
let seen={at:0,on:false},job=null
export const addrOn=()=>env.GP_ADDR==='1'||env.VERCEL_ENV==='production'&&seen.on
export async function addrReady(get=fetch){
 if(env.VERCEL_ENV!=='production'||Date.now()-seen.at<(seen.on?600000:60000))return
 job||=(async()=>{let on=false;try{const r=await get('https://open-check.gujo.me/robots.txt',{redirect:'manual',signal:AbortSignal.timeout(2500)});on=r.status===200&&/Sitemap: https:\/\/open-check\./.test(await r.text())}catch{}seen={at:Date.now(),on};job=null})()
 if(!seen.at)await job
}
export const MAX=5
const kept=new Set([...names,'www','ww','api','app','apps','mail','email','smtp','imap','pop','ftp','ns','ns1','ns2','dns','cdn','img','image','images','static','assets','media','files','file','link','send','blog','news','help','support','cs','docs','status','login','auth','account','accounts','sso','pay','payment','checkout','billing','order','orders','partner','partners','sales','tm','crm','erp','hub','site','sites','platform','maker','dashboard','manager','root','system','security','test','dev','qa','stage','staging','preview','demo','sample','open-check','new','home','index','official','gujo','gujopick','owner','staff','team','about','terms','privacy','naver','kakao','kakaopay','google','apple','facebook','instagram','youtube','tiktok','samsung','toss','tosspay','payple','coupang','vercel','supabase','bank','gov','police','admin-gujo'])
export const clean=v=>String(v??'').normalize('NFKC').trim().toLowerCase().replace(/^https?:\/\//,'').split('/')[0].replace(/\.gujo\.me$/,'').slice(0,60)
// 쓸 수 없는 까닭. 쓸 수 있으면 빈 글자
export function why(a){
 const odd=/[^a-z0-9-]/u.exec(a)?.[0]
 return !a?'주소를 적어 주세요.':odd?/\s/.test(odd)?'주소에는 띄어쓰기를 넣을 수 없습니다.':'영문 소문자, 숫자, 줄표(-)만 쓸 수 있습니다.':a.length<3?'세 글자 이상 적어 주세요.':a.length>30?'서른 글자까지 쓸 수 있습니다.':/^-|-$|--/.test(a)?'줄표(-)는 글자 사이에 하나만 넣을 수 있습니다.':kept.has(a)?'쓸 수 없는 이름입니다. 다른 이름을 적어 주세요.':''
}
// 상호를 영문으로 옮긴 첫 제안. 국어의 로마자 표기법을 글자마다 적용한다. 예: 빛나네일 → bitnaneil
const A=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'],B=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'],C=['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t']
export const roman=v=>clean([...String(v??'').normalize('NFC')].map(c=>{const n=c.charCodeAt(0)-44032;return n>=0&&n<11172?A[Math.floor(n/588)]+B[Math.floor(n%588/28)]+C[n%28]:c}).join('').replace(/[^A-Za-z0-9]+/g,'')).slice(0,24)
export const addrOf=o=>o?.addrs?.at(-1)||''
export const hostName=a=>a+end
// 접속한 주소에서 아이디만. 우리 주소가 아니면 빈 글자. 한글 주소는 xn-- 모양으로 들어온다
export const idOf=host=>{const h=String(host||'').toLowerCase();if(!h.endsWith(end))return '';const a=h.slice(0,-end.length);return a.includes('.')?'':a.startsWith('xn--')?domainToUnicode(a).normalize('NFC'):a}
// 웹플랫폼 주소 이름은 한글도 된다. 인터넷 주소로 바꿨을 때 너무 길거나 우리 서비스 이름이면 쓰지 않는다
export const subHost=slug=>{if(!addrOn()||!slug||kept.has(slug)||/^-|-$/.test(slug))return '';const a=domainToASCII(slug);return a&&a.length<=63&&!a.includes('.')?a+end:''}
// 고객 홈페이지가 열리는 주소. 내 도메인, 아이디.gujo.me 순서이고 둘 다 없으면 빈 글자
export const homeUrl=o=>o?.custom?.active?'https://'+o.custom.host+'/':addrOn()&&addrOf(o)?'https://'+hostName(addrOf(o))+'/':''
// 다른 홈페이지가 쓰고 있는지. 예전에 쓰던 주소도 그 홈페이지 것이다
export const taken=(s,a,site)=>s.orders.some(o=>o.kind==='site'&&!o.expired&&o.receipt!==site&&o.addrs?.includes(a))
