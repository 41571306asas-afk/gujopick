// 고객 홈페이지 문서 모델. 서버와 브라우저가 같은 파일을 쓴다. 외부 의존성 없음.
// 디자인(견본 패키지)과 콘텐츠(업체 정보·상품 등)를 나누고, 문서에는 데이터만 저장한다.
import {blocks,looks} from './blocks.mjs'
export const DOC=2
export const LIMITS={sections:24,items:60,staff:12,reviews:20,notices:20,faq:20,steps:8,gallery:24,menu:8,banners:4,deals:20,branches:40,stats:6}
const clean=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n)
export const fail=(msg,status=409)=>{throw Object.assign(Error(msg),{status})}
const need=(ok,msg)=>{if(!ok)fail(msg)}
const uid=()=>'s'+Math.random().toString(36).slice(2,8)

// 업체 정보. ask 값은 업종 팩과 견본이 고른 항목만 단계별로 보여줄 때 쓴다.
export const INFO={
 shop:{label:'업체명',max:40,must:true},owner:{label:'대표자명',max:30,must:true},registration:{label:'사업자등록번호',max:12,must:true,hint:'숫자 10자리'},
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
 stats:{label:'숫자',max:LIMITS.stats,fields:{value:['숫자',14,1],label:['설명',24],note:['덧붙임',40]}}
}
export const FONTS={
 plex:{label:'기본 (IBM Plex)',css:"'IBM Plex Sans KR','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 pretendard:{label:'프리텐다드',css:"'Pretendard Variable',Pretendard,'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"},
 serif:{label:'명조',css:"'Noto Serif KR','Noto Serif CJK KR',serif"},
 jua:{label:'주아',css:"'IBM Plex Sans KR','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif",head:"Jua,'IBM Plex Sans KR','Noto Sans CJK KR',sans-serif"},
 round:{label:'고운돋움',css:"'Gowun Dodum','Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif"}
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
export function normalize(raw,{strict=false}={}){
 need(raw&&raw.v===DOC&&raw.tpl?.id,'홈페이지 문서를 확인하세요.')
 const sections=[],ids=new Set()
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
  sections.push({id,type:s.type,variant:shape.includes(s.variant)?s.variant:shape[0],...(s.hide===true?{hide:true}:{}),d})
 }
 need(sections.some(s=>s.type==='hero'),'첫 화면 섹션이 필요합니다.')
 const data={};for(const k of Object.keys(LISTS))data[k]=cleanList(k,raw.data?.[k])
 const menu=(raw.menu||[]).slice(0,LIMITS.menu).map(m=>({label:clean(m?.label,14),to:clean(m?.to,22)})).filter(m=>m.label&&sections.some(s=>s.id===m.to))
 const t=raw.theme||{}
 return {v:DOC,
  tpl:{id:clean(raw.tpl.id,40),version:clean(raw.tpl.version,20),title:clean(raw.tpl.title,40),style:clean(raw.tpl.style,40)},
  ind:{id:clean(raw.ind?.id,20)||'general',label:clean(raw.ind?.label,30)||'매장'},
  vocab:Object.fromEntries(Object.entries(raw.vocab||{}).slice(0,60).map(([k,v])=>[clean(k,20),clean(v,120)]).filter(([k])=>/^[a-zA-Z]+$/.test(k))),
  form:(Array.isArray(raw.form)?raw.form:[]).slice(0,8).map(f=>({k:clean(f.k,16).replace(/[^a-z0-9]/gi,'')||'f',label:clean(f.label,20),type:['text','select','date','photos'].includes(f.type)?f.type:'text',ph:clean(f.ph,40),req:f.req===true,opts:(f.opts||[]).slice(0,12).map(x=>clean(x,30)).filter(Boolean)})).filter(f=>f.label),
  schema:/^[A-Za-z]{3,40}$/.test(raw.schema)?raw.schema:'LocalBusiness',
  logo:image(raw.logo),
  info:cleanInfo(raw.info,strict),theme:{accent:hex(t.accent)||'#ff4a1c',font:FONTS[t.font]?t.font:'plex',motion:t.motion!==false},menu,sections,data}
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
 return String(text??'').replace(/\{([a-zA-Z]+)(?:\|([가-힣]{1,2}))?\}/g,(_,k,p)=>{
  let v=w[k]??'';if(depth<3&&/\{/.test(v))v=fill(v,w,depth+1)
  return p&&v?withJosa(v,p):v
 })
}
// ---- 색: 대표색에서 배경·글자색을 계산해 어떤 색을 골라도 글자가 읽히게 한다.
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]}
export const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
export function palette(accent){
 const ink='#14171a',white='#ffffff'
 const on=contrast(accent,ink)>=contrast(accent,white)?ink:white
 let deep=accent;for(let i=0;i<14&&contrast(deep,'#ffffff')<4.6;i++)deep=mix(deep,'#000000',.09)
 let glow=accent;for(let i=0;i<14&&contrast(glow,'#1b1f22')<4.6;i++)glow=mix(glow,'#ffffff',.1)
 return {accent,on,deep,glow,wash:mix(accent,'#ffffff',.88)}
}

