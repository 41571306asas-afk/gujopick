// 견본이 다른 주소에서 열렸다는 신호를 받는 곳. 우리 고객의 도메인이면 넘어가고, 처음 보는 주소면 적어 두고 구조픽에 메일로 한 번 알린다.
import {run} from '../hub/store.mjs'
import {mail} from '../shop/mail.mjs'
import {read,siteOf} from '../studio/database.mjs'
// 번역, 검색 저장본, 기록 보관소처럼 베낀 것이 아닌 곳
const FINE=/(^|\.)(translate\.goog|googleusercontent\.com|google\.[a-z.]+|naver\.(com|net)|daum\.net|kakao\.com|bing\.com|microsofttranslator\.com|archive\.org|archive\.(today|ph|is)|yandex\.[a-z]+|baidu\.com|papago\.naver\.net|localhost|local|internal|test|invalid)$/
export const hostOk=h=>/^(?=.{4,200}$)(?:[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(h)
export async function known(h){
 if(!hostOk(h)||FINE.test(h)||/(^|\.)(gujo\.me|gujopick\.com|vercel\.app)$/.test(h))return true
 const {r}=await run('_',db=>db.get('hosts',h));if(r)return true
 return !!siteOf((await read()).value.orders,{host:h})
}
export async function report(q){
 const h=String(q.seal||'').toLowerCase().slice(0,200),s=String(q.s||'').replace(/[^a-z0-9/_.-]/gi,'').slice(0,60),m=String(q.m||'').replace(/[^a-z0-9]/gi,'').slice(0,20)
 if(await known(h))return {copy:false}
 const day=new Date(Date.now()+324e5).toISOString().slice(0,10),{r}=await run('_',async db=>{
  const x=await db.get('copies',h),now=Date.now();if(x){if(now-x.last>36e5){x.last=now;x.n++;if(!x.pages.includes(s))x.pages=[...x.pages,s].slice(-20);await db.put('copies',x)}return {ok:x.ok}}
  const c=await db.get('usage','copies-'+day)||{id:'copies-'+day,n:0};if(c.n>=30)return {} // 장난으로 가짜 주소를 쏟아 넣어도 하루 서른 곳까지만 적는다
  await db.put('usage',{...c,n:c.n+1});await db.put('copies',{id:h,at:now,last:now,n:1,pages:[s],mark:m});return {fresh:c.n<5}
 })
 if(r.fresh)await mail({to:process.env.GP_ALERT_MAIL||'hello@gujopick.com',shop:'구조픽',kind:'code',subject:'견본을 옮겨 간 것으로 보이는 주소: '+h,lines:['구조픽 견본('+s+')이 '+h+' 에서 열렸어요.','허락한 곳이 아니라면 화면을 저장해 두고 내려 달라고 요청하세요. 처음 발견한 시각과 견본 번호는 저장해 두었어요.']}).catch(()=>{})
 return {copy:!r.ok}
}
