// 고객 홈페이지 문서 모델. 서버와 브라우저가 같은 파일을 쓴다. 외부 의존성 없음.
// 디자인(견본 패키지)과 콘텐츠(업체 정보·상품 등)를 나누고, 문서에는 데이터만 저장한다.
import {cleanSize} from './size.mjs'
import {cleanPop,cleanBot} from './extra.mjs'
import {cleanClip} from './film.mjs'
import {blocks,looks} from './blocks.mjs'
import {isOrig,normalizeOrig,imagesOrig} from './orig-model.mjs'
import {allot,isStock} from './photos.mjs'
import {REFER} from './price.mjs'
import {cleanPay,cleanMem} from './pay-clean.mjs'
import {cleanRef,cleanX} from './refer.mjs'
export const DOC=2
export const LIMITS={sections:24,items:60,staff:12,reviews:20,notices:20,faq:20,steps:8,gallery:24,menu:8,banners:4,deals:20,branches:40,stats:6,feats:8}
const clean=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n)
export const fail=(msg,status=409)=>{throw Object.assign(Error(msg),{status})}
const need=(ok,msg)=>{if(!ok)fail(msg)}
const uid=()=>'s'+Math.random().toString(36).slice(2,8)

// 업체 정보. ask 값은 업종 팩과 견본이 고른 항목만 단계별로 보여줄 때 쓴다.
export const INFO={
 shop:{label:'업체명',max:40,must:true},owner:{label:'대표자명',max:30,must:true,hint:'개인은 본인 이름'},registration:{label:'사업자등록번호',max:12,opt:true,hint:'사업자만 숫자 10자리, 개인은 비워 두세요'},mailorder:{label:'통신판매업신고번호',opt:true,max:40,hint:'온라인으로 파는 분만. 예: 제2026-서울강남-0000호'},
 phone:{label:'대표 연락처',max:18,must:true,kind:'tel'},email:{label:'이메일',max:100,kind:'email'},address:{label:'사업장 주소',max:120},
 hours:{label:'영업시간',max:80,hint:'예: 평일 10:00–19:00'},closed:{label:'휴무일',max:60},slogan:{label:'대표 슬로건',max:60},intro:{label:'업체 소개',max:400,kind:'long'},
 place:{label:'네이버 플레이스',max:350,kind:'url',hosts:['naver.com','naver.me']},kakao:{label:'카카오톡 채널',max:300,kind:'url',hosts:['kakao.com']},
 instagram:{label:'인스타그램',max:300,kind:'url',hosts:['instagram.com']},youtube:{label:'유튜브',max:300,kind:'url',hosts:['youtube.com','youtu.be']},
 blog:{label:'블로그',max:300,kind:'url',hosts:['naver.com','tistory.com','brunch.co.kr']},booking:{label:'외부 예약 링크',max:350,kind:'url'},store:{label:'외부 구매 링크',max:350,kind:'url'}
}
// 여러 섹션이 함께 쓰는 목록. 가격을 한 번 고치면 전표·목록·가격표·문의 선택지에 모두 반영된다.
export const LISTS={
 items:{label:'상품·서비스',max:LIMITS.items,fields:{name:['이름',40,1],group:['분류',20],price:['가격',24],desc:['설명',90],image:['사진','4:3'],grades:['옵션별 가격',200]}},
 staff:{label:'담당자',max:LIMITS.staff,fields:{name:['이름',20,1],role:['역할',30],desc:['소개',90],image:['사진','4:5']}},
 reviews:{label:'후기',max:LIMITS.reviews,fields:{body:['후기 내용',240,1],title:['제목',40],by:['작성자',24],from:['출처',30],image:['사진','4:3']}},
 notices:{label:'공지',max:LIMITS.notices,fields:{title:['제목',60,1],body:['내용',400],date:['날짜',12]}},
 faq:{label:'자주 묻는 질문',max:LIMITS.faq,fields:{title:['질문',70,1],body:['답변',300]}},
 steps:{label:'진행 과정',max:LIMITS.steps,fields:{title:['단계',26,1],body:['설명',110]}},
 gallery:{label:'갤러리',max:LIMITS.gallery,fields:{image:['사진','4:3'],title:['제목',40],desc:['짧은 설명',60]}},
 compare:{label:'전후 비교',max:8,fields:{before:['전','4:3'],after:['후','4:3'],title:['설명',40]}},
 banners:{label:'첫 화면 추가 배너',max:LIMITS.banners,fields:{title:['큰 문구',44,1],small:['작은 문구',40],image:['사진','4:3']}},
 deals:{label:'거래 내역',max:LIMITS.deals,fields:{name:['제품',40,1],price:['금액',24],date:['날짜',12],note:['짧은 설명',30],image:['사진','1:1']}},
 branches:{label:'지점',max:LIMITS.branches,fields:{name:['지점 이름',30,1],group:['지역',12],address:['주소',120],phone:['전화',18],hours:['영업시간',60],note:['안내',40],image:['사진','4:3']}},
 stats:{label:'숫자',max:LIMITS.stats,fields:{value:['숫자',14,1],label:['설명',24],note:['덧붙임',40]}},
 feats:{label:'장점',max:LIMITS.feats,fields:{title:['장점',26,1],body:['설명',90]}}
}
export const FONTS={
 plex:{label:'기본 (IBM Plex)',css:"'IBM Plex Sans KR','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 pretendard:{label:'프리텐다드',css:"'Pretendard Variable',Pretendard,'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 serif:{label:'명조',css:"'Noto Serif KR','Noto Serif CJK KR',serif"},
 jua:{label:'주아',css:"'IBM Plex Sans KR','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif",head:"Jua,'IBM Plex Sans KR','Noto Sans CJK KR',sans-serif"},
 round:{label:'고운돋움',css:"'Gowun Dodum','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 dohyeon:{label:'도현',css:"'IBM Plex Sans KR','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif",head:"'Do Hyeon','IBM Plex Sans KR','Noto Sans CJK KR',sans-serif"},
 black:{label:'굵은 고딕',css:"'IBM Plex Sans KR','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif",head:"'Black Han Sans','IBM Plex Sans KR','Noto Sans CJK KR',sans-serif"},
 pen:{label:'손글씨',css:"'IBM Plex Sans KR','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif",head:"'Nanum Pen Script','IBM Plex Sans KR',cursive"}
}
export function link(v,hosts){
 v=clean(v,400);if(!v)return ''
 let u;try{u=new URL(v)}catch{return null}
 if(u.protocol!=='https:'||u.username||u.password)return null
 return !hosts||hosts.some(d=>u.hostname===d||u.hostname.endsWith('.'+d))?u.href:null
}
// 버튼 목적지: 정해진 동작 또는 같은 페이지 섹션 또는 HTTPS 주소만 허용
export const ACTIONS={call:'전화 걸기',sms:'문자 보내기',kakao:'카카오톡 상담',inquiry:'문의 접수로 이동',map:'길찾기',booking:'외부 예약 페이지',store:'외부 구매 페이지'}
export const isImage=v=>typeof v==='string'&&(/^img-[a-f0-9]{64}$/.test(v)||/^media:[a-z0-9-]{2,40}$/.test(v))
export function image(v){
 if(!v||!isImage(v.src))return null
 const n=(x,lo,hi,d)=>Number.isFinite(+x)&&x!==null&&x!==''?Math.min(hi,Math.max(lo,Math.round(+x*100)/100)):d
 const out={src:v.src,fx:n(v.fx,0,100,50),fy:n(v.fy,0,100,50),z:n(v.z,1,3,1)}
 if(v.mx!==undefined&&v.mx!==null){out.mx=n(v.mx,0,100,50);out.my=n(v.my,0,100,50)}
 if(isImage(v.orig)&&v.orig!==v.src)out.orig=v.orig
 if(v.cut===true)out.cut=true
 if(v.alt)out.alt=clean(v.alt,80)
 if(v.w>0&&v.h>0){out.w=n(v.w,1,9999);out.h=n(v.h,1,9999)}
 return out
}
export function cleanInfo(raw={},strict=false){
 const out={},bad=[]
 for(const [k,f] of Object.entries(INFO)){
  let v=clean(raw[k],f.max)
  if(f.kind==='url'&&v){const u=link(v,f.hosts);if(u===null){bad.push(f.label+' 주소를 확인하세요.');v=''}else v=u}
  if(k==='email'&&v&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)){bad.push('이메일을 확인하세요.');v=''}
  if(k==='registration'&&v){const d=v.replace(/\D/g,'');if(d.length===10)v=d.replace(/^(\d{3})(\d{2})(\d{5})$/,'$1-$2-$3');else bad.push('사업자등록번호 10자리를 확인하세요.')}
  if(k==='phone'&&v&&(!/^[0-9 ()+-]+$/.test(v)||!/^\d{8,12}$/.test(v.replace(/\D/g,''))))bad.push('연락처를 확인하세요.')
  if(f.must&&!v)bad.push(f.label+'을(를) 입력하세요.')
  if(v)out[k]=v
 }
 if(strict&&bad.length)fail(bad[0])
 return out
}
function cleanList(key,rows){
 const spec=LISTS[key],out=[]
 for(const r of Array.isArray(rows)?rows.slice(0,spec.max):[]){
  const o={}
  for(const [k,[,size]] of Object.entries(spec.fields)){
   if(typeof size==='string'){const v=image(r?.[k]);if(v)o[k]=v}
   else{const v=clean(r?.[k],size);if(v)o[k]=v}
  }
  const primary=Object.keys(spec.fields)[0]
  if(o[primary]||key==='gallery'&&o.image||key==='compare'&&(o.before||o.after))out.push(o)
 }
 return out
}
const hex=v=>/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():null
// 저장 전 항상 통과시키는 정리 함수. 모르는 키·코드·스타일은 버린다.
// 한 번에 바꾸기를 몇 번 눌렀는지. 같은 조합이 되풀이되지 않게 한다.
export const cleanTurn=t=>{const o=Object.fromEntries(['p','w','c'].map(k=>[k,t?.[k]]).filter(([,n])=>Number.isInteger(n)&&n>0&&n<1000));return Object.keys(o).length?{turn:o}:{}}
export function normalize(raw,{strict=false}={}){
 if(isOrig(raw))return normalizeOrig(raw,{strict}) // 원본 그대로 쓰는 견본
 need(raw&&raw.v===DOC&&raw.tpl?.id,'홈페이지 문서를 확인하세요.')
 const sections=[],ids=new Set(),ref=raw.tpl.id===REFER?cleanRef(raw.ref):null
 for(const s of (raw.sections||[]).slice(0,LIMITS.sections)){
  const b=blocks[s.type],shape=b?looks(raw.tpl.style,s.type):[];if(!shape.length)continue
  let id=/^[a-z][a-z0-9-]{1,20}$/.test(s.id)&&!ids.has(s.id)?s.id:uid();ids.add(id)
  const d={}
  for(const [k,f] of Object.entries(b.fields)){
   const v=s.d?.[k]
   if(f.type==='image'){const x=image(v);if(x)d[k]=x}
   else if(f.type==='link'){
    const label=clean(v?.label,f.max||18);const to=clean(v?.to,400)
    const okTo=Object.hasOwn(ACTIONS,to)||/^#[a-z][a-z0-9-]{1,20}$/.test(to)?to:link(to)||''
    if(label&&okTo)d[k]={label,to:okTo}
   }else if(f.type==='url'){const u=link(v,f.hosts);if(u)d[k]=u}
   else if(v!==undefined&&v!==null)d[k]=clean(v,f.max+40*(/\{/.test(v)))
  }
  sections.push({id,type:s.type,variant:shape.includes(s.variant)?s.variant:shape[0],...(s.hide===true?{hide:true}:{}),...(ref&&cleanX(s.x)?{x:cleanX(s.x)}:{}),d})
 }
 need(sections.some(s=>s.type==='hero'),'첫 화면 섹션이 필요합니다.')
 const data={};for(const k of Object.keys(LISTS))data[k]=cleanList(k,raw.data?.[k])
 const menu=(raw.menu||[]).slice(0,LIMITS.menu).map(m=>({label:clean(m?.label,14),to:clean(m?.to,22)})).filter(m=>m.label&&sections.some(s=>s.id===m.to))
 const t=raw.theme||{}
 return {v:DOC,...cleanTurn(raw.turn),
  tpl:{id:clean(raw.tpl.id,40),version:clean(raw.tpl.version,20),title:clean(raw.tpl.title,40),style:clean(raw.tpl.style,40)},
  ind:{id:clean(raw.ind?.id,20)||'general',label:clean(raw.ind?.label,30)||'매장'},
  vocab:Object.fromEntries(Object.entries(raw.vocab||{}).slice(0,60).map(([k,v])=>[clean(k,20),clean(v,120)]).filter(([k])=>/^[a-zA-Z]+$/.test(k))),
  form:(Array.isArray(raw.form)?raw.form:[]).slice(0,8).map(f=>({k:clean(f.k,16).replace(/[^a-z0-9]/gi,'')||'f',label:clean(f.label,20),type:['text','select','date','photos'].includes(f.type)?f.type:'text',ph:clean(f.ph,40),req:f.req===true,opts:(f.opts||[]).slice(0,12).map(x=>clean(x,30)).filter(Boolean)})).filter(f=>f.label),
  schema:/^[A-Za-z]{3,40}$/.test(raw.schema)?raw.schema:'LocalBusiness',
  logo:image(raw.logo),
  info:cleanInfo(raw.info,strict),theme:{accent:hex(t.accent)||'#ff4a1c',font:FONTS[t.font]?t.font:'plex',motion:t.motion!==false,...(hex(t.bg)?{bg:hex(t.bg)}:{})},menu,sections,data,...cleanPop(raw.pop),...cleanBot(raw.bot,image),...cleanClip(raw.clip,image),...cleanPay(raw.pay),...cleanMem(raw.mem),...cleanSize(raw.sz,q=>{const m=/^#([^ ]+)/.exec(q);return !m||m[1]==='main'||sections.some(s=>s.id===m[1])}),...(ref?{ref}:{})}
}

// ---- 문구 토큰: {shop} {action|을} 처럼 쓰고, 한글 받침에 맞는 조사를 붙인다.
const josa={은:['은','는'],는:['은','는'],이:['이','가'],가:['이','가'],을:['을','를'],를:['을','를'],과:['과','와'],와:['과','와'],으로:['으로','로'],로:['으로','로']}
function withJosa(word,p){
 const c=word.trim().slice(-1).charCodeAt(0),pair=josa[p];if(!pair)return word
 let tail=null
 if(c>=0xac00&&c<=0xd7a3)tail=(c-0xac00)%28
 else if(c>=48&&c<=57)tail=[1,8,0,1,0,0,1,8,8,0][c-48]
 else tail=/[lmnr]$/i.test(word.trim())?4:0
 return word+(p==='으로'||p==='로'?(tail===0||tail===8?'로':'으로'):pair[tail?0:1])
}
export function words(doc){return {...doc.vocab,...doc.info,label:doc.ind.label}}
export function fill(text,w,depth=0){
 // 사업자등록번호는 선택이다. 번호가 없으면 앞에 붙은 이름표도 함께 뺀다.
 return String(w.registration?text??'':String(text??'').replace(/사업자(?:등록)?\s?번호\s*:?\s*(?=\{registration\})/g,'')).replace(/\{([a-zA-Z][a-zA-Z0-9]*)(?:\|([가-힣]{1,2}))?\}/g,(_,k,p)=>{
  let v=w[k]??'';if(depth<3&&/\{/.test(v))v=fill(v,w,depth+1)
  return p&&v?withJosa(v,p):v
 })
}
// ---- 색: 대표색에서 배경·글자색을 계산해 어떤 색을 골라도 글자가 읽히게 한다.
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]}
export const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
export function palette(accent,paper='#ffffff'){
 const ink='#14171a',white='#ffffff'
 const on=contrast(accent,ink)>=contrast(accent,white)?ink:white
 let deep=accent;for(let i=0;i<14&&contrast(deep,paper)<4.6;i++)deep=mix(deep,'#000000',.09)
 let glow=accent;for(let i=0;i<14&&contrast(glow,'#1b1f22')<4.6;i++)glow=mix(glow,'#ffffff',.1)
 return {accent,on,deep,glow,wash:mix(accent,'#ffffff',.88)}
}

// ---- 견본 + 업종 + 업체 정보 → 새 문서
export function matchIndustry(packs,text){
 const q=clean(text,40).toLowerCase().replace(/\s/g,'')
 if(!q)return packs.find(p=>p.id==='general')
 let best=null,score=0
 for(const p of packs)for(const m of [p.label,...(p.match||[])]){
  const k=m.toLowerCase().replace(/\s/g,'')
  const s=q===k?100+k.length:q.includes(k)?10+k.length:k.includes(q)&&q.length>1?5+q.length:0
  if(s>score){score=s;best=p}
 }
 return best||packs.find(p=>p.id==='general')
}
// 견본이 부르는 사진 자리. 업종 팩에 없으면 가까운 사진으로 대신한다. cut-으로 시작하는 사진은 배경을 지운 제품 사진이다.
const NEAR={product:'hero',product2:'process',product3:'process',scene1:'hero',scene2:'process',scene3:'hero',detail:'process'}
export function compose(pkg,pack,{label,info={},data={},logo}={}){
 const A=pack.shots?allot(pack):null,own=k=>Array.isArray(data[k])&&data[k].length
 let m=pack.media||{},focus=pack.focus||{}
 // 새 업종 팩은 화면에 필요한 자리만큼 서로 다른 사진을 나눠 받는다.
 if(A)A.keep(own('items')&&!data.items.auto?0:pack.items.length)
 if(A&&!own('gallery')&&pkg.defaults.sections.some(s=>s.type==='gallery'&&!s.hide&&!(s.when&&!(pack.modules||[]).includes(s.when))))A.save(5)
 const shot=n=>{if(!n)return;const [name,fx,fy,z,mx,my]=Array.isArray(n)?n:[n];return {src:'media:'+name,...(/^cut-/.test(name)?{cut:true}:{}),z:z??1,...(mx!==undefined?{mx,my}:{}),fx:fx??focus[name]?.[0]??50,fy:fy??focus[name]?.[1]??50}}
 const place=n=>A?A.get(n):m[n]??m[NEAR[n]]
 // 사진은 첫 화면, 배너, 나머지 순서로 나눠 준다. 큰 화면에 업종과 어울리는 사진이 먼저 들어간다.
 const shots=new Map(),fillPics=s=>{const o={};for(const [k,f] of Object.entries(blocks[s.type].fields))if(f.type==='image'&&typeof s.d?.[k]==='string')o[k]=A&&s.when&&!(pack.modules||[]).includes(s.when)?null:shot(place(s.d[k]));shots.set(s,o)}
 for(const s of pkg.defaults.sections)if(s.type==='hero')fillPics(s)
 const banners=own('banners')?data.banners:(pkg.defaults.data?.banners||[]).map(x=>({...x,image:typeof x.image==='string'?shot(place(x.image)):x.image}))
 for(const s of pkg.defaults.sections)if(s.type!=='hero')fillPics(s)
 const sections=pkg.defaults.sections.map(s=>{
  const d=structuredClone(s.d||{})
  for(const [k,v] of Object.entries(shots.get(s))){d[k]=v;if(!v)delete d[k]}
  if(pack.go)for(const v of Object.values(d))if(v?.label==='{action}')v.to=pack.go
  const skip=s.when&&!(pack.modules||[]).includes(s.when)
  return {id:s.id,type:s.type,variant:s.variant,...(s.x?{x:s.x}:{}),...(s.hide||skip?{hide:true}:{}),d}
 })
 const copy=Object.fromEntries(Object.entries(pack.copy||{}).map(([k,v])=>['c'+k[0].toUpperCase()+k.slice(1),v])),name=clean(label,30)||pack.label
 {const L=String(copy.cHeadline||'').split('\n');if(copy.cHeadline)copy.cHeadTwo=L.length<3?copy.cHeadline:[[L[0]+' '+L[1],L.slice(2).join(' ')],[L[0],L.slice(1).join(' ')]].sort((a,b)=>Math.max(...a.map(x=>x.length))-Math.max(...b.map(x=>x.length)))[0].join('\n')}
 if(pack.en)copy.en=pack.en;if(pack.see)copy.see=pack.see
 if(A){m={items:pack.items.map((_,i)=>A.item(i)),gallery:[...new Set([...A.saved,...A.left()])].slice(0,8)};m.gallery.forEach(n=>A.used.add(n));while(m.gallery.length<4){const n=A.get('gallery');if(!n)break;m.gallery.push(n)}const G=pkg.defaults.sections.find(s=>s.type==='gallery')?.x;if(G?.c>1&&!G.s&&m.gallery.length>G.c&&m.gallery.length%G.c===1)m.gallery.pop()}
 // 직접 입력한 업종에 이미 들어 있는 낱말은 소개 줄에서 되풀이하지 않는다. (중고폰 매입 + 매입 · 판매)
 if(/^\{label\} /.test(copy.cKicker||'')&&copy.cKicker.slice(8).split(/[\s·]+/).some(x=>x&&name.includes(x)))copy.cKicker='{label}'
 const items=(own('items')?data.items:pack.items||[]).map((x,i)=>x.image||own('items')&&!data.items.auto?x:{...x,image:shot(A?m.items[i]:m.items?.[i%(m.items.length||1)])})
 return normalize({v:DOC,tpl:{id:pkg.manifest.id,version:pkg.manifest.version,title:pkg.manifest.title,style:pkg.manifest.style},
  ind:{id:pack.id,label:name},vocab:{...pack.vocab,...copy},
  ref:pkg.ref,form:pack.form,schema:pack.schema,logo,info,theme:{...pkg.defaults.theme,...(pack.accent&&!pkg.defaults.theme?.keep?{accent:pack.accent}:{})},menu:pkg.defaults.menu,sections,
  data:{...data,items,steps:own('steps')?data.steps:pack.steps,faq:own('faq')?data.faq:pack.faq,gallery:own('gallery')?data.gallery:(m.gallery||[]).map((n,i)=>({...pack.gallery?.[i],image:shot(n)})),
  banners,...(own('feats')?{}:pkg.defaults.sections.some(s=>s.type==='feats')?{feats:(pack.feats||[]).map(([title,body])=>({title,body}))}:{})}})
}
// 견본만 바꾸고 콘텐츠는 유지
export function switchTemplate(doc,pkg,pack){
 return compose(pkg,pack,{label:doc.ind.label,info:doc.info,data:doc.data,logo:doc.logo})
}
export function images(doc){
 if(isOrig(doc))return imagesOrig(doc)
 const out=new Set(),add=v=>{if(v)for(const k of [v.src,v.orig])if(/^img-/.test(k||''))out.add(k)}
 add(doc.logo);add(doc.clip?.p);add(doc.bot?.look?.photo);add(doc.bot?.look?.cover);for(const s of doc.sections)for(const v of Object.values(s.d))if(v&&typeof v==='object')add(v)
 for(const rows of Object.values(doc.data))for(const r of rows)for(const v of Object.values(r))if(v&&typeof v==='object')add(v)
 return [...out]
}
export function samples(doc){
 let n=0;const add=v=>{if(/^media:/.test(v?.src||''))n++}
 for(const s of doc.sections)if(!s.hide)for(const v of Object.values(s.d))if(v&&typeof v==='object')add(v)
 for(const [k,rows] of Object.entries(doc.data))for(const r of rows)for(const v of Object.values(r))if(v&&typeof v==='object')add(v)
 return n
}
// 게시 전 점검. block은 게시 불가, warn은 안내만.
export function review(doc,pack){
 const block=[],warn=[],facts=[]
 try{cleanInfo(doc.info,true)}catch(e){block.push(e.message)}
 const same=(a,b)=>JSON.stringify((a||[]).map(x=>[x.name||x.title,x.body||x.desc]))===JSON.stringify((b||[]).map(x=>[x.name||x.title,x.body||x.desc]))
 if(pack){
  if(same(doc.data.items,pack.items)){warn.push('상품·서비스가 업종 기본 문구 그대로입니다. 실제 품목과 가격으로 바꿔 주세요.');if(pack.auto)facts.push({kind:'items',text:'상품·서비스 '+doc.data.items.length+'개의 이름과 설명이 예시 그대로입니다'})}
  if(same(doc.data.steps,pack.steps)&&doc.sections.some(s=>s.type==='steps'&&!s.hide))warn.push('진행 과정이 기본 문구입니다. 실제 운영 방식과 맞는지 확인하세요.')
 }
 const n=samples(doc);if(n)warn.push('업종 기본 사진이 '+n+'장 남아 있습니다. 실제 사진으로 바꾸면 더 정확합니다. 남아 있으면 하단에 예시 이미지라고 표시합니다.')
 if(!doc.info.address)warn.push('주소가 없어 길찾기 버튼이 표시되지 않습니다.')
 return {block,warn,facts}
}
