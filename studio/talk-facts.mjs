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
export const cleanStaff=v=>{const s=clean(v,10);return s===STAFF[0]?'':s}
export const josa=(n,a,b)=>n+((n.charCodeAt(n.length-1)-44032)%28>0?a:b)
export const DAYS=['일','월','화','수','목','금','토']
const hhmm=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v||'')?v:''
// ── 상담창 꾸미기. 색은 # 여섯 자리, 나머지는 정해진 낱말만 남긴다. 비어 있으면 처음 모양 그대로다
const hex=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v.toLowerCase():''
export const LOOK={bk:['wash','dots','grid','photo'],f:['serif','round','mono'],r:['soft','square'],m:['one','chip'],hd:['color'],ok:['pill','dot','photo']},LOOK_BTNS=['hours','place','price','book','q','link','call','ask']
export const ICONS={clock:'M12 7.500v5l3.200 2M20.500 12a8.500 8.500 0 1 1-17 0 8.500 8.500 0 0 1 17 0Z',pin:'M12 21s7-6.100 7-11.500a7 7 0 0 0-14 0C5 14.900 12 21 12 21ZM14.500 9.700a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z',tag:'M3.500 12.300V4.500a1 1 0 0 1 1-1h7.800L20.500 11.700a1.500 1.500 0 0 1 0 2.100l-6.700 6.700a1.500 1.500 0 0 1-2.100 0ZM8 8h.1',cal:'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 10h16M8 3v4M16 3v4',phone:'M6 3.500h3l1.600 4.200-2 1.500a12 12 0 0 0 6.200 6.200l1.500-2 4.200 1.600v3a2 2 0 0 1-2.200 2C10.600 19.300 4.700 13.400 4 5.700A2 2 0 0 1 6 3.500Z',chat:'M20.500 11.500a8 8 0 0 1-8.500 7.600 9.700 9.700 0 0 1-3.300-.6L4 20l1.300-3.700A7.200 7.200 0 0 1 3.500 11.500 8 8 0 0 1 12 4a8 8 0 0 1 8.500 7.500Z',help:'M9.200 9.200a2.900 2.900 0 1 1 4 2.700c-.8.400-1.200 1-1.200 1.900M12 17h.1M20.500 12a8.500 8.500 0 1 1-17 0 8.500 8.500 0 0 1 17 0Z',link:'M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1',heart:'M12 20s-7.500-4.700-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.300 12 20 12 20Z',star:'m12 4 2.500 5.100 5.600.8-4 3.900.9 5.600-5-2.700-5 2.700.9-5.600-4-3.900 5.600-.8Z',gift:'M4 11h16v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19ZM3 7.500h18V11H3ZM12 7.500v13M12 7.500S10.500 3 8 3.500s-1.500 4 4 4ZM12 7.500s1.500-4.500 4-4 1.500 4-4 4Z',car:'M4 16v-3.500L6 7h12l2 5.500V16M3.500 12.500h17M4 16h16v2.500h-3V16M4 16v2.500h3V16M7.500 14.300h.1M16.500 14.300h.1',truck:'M2.500 6.500h11v10h-11ZM13.500 10h4l4 3.500v3h-8M8.500 17.500a1.700 1.700 0 1 1-3.400 0 1.700 1.700 0 0 1 3.400 0ZM19 17.500a1.700 1.700 0 1 1-3.400 0 1.700 1.700 0 0 1 3.400 0Z',camera:'M4 8.500A2.500 2.500 0 0 1 6.500 6h1.200l1.500-2h5.600l1.500 2h1.200A2.500 2.500 0 0 1 20 8.500v8a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 16.500ZM15.400 12.300a3.400 3.400 0 1 1-6.800 0 3.400 3.400 0 0 1 6.800 0Z',bag:'M5 8h14l1 12H4ZM8.500 8a3.500 3.500 0 0 1 7 0',bell:'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15ZM10 20.500h4'}
export const ICON_OF={hours:'clock',place:'pin',price:'tag',book:'cal',q:'help',link:'link',call:'phone',ask:'chat'}
export const TOPIC={hours:'영업시간',place:'위치',price:'가격',book:'예약',call:'전화하기',ask:'문의 남기기',link:'바로가기'}
const web=v=>{try{v=String(v||'').trim();const u=new URL(/^[a-z][a-z0-9+.-]*:/i.test(v)?v:'https://'+v);return /^https?:$/.test(u.protocol)&&u.hostname.includes('.')?u.href.slice(0,500):''}catch{return ''}}
// image: 사진 값을 확인하는 함수. 구조픽 ME는 사진 번호, 홈페이지는 올린 사진
export function cleanLook(raw,image){
 const b=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},o={}
 for(const k of ['c','pa','bg','bg2'])if(hex(b[k]))o[k]=hex(b[k])
 for(const [k,L] of Object.entries(LOOK))if(L.includes(b[k]))o[k]=b[k]
 for(const [k,n] of [['title',30],['sub',40],['ask',20],['ph',30],['ot',10]]){const v=clean(b[k],n);if(v)o[k]=v}
 if(Number.isInteger(b.veil)&&b.veil>=0&&b.veil<=90)o.veil=b.veil
 if(b.left===true)o.left=true
 for(const k of ['photo','cover']){const v=image&&b[k]?image(b[k]):null;if(v)o[k]=v}
 const seen=new Set(),btn=(Array.isArray(b.btn)?b.btn:[]).slice(0,60).map(x=>{if(!LOOK_BTNS.includes(x?.k))return null;const q=x.k==='q'?clean(x.q,80):'';if(x.k==='q'&&!q)return null;const id=x.k+q;if(x.k!=='link'){if(seen.has(id))return null;seen.add(id)}
  return {k:x.k,...(q?{q}:{}),...(clean(x.t,30)?{t:clean(x.t,30)}:{}),...(x.i==='none'||Object.hasOwn(ICONS,x.i||'')?{i:x.i}:{}),...(x.k==='link'&&web(x.u)?{u:web(x.u)}:{}),...(x.off===true?{off:true}:{})}}).filter(Boolean)
 if(btn.length)o.btn=btn
 return Object.keys(o).length?o:null
}
// 첫 화면 버튼의 전체 목록. 정한 순서가 있으면 그대로, 새로 생긴 것은 뒤에 붙인다. ok 는 지금 손님에게 보일 수 있는지
export function lookBtns(F,look,live){
 const has={hours:!!(F.hours||F.closed),place:!!(F.address||F.place),price:F.items.some(x=>x.p),book:live?!!(F.booking||F.items.some(x=>/예약/.test(x.n))):true,call:!!F.phone,ask:true}
 const base=[...['hours','place','price','book'].map(k=>({k})),...F.qa.map(x=>({k:'q',q:x.q}))],id=x=>x.k+(x.q||''),set=look?.btn,qs=new Set(F.qa.map(x=>x.q))
 const L=set?[...set,...base.filter(x=>!set.some(y=>id(y)===id(x))).map(x=>({...x,off:set.length>=8?true:undefined}))]:(n=>base.map(x=>{const ok=x.k==='q'||has[x.k];if(ok)n++;return ok&&n>8?{...x,off:true}:x}))(0)
 return L.filter(x=>x.k!=='q'||qs.has(x.q)).map(x=>({...x,name:x.t||x.q||TOPIC[x.k],ok:x.k==='q'||(x.k==='link'?!!web(x.u):has[x.k])}))
}
// 손님 화면에 보낼 모양. 버튼은 보일 것만, 그림은 선 모양까지 풀어서 준다
export function lookOut(look,F,live){
 const {btn,...o}=look||{}
 return {...o,...{btn:lookBtns(F,look,live).filter(x=>x.ok&&!x.off).slice(0,14).map(x=>({k:x.k,t:x.name,...(x.q?{q:x.q}:{}),...(x.u?{u:web(x.u)}:{}),...(x.i==='none'?{}:{s:ICONS[x.i||ICON_OF[x.k]]})}))}}
}
export const lookPics=(look,f)=>{if(!look)return look;const o={...look};for(const k of ['photo','cover'])if(o[k]){const v=f(o[k]);if(v)o[k]=v;else delete o[k]}return o}
// ME 페이지에서 고른 색과 모양을 상담창으로 옮긴다
export function meSkin(doc){
 const s=doc?.style||{},d={mag:['#faf9f6','#171815','#274fff'],minimal:['#ffffff','#171815','#274fff'],night:['#151619','#ffffff','#d3ff65']}[doc?.theme]||['#ffffff','#171815','#274fff'],x=s.extra||{},pa=hex(s.paper)||d[0],ink=hex(s.ink)||d[1],c=hex(s.pop)||d[2],t=hex(x.tint)
 const mix=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
 return {c,pa,bg:t&&['wash','aura'].includes(x.bg)?pa:mix(pa,ink,.05),...(t&&['wash','aura'].includes(x.bg)?{bg2:t,bk:'wash'}:['dots','grid'].includes(x.grain)?{bk:x.grain}:{}),...({book:{f:'serif'},mono:{f:'mono'},round:{f:'round'}}[x.body]||(s.font==='serif'?{f:'serif'}:{})),...({soft:{r:'soft'},square:{r:'square'},line:{r:'square'}}[s.shape]||{})}
}

