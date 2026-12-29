// 구조픽 ME 페이지에서 자동 안내에 쓰는 사실을 읽는다. 손님에게 이미 보이는 블록의 값만 쓴다.
const clean=(v,n)=>String(v??'').replace(/<[^>]*>/g,' ').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').replace(/[ \u00a0]+/g,' ').trim().slice(0,n)
const won=n=>Number(n).toLocaleString('ko-KR')+'원'
export const TALK_QAS=30
// 채팅에서만 따로 정한 가격. 이름과 가격을 모두 적은 것만 손님에게 쓴다
export const PRICES=40
export const cleanItems=L=>(Array.isArray(L)?L:[]).slice(0,PRICES).map(x=>({n:clean(x?.n,40),p:clean(x?.p,40),...(clean(x?.d,90)?{d:clean(x.d,90)}:{})})).filter(x=>x.n||x.p)
export const plainName=s=>String(s||'').toLowerCase().replace(/[^0-9a-z가-힣]/g,'')
// 사이트에 적힌 가격에 따로 정한 가격을 얹는다. 이름이 같으면 따로 정한 가격이 먼저다. only 면 따로 정한 것만 안내한다
export function mergeItems(site,own,only){
 const L=(own||[]).filter(x=>x.n&&x.p),put=new Map(L.map(x=>[plainName(x.n),x]));if(only)return L
 const out=site.map(x=>{const k=plainName(x.n),y=put.get(k);if(!y)return x;put.delete(k);return {...x,...y}});return [...put.values(),...out].slice(0,60)
}
// 손님에게 보일 답하는 사람의 이름
export const STAFF=['사장님','원장님','선생님','담당자','직원']
export const josa=(n,a,b)=>n+((n.charCodeAt(n.length-1)-44032)%28>0?a:b)
export const DAYS=['일','월','화','수','목','금','토']
const hhmm=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v||'')?v:''
// 상담창 설정에서 남기는 값. on 켜짐, hi 첫 인사, qa 물음과 답(버튼으로 보인다), time 답하는 시간
export function cleanConf(raw){
 const b=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}
 const qa=(Array.isArray(b.qa)?b.qa:[]).slice(0,TALK_QAS).map(x=>({q:clean(x?.q,80),a:String(x?.a??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,400)})).filter(x=>x.q||x.a),hi=clean(b.hi,120)
 const time=cleanTime(b.time),staff=STAFF.slice(1).includes(b.staff)?b.staff:''
 return {...(b.on===true?{on:true}:{}),...(hi?{hi}:{}),qa,...(cleanItems(b.items).length?{items:cleanItems(b.items)}:{}),...(b.only===true?{only:true}:{}),...(time?{time}:{}),...(staff?{staff}:{})}
}
export const cleanTime=v=>{const t=v&&typeof v==='object'?v:null,from=hhmm(t?.from),to=hhmm(t?.to),days=[...new Set((Array.isArray(t?.days)?t.days:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<7))].sort(),on=from&&to&&from!==to,some=days.length&&days.length<7
 return t&&(on||some)?{...(on?{from,to}:{}),...(some?{days}:{})}:null}
// 답하는 시간을 사람이 읽는 말로. 예: 월, 화, 수 10:00~19:00
export const timeText=t=>t?[t.days?.length?[1,2,3,4,5,6,0].filter(d=>t.days.includes(d)).map(d=>DAYS[d]).join(', '):'',t.from&&t.to?t.from+'~'+t.to:''].filter(Boolean).join(' '):''
export function meFacts(doc,conf={}){
 const L=(doc?.blocks||[]).filter(b=>!b.hidden&&(!b.from||b.from<=Date.now())&&(!b.until||b.until>Date.now())),of=k=>L.filter(b=>b.kind===k),d=b=>b?.data||{}
 const h=d(of('hours')[0]),rows=(h.items||[]).filter(x=>x.open&&x.close)
 const items=[...of('menuList').flatMap(b=>(d(b).items||[]).map(x=>({n:x.label,p:/\d/.test(x.price||'')?x.price:'',d:x.body}))),
  ...['goods','digital','vod','reservation'].flatMap(k=>of(k).map(b=>({n:b.label,p:d(b).price?won(d(b).price):'',d:d(b).body}))),...of('product').map(b=>({n:b.label,p:'',d:''}))]
 const seen=new Set(),faq=of('faq').flatMap(b=>(d(b).items||[]).map(x=>({q:clean(x.question,80),a:clean(x.answer,400)}))),notes=of('steps').slice(0,1).map(b=>({q:clean(b.label||'진행 순서',80),a:clean((d(b).items||[]).map((x,i)=>(i+1)+'. '+x.label).join('\n').replace(/\n/g,'\u2028'),400).replace(/\u2028/g,'\n')}))
 return {shop:clean(doc?.name,40),phone:clean(d(of('contact')[0]).phone||d(of('vcard')[0]).phone,18),address:clean(d(of('location')[0]).address,160),hours:clean(rows.map(x=>x.day+' '+x.open+'~'+x.close).join(', '),160),closed:'',
  kakao:clean(d(of('kakao')[0]).url,300),place:'',booking:'',items:mergeItems(items.map(x=>({n:clean(x.n,40),p:clean(x.p,40),...(x.d?{d:clean(x.d,90)}:{})})).filter(x=>x.n&&!seen.has(x.n)&&seen.add(x.n)).slice(0,40),conf.items,conf.only),
  qa:[...(conf.qa||[]).filter(x=>x.q&&x.a),...faq,...notes].filter(x=>x.q&&x.a).slice(0,40),hi:clean(conf.hi,120),...(conf.time?{when:timeText(conf.time)}:{}),...(conf.staff?{staff:conf.staff}:{})}
}
