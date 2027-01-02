// 견본마다 어떤 말로 검색되는지 정하는 곳. [업종 이름, 업종 번호(studio/site/trade.mjs), 함께 찾는 말]
// 여기에 없는 새 견본은 studio/site/made.mjs 의 home, category 에서 저절로 만든다. 더 알맞은 말이 있으면 한 줄 적는다.
import {CARDS,SAMPLES,makerId} from '../studio/showcase.mjs'
import {MADE} from '../studio/site/made.mjs'
import {understand,trades,trade} from '../studio/site/trade.mjs'
const W={
 detailing:['자동차 랩핑','carwrap','랩핑, 썬팅, PPF, 광택, 디테일링'],
 supercar:['수입차','usedcar','슈퍼카, 자동차 브랜드, 수입차 전시장'],
 'dealer-3d':['중고차 딜러','usedcar','중고차 매매, 자동차 매매단지, 중고차 전시장'],
 car:['중고차','usedcar','중고차 매매, 중고차 견적, 자동차 매매'],
 bike:['중고 오토바이','moto','오토바이 매장, 바이크, 오토바이 매입'],
 stay:['독채 펜션','pension','펜션, 풀빌라, 감성 숙소'],
 'pension-01':['숲속 펜션','pension','펜션, 독채 별장, 글램핑'],
 'pension-02':['풀빌라 예약','pension','풀빌라, 펜션 예약, 달력 예약'],
 'pension-03':['한옥 숙소','pension','한옥 펜션, 한옥 스테이, 독채 한옥'],
 'pension-04':['커플 펜션','pension','커플 풀빌라, 스파 펜션, 기념일 숙소'],
 'pension-05':['키즈 펜션','pension','키즈 풀빌라, 가족 펜션, 아이랑 숙소'],
 'pension-06':['프라이빗 풀빌라','pension','럭셔리 풀빌라, 독채 풀빌라'],
 'pension-07':['노천탕 숙소','pension','스파 펜션, 감성 숙소, 자쿠지 펜션'],
 'pension-08':['스테이','pension','미니멀 숙소, 감성 스테이, 독채 숙소'],
 'pension-09':['리조트','hotel','바다 펜션, 리조트 예약, 휴양지 숙소'],
 'pension-10':['한옥 풀빌라','pension','프라이빗 빌라, 독채 풀빌라, 고급 숙소'],
 lightup:['도심 숙소','hotel','에어비앤비, 게스트하우스, 단기 숙소'],
 curtain:['바다 펜션','pension','오션뷰 펜션, 바다 앞 숙소'],
 keyrack:['독채 스테이','hotel','소규모 호텔, 부티크 호텔, 스테이'],
 fashion:['의류 쇼핑몰','fashion','옷가게, 패션 쇼핑몰, 코디 쇼핑몰'],
 'wear-hood':['스트리트 의류 쇼핑몰','fashion','한정판 판매, 브랜드 쇼핑몰, 의류 브랜드'],
 'wear-knit':['니트 쇼핑몰','fashion','의류 쇼핑몰, 니트 브랜드'],
 'wear-tailor':['바지 쇼핑몰','fashion','의류 쇼핑몰, 기장 수선, 맞춤 바지'],
 'wear-used':['구제 의류 쇼핑몰','fashion','빈티지 쇼핑몰, 중고 의류, 구제샵'],
 'wear-denim':['청바지 쇼핑몰','fashion','데님 브랜드, 의류 쇼핑몰'],
 'phone-gauge':['중고폰 매입','phone','중고폰 시세, 중고폰 견적비교, 아이폰 매입'],
 'phone-fork':['중고폰 매매','phone','중고폰 판매, 중고폰 매입, 전자제품 매입'],
 'phone-mall':['중고 전자제품 쇼핑몰','phone','중고폰 쇼핑몰, 중고 노트북, 전자제품 판매'],
 flower:['꽃집','flower','꽃배달, 꽃다발 주문, 플라워샵'],
 engrave:['각인 주문제작','craft','각인 선물, 이니셜 각인, 주문제작 쇼핑몰'],
 table:['반찬가게','banchan','반찬 배달, 음식 쇼핑몰, 밑반찬'],
 grocer:['밀키트 쇼핑몰','bento','간편식 쇼핑몰, 밀키트, 식품 쇼핑몰'],
 closet:['여성 의류 쇼핑몰','fashion','옷가게, 의류 쇼핑몰'],
 scene:['룩북 쇼핑몰','fashion','여성 의류, 코디 쇼핑몰, 패션 룩북'],
 receipt:['편의점 프랜차이즈','mart','편의점 창업, 무인매장, 가맹점 모집'],
 cinematic:['한옥 주점','bar','전통주점, 주막, 막걸리집'],
 restaurant:['한식당','korean','음식점, 밥집, 맛집'],
 cafe:['카페','cafe','커피숍, 카페 창업, 프랜차이즈 카페'],
 bakery:['베이커리','bakery','빵집, 제과점, 베이커리 카페'],
 bar:['술집','bar','와인바, 칵테일바, 이자카야'],
 cupful:['카페 프랜차이즈','cafe','저가 커피 창업, 커피 가맹점, 카페 창업'],
 pilates:['필라테스','pilates','요가, 기구 필라테스, 필라테스 학원'],
 gym:['헬스장','gym','PT, 피트니스, 헬스클럽'],
 hair:['미용실','hair','헤어샵, 헤어살롱'],
 nail:['네일샵','nail','네일아트, 네일 예약'],
 'hair-towns':['헤어샵 프랜차이즈','hair','미용실 지점 안내, 헤어샵 체인'],
 'hair-look':['헤어 룩북','hair','미용실, 헤어 스타일, 헤어 디자이너'],
 'hair-margin':['헤어 브랜드','hair','청담 헤어샵, 미용실, 헤어살롱'],
 'hair-panels':['헤어살롱','hair','미용실, 헤어샵 화보'],
 spine:['1대1 필라테스','pilates','개인 레슨, 체형 교정 운동, 소그룹 필라테스'],
 ember:['그룹 리포머','pilates','리포머 필라테스, 그룹 필라테스 예약'],
 floors:['피트니스 클럽','gym','프리미엄 헬스장, 스포츠센터, 회원권'],
 plates:['파워리프팅 짐','gym','바벨 헬스장, 크로스핏, 헬스장'],
 reps:['기구 특화 헬스장','gym','헬스장 기구 안내, 머신 헬스장'],
 onair:['그룹 운동 스튜디오','gym','GX, PT 스튜디오, 그룹 PT'],
 tint:['네일숍','nail','젤네일, 네일 디자인 미리보기, 연장 네일'],
 tone:['네일아트','nail','네일 룩북, 네일 예약, 이달의 아트'],
 candle:['1인실 스파','massage','에스테틱, 스파 예약, 마사지'],
 drop:['아로마 테라피','massage','아로마 마사지, 스파, 테라피'],
 press:['타이마사지','massage','마사지샵, 태국 마사지'],
 formal:['프로필 사진관','studio','비즈니스 프로필, 증명사진, 임원 프로필 촬영'],
 voids:['렌탈 스튜디오','space','촬영 스튜디오 대여, 호리존 대여, 공간 대여'],
 inkroom:['흑백 사진관','studio','가족사진, 장수사진, 인물 사진관'],
 oneroof:['가족사진관','studio','가족사진 촬영, 칠순 사진, 리마인드 웨딩'],
 trio:['배우 프로필','studio','모델 프로필, 프로필 스튜디오, 오디션 사진'],
 snap:['웨딩 스냅','studio','웨딩 사진관, 스냅 사진, 본식 스냅'],
 'pet-class':['애견미용','pet','애견미용실, 반려견 미용, 애견미용 학원'],
 'pet-wave':['애견미용실','pet','강아지 미용, 애견샵, 애견미용 프랜차이즈'],
 classes:['온라인 강의','academy','인터넷 강의, 강의 판매, 온라인 클래스'],
 night:['클래스 플랫폼','academy','VOD 강의, 원데이 클래스, 온라인 클래스 플랫폼'],
 tutor:['온라인 과외','academy','과외, 화상 과외, 과외 중개'],
 chalk:['수학 학원','academy','과학 학원, 입시 학원, 보습 학원'],
 line:['독서논술 학원','academy','국어 학원, 논술 학원, 초등 학원'],
 sit:['강의 신청 랜딩페이지','academy','무료 강의 모집, 세미나 신청, 상담 신청 페이지'],
 visit:['정형외과','orthoclinic','재활의학과, 통증의학과, 병원'],
 openow:['내과 의원','clinic','소아과, 가정의학과, 동네 병원'],
 teeth:['치과','dental','치과 의원, 임플란트 상담, 치과 상담'],
 dday:['피부과','skinclinic','성형외과, 피부과 의원, 레이저 클리닉'],
 quiet:['무통 치과','dental','치과 의원, 수면 치료 상담, 치과 공포'],
 brush:['예방 치과','dental','치과 검진, 스케일링, 어린이 치과'],
 redline:['계약 자문 법률사무소','law','변호사, 기업 자문, 법률 상담'],
 untie:['법무법인','law','로펌, 변호사, 이혼 상담, 민사 소송'],
 plain:['법률 상담','law','변호사 상담, 생활 법률, 법률사무소'],
 sunlit:['아파트 분양','realestate','분양 사무소, 모델하우스, 부동산 분양'],
 robot:['로봇 대여','rental','행사 로봇, 이벤트 대행, 서빙 로봇 렌탈'],
 castup:['인플루언서 마케팅 대행사','design','광고 대행사, 크리에이터 섭외, MCN'],
 swipeup:['숏폼 드라마 제작사','studio','영상 제작, 숏드라마, 영상 프로덕션'],
 stagelit:['공연 기획사','stage','엔터테인먼트, 연예기획사, 콘서트 기획'],
 cutcut:['영상 제작 스튜디오','studio','영상 제작, 브랜드 영상, 광고 영상 제작'],
 company:['기업','company','회사, 법인, 기업 소개'],
 works:['물류 대행','company','3PL, 풀필먼트, 택배 포장 대행'],
 crew:['입주 청소','clean','이사 청소, 청소 업체, 거주 청소'],
 wipe:['창문 청소','clean','정기 청소, 유리창 청소, 청소 업체'],
 dusk:['사무실 청소','clean','건물 청소, 상가 청소, 청소 용역'],
 force:['산업 기계 제조사','factory','유압 기계, 제조업, 공장'],
 inspect:['검사 장비 제조사','factory','비전 검사, 산업용 조명, 제조업'],
 spin:['세탁 수거 배달','laundry','세탁소, 비대면 세탁, 빨래방'],
 assemble:['앱 개발 회사','itdev','웹 개발, 소프트웨어 회사, 외주 개발']
}
const ids=new Set(trades().map(t=>t.id)),made=new Map(MADE.map(x=>[x.id,x]))
const parts=s=>String(s||'').split(/\s*[·,]\s*/).filter(Boolean)
const known=new Map()
export function wordsOf(id){
 if(known.has(id))return known.get(id)
 const card=CARDS[makerId(id)],m=made.get(id);let out
 if(W[id]){const [main,tid,also]=W[id];out={main,trade:ids.has(tid)?tid:'',also:parts(also)}}
 else{ // 새로 등록한 견본
  const main=m?.home||parts(m?.category)[0]||card?.type||card?.name||id
  let tid='';try{tid=understand(main).pack?.id||''}catch{}
  out={main,trade:ids.has(tid)?tid:'',also:[...new Set(parts(m?.category))].filter(x=>x!==main)}
 }
 known.set(id,out);return out
}
// 업종 한 곳에 맞는 견본. 같은 업종이 먼저, 없으면 같은 종류의 업종.
export const FAMILY=[['clinic','dental','skinclinic','eyeclinic','orthoclinic','kidsclinic','womensclinic','entclinic','koreanmed'],['law','tax','counsel'],['gym','boxing','dojo','swimming','tennis','golf','climbing','badminton'],['pilates','dance'],['hotel','campervan','multiroom'],['pension','petpension','camp'],['pet','pethotel','petschool','dogcafe','petshop','vet'],['clean','laundry','pest','aircon'],['factory','heavy','solar','cctv'],['academy','kids','music','artclass'],['carwrap','carcare','autocare','dent','caracc','tireshop','usedcar'],['phone','laptop','luxury','appliance','camerashop','phonestore'],['fashion','shoes','bagshop','hatshop','sockshop','babyshop'],['massage','skin','sauna'],['studio','event','bridal'],['bar','jeon','wineshop'],['stage','performer','museum']]
export function samplesFor(tid){
 const own=SAMPLES.filter(id=>wordsOf(id).trade===tid)
 const fam=FAMILY.find(f=>f.includes(tid)),from=trade(tid)?.from,near=SAMPLES.filter(id=>{const t=wordsOf(id).trade;return !own.includes(id)&&(fam?fam.includes(t):from&&(t===from||trade(t)?.from===from))})
 const turn=[...tid].reduce((s,c)=>s*31+c.charCodeAt(0)>>>0,7)%Math.max(1,near.length) // 같은 묶음이라도 업종마다 다른 견본이 앞에 온다
 return {own,near:[...near.slice(turn),...near.slice(0,turn)]}
}
export const wordy=W
