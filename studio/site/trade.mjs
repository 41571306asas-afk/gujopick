// 업종 이해: 고객이 적은 한 줄에서 업종, 다루는 물건, 손님의 목적을 찾는다. 모르면 추측하지 않고 되묻는다. 서버와 브라우저가 함께 쓴다.
import {PEOPLE,allowed} from './photos.mjs'
import {kinds,CHOICES} from '../../templates/kinds/base.mjs'
import {packs} from '../../templates/kinds/packs.mjs'
import {packs2} from '../../templates/kinds/packs2.mjs'
import {packs3} from '../../templates/kinds/packs3.mjs'
import {packs4} from '../../templates/kinds/packs4.mjs'
import {packs5} from '../../templates/kinds/packs5.mjs'
import {packs6} from '../../templates/kinds/packs6.mjs'
import {packs7} from '../../templates/kinds/packs7.mjs'
import {packs8,CLOSED,BEASTS} from '../../templates/kinds/packs8.mjs'
import {locate,tidy,glued} from './words.mjs'
import {ALIAS,FRONT_WORD} from './jobs.mjs'
import {WAYS,PLACES,THINGS,WORDS1,WIDE,REMAP,familyOf,wayPhotos,kitOf,DESK} from '../../templates/kinds/ways.mjs'
import {stock} from '../../templates/stock.mjs'
import {ADD,EXTRA,SEEN,OFFICE,grow,more} from '../../templates/kinds/shots3.mjs'
const RAW=[...packs,...packs2,...packs3,...packs4,...packs5,...packs6,...packs7,...packs8],byId=new Map(RAW.map(p=>[p.id,p]))
const SAME=[[/숍|샾|삽$/g,'샵'],[/까페|카폐|커페/g,'카페'],[/팬션|펜숀/g,'펜션'],[/랩탑|놋북|노트불/g,'노트북'],[/핸드폰|핸펀|휴데폰/g,'휴대폰'],[/악세사리|악세서리/g,'액세서리'],[/케잌|케익/g,'케이크'],[/쥬얼리/g,'주얼리'],[/렌트카/g,'렌터카'],[/오토바이크/g,'오토바이'],[/인테리아|인터리어/g,'인테리어'],[/헬쓰/g,'헬스'],[/필라태스/g,'필라테스'],[/부동산중계/g,'부동산중개'],[/수퍼/g,'슈퍼'],[/미용원|미용소/g,'미용실'],[/바베큐/g,'바비큐'],[/맛사지|마싸지/g,'마사지'],[/세탁방/g,'빨래방'],[/꽃가게|꽃매장/g,'꽃집'],[/빵가게/g,'빵집'],[/술가게/g,'술집'],[/밥가게/g,'밥집']]
export const norm=s=>SAME.reduce((v,[a,b])=>v.replace(a,b),String(s??'').toLowerCase().replace(/[^0-9a-z가-힣]/g,''))
const words=new Map(RAW.map(p=>[p.id,[...new Set([p.label,...String(p.match).split(' ')].map(norm))]]))
// 이름 끝의 '하는 일' 낱말. 긴 말부터 견준다.
const TAIL=[...Object.entries(WAYS).flatMap(([id,w])=>w.words.split(' ').filter(Boolean).map(x=>[norm(x),id])),...'출장매입 고가매입 매입전문 매입업체 매입점 매입 매수 삽니다 수거 감정'.split(' ').map(w=>[w,'buy']),...'배달전문점 배달전문 배달 배송 운송'.split(' ').map(w=>[w,'ship'])].sort((a,b)=>b[0].length-a[0].length)
const DO=new Set(TAIL.map(a=>a[0]))
// 업종 이름이 아닌 물건 이름. 같은 말이 업종 목록에 있으면 목록이 먼저다.
const LISTED=new Map([...words].flatMap(([id,l])=>l.map(w=>[w,id]))),GOODS=new Map(Object.entries(THINGS).flatMap(([id,l])=>l.split(' ').map(w=>[norm(w),id])).filter(([w])=>!LISTED.has(w)));for(const [w,id] of GOODS)if(!byId.has(id))throw Error('물건 낱말의 업종이 없습니다: '+w+' '+id)
// 한 낱말로는 알 수 없는 업종. 고객에게 한 번만 되묻는다.
const pick=(...ids)=>ids.map(x=>{const [id,label,desc]=x;return {id:(byId.has(id)?'pack:':'kind:')+id,label,desc}})
const UNSURE={
 게임:['게임으로 어떤 일을 하나요?',pick(['gameshop','게임기를 파는 곳','콘솔, 휴대용, 게임 타이틀'],['pcroom','PC방 · 게임 카페'],['multiroom','멀티방 · 룸카페'],['arcade','오락실 · 인형뽑기'])],
 방:['어떤 방인가요?',pick(['karaoke','노래방'],['pcroom','PC방'],['multiroom','멀티방 · 룸카페'],['stay','숙박하는 방'])],
 사무실:['어떤 사무실인가요?',pick(['office','사무실을 빌려주는 곳','공유오피스, 임대'],['company','회사 소개가 필요한 곳','사업 분야, 제휴 문의'],['law','전문 상담 사무소','법률, 행정, 노무'],['furniture','사무용 가구를 파는 곳','책상, 의자'])],
 스튜디오:['어떤 스튜디오인가요?',pick(['studio','사진 · 영상 촬영'],['pilates','필라테스 · 요가'],['design','디자인 작업실'],['space','공간을 빌려주는 곳'])],
 렌탈:['무엇을 빌려주나요?',pick(['rental','물건이나 장비'],['space','공간'],['usedcar','자동차'],['event','행사 용품'])],
 센터:['어떤 센터인가요?',pick(['academy','교육 · 상담'],['gym','운동'],['autocare','자동차 정비'],['clinic','진료 · 재활'])],
 공장:['공장에서 어떤 일을 하나요?',pick(['factory','제품을 만들어 납품'],['farm','식품 · 농산물 생산'],['autocare','자동차 정비 · 도색'],['move','보관 · 물류'])],
 창고:['창고로 어떤 일을 하나요?',pick(['move','보관 · 물류'],['shop','창고형 매장'],['stay','창고 임대'])],
 샵:['어떤 샵인가요?',pick(['hair','미용'],['fashion','옷 · 잡화'],['skin','피부 · 관리'],['pet','반려동물'])],
 수리:['무엇을 수리하나요?',pick(['repair','집 · 설비'],['autocare','자동차'],['laundry','옷 · 신발'],['fixshop','가전 · 그 밖의 물건'])],
 중고매장:['어떤 중고를 다루나요?',pick(['laptop','노트북 · 컴퓨터'],['phone','휴대폰'],['appliance','가전제품'],['antique','옷 · 가구 · 잡화'])],
 매입:['무엇을 매입하나요?',pick(['phone','휴대폰'],['laptop','노트북 · 컴퓨터'],['luxury','명품 · 귀금속'],['buy','그 밖의 물건'])]
}
for(const [a,b] of [['오피스','사무실'],['사무소','사무실'],['대여','렌탈'],['임대','렌탈'],['매입전문','매입'],['중고매입','매입'],['중고거래','중고매장'],['중고판매','중고매장'],['중고가게','중고매장']])if(!words.get('office').includes(norm(a))||a!=='오피스')UNSURE[a]=UNSURE[b]
// 목록에 이름이 없어도 성격이 분명한 업종. [바탕, 사진을 빌릴 업종, 다루는 것, 낱말]
const MORE=[['stay','skiresort','이용','스케이트장 아이스링크 빙상장 눈썰매'],['stay','stage','이용','극장 소극장 영화관 공연극장'],['stay','bookshop','이용','도서관 작은도서관 북라운지'],['stay','kids','이용','키즈랜드 방방장 실내놀이터 놀이터 어린이체험관'],['stay','plantshop','이용','식물원 수목원 나비공원 나비생태원 생태공원 곤충공원 허브공원 장미공원 자연공원 생태원 식물공원 공원'],['stay','ranch','이용','동물공원 동물농장체험'],['stay','ranch','이용','동물원 체험목장 동물체험 낙타체험'],['stay','swimming','이용','워터파크 물놀이장'],['stay','camp','이용','놀이공원 테마파크 레저 래프팅 패러글라이딩 수상레저 스쿠버 요트투어 짚라인 루지'],['stay','gym','이용','스크린야구 줄넘기 트램폴린 트램폴린장 양궁 양궁장 사격 사격장 야구장 농구장'],['stay','space','이용','복지관 노인복지관 경로당 노인정 마을회관 문화센터 주민센터'],
['book','space','상담','결혼정보 결혼정보회사 흥신소'],['book','hair','메이크업','출장메이크업 메이크업샵 웨딩메이크업 퍼스널컬러'],['b2b','dental','기공물','치과기공소 기공소'],['b2b','clinic','실험기구','실험기구 의료기상사'],['shop','honey','약재','약재상 약초 한약재'],['stay','camp','이용','번지점프 atv 카트 카트장 사륜바이크 놀이동산'],['book','barber','','문신 타투 두피문신 피어싱'],['shop','autocare','','주유소 충전소 전기차충전'],['quote','farm','','비닐하우스 하우스시공 스마트팜시공'],['shop','','구독 상자','정기구독 구독박스 정기구독박스 구독서비스'],['shop','','선물','선물가게 답례품 답례품점 기념품'],['quote','interior','','단열 옥상방수 어닝 비계 측량 지붕'],['b2b','factory','','자동화설비'],['shop','honey','건강즙','건강원 흑염소 건강즙 한방즙'],['quote','driver','','심부름 심부름센터 줄서기 생활심부름'],
['quote','clean','','정화조 유품정리 폐기물수거'],['b2b','design','','플랫폼 게임개발 핀테크 에듀테크 ai 인공지능 클라우드 통역 작가 유튜버 인플루언서 크리에이터'],['b2b','farm','','어업 수산업 임업'],['b2b','company','','동호회 바이오 신재생에너지'],['quote','stage','','mc 사회자 가수 마술사 밴드 디제이 댄스팀 연예인섭외'],
['stay','usedcar','차량','렌터카 장기렌트 카셰어링 차량대여 자동차렌트 캠핑카대여 렌트'],['buy','autocare','','폐차 폐차장'],['food','korean','','죽 호박죽 전복죽 팥죽 야채죽 소고기죽 대구탕 생대구탕 동태탕 알탕 매운탕 해물탕 아귀찜 아구찜 해물찜 찜닭 추어탕 삼계탕'],['food','chinese','','짜장 간짜장 사천짜장'],['class','craft','','원예수업 꽃꽂이'],['class','cafe','','바리스타 바리스타학원 커피학원 커피교실'],['class','bakery','','제과제빵학원 베이킹클래스'],['class','western','','요리학원 요리교실 쿠킹클래스 쿠킹스튜디오'],['class','usedcar','','운전면허 운전면허학원 운전학원 도로연수 운전연수'],['class','gym','','축구교실 농구교실 야구교실 리듬체조'],['class','office','','공무원 공무원학원 고시']].flatMap(([k,n,t,w])=>w.split(' ').map(x=>({k:norm(x),kind:k,near:n,thing:t})))
// 물건 이름만 적었을 때. 합쳐 쓴 말(휴대폰 수리)에서는 중고폰 업종의 사진과 품목을 빌린다.
const ALONE={휴대폰:'phonestore',스마트폰:'phonestore',폰:'phonestore'}
const VAGUE=/^(가게|매장|상점|점포|업체|사업|자영업|서비스|온라인|판매|프리랜서|개인사업자|소상공인|기타|몰라|모름|없음|창업|전문점|중고|상담|예약|관리|배달)$/
const ask=(label,q,options)=>({label,ask:{q,options}})
const every=label=>ask(label,`‘${label}’${J(label,'은')} 어떤 곳에 가까운가요?`,CHOICES.map(([id,l,d])=>({id:'kind:'+id,label:l,desc:d})))
// 말하듯 적은 줄을 이름으로 바꾼다. "노트북을 만드는 공장" → 노트북+제작공장, "과일 파는 곳" → 과일+판매
const AT='(곳|데|집|가게|매장|업체|회사|사람|일)?$',TALK=[
 [/^(.+?)(을|를)?(직접)?(만드는|만들어주는|제작하는|제조하는|생산하는|찍어내는|가공하는)(공장|회사|업체|기업)?$/,(f,m)=>m[5]?'제작공장':'만드는집'],
 [new RegExp('^(.+?)(을|를)?(직접)?(만드는|만들어주는|만들어파는|제작하는)'+AT),()=>'만드는집'],[/^(.+?)제작$/,()=>'만드는집'],
 [new RegExp('^(.+?)(을|를)?(직접)?(파는|판매하는|팔고있는|취급하는|팝니다|팔아요|팔기|판매합니다|판매해요)'+AT),()=>'판매'],
 [new RegExp('^(.+?)(을|를)?(고치는|고쳐주는|수리하는|수리해주는|고칩니다|수리합니다|수리해드립니다)'+AT),()=>'수리'],
 [new RegExp('^(.+?)(을|를)?(빌려주는|대여하는|대여해주는|렌탈하는|빌려드립니다|대여합니다)'+AT),()=>'대여'],
 [new RegExp('^(.+?)(을|를)?(가르치는|가르쳐주는|배우는|알려주는)'+'(곳|데|집|학원|교실|사람|일)?$'),()=>'교실'],
 [new RegExp('^(.+?)(을|를)?(사주는|사들이는|매입하는|매입합니다|사드립니다|삽니다)'+AT),()=>'매입'],
 [new RegExp('^(.+?)(을|를)?(청소하는|청소해주는|닦아주는|씻어주는)'+AT),()=>'청소'],
 [new RegExp('^(.+?)(을|를)?(설치하는|설치해주는|달아주는|시공하는|시공해주는)'+AT),()=>'설치'],
 [/^(.+?)(을|를)?(키우는|기르는|재배하는)(곳|데|집|농장|사람|일)?$/,()=>'농장'],
 [new RegExp('^(.+?)(을|를)?(먹는|마시는|보는|봐주는|하는|해주는|해드리는|치는|타는|노는|즐기는)'+'(곳|데|집|가게|매장|업체|회사|사람|일)$'),()=>'']]