// ---- 견본 + 업종 + 업체 정보 → 새 문서
// Explicit categories take precedence over shared words like 미용 and 마트.
const sectors=[
 ['stay','펜션',/펜션|팬션|풀빌라|숙박|리조트|게스트하우스|민박|독채스테이|호텔|글램핑|^스테이$/, '객실 예약 문의','머물고 싶은 하루','날짜와 인원을 알려주시면 이용 가능한 객실과 요금을 안내해 드려요.','객실 안내,이용 요금,부대시설,입실과 퇴실','숙박 날짜 선택,인원과 객실 문의,예약 가능 여부 확인','stay-cover'],
 ['pet','애견미용',/(애견|반려동물|반려견|강아지|펫|고양이)(전문)?(미용|살롱|스파)/],
 ['pets','반려동물 용품점',/애견샵|애견숍|펫샵|펫숍|펫스토어|애견용품|반려동물용품|강아지용품/,'용품 문의','우리 아이에게 맞는 용품','반려동물의 나이와 생활 습관에 맞는 제품을 문의해 주세요.','사료,간식,산책용품,위생용품','제품 찾기,재고 확인,방문 안내','pet-smile'],
 ['hair','헤어샵',/헤어|미용실|미장원|미용원|미용숍|미용샵|바버|이발소|머리방|hairsalon/],
 ['nail','네일샵',/네일|네일아트|패디큐어/,'시술 예약 문의','손끝에 담는 작은 변화','원하는 디자인과 방문 날짜를 알려주세요.','네일 케어,젤 네일,페디큐어,젤 제거','디자인 상담,예약 확인,방문 시술'],
 ['retail','마트',/(?<!스)마트(?!폰)|슈퍼마켓|수퍼마켓|편의점|식자재|슈퍼$/,'상품 재고 문의','오늘 필요한 장보기','찾는 상품의 재고와 행사 내용을 매장에 문의하세요.','신선식품,가공식품,음료,생활용품','상품 선택,재고 문의,매장 방문'],
 ['company','기업',/사무실|사무소|오피스|법인|회사|기업/],
 ['fitness','운동 시설',/필라테스|피트니스|헬스장|요가|퍼스널트레이닝|^pt$/,'수업 상담','내게 맞는 운동을 찾아보세요','운동 목표와 원하는 시간에 맞춰 수업을 안내합니다.','개인 레슨,그룹 수업,이용권,체험 수업','운동 목표 상담,수업과 시간 선택,방문 예약'],
 ['auto','자동차 관리',/세차|랩핑|디테일링|광택|정비소|썬팅|틴팅/,'시공 견적 문의','차량에 필요한 관리','차종과 작업 부위에 맞는 시공 방법을 안내합니다.','외장 관리,실내 관리,보호 시공,관리 상담','차량 상태 확인,작업 견적,일정 조율'],
 ['car','차량 판매',/중고차|자동차|슈퍼카|오토바이|바이크|모터스|이륜차/,'차량 상담','원하는 차량을 찾아보세요','모델과 예산을 알려주시면 상담을 도와드립니다.','보유 매물,차량 정보,구매 상담,시승 문의','조건 문의,차량 확인,방문 상담'],
 ['fashion','의류 쇼핑몰',/의류|옷가게|패션|편집숍|편집샵|옷장|청바지|니트|구제/,'상품 문의','취향에 맞는 한 벌','상품의 소재와 사이즈, 재고를 문의하세요.','상의,하의,아우터,액세서리','상품 선택,옵션 확인,주문 문의'],
 ['food','음식점',/식당|음식점|분식|술집|레스토랑|고깃집|한식|주막|횟집|치킨|피자|일식|중식/,'방문 예약 문의','함께 즐기는 한 끼','메뉴와 방문 인원을 알려주시면 예약을 안내합니다.','대표 메뉴,곁들임 메뉴,음료,단체 예약','메뉴 보기,날짜와 인원 선택,예약 확인'],
 ['bread','베이커리',/베이커리|빵집|제과점|제빵/,'제품 예약 문의','오늘의 빵을 만나보세요','원하는 빵과 방문 시간을 알려주세요.','식사빵,페이스트리,구움과자,케이크','제품 선택,수량 확인,방문 수령','cafe-room']
]
export const sectorLabels=['펜션','헤어샵','마트','사무실','중고 전자제품','애견미용','애견샵','카페','음식점','네일샵','필라테스','의류 쇼핑몰','중고차','세차','베이커리']
function extraPack(base,[id,label,,action,headline,lead,list,steps,image]){
 const stay=id==='stay',retail=['pets','retail','bread','fashion'].includes(id)
 const names=list.split(',')
 const fields=stay?[{k:'checkin',label:'입실일',type:'date',req:true},{k:'checkout',label:'퇴실일',type:'date',req:true},{k:'guests',label:'숙박 인원',type:'text',ph:'성인 2명, 아동 1명',req:true}]:[{k:'request',label:retail?'상품명과 수량':'문의 내용',type:'text'}]
 const title=stay?'객실과 시설':retail?'취급 상품':label+' 안내'
 return {...base,id,label,schema:stay?'LodgingBusiness':retail?'Store':'LocalBusiness',
  vocab:{...base.vocab,action,inquiry:action,items:title,item:stay?'객실':retail?'상품':'항목',steps:stay?'예약 방법':'이용 방법',sell:action,buy:'자세히 보기'},
  copy:{...base.copy,kicker:'{label}',headline,lead,items:title,itemsLead:lead,quickAsk:action,price:stay?'숙박 요금':'이용 안내',priceNote:lead,steps:stay?'예약 방법':'이용 방법',inquiry:action,inquiryLead:lead,sceneOne:headline,sceneTwo:lead,bannerOne:headline,bannerTwo:lead,side:headline,trust:lead,band:action},
  media:image?{hero:image,store:image,process:image,product:image,product2:image,product3:image,scene1:image,scene2:image,scene3:image,detail:image,items:[image],gallery:[image]}:{},
  modules:['inquiry','visit','search','price',...(image?['photos']:[])],form:fields,
  items:names.map(name=>({name,group:title,price:'문의',desc:name+'에 대해 문의해 주세요.'})),
  steps:steps.split(',').map(title=>({title,body:''})),faq:[],gallery:[]}
}
export function matchIndustry(packs,text){
 const q=clean(text,40).normalize('NFKC').toLowerCase().replace(/[\s·._()-]/g,'')
 if(!q)return packs.find(p=>p.id==='general')
 if(/스마트폰|휴대폰/.test(q))return packs.find(p=>p.id==='phone')
 const sector=sectors.find(row=>row[2].test(q))
 if(sector)return packs.find(p=>p.id===sector[0])||extraPack(packs.find(p=>p.id==='general'),sector)
 let best=null,score=0
 for(const p of packs)for(const m of [p.label,...(p.match||[])]){
  const k=m.toLowerCase().replace(/\s/g,'')
  const s=q===k?100+k.length:k.length>1&&(!/^[a-z]+$/.test(k)||!/[a-z]/.test(q.replace(k,'')))&&q.includes(k)?10+k.length:0
  if(p.id==='hair'&&['뷰티','속눈썹','메이크업','피부관리'].includes(m)||p.id==='pet'&&['애견','반려견','애견 유치원'].includes(m))continue
  if(s>score){score=s;best=p}
 }
 // Keep the electronics schema while composing laptop-specific sample content.
 if(best?.id==='phone'&&/(노트북|맥북)/.test(q)&&/매입/.test(q)&&!/(휴대폰|중고폰|스마트폰|태블릿)/.test(q)){
  return {...best,label:'중고 노트북 매입',
   vocab:{...best.vocab,item:'모델',action:'노트북 매입 견적',inquiry:'노트북 매입 문의',gallery:'노트북 살펴보기'},
   copy:{...best.copy,headline:'내 노트북,\n얼마에 팔 수 있을까요?',kicker:'{label}',lead:'모델명과 사양, 사용 상태를 알려주시면 예상 매입가를 안내해 드립니다.',items:'매입 가능한 노트북',price:'노트북 매입 안내',inquiry:'노트북 견적 문의',gallery:'노트북 살펴보기',bannerTwo:'모델명과 사양으로\n견적을 문의하세요',side:'사용하지 않는 노트북이 있나요?'},
   media:{...best.media,hero:'phone-macbook',product:'cut-macbook',product2:'cut-desk',product3:'cut-macbook',scene1:'phone-macbook',scene2:'phone-desk',scene3:'phone-macbook',detail:'phone-macbook',store:'phone-desk',items:['cut-macbook'],gallery:['phone-macbook']},
   gallery:[{title:'노트북 상태 확인',desc:'화면과 키보드, 외관이 보이는 사진을 준비해 주세요.'}],
   items:[['맥북','칩과 메모리, 저장 용량을 알려주세요.'],['일반 노트북','모델명과 CPU, 메모리 용량을 알려주세요.'],['게이밍 노트북','그래픽카드와 화면 사양을 함께 알려주세요.']].map(([name,desc])=>({name,desc,group:'노트북',price:'상태별 견적'})),
   form:best.form.map(f=>f.k==='model'?{...f,label:'모델명 · 사양',ph:'예: 맥북 에어 M2, 16GB, 512GB'}:f)}
 }
 return best||packs.find(p=>p.id==='general')
}
// 견본이 부르는 사진 자리. 업종 팩에 없으면 가까운 사진으로 대신한다. cut-으로 시작하는 사진은 배경을 지운 제품 사진이다.
const NEAR={product:'hero',product2:'process',product3:'process',scene1:'hero',scene2:'process',scene3:'hero',detail:'process'}
export function compose(pkg,pack,{label,info={},data={},logo}={}){
 const m=pack.media||{},focus=pack.focus||{}
 const shot=n=>{if(!n)return;const [name,fx,fy,z,mx,my]=Array.isArray(n)?n:[n];return {src:'media:'+name,...(/^cut-/.test(name)?{cut:true}:{}),z:z??1,...(mx!==undefined?{mx,my}:{}),fx:fx??focus[name]?.[0]??50,fy:fy??focus[name]?.[1]??50}}
 const place=n=>m[n]??m[NEAR[n]]
 const sections=pkg.defaults.sections.map(s=>{
  const d=structuredClone(s.d||{})
  for(const [k,f] of Object.entries(blocks[s.type].fields))if(f.type==='image'&&typeof d[k]==='string'){d[k]=shot(place(d[k]));if(!d[k])delete d[k]}
  if(pack.go)for(const v of Object.values(d))if(v?.label==='{action}')v.to=pack.go
  const skip=s.when&&!(pack.modules||[]).includes(s.when)
  return {id:s.id,type:s.type,variant:s.variant,...(s.hide||skip?{hide:true}:{}),d}
 })
 const copy=Object.fromEntries(Object.entries(pack.copy||{}).map(([k,v])=>['c'+k[0].toUpperCase()+k.slice(1),v])),name=clean(label,30)||pack.label
 // 직접 입력한 업종에 이미 들어 있는 낱말은 소개 줄에서 되풀이하지 않는다. (중고폰 매입 + 매입 · 판매)
 if(/^\{label\} /.test(copy.cKicker||'')&&copy.cKicker.slice(8).split(/[\s·]+/).some(x=>x&&name.includes(x)))copy.cKicker='{label}'
 const own=k=>Array.isArray(data[k])&&data[k].length
 const items=(own('items')?data.items:pack.items||[]).map((x,i)=>x.image||own('items')&&!data.items.auto?x:{...x,image:shot(m.items?.[i%(m.items.length||1)])})
 return normalize({v:DOC,tpl:{id:pkg.manifest.id,version:pkg.manifest.version,title:pkg.manifest.title,style:pkg.manifest.style},
  ind:{id:pack.id,label:name},vocab:{...pack.vocab,...copy},
  form:pack.form,schema:pack.schema,logo,info,theme:{...pkg.defaults.theme,...(pack.accent&&!pkg.defaults.theme?.keep?{accent:pack.accent}:{})},menu:pkg.defaults.menu,sections,
  data:{...data,items,steps:own('steps')?data.steps:pack.steps,faq:own('faq')?data.faq:pack.faq,gallery:own('gallery')?data.gallery:(m.gallery||[]).map((n,i)=>({...pack.gallery?.[i],image:shot(n)})),
  banners:own('banners')?data.banners:(pkg.defaults.data?.banners||[]).map(x=>({...x,image:typeof x.image==='string'?shot(place(x.image)):x.image}))}})
}
// 견본만 바꾸고 콘텐츠는 유지
export function switchTemplate(doc,pkg,pack){
 return compose(pkg,pack,{label:doc.ind.label,info:doc.info,data:doc.data,logo:doc.logo})
}
export function images(doc){
 const out=new Set(),add=v=>{if(v)for(const k of [v.src,v.orig])if(/^img-/.test(k||''))out.add(k)}
 add(doc.logo);for(const s of doc.sections)for(const v of Object.values(s.d))if(v&&typeof v==='object')add(v)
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
 const block=[],warn=[]
 try{cleanInfo(doc.info,true)}catch(e){block.push(e.message)}
 const same=(a,b)=>JSON.stringify((a||[]).map(x=>[x.name||x.title,x.body||x.desc]))===JSON.stringify((b||[]).map(x=>[x.name||x.title,x.body||x.desc]))
 if(pack){
  if(same(doc.data.items,pack.items))warn.push('상품·서비스가 업종 기본 문구 그대로입니다. 실제 품목과 가격으로 바꿔 주세요.')
  if(same(doc.data.steps,pack.steps)&&doc.sections.some(s=>s.type==='steps'&&!s.hide))warn.push('진행 과정이 기본 문구입니다. 실제 운영 방식과 맞는지 확인하세요.')
 }
 const n=samples(doc);if(n)warn.push('업종 기본 사진이 '+n+'장 남아 있습니다. 실제 사진으로 바꾸면 더 정확합니다. 다른 매장의 내부 사진은 정식 운영 화면에서 자동으로 빠집니다.')
 if(!doc.info.address)warn.push('주소가 없어 길찾기 버튼이 표시되지 않습니다.')
 return {block,warn}
}
