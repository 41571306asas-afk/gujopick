// 게시한 뒤에 쓰는 기능: 휴무·이벤트 알림창(pop), 글꼴(theme.f), 구역 순서(ord), 방문과 전화 횟수(hit).
// 고객 문서에는 정해진 값만 남기고, 화면에는 견본 코드 뒤에 덧붙이는 방식으로만 적용한다. 쓰지 않은 홈페이지는 한 글자도 달라지지 않는다.
import {SPOT} from './size.mjs'
import {cleanTime,cleanItems,cleanLook,cleanStaff} from '../talk-facts.mjs'
const clean=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n)
const js=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,''),code=f=>f.toString().replace(/<\//g,'<\\/')
export const today=(at=Date.now())=>new Date(at+32400000).toISOString().slice(0,10)
// ---- 알림창. t 제목, b 내용, f 시작일, u 마지막 날. 날짜는 한국 시간이다.
export const POPS=3
const DAY=/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
export function cleanPop(raw){
 const L=(Array.isArray(raw)?raw:[]).slice(0,POPS).map(x=>{const t=clean(x?.t,40),b=clean(x?.b,300);let f=DAY.test(x?.f)?x.f:'',u=DAY.test(x?.u)?x.u:'';if(f&&u&&f>u)[f,u]=[u,f];return {t,b,f,u,...(x?.off===true?{off:true}:{})}}).filter(x=>x.t||x.b)
 return L.length?{pop:L}:{}
}
// 지금 상태: wait 아직, on 보이는 중, past 지남, off 꺼 둠
export const popState=(x,day=today())=>x.off?'off':x.u&&x.u<day?'past':x.f&&x.f>day?'wait':'on'
// ---- 자동 상담(bot.mjs). 고객 문서에 남기는 값. on 켜짐, hi 첫 인사, qa 물음과 답
export const QAS=30
export function cleanBot(raw,image){
 const b=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:null;if(!b)return {}
 const qa=(Array.isArray(b.qa)?b.qa:[]).slice(0,QAS).map(x=>({q:clean(x?.q,80),a:clean(x?.a,400)})).filter(x=>x.q||x.a),hi=clean(b.hi,120)
 const time=cleanTime(b.time),staff=cleanStaff(b.staff),items=cleanItems(b.items),look=cleanLook(b.look,image) // look 상담창 꾸미기, items 채팅에서만 쓰는 가격, only 그 가격만 쓰기, live 사장님이 상담함에서 이어서 답하기, time 답하는 시간, staff 답하는 사람 이름
 return b.on===true||qa.length||hi||items.length||look?{bot:{...(b.on===true?{on:true}:{}),...(b.live===true?{live:true}:{}),...(hi?{hi}:{}),...(time?{time}:{}),...(staff?{staff}:{}),...(items.length?{items}:{}),...(b.only===true?{only:true}:{}),...(look?{look}:{}),qa}}:{}
}
// 화면 안에서 실행한다. 견본 모양이 섞이지 않게 따로 떼어 그리고, 글은 글자로만 넣는다.
export function popRun(d,L,o){
 const k=new Date(Date.now()+32400000).toISOString().slice(0,10),on=o&&o.all?L:L.filter(x=>(!x.f||x.f<=k)&&(!x.u||x.u>=k));if(!on.length)return null
 const say=v=>{const t=new Date(v+'T00:00:00Z');return (t.getUTCMonth()+1)+'월 '+t.getUTCDate()+'일('+'일월화수목금토'[t.getUTCDay()]+')'},E=(t,c,v)=>{const e=d.createElement(t);if(c)e.className=c;if(v)e.textContent=v;return e}
 const host=E('div');host.id='gp-pop';host.style.cssText='all:initial;position:fixed;inset:0;z-index:2147483200';const s=host.attachShadow({mode:'open'}),st=E('style')
 st.textContent='*{box-sizing:border-box}.bg{position:fixed;inset:0;background:#0b1220b3;display:grid;place-items:center;padding:20px}.box{width:min(400px,100%);max-height:min(82vh,640px);overflow:auto;background:#fff;color:#191f28;border-radius:22px;padding:28px 24px 20px;box-shadow:0 24px 70px #0006;font:16px/1.65 "Pretendard Variable",Pretendard,system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere;letter-spacing:-.01em}section+section{margin-top:22px;padding-top:22px;border-top:1px solid #e5e8eb}.d{margin:0 0 6px;color:#1b64da;font-weight:700;font-size:15px}h2{margin:0;font-size:23px;line-height:1.35;letter-spacing:-.03em}.b{margin:8px 0 0;color:#333d4b;white-space:pre-line}button{all:unset;box-sizing:border-box;display:block;width:100%;margin-top:24px;padding:14px;border-radius:14px;background:#191f28;color:#fff;font:700 16px/1.4 inherit;font-family:inherit;text-align:center;cursor:pointer}button:focus-visible{outline:3px solid #5a96ff;outline-offset:2px}'
 const bg=E('div','bg'),box=E('div','box');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','알림')
 for(const x of on){const c=E('section');if(x.f||x.u)c.append(E('p','d',x.f&&x.u?(x.f===x.u?say(x.f):say(x.f)+' ~ '+say(x.u)):x.f?say(x.f)+'부터':say(x.u)+'까지'));if(x.t)c.append(E('h2','',x.t));if(x.b)c.append(E('p','b',x.b));box.append(c)}
 const x=E('button','','닫기'),esc=e=>{if(e.key==='Escape')shut()},shut=()=>{host.remove();d.removeEventListener('keydown',esc)};x.type='button';x.onclick=shut;bg.onclick=e=>{if(e.target===bg)shut()};d.addEventListener('keydown',esc)
 box.append(x);bg.append(box);s.append(st,bg);d.documentElement.append(host);x.focus({preventScroll:true});return host
}
// ---- 방문과 전화 누른 횟수. 손님을 알아볼 수 있는 정보는 보내지 않고, 새로고침과 검색 로봇은 세지 않는다.
export const HITS={v:'방문',q:'QR코드로 방문',c:'전화 누름',k:'카카오톡 누름',m:'지도 누름',b:'자동 상담 열기'}
// 어디에서 들어왔는지. 사이트 이름만 정해진 몇 가지로 나눠 세고, 주소나 검색어는 보내지도 적지도 않는다. 매달 보내는 통계 보고서에 쓴다.
export const FROM={n:'네이버',g:'구글',i:'인스타그램',k:'카카오톡',y:'유튜브',f:'페이스북',d:'다음',e:'다른 사이트',z:'주소를 바로 열거나 앱에서'}
export function hitRun(w,u){
 const d=w.document,n=w.navigator;if(/bot\b|crawl|spider|headless|lighthouse|facebookexternalhit|scrap|preview/i.test(n.userAgent)||n.webdriver)return
 const send=(k,f)=>{try{w.fetch(u,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({hit:k,...(f?{from:f}:{})}),keepalive:true}).catch(()=>{})}catch{}}
 const from=()=>{let r='';try{r=new w.URL(d.referrer).hostname}catch{}const a=n.userAgent;for(const [k,h,x] of [['n',/(^|\.)naver\.(com|me)$/,/NAVER\(/],['i',/(^|\.)instagram\.com$/,/Instagram/],['k',/(^|\.)kakao\.com$/,/KAKAOTALK/],['g',/(^|\.)google\.[a-z.]+$/],['y',/(^|\.)(youtube\.com|youtu\.be)$/],['f',/(^|\.)(facebook\.com|fb\.com)$/,/FBA[NV]/],['d',/(^|\.)daum\.net$/]])if(h.test(r)||x&&!r&&x.test(a))return k;return r&&r!==w.location.hostname?'e':'z'}
 const way=(w.performance.getEntriesByType('navigation')[0]||{}).type
 if(way!=='reload'&&way!=='back_forward'){const go=()=>{if(d.visibilityState!=='visible')return;d.removeEventListener('visibilitychange',go);/[?&]from=qr\b/.test(w.location.search)?send('q'):send('v',from())};w.setTimeout(()=>{d.addEventListener('visibilitychange',go);go()},1200)}
 let last=0;w.addEventListener('click',e=>{const a=e.composedPath().find(x=>x.tagName==='A'&&x.getAttribute('href'));if(!a)return;const h=a.getAttribute('href'),k=/^tel:/i.test(h)?'c':/^https?:\/\/(pf|open)\.kakao\.com/i.test(h)?'k':/^https?:\/\/((m\.|place\.|m\.place\.)?map\.(naver|kakao)\.com|naver\.me|(m\.)?place\.naver\.com|maps\.(google|app\.goo))/i.test(h)?'m':'';if(k&&Date.now()-last>1500){last=Date.now();send(k)}},true)
}
// 게시 화면 맨 끝에 붙인다. 이미 지난 알림은 싣지 않는다.
export function tail(doc,{nonce,lead,edit,pop=true}={}){
 if(edit)return '';const n=nonce?` nonce="${nonce}"`:'',L=(pop&&doc.pop||[]).filter(x=>!['off','past'].includes(popState(x)))
 return (L.length?`<script${n}>(${code(popRun)})(document,${js(L)})</script>`:'')+(lead?`<script${n}>(${code(hitRun)})(window,${js(lead)})</script>`:'')
}
// ---- 글꼴. 원본 화면 견본에 쓴다. head 만 있는 글꼴은 제목만 바꾼다.
const G='https://fonts.googleapis.com/css2?family='
export const FACES={
 pretendard:{label:'프리텐다드',href:'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css',css:"'Pretendard Variable',Pretendard,'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 plex:{label:'또렷한 고딕',href:G+'IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap',css:"'IBM Plex Sans KR','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 serif:{label:'명조',href:G+'Noto+Serif+KR:wght@400;600;700;900&display=swap',css:"'Noto Serif KR','Noto Serif CJK KR',serif"},
 round:{label:'고운돋움',href:G+'Gowun+Dodum&display=swap',css:"'Gowun Dodum','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 jua:{label:'주아 (제목)',href:G+'Jua&display=swap',head:"Jua,'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 dohyeon:{label:'도현 (제목)',href:G+'Do+Hyeon&display=swap',head:"'Do Hyeon','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 black:{label:'굵은 고딕 (제목)',href:G+'Black+Han+Sans&display=swap',head:"'Black Han Sans','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 pen:{label:'손글씨 (제목)',href:G+'Nanum+Pen+Script&display=swap',head:"'Nanum Pen Script','Apple SD Gothic Neo',cursive"}
}
export const cleanFace=k=>Object.hasOwn(FACES,k||'')?{f:k}:{}
const HEADS='h1,h2,h3,[data-gph]',inner=s=>s.split(',').flatMap(x=>[x,x+' *']).join(',')
export function faceCss(k){
 const F=Object.hasOwn(FACES,k||'')&&FACES[k];if(!F)return ''
 return `@import url("${F.href}");`+(F.css?`body,body :not(svg *):not(canvas):not(#gp-grab){font-family:${F.css}!important}`:`:is(${inner(HEADS)}):not(svg *){font-family:${F.head}!important;${k==='black'||k==='dohyeon'||k==='jua'||k==='pen'?'font-weight:400!important;font-style:normal!important':''}}`)
}
// ---- 구역 순서. 요소를 옮기지 않고 보이는 순서만 바꾼다. q 구역들을 담은 요소, o 보이는 순서대로 적은 자식 번호(1부터).
export function cleanOrd(raw){
 if(!raw||typeof raw!=='object'||typeof raw.q!=='string'||raw.q.length>300||!SPOT.test(raw.q))return {}
 const nums=L=>[...new Set((Array.isArray(L)?L:[]).filter(n=>Number.isInteger(n)&&n>0&&n<=120))],o=nums(raw.o)
 return o.length>1&&o.some((n,i)=>i&&n<o[i-1])?{ord:{q:raw.q,o}}:{}
}
export function ordCss(ord){
 if(!ord)return '';const q=ord.q
 return `${q}{display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important}${q}>*{order:999;flex:0 0 auto}:where(${q}>:not(img,svg,button,a,canvas,video)){width:-moz-available;width:-webkit-fill-available;width:stretch}${ord.o.map((n,i)=>`${q}>:nth-child(${n}){order:${i+1}}`).join('')}`
}
export const extraCss=doc=>(doc.theme?.f?`<style id="gp-font">${faceCss(doc.theme.f)}</style>`:'')+(doc.ord?`<style id="gp-ord">${ordCss(doc.ord)}</style>`:'')