const talk=q0=>{let q=q0.replace(/(홈페이지|웹사이트|창업|개업|운영|입니다|이에요|예요|해요|합니다)$/,'')||q0;q=q.replace(/(이랑|랑|하고|과|와)?(같이|함께)?(노는|놀수있는|갈수있는|가는|있는)(?=(카페|펜션|식당|호텔|숙소|캠핑장|술집)$)/,'');for(const [re,to] of TALK){const m=re.exec(q);if(m)return {front:m[1],tail:to(m[1],m)}}return {front:q,tail:''}}
const ADJ=/(출장|방문|우리|동네|감성|예쁜|작은|개인|대형|소형|프랜차이즈|무인|24시|24시간|셀프|테라스|루프탑|한옥|숲속|바다|바닷가|오션뷰|시골|골목|조용한|가족|커플|프라이빗|고급|프리미엄|신상|분위기좋은|수제|전통|퓨전|모던|유럽|도심|야외|실내|신규|중고|최신|국산|수입|서울|부산|대구|인천|광주|대전|울산|수원|제주|강남|홍대|강릉|전주|경주|속초|여수)/g
// 앞말에서 다루는 것을 찾는다. 가장 길게 맞는 말이 이긴다.
function subject(f){
 if(!f)return null;const one=LISTED.get(f)||GOODS.get(f)||WORDS1[f];if(one)return {p:byId.get(one),k:f};const g=f.replace(/^(중고|폐|고장난|고장|수입|최신|국산|수제|맞춤|주문|출장|방문|셀프|무인|미니|대형|소형)/,'');if(g!==f&&(LISTED.has(g)||GOODS.has(g)))return subject(g)
 let best=null,score=0;for(const M of [LISTED,GOODS])for(const [k,id] of M){if(k.length<2||DO.has(k)||!f.includes(k))continue;const s=k.length*10+(f.endsWith(k)?25:0)+(f.startsWith(k)?4:0);if(s>score){score=s;best={p:byId.get(id),k}}}
 return best
}
// 적은 글자 가운데 앞에서부터 n글자(띄어쓰기 빼고)를 원래 띄어쓰기대로 잘라 낸다.
const head=(label,f)=>{for(let i=1;i<=label.length;i++)if(norm(label.slice(0,i)).length>=f.length){const v=label.slice(0,i).trim();return norm(v)===f?v:f}return f}
const pretty=(label,f)=>{if(/\s/.test(label)||!f)return label;const h=head(label,f),r=label.slice(h.length);return /^(을|를)?.*(는|은)(곳|데|집|가게|공장|회사|업체|매장|사람|기업|농장)$/.test(r)?(h+r.replace(/^(을|를)?(.*(?:는|은))(곳|데|집|가게|공장|회사|업체|매장|사람|기업|농장)$/,'$1 $2 $3')).slice(0,30):label}
const MADE='hanbok bridal flower craft farm tteok printshop'.split(' '),ROOMS='space office multiroom futsal badminton pension karaoke pcroom hotel camp sauna rental'.split(' ')
// 낱말 하나로 정해지는 업종. 넓은 말이면 업종 그대로, 그 안의 한 가지를 가리키면 그 말로 품목을 만든다.
const bare=k=>k==='목공방'?'목공':k.replace(/(학원|교실|레슨|공방)$/,'')||k
const wide=(id,k)=>WIDE[id]&&!WIDE[id][0].split(' ').includes(k)&&k!==norm(byId.get(id).label)
function one(id,k){
 if(wide(id,k)){const T=id==='clean'?k.replace(/(청소|제거)$/,''):k;return mix(WIDE[id][1],T,id==='factory'?null:id==='clean'?(p=>p?.kind==='shop'?p:null)(subject(T)?.p):byId.get(id))}
 const t=focus(trade(id),k),K=byId.get(id).kind;const goods=/(용품|기기|기구|채|공|화|복|가발|휠체어|보청기|라켓|스피커|매트|장비|앰프|마이크)$/.test(k);if(!t.front&&(id==='music'&&!/^(음악|음악학원|실용음악|음악미술학원|음악교육)$/.test(k)||id==='craft'&&!/^(공방|원데이클래스|수공예|핸드메이드|체험|체험공방|도예|도자기|화방)$/.test(k)||K==='class'&&GOODS.has(k)&&!goods))return mix('learn',bare(k),byId.get(id));if(t.front||LISTED.has(k)||!/^(shop|food|buy)$/.test(K)&&!goods||/^(sashimi|bar|butcher|korean|salad|usedcar)$/.test(id))return t
 return byId.get(id).kind==='buy'?make('shop',k,byId.get(id)):mix(byId.get(id).kind==='food'&&!/^(cafe|bakery|tteok|icecream|donut)$/.test(id)?'eat':'sell',k.replace(/집$/,''),byId.get(id))
}
// 적은 말이 품목에 있으면 그 품목을 맨 앞에 둔다. (케이크집 → 케이크가 먼저)
function focus(p,k){
 const i=k.length>1?p.items.findIndex(x=>{const n=norm(x.name);return n.includes(k)||n.length>1&&k.includes(n)}):-1;if(i<0)return p;if(!i)return {...p,front:1}
 const up=a=>a.length>i?[a[i],...a.filter((_,j)=>j!==i)]:a;return {...p,front:1,items:up(p.items),shots:{...p.shots,i:up(p.shots.i)}}
}
// 방식과 물건 → 업종. 물건을 파는 가게처럼 이미 있는 업종이면 그 업종을 그대로 쓴다.
function join(way,word,S,T){
 let p=S?.p;if(p&&/^(sell|rent|make|fix|buy|supply|hand)$/.test(way)&&REMAP[p.id]&&!(way==='sell'&&/(샵|가게|전문점|매장)$/.test(word)))p=byId.get(REMAP[p.id])
 const K=p?.kind,id=p?.id,own=()=>S.p===p?one(id,S.k):mix(way==='hand'?'make':way,T,p)
 if(way==='hand')way=p&&(/^(food|b2b|book|quote|class)$/.test(K)&&id!=='factory'||MADE.includes(id))?'own':'make'
 if(way==='own')return own()
 if(!p&&way==='eat')return mix('eat','',null)
 if(!p&&way==='learn'&&/^체험/.test(word))return mix('visit','',null)
 if(!p)return way==='buy'?mix('buyin',T,null,'kind-buy'):way==='ship'?trade('move'):mix(way==='care'&&/상담/.test(word)?'advice':way,T,null)
 if(way==='ship')return /^(food|shop)$/.test(K)?own():trade('move')
 if(way==='buy')return K==='buy'&&LISTED.has(S.k)?own():make('buy',T,p)
 if(way==='learn'&&id==='academy'&&!/영어|수학|국어|과학|논술|입시|외국어|교육|학원|과외|공부|수능|학습/.test(S.k))return mix('learn',T,p)
 if(way==='sell'){if(/^(용품|부품|재료|제품|용품점|부품점|재료상)$/.test(word)&&T)return mix('sell',T+word.replace(/[점상]$/,''),id==='factory'?null:p);if(K==='buy')return make('shop',T,p);if(/^(b2b)$/.test(K)||word==='대리점'&&K==='quote')return own();if(/^(shop|food)$/.test(K)||/(샵|가게|전문점)$/.test(word)&&id!=='aircon'&&/^(book|class|stay|quote)$/.test(K))return own()}
 if(way==='rent'&&/^(studio|pilates|music|dance|gym|golf|craft|event)$/.test(id))return trade('space')
 if(way==='rent'&&/^(realestate|factory)$/.test(id))return trade('realestate')
 if(way==='make'&&/^(laundry|sign|brewery)$/.test(id))return own()
 if(way==='learn'&&/체험/.test(word)&&id==='hanbok')return own()
 if(way==='wash'&&K!=='shop'&&!/^(clean|aircon|laundry|carcare|fixshop|pest|usedcar|autocare)$/.test(id))return mix(way,T,null)
 if(way==='eat'&&K==='food'||way==='learn'&&K==='class'||way==='rent'&&ROOMS.includes(id)||/^(install|build)$/.test(way)&&/^(aircon|event|interior|move|solar|cctv|doorlock|landscape|carwrap|heavy|stage)$/.test(id)||way==='job'&&/^(quote|book)$/.test(K)||way==='make'&&/^(printshop|company)$/.test(id)||way==='supply'&&id==='factory')return own()
 if(/^(install|build)$/.test(way)&&id==='repair')return own()
 if(way==='make'&&id==='factory')return wide(id,S.k)?mix(way,T,null):trade(id)
 if(way==='fix'){if(/^(repair|autocare|laundry|aircon|interior|fixshop|mending|dent|doorlock|cctv|solar)$/.test(id))return own();if(id==='usedcar')return trade('autocare')}
 if(way==='wash'){if(/^(clean|aircon|laundry|carcare|fixshop|pest)$/.test(id))return own();if(/^(usedcar|autocare)$/.test(id))return trade('carcare')}
 if(way==='care'){if(/상담/.test(word)){if(/^(book|b2b)$/.test(K))return own();way='advice'}else if(K==='book')return own()}
 if(way==='firm'&&(K==='b2b'||/(업체|회사|기업|센터)$/.test(word)))return own()
 if(way==='grow'&&/^(ranch|plantshop|flower|aquarium)$/.test(id))return own()
 if(way==='visit'&&K==='stay')return own()
 return mix(way,T,p)
}
const short=t=>t&&t.length<=8?t:''
// 업종 한 줄 → {pack,label} 또는 {ask}. choice 는 되물었을 때 고른 값(pack:<id> | kind:<id>)
// miss 는 알아듣지 못한 앞말, photo 는 그 물건의 사진이 없어 비슷한 사진을 쓴 경우다. 화면에서 고객에게 그대로 알린다.
// 지역과 문장 끝을 떼고 업종만 남겨 알아듣는다. 음식 이름 앞의 지명(부산어묵, 전주 비빔밥)은 이름의 일부로 남긴다.
export function understand(text,choice=''){const r=sense(text,choice);return r.pack?.lack&&!r.photo?{...r,photo:r.pack.lack}:r}
function sense(text,choice){
 const raw=String(text??'').replace(/[\u0000-\u001f<>{}]/g,' ').replace(/\s+/g,' ').trim().slice(0,40);if(!raw)return read('',choice)
 const L=locate(raw),name=tidy(L.rest)||L.rest||raw
 if(L.area){const r=read(name,choice);if(L.sure||r.ask||r.pack.kind!=='food'||/(카페|식당|집|점|가게|바|펍|베이커리|레스토랑|뷔페|포차|주점|호프)$/.test(name))return {...r,area:L.area};return read(tidy(raw),choice)}
 const G=glued(raw.replace(/\s/g,'')===raw?tidy(raw):'');if(G){const r=read(G.rest,choice);if(r.how==='exact'&&!/^(food|shop)$/.test(r.pack.kind))return {...r,area:G.area}}
 return read(name,choice)
}
function read(text,choice=''){
 const label=String(text??'').replace(/[\u0000-\u001f<>{}]/g,' ').replace(/\s+/g,' ').trim().slice(0,30),q0=norm(label)
 const [how,id]=String(choice||'').split(':');if(how==='pack'&&byId.has(id))return {pack:trade(id),label:label||byId.get(id).label,how:'choice'};if(how==='kind'&&kinds[id])return {pack:make(id,thingOf(label)),label:label||'매장',how:'choice'}
 if(how==='word'&&id){const r=read(id);if(r.pack)return {...r,label:r.label,how:'choice'}}
 if(!q0)return ask('','어떤 업종인가요?',[])
 if(CLOSED.words.test(q0))return {label,ask:{q:CLOSED.text,options:[],stop:true}}
 if(ALONE[q0])return {pack:trade(ALONE[q0]),label,how:'exact'}
 // 하는 일로 적은 말(포토그래퍼, 바리스타)은 그 일을 하는 업종으로 잇고, 이름은 적은 그대로 둔다
 const al=ALIAS.get(q0)||ALIAS.get(q0.replace(FRONT_WORD,''));if(al&&norm(al)!==q0){const r=read(al);if(r.pack)return {...r,label,how:'exact'}}
 if(BEASTS.includes(q0))return ask(label,`${label}${J(label,'과')} 관련해 어떤 일을 하나요?`,[['체험','동물 체험 · 관람'],['농장','키우는 농장'],['용품 판매','용품 판매']].map(([w,l])=>({id:'word:'+label+' '+w,label:l})))
 for(const [k,v] of Object.entries(UNSURE))if(q0===norm(k))return {...ask(label,v[0],v[1]),guess:v[1][0].id}
 const extra=(m,f)=>make(m.kind,m.thing||short(f),byId.get(m.near)),exact=q=>{const p=LISTED.get(q)||GOODS.get(q);if(p)return {pack:one(p,q),label,how:'exact'};const m=MORE.find(m=>m.k===q);if(m)return {pack:extra(m,head(label,thingOf(label)).replace(/(?<=.)(집|전문점|가게)$/,'')),label,how:'more'};const w=/^(무역|유통|납품|수출|수입|도매|수출입)$/.test(q)&&'supply';return w?{pack:mix(w,'',null),label,how:'exact'}:null}
 let r=exact(q0);if(r)return r
 const t=talk(q0),q=t.front+t.tail;if(q!==q0&&(r=exact(t.tail&&t.tail!=='만드는집'?q:t.front))&&(t.tail!=='만드는집'))return r
 if(VAGUE.test(q))return every(label)
 if(!t.tail){for(const x of ['전문업체','전문점','대행업체','서비스','업체','전문','회사','센터','대행','점','집','샵'])if(q.endsWith(x)&&q.length>x.length+1&&(r=exact(q.slice(0,-x.length))))return {...r,how:'near'}}
 const say=pretty(label,t.front)
 // 1. 말로 풀어 쓴 방식이 있으면 그대로 따른다
 const known=(f,w)=>f.length>1||LISTED.has(f)||WORDS1[f]||w==='make';let way=t.tail==='만드는집'?['','hand']:TAIL.find(([w,id])=>q.endsWith(w)&&q!==w&&known(q.slice(0,-w.length),id)),front=way?.[0]?q.slice(0,-way[0].length):t.front
 // 2. 이름 끝에 온 업종. 방식보다 긴 말이면 업종이 먼저다 (미용학원, 캠핑용품점)
 if(!t.tail){let k='';for(const w of LISTED.keys())if(w.length>1&&w.length>k.length&&q.endsWith(w))k=w
  if(k&&(!way||k.length>way[0].length)){const H=LISTED.get(k),f=q.slice(0,-k.length),X=MORE.find(m=>m.k===f&&m.near),S=subject(f)||(X&&{p:byId.get(X.near),k:f})
   if(PLACES[H]&&S&&S.p.id!==H&&!(/^(hair|massage)$/.test(H)&&/^pet/.test(S.p.id))){if(H==='korean'&&S.p.kind==='food')return {pack:trade(S.p.id),label,how:'near'};return {pack:place(H,S.p,short(head(label,f))||S.k),label,how:'mix'}}
   if(H==='craft'&&f&&k==='공방'&&(kitOf(f)||!focus(trade(H),f).front))return {pack:mix('learn',short(head(label,f)),S?.p||byId.get('craft')),label,how:'mix'}
   if(/^(hair|massage)$/.test(H)&&/^pet/.test(S?.p.id||''))return {pack:trade('pet'),label,how:'near'}
   const left=f.replace(ADJ,'');return {pack:one(H,k),label,how:'near',...(PLACES[H]&&!S&&left.length>1?{miss:head(label,f)}:{})}}}
 // 3. 물건 + 방식
 if(way&&front){
  while(!way.raw&&!t.tail){const w=TAIL.find(([w])=>front.endsWith(w)&&front!==w);if(!w||!/^(전문|업체|점|회사|센터)$/.test(way[0])&&w[1]!==way[1])break;way=w;front=front.slice(0,-w[0].length)} // 노트북수리업체 → 노트북+수리
  const S=subject(front),M=MORE.filter(m=>m.k.length>1&&front.includes(m.k)&&m.k.length>(S?.k.length||0)).sort((a,b)=>b.k.length-a.k.length)[0],T=short(head(label,front))||(S?S.k:M?M.k:''),s=S||(M&&byId.get(M.near)?{p:byId.get(M.near),k:M.k}:null)
  if(s||front.replace(ADJ,'').length>0&&!VAGUE.test(front)){const pack=M&&s!==S&&(way[1]==='sell'&&M.kind!=='shop'||KWAY[M.kind]===way[1])?extra(M,T):join(way[1],way[0],M&&s!==S?s:M?{p:byId.get(M.near)||S?.p,k:M.k}:S,T);return {pack,label:say,how:s?'mix':'action',...((!s||GOODS.has(s.k))&&!found(T).length&&way[1]!=='ship'&&!/^(food|class)$/.test(pack.kind)?{photo:T||front}:{})}}
 }
 // 4. 이름 속에 든 업종이나 물건
 const S=subject(q),m=MORE.filter(m=>m.k.length>1&&q.includes(m.k)).sort((a,b)=>b.k.length-a.k.length)[0]
 if(m&&m.k.length>=(S?.k.length||0))return {pack:extra(m,m.k),label,how:'more'}
 if(S)return {pack:one(S.p.id,S.k),label:say,how:'near'}
 if(q.length>2)for(const [k,id] of LISTED)if(k.startsWith(q))return {pack:one(id,k),label,how:'near'}
 return every(label)
}
const thingOf=label=>{const q=norm(label),t=talk(q),w=t.tail?null:TAIL.find(([w])=>q.endsWith(w)&&q!==w);return head(label,w?q.slice(0,-w[0].length):t.front)}
const J=(w,p)=>{const c=String(w).trim().slice(-1),n=c.charCodeAt(0),f=n>=0xac00&&n<=0xd7a3?(n-0xac00)%28:/[0-9]/.test(c)?[1,8,0,1,0,0,1,8,8,0][c]:/[lmnr]/i.test(c)?4:0;return {을:['을','를'],이:['이','가'],은:['은','는'],과:['과','와']}[p][f?0:1]}
const uniq=a=>[...new Set(a.filter(Boolean))],zip=(a,b)=>uniq(Array.from({length:Math.max(a.length,b.length)},(_,i)=>[a[i],b[i]]).flat())
// 물건 이름이 사진 설명에 그대로 들어 있는 사진
const BEAST=/강아지|고양이|코기|시바|푸들|햄스터|앵무/
const found=T=>{const t=norm(T);if(SEEN[t])return SEEN[t].split(' ').filter(n=>stock[n]);const end=n=>norm(stock[n][1]).endsWith(t)?0:1;return t.length<2?[]:Object.keys(stock).filter(n=>norm(stock[n][1]).includes(t)&&!stock[n][2]?.ai&&(BEAST.test(T)||!BEAST.test(stock[n][1]))).sort((a,b)=>end(a)-end(b)||!!stock[a][2]-!!stock[b][2]).slice(0,5)}
// 사진이 없거나 그 물건 사진이 따로 있는 경우. 갈래만 같은 다른 제품 사진(복사기에 노트북, 우표에 카메라)은 쓰지 않고 그 방식의 중립 사진으로 채운다.
const apart=(way,T,near)=>{const t=norm(T);return !!t&&/^(sell|rent|buyin|make|fix|supply|mend|install|build)$/.test(way)&&(LISTED.get(t)!==near.id||t==='이유식')&&(SEEN[t]||!found(T).length)&&(t==='이유식'||!words.get(near.id).some(w=>w.length>1&&t.includes(w)&&!/^(매매|부품|용품)$/.test(w)))&&(t==='이유식'||!resolve(near.id).items.some(x=>norm(x[0]).includes(t)))}
const LIKE={food:/(김|면|국수|식품|음식|과자|빵|떡|두부|만두|소스|음료|커피|간식|김치)$/,wood:/목재|원목|나무|합판/,print:/박스|상자|쇼핑백|종이|봉투|포장/}
const KWAY={book:'care',shop:'sell',food:'eat',quote:'job',class:'learn',b2b:'firm'}
// 방식 바탕에 물건 이름과 사진을 넣어 업종을 만든다.
function mix(way,T,near,as){
 const W=WAYS[way],B=W.from?resolve(W.from):null,kind=B?B.kind:W.kind,base=B?merge(kinds[kind],B):kinds[kind];T=short(T)
 const n=s=>T&&(T+s).length<=14?T+' '+s:s,j=p=>J(T,p),fam=near&&familyOf(near.id)!=='any'?familyOf(near.id):Object.keys(LIKE).find(k=>LIKE[k].test(T))||'any',S=near&&!apart(way,T,near)?resolve(near.id):null,bare_=T&&!S&&/^(sell|rent|buyin|supply|fix)$/.test(way)&&PLAIN[way==='rent'?'stay':kind],own=bare_?(P=>({...P,g:P.g.slice(0,3)}))(pools(bare_)):B?B.shots:pools(NEUTRAL[kind]),extra=W.text(T,j,fam)
 const mine=S&&T?S.items.findIndex(x=>norm(x[0]).includes(norm(T))):-1,known=near&&(LISTED.get(norm(T))===near.id||mine>=0);
 const F=found(T),rich=F.length>3 // 그 물건 사진이 넉넉하면 같은 업종의 다른 물건(굴삭기에 지게차)보다 먼저 쓴다
 const pics=S?uniq(known?[S.shots.i[mine],...(rich?F:[]),...S.shots.i,...found(T),...S.shots.h]:[...found(T),...S.shots.i,...S.shots.h]):found(T);let shots
 const set=W.sets&&(W.sets[near?.id]||/^(bagshop|shoes|luxury|craft)$/.test(near?.id)&&W.sets.leather||W.sets[fam]||W.sets.any)
 const craft=way==='learn'&&near&&T?kitOf(T)||(/^(craft|factory|luxury)$/.test(near.id)&&!/^(명품|제조|공장)/.test(T)||near.id==='cosmetics'&&/향수|디퓨저|방향제/.test(T)?DESK:''):way==='build'&&/목공/.test(T)?kitOf(T):''
 if(craft)shots=pools(craft)
 else if(set){const p=pools(set);const seen=SEEN[norm(T)]?pics:[];shots=W.lead?{...p,h:uniq([...seen.slice(0,1),...zip(p.h,S?S.shots.h.slice(0,1):[])]),i:uniq([pics[0],...seen.slice(1,3),...p.i]),g:uniq([...p.g,...pics.slice(1,4)])}:{...p,h:zip(p.h,S?S.shots.h:[]),i:uniq([...p.i,...pics]).slice(0,7),g:uniq([...p.g,...pics.slice(0,4)])}}
 else shots=S||pics.length?{h:S?known?zip(S.shots.h,W.own?S.shots.h:own.h):uniq([...found(T).slice(0,2),...zip(S.shots.h,W.own?S.shots.h:own.h)]):uniq([...pics.slice(0,2),...own.h]),x:S?W.own?uniq([...(known&&!rich?[]:rich?F.slice(1):F.slice(1,3)),...S.shots.x,...S.shots.h]):zip(S.shots.x,own.x):own.x,w:S&&W.own?uniq([...(known&&!rich?[]:rich?F.slice(2):F.slice(2,4)),...S.shots.w,...own.w]):zip(own.w,S?S.shots.w:[]),i:uniq([...pics.slice(0,W.own?5:4),...own.i]),g:S&&W.own?uniq([...(known&&!rich?[]:F.slice(2)),...S.shots.g,...S.shots.i,...own.g]):zip(S?[...S.shots.g,...S.shots.i]:pics.slice(1),own.g)}:own
 if(S&&/^(sell|rent|buyin|fix|supply)$/.test(way)){const g=shots.g.filter(n=>!OFFICE.has(n)&&!/^s(962|969)$/.test(n));if(g.length>4)shots={...shots,g}} // 물건을 다루는 곳의 갤러리에 빈 사무실이 섞이지 않게 한다
 return finish({...merge(base,extra),id:as||`mix-${way}${near?'-'+near.id:''}`,kind,label:T||W.tail,thing:T||base.thing||'물건',...(craft===DESK?{lack:T}:{}),...(bare_&&!set?{rest:bare_,copy:{...base.copy,...extra.copy,gallery:'이렇게 준비합니다'}}:{}),items:W.items(n,T,fam),...(W.heads?.(T,j)?{heads:W.heads(T,j)}:{}),shots,...(near?.accent&&!W.sets?{accent:near.accent}:{})})
}
// 장소 업종 + 다른 업종. 장소의 글에 앞말을 넣고, 두 업종의 사진을 번갈아 쓴다.
function place(H,S,T){
 const a=resolve(H),b=resolve(S.id),[w,l]=PLACES[H],lead=w.startsWith('와')?T+J(T,'과')+' 함께':w?T+w:T+',',sells=a.kind==='food'&&/^(shop|food)$/.test(b.kind)&&!/^(petadopt|smallpet|petshop)$/.test(S.id)
 const items=sells?[a.items[0],b.items[0],a.items[1],b.items[1],a.items[2]].filter(Boolean):a.items,i=sells?[a.shots.i[0],b.shots.i[0],a.shots.i[1],b.shots.i[1],a.shots.i[2],...a.shots.i.slice(3)]:a.shots.i
 return finish({...merge(merge(kinds[a.kind],a),{copy:{headline:lead+'\n'+l}}),id:`mix-${H}-${S.id}`,label:byId.get(H).label,items,heads:[[lead,l],...(a.heads||kinds[a.kind].heads).slice(0,2)],shots:{h:zip(b.shots.h,a.shots.h),x:zip(a.shots.x,b.shots.x),w:zip(a.shots.w,b.shots.w),i:uniq(i),g:zip([...b.shots.g,...b.shots.i],a.shots.g)}})
}
const merge=(a,b)=>({...a,...b,vocab:{...a.vocab,...b.vocab},copy:{...a.copy,...b.copy}})
const NEUTRAL={
 book:'s40 s160 s59|s59 s42|s354|s160 s58 s399 s15 s17 s61|s386 s59 s757 s18 s401 s383 s16',shop:'s657 s505 s59|s505 s524|s658|s657 s518 s659 s515 s407 s383|s658 s61 s59 s386 s584 s758 s160 s58 s401',
 food:'s119 s104 s86|s85 s122|a-rest-main s704|s88 s103 s123 s92 s125 s126|s121 s705 s93 s87 s107 s129',quote:'s432 s414 s671|s253 s414|s672 s382|s433 s413 s671 s665 s378 s669|s657 s674 s430 s382 s253 s383 s978 s401 s59',
 class:'s363 s791 s353|s789 s363|s354|s353 s354 s349 s355 s357 s964|s790 s582 s791 s72 s968 s59 s64 s62 s978 s58 s595 s980',stay:'s40 s682 s59|s59 s61|s160|s15 s16 s42 s754 s386 s58|s17 s399 s18 s753 s64 s45',
 buy:'s657 s855 s453|s61|s68 s962|s453 s557 s523 s407 s274 s532|s658 s595 s659 s565 s959 s516',b2b:'a-company-main a-company-hero s56|a-company-space s45|s962 s68|s987 s64 s62 s595 s42 s981|a-company-detail s57 s58 s59 s978 s980 s983'
}
// 업종 사진이 모자랄 때만 쓰는 중립 사진. 공구처럼 다른 업종으로 보이는 사진은 넣지 않는다.
const REST={...NEUTRAL,
 buy:'s985 s981 s59|s982 s987|s962 s595|s657 s855 s659 s964 s961|s658 s848 s978 s61 s160 s969 s980 s959 s983 s955', // 다른 물건(카메라, 게임기)이 보이지 않는 상자, 서류, 공간만
 book:'s978 s981|s982 s985|s964|s987 s980 s59|s983 s985 s980 s982 s981 s160 s58 s969 s40 s59 s987',
 shop:'s657 s855|s981 s505|s658|s659 s518 s515|s985 s982 s981 s978 s160 s58 s59 s980 s969 s386',
 class:'s789 s363|s791 s982|s964|s353 s354 s349 s355|s790 s791 s968 s978 s985 s982 s58 s59 s980 s595 s969 s981 s987 s40 s160 s62 s42',
 quote:'s682 s978|s59 s980|s672 s962|s964 s969 s58|s679 s386 s684 s985 s981 s982 s64 s42'}