// 상담창 설정에서 남기는 값. on 켜짐, hi 첫 인사, qa 물음과 답(버튼으로 보인다), time 답하는 시간
export const artId=v=>/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v||'')||typeof v==='string'&&v.length<700000&&/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/]+=*$/i.test(v)?v:null
export function cleanConf(raw){
 const b=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}
 const qa=(Array.isArray(b.qa)?b.qa:[]).slice(0,TALK_QAS).map(x=>({q:clean(x?.q,80),a:String(x?.a??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,400)})).filter(x=>x.q||x.a),hi=clean(b.hi,120)
 const time=cleanTime(b.time),staff=cleanStaff(b.staff),look=cleanLook(b.look,artId)
 return {...(b.on===true?{on:true}:{}),...(hi?{hi}:{}),qa,...(cleanItems(b.items).length?{items:cleanItems(b.items)}:{}),...(b.only===true?{only:true}:{}),...(time?{time}:{}),...(staff?{staff}:{}),...(look?{look}:{})}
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
 const F={shop:clean(doc?.name,40),phone:clean(d(of('contact')[0]).phone||d(of('vcard')[0]).phone,18),address:clean(d(of('location')[0]).address,160),hours:clean(rows.map(x=>x.day+' '+x.open+'~'+x.close).join(', '),160),closed:'',
  kakao:clean(d(of('kakao')[0]).url,300),place:'',booking:'',items:mergeItems(items.map(x=>({n:clean(x.n,40),p:clean(x.p,40),...(x.d?{d:clean(x.d,90)}:{})})).filter(x=>x.n&&!seen.has(x.n)&&seen.add(x.n)).slice(0,40),conf.items,conf.only),
  qa:[...(conf.qa||[]).filter(x=>x.q&&x.a),...faq,...notes].filter(x=>x.q&&x.a).slice(0,40),hi:clean(conf.hi,120),...(conf.time?{when:timeText(conf.time)}:{}),...(conf.staff?{staff:conf.staff}:{})}
 return {...F,look:lookOut(conf.look,F,true)}
}
