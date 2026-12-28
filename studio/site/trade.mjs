// 업종 이해: 고객이 적은 한 줄에서 업종, 다루는 물건, 손님의 목적을 찾는다. 모르면 추측하지 않고 되묻는다. 서버와 브라우저가 함께 쓴다.
import {kinds,CHOICES} from '../../templates/kinds/base.mjs'
import {packs} from '../../templates/kinds/packs.mjs'
import {packs2} from '../../templates/kinds/packs2.mjs'
import {packs3} from '../../templates/kinds/packs3.mjs'
import {packs4} from '../../templates/kinds/packs4.mjs'
import {packs5} from '../../templates/kinds/packs5.mjs'
const RAW=[...packs,...packs2,...packs3,...packs4,...packs5],byId=new Map(RAW.map(p=>[p.id,p]))
const SAME=[[/숍|샾|삽$/g,'샵'],[/까페|카폐|커페/g,'카페'],[/팬션|펜숀/g,'펜션'],[/랩탑|놋북|노트불/g,'노트북'],[/핸펀|휴데폰/g,'휴대폰'],[/악세사리|악세서리/g,'액세서리'],[/케잌|케익/g,'케이크'],[/쥬얼리/g,'주얼리'],[/렌트카/g,'렌터카'],[/오토바이크/g,'오토바이'],[/인테리아|인터리어/g,'인테리어'],[/헬쓰/g,'헬스'],[/필라태스/g,'필라테스'],[/부동산중계/g,'부동산중개'],[/수퍼/g,'슈퍼'],[/미용원|미용소/g,'미용실'],[/바베큐/g,'바비큐'],[/맛사지|마싸지/g,'마사지'],[/세탁방/g,'빨래방'],[/꽃가게|꽃매장/g,'꽃집'],[/빵가게/g,'빵집'],[/술가게/g,'술집'],[/밥가게/g,'밥집']]
export const norm=s=>SAME.reduce((v,[a,b])=>v.replace(a,b),String(s??'').toLowerCase().replace(/[^0-9a-z가-힣]/g,''))
const words=new Map(RAW.map(p=>[p.id,[...new Set([p.label,...String(p.match).split(' ')].map(norm))]]))
const ACT=[['buy','고가매입 출장매입 매입전문 매입 삽니다 수거 매수 감정'],['quote','출장수리 수리 시공 설치 공사 청소 철거 방역 교체 보수 정비 복원 제거 출장 배송 운송 이전설치'],['stay','대여 렌탈 임대 렌트 숙박 대관'],['class','학원 교실 과외 레슨 강습 클래스 교육 수업 아카데미 훈련 교습 지도 코칭'],['food','식당 맛집 음식점 요리 포차 뷔페'],['b2b','제조 생산 가공 납품 컨설팅 대행 사무소 법인 개발 용역 무역 수출 수입 솔루션 협회 연구소'],['shop','판매 도매 소매 쇼핑몰 직판 유통 직거래 판매점 전문점 대리점 총판 샵 마켓 스토어 가게 매장'],['book','관리 케어 체험 상담 진료 클리닉 의원 살롱 테라피']].flatMap(([k,s])=>s.split(' ').map(w=>[w,k])).sort((a,b)=>b[0].length-a[0].length)
const DO=new Set(ACT.map(a=>a[0]))
// 한 낱말로는 알 수 없는 업종. 고객에게 한 번만 되묻는다.
const pick=(...ids)=>ids.map(x=>{const [id,label,desc]=x;return {id:(byId.has(id)?'pack:':'kind:')+id,label,desc}})
const UNSURE={
 게임:['게임으로 어떤 일을 하나요?',pick(['gameshop','게임기를 파는 곳','콘솔, 휴대용, 게임 타이틀'],['pcroom','PC방 · 게임 카페'],['multiroom','멀티방 · 룸카페'],['arcade','오락실 · 인형뽑기'])],
 방:['어떤 방인가요?',pick(['karaoke','노래방'],['pcroom','PC방'],['multiroom','멀티방 · 룸카페'],['stay','숙박하는 방'])],
 사무실:['어떤 사무실인가요?',pick(['office','사무실을 빌려주는 곳','공유오피스, 임대'],['company','회사 소개가 필요한 곳','사업 분야, 제휴 문의'],['law','전문 상담 사무소','법률, 행정, 노무'],['furniture','사무용 가구를 파는 곳','책상, 의자'])],
 스튜디오:['어떤 스튜디오인가요?',pick(['studio','사진 · 영상 촬영'],['pilates','필라테스 · 요가'],['design','디자인 작업실'],['space','공간을 빌려주는 곳'])],
 렌탈:['무엇을 빌려주나요?',pick(['stay','물건이나 장비'],['space','공간'],['usedcar','자동차'],['event','행사 용품'])],
 센터:['어떤 센터인가요?',pick(['academy','교육 · 상담'],['gym','운동'],['autocare','자동차 정비'],['clinic','진료 · 재활'])],
 공장:['공장에서 어떤 일을 하나요?',pick(['factory','제품을 만들어 납품'],['farm','식품 · 농산물 생산'],['autocare','자동차 정비 · 도색'],['move','보관 · 물류'])],
 창고:['창고로 어떤 일을 하나요?',pick(['move','보관 · 물류'],['shop','창고형 매장'],['stay','창고 임대'])],
 샵:['어떤 샵인가요?',pick(['hair','미용'],['fashion','옷 · 잡화'],['skin','피부 · 관리'],['pet','반려동물'])],
 수리:['무엇을 수리하나요?',pick(['repair','집 · 설비 · 가전'],['autocare','자동차'],['laundry','옷 · 신발'],['quote','그 밖의 물건'])],
 매입:['무엇을 매입하나요?',pick(['phone','휴대폰'],['laptop','노트북 · 컴퓨터'],['luxury','명품 · 귀금속'],['buy','그 밖의 물건'])]
}
for(const [a,b] of [['오피스','사무실'],['사무소','사무실'],['대여','렌탈'],['임대','렌탈'],['매입전문','매입'],['중고매입','매입']])if(!words.get('office').includes(norm(a))||a!=='오피스')UNSURE[a]=UNSURE[b]
// 목록에 이름이 없어도 성격이 분명한 업종. [바탕, 사진을 빌릴 업종, 다루는 것, 낱말]
const MORE=[['book','space','상담','사주 타로 철학관 신점 작명 점집 역술 심리상담 상담소 상담센터 결혼정보'],['book','barber','시술','문신 타투 두피문신 피어싱'],['stay','gym','시설','스크린야구'],['stay','camp','자리','낚시터 낚시 낚시배 서핑 스키장 워터파크 놀이공원 승마 승마장 레저 요트 보트 카누 래프팅 패러글라이딩 수상레저 스쿠버'],['stay','event','장소','장례식장 상조 장례 납골당 추모공원 수목장'],['shop','autocare','제품','주유소 충전소 전기차충전 자동차용품점'],['shop','bakery','선물','선물가게 답례품점 기념품'],['shop','craft','도구','철물점 공구 화방용품 문구점'],['shop','bicycle','용품','스포츠용품 낚시용품 골프용품'],['shop','clinic','제품','보청기 의료기기'],['shop','phone','휴대폰','휴대폰매장 휴대폰대리점 핸드폰매장 통신사 알뜰폰 휴대폰판매 핸드폰가게'],['shop','laptop','컴퓨터','컴퓨터판매 노트북판매 전자제품 전자제품매장 조립컴퓨터'],['quote','interior','작업','조경 정원 옥상방수 단열 석재 블라인드 가구제작'],['quote','clean','서비스','가사 간병 간병인 요양보호 방문요양 심부름 대행서비스'],['quote','autocare','출동','긴급출동 견인 렉카 대리운전 출장세차'],['b2b','design','서비스','플랫폼 앱 게임개발 핀테크 에듀테크 ai 인공지능 데이터 클라우드'],['b2b','factory','제품','반도체 로봇 드론제작 배터리 의료기기제조 화장품제조 식품공장 인쇄공장'],['b2b','farm','사업','수산업 임업 바이오 신재생에너지'],['class','craft','과정','원예수업 꽃꽂이'],['class','cafe','과정','바리스타 바리스타학원 커피학원 커피교실'],['class','bakery','과정','제과제빵 제과제빵학원 베이킹클래스'],['class','western','요리','요리학원 요리교실 쿠킹클래스 쿠킹스튜디오'],['class','pilates','수업','발레 발레학원 댄스 댄스학원 무용 무용학원 방송댄스 벨리댄스'],['class','usedcar','운전','운전면허 운전면허학원 운전학원 도로연수 운전연수'],
['stay','usedcar','차량','렌터카 장기렌트 카셰어링 차량대여 자동차렌트 캠핑카대여'],['book','space','상담','사주카페 타로카페'],['book','clinic','돌봄','산후조리원 주간보호센터'],['book','tax','상담','보험 보험설계 보험설계사 보험대리점'],
['food','','요리','푸드트럭 케이터링 인도요리'],['food','bakery','간식','꽈배기 도넛 도너츠 호두과자 와플 와플가게'],['food','korean','요리','장어 장어집 장어구이 전집 파전 빈대떡 막걸리집'],['shop','kids','유아용품','유아용품 아기용품 출산용품'],['shop','farm','식품','방앗간 참기름 쌀가게 꿀판매 홍삼 건강원'],['buy','autocare','차량','폐차 폐차장'],['buy','factory','고철','고물상 고철 재활용 재활용센터'],['quote','factory','장비','지게차 크레인 스카이차 굴삭기'],['b2b','company','서비스','경호 경호업체 경비업체 보안업체 인력사무소'],['class','gym','수업','줄넘기 축구교실 농구교실 야구교실 스케이트 리듬체조 폴댄스 줌바']].flatMap(([k,n,t,w])=>w.split(' ').map(x=>({k:norm(x),kind:k,near:n,thing:t})))
const VAGUE=/^(가게|매장|상점|점포|업체|사업|자영업|서비스|온라인|판매|프리랜서|개인사업자|소상공인|기타|몰라|모름|없음|창업|전문점|중고|상담|예약|관리|배달)$/
const ask=(label,q,options)=>({label,ask:{q,options}})
const every=label=>ask(label,`‘${label}’은(는) 어떤 곳에 가까운가요?`,CHOICES.map(([id,l,d])=>({id:'kind:'+id,label:l,desc:d})))
// 업종 한 줄 → {pack,label} 또는 {ask}. choice 는 되물었을 때 고른 값(pack:<id> | kind:<id>)
export function understand(text,choice=''){
 const label=String(text??'').replace(/[\u0000-\u001f<>{}]/g,' ').replace(/\s+/g,' ').trim().slice(0,30),q=norm(label)
 const [how,id]=String(choice||'').split(':');if(how==='pack'&&byId.has(id))return {pack:trade(id),label:label||byId.get(id).label,how:'choice'};if(how==='kind'&&kinds[id])return {pack:make(id,thingOf(label,q)),label:label||'매장',how:'choice'}
 if(!q)return ask('','어떤 업종인가요?',[])
 for(const [k,v] of Object.entries(UNSURE))if(q===norm(k))return ask(label,v[0],v[1])
 let best=null,score=0,noun=null,weight=0
 for(const p of RAW)for(const k of words.get(p.id)){
  let s=0
  if(q===k)s=1000
  else if(k.length>1&&q.includes(k))s=k.length*10+(q.endsWith(k)?25:0)+(q.startsWith(k)?4:0)
  else if(q.length>2&&k.startsWith(q))s=6+q.length
  if(s>score){score=s;best={p,k,s}}if(s>weight&&s<1000&&!DO.has(k)&&k.length>1){weight=s;noun={p,k,s}}
 }
 const act=ACT.find(([w])=>q.endsWith(w)&&q!==w),more=MORE.filter(m=>q===m.k||m.k.length>1&&q.includes(m.k)).sort((a,b)=>b.k.length-a.k.length)[0]
 if(more&&(q===more.k||more.k.length*10>score))return {pack:make(act&&!more.k.endsWith(act[0])?act[1]:more.kind,more.thing,byId.get(more.near)),label,how:'more'}
 if(best&&score>=1000)return {pack:trade(best.p.id),label,how:'exact'}
 // 하는 일과 물건이 함께 있으면 물건의 사진을 쓴다. (노트북 수리 = 수리 + 노트북 사진)
 if(best&&act&&DO.has(best.k)&&noun&&noun.p.kind!==act[1]&&!/청소|시공|설치|철거|공사/.test(act[0]))return {pack:make(act[1],q.slice(0,-act[0].length)||label,noun.p),label,how:'mix'}
 if(best&&(!act||best.p.kind===act[1]||q.endsWith(best.k)||best.k.endsWith(act[0])))return {pack:trade(best.p.id),label,how:'near'}
 // 샐러드가게처럼 음식 이름 뒤에 가게라고만 붙은 말은 그 음식점이다.
 if(best&&act&&best.p.kind==='food'&&/^(가게|매장|전문점|샵)$/.test(act[0]))return {pack:trade(best.p.id),label,how:'near'}
 // 물건은 알고 하는 일이 다를 때: 하는 일의 바탕에 그 물건의 사진을 쓴다. (침대 매입 = 매입 + 가구 사진)
 if(best&&act)return {pack:make(act[1],q.slice(0,-act[0].length)||label,best.p),label,how:'mix'}
 if(act&&!VAGUE.test(q))return {pack:make(act[1],thingOf(label,q)),label,how:'action'}
 return every(label)
}
const thingOf=(label,q)=>{const a=ACT.find(([w])=>q.endsWith(w)&&q.length>w.length);return a?label.replace(/\s+/g,' ').replace(new RegExp(a[0]+'$'),'').trim()||label:label}
const merge=(a,b)=>({...a,...b,vocab:{...a.vocab,...b.vocab},copy:{...a.copy,...b.copy}})
const NEUTRAL={
 book:'s40 s160 s59|s59 s42|s354|s160 s58 s399 s15 s17 s61|s386 s59 s757 s18 s401 s383 s16',shop:'s657 s505 s59|s505 s524|s658|s657 s518 s659 s515 s407 s383|s658 s61 s59 s386 s584 s758 s160 s58 s401',
 food:'s119 s104 s86|s85 s122|a-rest-main s704|s88 s103 s123 s92 s125 s126|s121 s705 s93 s87 s107 s129',quote:'s432 s414 s671|s253 s414|s672 s382|s433 s413 s671 s665 s378 s669|s657 s674 s430 s382 s253 s383 s978 s401 s59',
 class:'s363 s791 s353|s789 s363|s354|s353 s354 s349 s355 s357 s964|s790 s582 s791 s72 s968 s59 s64 s62 s978 s58 s595 s980',stay:'s40 s682 s59|s59 s61|s160|s15 s16 s42 s754 s386 s58|s17 s399 s18 s753 s64 s45',
 buy:'s657 s855 s453|s61|s68 s962|s453 s557 s523 s407 s274 s532|s658 s595 s659 s565 s959 s516',b2b:'a-company-main a-company-hero s56|a-company-space s45|s962 s68|s987 s64 s62 s595 s42 s981|a-company-detail s57 s58 s59 s978 s980 s983'
}
// 업종 사진이 모자랄 때만 쓰는 중립 사진. 공구처럼 다른 업종으로 보이는 사진은 넣지 않는다.
const REST={...NEUTRAL,
 book:'s978 s981|s982 s985|s964|s987 s980 s59|s983 s985 s980 s982 s981 s160 s58 s969 s40 s59 s987',
 shop:'s657 s855|s981 s505|s658|s659 s518 s515|s985 s982 s981 s978 s160 s58 s59 s980 s969 s386',
 class:'s789 s363|s791 s982|s964|s353 s354 s349 s355|s790 s791 s968 s978 s985 s982 s58 s59 s980 s595 s969 s981 s987 s40 s160 s62 s42',
 quote:'s682 s978|s59 s980|s672 s962|s964 s969 s58|s679 s386 s684 s985 s981 s982 s64 s42'}