// 물건은 알지만 사진이 없을 때 쓰는 사진. 다른 제품이 보이지 않는 상자, 서류, 공간만 넣는다.
const PLAIN={shop:'s981 s987 s59|s985 s982|s658|s657 s659 s855 s658 s848|s425 s856 s978 s61 s160 s58 s969 s980 s962 s983',buy:'s985 s981 s59|s982 s987|s962 s595|s657 s855 s659 s964 s961|s658 s848 s978 s61 s160 s969 s980 s959 s983 s955',stay:'s987 s981 s59|s982 s985|s658|s657 s658 s659 s855 s848|s425 s856 s978 s61 s160 s58 s969 s980 s983 s962',quote:'s672 s682 s59|s672 s978|s414 s962|s433 s413 s671 s665 s378 s432|s964 s969 s58 s61 s985 s981 s982 s64 s42 s595'}
const pools=s=>{const [h,x,w,i,g]=s.split('|').map(v=>allowed(v.split(' ')));return {h,x,w,i,g}}
// 그래도 모자라면 같은 사진을 되풀이하는 대신 사람이 없는 공간과 책상 사진을 쓴다.
const LAST='s59 s980 s978 s982 s985 s983 s987 s981 s58 s160 s43 s44 s41 s964 s969 s962 s961 s955 s78 s82 s83 s40 s42'.split(' '),last=R=>({...R,g:[...new Set([...R.g,...LAST])]})
function make(kind,thing,near){
 const as='kind-'+kind+(near?'-'+near.id:''),base=kinds[kind],goods=near&&near.kind!==kind&&/^(shop|buy)$/.test(kind)&&/^(shop|buy)$/.test(near.kind)?resolve(near.id):null // 사고파는 물건이 같으면 사진과 이름이 어긋나지 않게 그 업종의 품목을 쓴다
 const t=norm(thing).replace(/^(중고|폐|고장난|고장)(?=..)/,''),plain=!t||/^(자동차|차|차량|수입차|외제차|핸드폰|스마트폰|폰|공기계|pc|전자제품)$/.test(t)||near&&words.get(near.id)?.slice(0,3).some(w=>w.includes(t)),named=goods?.items.some(x=>norm(x[0]).includes(t))
 if(!goods||!plain&&!named){if(kind==='buy')return mix('buyin',thing,near,as);if(KWAY[kind])return mix(kind==='book'&&thing==='상담'?'advice':kind==='b2b'&&near?.id==='factory'?'make':kind==='quote'&&near?.id==='interior'?'build':KWAY[kind],thing==='상담'?'':thing,near,as);if(near)return mix(near.id==='usedcar'?'rent':'visit',thing,near,as)}
 const rate=kind==='shop'?1.2:/^(usedcar|moto)$/.test(near?.id)?.8:.4,step=w=>w>3e4?1e4:1e3
 return (p=>named&&!plain?focus(p,t):p)(finish({...base,id:as,kind,label:thing,thing:thing||'물건',...(goods?{items:goods.items.map(([a,b,c,w])=>[a,b,c,Math.round(w*rate/step(w*rate))*step(w*rate)])}:{}),shots:near?resolve(near.id).shots:pools(NEUTRAL[kind]),...(near?.accent?{accent:near.accent}:{})}))
}
function resolve(id){const p=byId.get(id),r=p.from?merge(resolve(p.from),p):p;const q=ADD[id]?{...r,shots:grow(r.shots,ADD[id]),...(ADD[id].rest?{rest:ADD[id].rest}:{})}:r;return EXTRA[id]?{...q,shots:more(q.shots,EXTRA[id])}:q}
const done=new Map()
export function trade(id){if(!byId.has(id))return null;if(!done.has(id)){const p=resolve(id);done.set(id,finish({...merge(kinds[p.kind],p),id,label:byId.get(id).label}))}return done.get(id)}
export const trades=()=>RAW.map(p=>({id:p.id,label:p.label,kind:p.kind}))
export const tradeWords=()=>words
const won=n=>n?n.toLocaleString('en-US')+'원':''
// 품목 사진은 자리 번호가 이름과 짝이므로 뺄 때 빈칸으로 남긴다(빈칸은 나누어 줄 때 다른 사진으로 채운다).
const fix=S=>Object.fromEntries(Object.entries(S).map(([k,v])=>{const L=v.map(n=>n.replace(/^m-/,''));return [k,k==='i'||k==='b'?L.map(n=>PEOPLE.has(n)?'':n):allowed(L)]}))
// 기존 편집 엔진(compose)이 쓰는 업종 팩 모양으로 맞춘다. 사진은 자리마다 겹치지 않게 나눠 줄 수 있도록 묶음 그대로 둔다.
function finish(p){
 return {...p,auto:1,vocab:{...p.vocab,thing:p.thing||p.label},copy:{...p.copy,grades:p.kind==='buy'?'예상 금액':'금액'}, // 등급별 금액을 적기 전에는 같은 금액을 여러 칸에 되풀이하지 않는다
 shots:fix(p.shots),reserve:last(pools(p.rest||REST[p.kind])),
  items:p.items.map(([name,group,desc,w])=>({name,group,desc,won:w,price:w?won(w)+(p.kind==='buy'?'까지':''):p.free||(p.kind==='b2b'||p.id==='clinic'?'상담 후 안내':'문의')})),
  steps:p.steps.map(([title,body])=>({title,body})),faq:p.faq.map(([title,body])=>({title,body})),form:p.form,media:{},gallery:[],focus:{}}
}
// 저장한 문서의 업종 번호로 같은 구성을 다시 만든다.
export function tradeOf(ind){
 const id=String(ind?.id||'');if(byId.has(id))return trade(id);const said=String(ind?.label||''),label=ALIAS.get(norm(said))||said,x=/^mix-([a-z]+)(?:-([a-z]+))?$/.exec(id),T=()=>GOODS.has(norm(label))?short(label):short(thingOf(label))||''
 if(x&&WAYS[x[1]])return mix(x[1],x[1]==='learn'?bare(T()):T(),byId.get(x[2]));if(x&&PLACES[x[1]]&&byId.has(x[2])){const q=norm(label),k=[...LISTED].filter(([w,h])=>h===x[1]&&q.endsWith(w)).sort((a,b)=>b[0].length-a[0].length)[0];return place(x[1],byId.get(x[2]),short(k?head(label,q.slice(0,-k[0].length)):'')||byId.get(x[2]).label)}
 const m=/^kind-([a-z0-9]+)(?:-([a-z]+))?$/.exec(id);return m&&kinds[m[1]]?make(m[1],thingOf(label),byId.get(m[2])):null}
export const neutral=()=>[...new Set([...[...Object.values(NEUTRAL),...Object.values(REST),...Object.values(PLAIN)].flatMap(s=>s.split(/[| ]/)),...wayPhotos()])]