const pools=s=>{const [h,x,w,i,g]=s.split('|').map(v=>v.split(' '));return {h,x,w,i,g}}
function make(kind,thing,near){
 const base=kinds[kind],goods=near&&near.kind!==kind&&/^(shop|buy)$/.test(kind)&&/^(shop|buy)$/.test(near.kind)&&!/가전/.test(thing)?resolve(near.id):null // 사고파는 물건이 같으면 사진과 이름이 어긋나지 않게 그 업종의 품목을 쓴다
 return finish({...base,id:'kind-'+kind+(near?'-'+near.id:''),kind,label:thing,thing:thing||'물건',...(goods?{items:goods.items.map(([a,b,c,w])=>[a,b,c,Math.round(w*(kind==='shop'?1.2:.4)/1e4)*1e4])}:{}),shots:near?resolve(near.id).shots:pools(NEUTRAL[kind]),...(near?.accent?{accent:near.accent}:{})})
}
function resolve(id){const p=byId.get(id);return p.from?merge(resolve(p.from),p):p}
const done=new Map()
export function trade(id){if(!byId.has(id))return null;if(!done.has(id)){const p=resolve(id);done.set(id,finish({...merge(kinds[p.kind],p),id,label:byId.get(id).label}))}return done.get(id)}
export const trades=()=>RAW.map(p=>({id:p.id,label:p.label,kind:p.kind}))
export const tradeWords=()=>words
const won=n=>n?n.toLocaleString('en-US')+'원':''
const fix=S=>Object.fromEntries(Object.entries(S).map(([k,v])=>[k,v.map(n=>n.replace(/^m-/,''))]))
// 기존 편집 엔진(compose)이 쓰는 업종 팩 모양으로 맞춘다. 사진은 자리마다 겹치지 않게 나눠 줄 수 있도록 묶음 그대로 둔다.
function finish(p){
 return {...p,auto:1,vocab:{...p.vocab,thing:p.thing||p.label},copy:{...p.copy,grades:p.kind==='buy'?'예상 금액':'금액'}, // 등급별 금액을 적기 전에는 같은 금액을 여러 칸에 되풀이하지 않는다
 shots:fix(p.shots),reserve:pools(REST[p.kind]),
  items:p.items.map(([name,group,desc,w])=>({name,group,desc,won:w,price:w?won(w)+(p.kind==='buy'?'까지':''):p.kind==='b2b'||p.id==='clinic'?'상담 후 안내':'문의'})),
  steps:p.steps.map(([title,body])=>({title,body})),faq:p.faq.map(([title,body])=>({title,body})),form:p.form,media:{},gallery:[],focus:{}}
}
// 저장한 문서의 업종 번호로 같은 구성을 다시 만든다.
export function tradeOf(ind){const id=String(ind?.id||'');if(byId.has(id))return trade(id);const m=/^kind-([a-z0-9]+)(?:-([a-z]+))?$/.exec(id);return m&&kinds[m[1]]?make(m[1],thingOf(ind.label||'',norm(ind.label)),byId.get(m[2])):null}
export const neutral=()=>[...new Set([...Object.values(NEUTRAL),...Object.values(REST)].flatMap(s=>s.split(/[| ]/)))]
