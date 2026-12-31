// 견본을 나누는 카테고리와 '지금 뜨는 HOT' 다섯 자리. 홈페이지 견본 화면 두 곳과 서버가 같은 표를 쓴다.
// 견본을 새로 등록하면 GROUPS 에도 한 번은 넣는다. 빠지면 빌드가 멈춘다. 한 견본이 여러 카테고리에 들어가도 된다.
import {MADE} from './site/made.mjs'
const pensions=Array.from({length:10},(_,i)=>'pension-'+String(i+1).padStart(2,'0'))
export const GROUPS=[
 ['car','🚗','자동차',['detailing','supercar','dealer-3d','car','bike']],
 ['stay','🏡','숙박',['stay',...pensions]],
 ['money','💰','금융',[]], // 아직 등록한 견본이 없다. 비어 있는 카테고리는 화면에 나오지 않는다.
 ['shop','🛍️','쇼핑몰',['fashion','wear-hood','wear-knit','wear-tailor','wear-used','wear-denim','phone-mall']],
 ['food','🍜','맛집 · 카페',['cinematic','restaurant','cafe','bakery','bar']],
 ['care','💇','뷰티 · 운동',['pilates','gym','hair','nail','hair-towns','hair-look','hair-margin','hair-panels']],
 ['photo','📷','사진 · 스튜디오',[]],
 ['pet','🐶','반려동물',['pet-class','pet-wave']],
 ['edu','✏️','학원 · 강의',[]],
 ['clinic','🏥','병원 · 치과',[]],
 ['law','⚖️','법률 · 분양',[]],
 ['show','🎬','엔터 · 영상',[]],
 ['site','🏢','웹 홈페이지',['company','hair-margin','hair-panels','hair-look','hair-towns']],
 ['lead','💬','랜딩형 상담',['phone-gauge','phone-fork','pet-class','detailing','company']]
].map(([id,emoji,label,ids])=>({id,emoji,label,ids:[...ids,...MADE.filter(x=>x.groups.includes(id)).map(x=>x.id)]}))
export const SAMPLES=[...new Set(GROUPS.flatMap(g=>g.ids))]
export const groupOf=id=>GROUPS.find(g=>g.ids.includes(id))
export const HOT=['detailing','stay','cinematic','wear-hood','phone-gauge']
// 정확히 다섯 개, 겹치지 않고, 등록된 견본만.
export const fair=ids=>Array.isArray(ids)&&ids.length===HOT.length&&new Set(ids).size===ids.length&&ids.every(x=>SAMPLES.includes(x))
// 저장된 목록에 지금은 없는 견본이 섞여 있으면 기본 목록에서 채운다.
export function mend(ids){
 const keep=[...new Set(Array.isArray(ids)?ids:[])].filter(x=>SAMPLES.includes(x)).slice(0,HOT.length)
 for(const x of [...HOT,...SAMPLES])if(keep.length<HOT.length&&!keep.includes(x))keep.push(x)
 return keep
}

// ---- 홈페이지 만들기 첫 화면(/maker.html#/new). 화면(studio/site/app/start.mjs)과 서버(hot.mjs)가 같은 표를 쓴다.
// 편집기에서 쓰는 번호. /sites/ 견본만 뒤쪽 이름이다(phone-gauge → gauge).
export const makerId=id=>id.replace(/^(?:phone-(?=(?:gauge|fork|mall)$)|pet-(?=(?:class|wave)$)|hair-(?=(?:towns|look|margin|panels)$))/,'')
// 견본 소개: 번호, 이름, 구조, 원본 주소, 대표 사진, 한 줄 소개. studio/site/made.mjs 에 등록한 견본은 저절로 들어온다.
export const CARDS=Object.fromEntries([
 ['cinematic', '서월주막', '시네마틱 스크롤형', '/demo-cinematic.html', '/assets/cine-jeon-h35cpqd4.jpg', '스크롤하면 영화처럼 골목에서 대문 안 마당까지 들어갑니다.'],
 ['detailing', '포지 오토 스튜디오', '자동차 시공 영상 스크롤형', '/forge13.html', '/forge13-1.webp', '스크롤에 맞춰 폼 세차부터 랩핑까지 영상으로 보고, 색상과 예상 견적까지 확인합니다.'],
 ['pilates', '숨결 필라테스', '프로그램 · 후기형', '/demo-pilates.html', '/assets/pilates-private-wpgpsv0g.jpg', '목적별 프로그램 카드와 회원 후기, 시간표를 갖췄습니다.'],
 ['gym', '온핏 피트니스', '다크 멤버십형', '/demo-gym.html', '/assets/gym-space-4nm1n1y3.jpg', '멤버십 가격과 지점, PT 프로그램을 어두운 화면에 강하게 보여줍니다.'],
 ['hair', '헤어살롱 온', '룩북 컬렉션형', '/demo-hair.html', '/assets/hair-cut-4byh40tt.jpg', '시즌 룩북과 디자이너 소개, 가격표를 갖췄습니다.'],
 ['nail', '온유네일', '디자인 예약형', '/demo-nail.html', '/assets/nail-gel-r3mhqasb.jpg', '디자인을 골라 가격 확인부터 예약까지 이어집니다.'],
 ['bakery', '빵굽는집 소담', '대표빵 컬렉션형', '/demo-bakery.html', '/assets/bakery-salt-bwgzpbyq.jpg', '대표 빵 컬렉션과 오늘의 빵 현황을 보여줍니다.'],
 ['company', '노바웍스', '기업 랜딩형', '/demo-company.html', '/assets/company-main-12kq77e2.jpg', '숫자 지표와 사업 영역, 뉴스, 채용까지 갖췄습니다.'],
 ['bar', '밤온도', '무드 · 탭메뉴형', '/demo-bar.html', '/assets/bar-oldfashioned-ryqq7mrr.jpg', '어두운 무드에 오늘의 추천과 주종별 메뉴, 예약 안내를 담았습니다.'],
 ['restaurant', '온밥상', '대표메뉴 · 후기형', '/demo-restaurant.html', '/assets/rest-galbi-09wjg911.jpg', '대표 메뉴 이야기와 후기, 웨이팅 번호 발급까지 담았습니다.'],
 ['cafe', '로스팅하우스 연남', '프랜차이즈 메뉴형', '/demo-cafe.html', '/assets/cafe-americano-zqb1hgkd.jpg', '넘기는 캠페인과 카테고리 메뉴, 매장 찾기를 갖췄습니다.'],
 ['supercar', '벨로라 모터스', '3D 시네마틱 스크롤형', '/demo-supercar.html', '/assets/supercar-noctis-orange-gmm9pfrt.webp', '주행 영상과 360도 3D가 스크롤 속도에 맞춰 움직입니다.'],
 ['car', '한빛중고차', '매물 카드형', '/demo-car.html', '/assets/car-santafe-f2jh715g.jpg', '차종 검색과 진단 리포트, 매입 견적 계산기까지 갖췄습니다.'],
 ['fashion', '모노 옷장', '위아래 코디 맞춤 쇼핑형', '/wear/mono.html', '/wear/card-mono.jpg', '상의와 하의를 따로 넘겨 어울리는 한 벌을 맞춰 봅니다.'],
 ['pension-01', '숲결스테이', '펜션 별장형', '/pension/01-forest-stay.html', 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80', '화면 가득한 사진과 객실 소개, 예약 금액 계산까지 담았습니다.'],
 ['pension-02', '블루아워', '펜션 달력 예약형', '/pension/02-pool-villa.html', 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80', '날짜를 고르면 객실별 총액이 바로 계산됩니다.'],
 ['pension-03', '담연재', '펜션 한옥 두루마리형', '/pension/03-hanok-stay.html', 'https://images.unsplash.com/photo-1416331108676-a22ccb276e35?auto=format&fit=crop&w=1200&q=80', '병풍처럼 옆으로 넘기며 보는 한옥 화면입니다.'],
 ['pension-04', '노을재', '펜션 커플 분할화면형', '/pension/04-couple-spa.html', 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1200&q=80', '좌우로 갈라진 노을 화면에서 기념일 옵션을 골라 금액까지 합산합니다.'],
 ['pension-05', '뛰뛰하우스', '펜션 키즈 놀이터형', '/pension/05-family-kids.html', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80', '마스코트와 연령별 추천, 부모 안심 안내까지 담았습니다.'],
 ['pension-06', '라온하제', '펜션 클래식 럭셔리형', '/pension/06-laonhaje-poolvilla.html', 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80', '넓은 여백과 얇은 선으로 차분하게 보여줍니다.'],
 ['pension-07', '달빛정원', '펜션 밤 시네마틱형', '/pension/07-moonlit-garden.html', 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80', '검은 밤과 달빛, 가로로 넘기는 객실로 보여줍니다.'],
 ['pension-08', '소요스테이', '펜션 미니멀 인덱스형', '/pension/08-soyo-stay.html', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80', '커다란 글자와 목록으로 객실을 보여줍니다.'],
 ['pension-09', '바다숲', '펜션 리조트 브로슈어형', '/pension/09-sea-forest-resort.html', 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80', '아치형 창과 물결, 하루 일정이 있는 휴양지 안내서입니다.'],
 ['pension-10', '청운재', '펜션 풀스크린 스냅형', '/pension/10-cheongunjae-private-villa.html', 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80', '섹션마다 화면 가득한 사진이 한 장씩 넘어갑니다.'],
 ['dealer-3d', '구조픽 모터스', '중고차 3D 전시관형', '/dealer/', '/dealer/card.jpg', '밤의 전시관에 세운 차를 360도로 돌려보고 총비용까지 확인합니다.'],
 ['bike', '구조픽 바이크', '주행 오프닝형', '/bike/', '/bike/card.webp', '오토바이가 달려 나오는 오프닝으로 시작해 매물로 이어집니다.'],
 ['stay', '물낯', '낮밤 전환 스크롤형', '/stay/', '/stay/card.webp', '스크롤에 따라 사진이 낮에서 저녁으로 바뀝니다.'],
 ['wear-hood', '자정상회', '셔터 오픈 한정 판매형', '/wear/hood.html', '/wear/card-hood.webp', '셔터를 올리면 오늘의 후드가 나오고 번호표 순서대로 삽니다.'],
 ['wear-knit', '한코', '짜임 돋보기형', '/wear/knit.html', '/wear/card-knit.webp', '돋보기를 움직여 니트의 짜임을 가까이 살펴봅니다.'],
 ['wear-tailor', '가위집', '기장 맞춤 주문형', '/wear/tailor.html', '/wear/card-tailor.webp', '키를 움직이면 알맞은 기장에 자르는 선이 그어집니다.'],
 ['wear-used', '하나뿐인 옷', '한 벌씩 넘겨 찜하는 형', '/wear/used.html', '/wear/card-used.webp', '카드를 넘기며 마음에 드는 옷만 찜합니다.'],
 ['wear-denim', '물빠짐', '시간 눈금 변화형', '/wear/denim.html', '/wear/card-denim.webp', '눈금을 밀면 새 바지가 몇 해 입은 색으로 바뀝니다.'],
 ['phone-gauge', '오늘의 값', '기종 선택 금액 조회형', '/sites/phone-gauge/', '/sites/phone-gauge/card.webp', '기종을 고르면 상태에 따른 금액이 바로 바뀝니다.'],
 ['phone-fork', '두 갈래', '판매 · 구매 갈림길형', '/sites/phone-fork/', '/sites/phone-fork/card.webp', '상품과 금액이 흐르고 판매와 구매가 두 버튼으로 나뉩니다.'],
 ['phone-mall', '새로고침', '배너 · 상품 진열 쇼핑몰형', '/sites/phone-mall/', '/sites/phone-mall/card.webp', '넘기는 배너와 품목 바로가기, 시세판이 이어집니다.'],
 ['pet-class', '첫 수업', '빠른 메뉴 · 선택 상담형', '/sites/pet-class/', '/sites/pet-class/card.webp', '넓은 배너 옆으로 빠른 메뉴가 따라옵니다.'],
 ['pet-wave', '물결', '물결 배너 · 지점 안내형', '/sites/pet-wave/', '/sites/pet-wave/card.webp', '물결 배너와 둥근 글씨, 지점별 안내로 이어집니다.'],
 ['hair-towns', '동네마다', '흑백 화보 · 지역별 매장형', '/sites/hair-towns/', '/sites/hair-towns/card.webp', '흑백 화보와 큰 글씨로 시작해 지역별 매장으로 이어집니다.'],
 ['hair-look', '하얀 룩북', '가운데 로고 · 화보 격자형', '/sites/hair-look/', '/sites/hair-look/card.webp', '가운데 로고 아래로 화보와 사진 격자가 이어집니다.'],
 ['hair-margin', '여백', '여백 · 큰 사진 넘김형', '/sites/hair-margin/', '/sites/hair-margin/card.webp', '여백을 살리고 큰 사진을 넘기며 보여줍니다.'],
 ['hair-panels', '한 장씩', '전체 화면 한 장씩형', '/sites/hair-panels/', '/sites/hair-panels/card.webp', '화면을 가득 채운 사진이 한 장씩 넘어갑니다.']
].map(([id,name,type,src,photo,desc])=>[makerId(id),{id,name,type,src,photo,desc,phone:'/maker/app/shots/'+makerId(id)+'.webp'}]).concat(MADE.map(x=>[x.id,{id:x.id,name:x.name,type:x.structureLabel.replace(/형 구조$/,'형'),src:'/samples/'+x.id+'/',photo:'/samples/'+x.id+'/card.webp',desc:x.desc.split(/(?<=\.) /)[0],phone:'/originals/thumbs/'+x.id+'-m.webp'}])).map(([k,x])=>[k,{...x,groups:GROUPS.filter(g=>g.ids.includes(x.id)).map(g=>g.id)}]))
// 디자인을 늘어놓는 기본 순서. 운영자가 바꾸면 저장한 순서를 쓴다.
export const ORDER=['pension-04','cafe','wear-hood','stay','wave','bike','pension-03','wear-knit','supercar','hair','pension-05','dealer-3d','wear-tailor','pension-01','nail','gauge','pension-09','towns','bakery','wear-used','pension-08','pension-07','class','restaurant','wear-denim','pension-10','fork','panels','pension-02','car','look','pension-06','mall','company','pilates','margin','cinematic','detailing','bar','fashion','gym',...MADE.map(x=>x.id)]
// 저장한 순서에 없는 견본은 맨 뒤에 붙이고, 없어진 견본은 건너뛴다.
export const arrange=(ids,have)=>{const keep=[...new Set([...(Array.isArray(ids)?ids:[]),...ORDER])].filter(x=>have.includes(x));return [...keep,...have.filter(x=>!keep.includes(x))]}
// 첫 화면 휴대폰 네 자리. 업종을 바꾼 화면 네 장과 견본의 휴대폰 화면 중에서 고른다. 그림은 studio/site/app/shots/<번호>.webp, 새로 등록한 견본은 originals/thumbs/<번호>-m.webp
export const SWAPPED=[['trade-fish','횟집','대표메뉴 · 후기형'],['trade-dog','애견미용','디자인 예약형'],['trade-hair','미용실','룩북 컬렉션형'],['trade-cafe','카페','프랜차이즈 메뉴형']].map(([id,label,type])=>({id,label,type}))
export const PHONES=SWAPPED.map(({id,label})=>({id,label}))
export const PHONE_NAME=12
const shot=id=>SWAPPED.some(x=>x.id===id)||Object.hasOwn(CARDS,id)
export const phoneName=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,PHONE_NAME):''
export const fairPhones=v=>Array.isArray(v)&&v.length===PHONES.length&&v.every(x=>x&&typeof x==='object'&&typeof x.id==='string'&&shot(x.id)&&phoneName(x.label))&&new Set(v.map(x=>x.id)).size===v.length
export function mendPhones(v){
 const keep=[];for(const x of Array.isArray(v)?v:[])if(x&&typeof x.id==='string'&&shot(x.id)&&phoneName(x.label)&&!keep.some(k=>k.id===x.id)&&keep.length<PHONES.length)keep.push({id:x.id,label:phoneName(x.label)})
 for(const x of PHONES)if(keep.length<PHONES.length&&!keep.some(k=>k.id===x.id))keep.push({...x})
 return keep
}

// ---- 메인 첫 화면의 대표 견본. 업종마다 세 자리씩 있고 대표가 메인에서 바로 바꾼다. [업종, 글자색, 기본 견본 세 가지]
export const FRONT=[
 ['밥집','#1f4632',['table','restaurant','grocer']],
 ['카페','#46291c',['cupful','cafe','bakery']],
 ['펜션','#2f6570',['curtain','pension-04','pension-09']],
 ['헬스장','#3a2806',['plates','floors','gym']],
 ['네일샵','#8a4b52',['tint','nail','tone']],
 ['세탁소','#155a62',['spin','wipe','crew']],
 ['사진관','#23262e',['snap','cutcut','swipeup']]
]
export const FRONT_SEATS=3
// 견본 첫 화면을 찍은 넓은 그림. 만들기 화면의 목록과 같은 파일이다.
const PACKED=new Set(['mall','gauge','fork','class','wave','towns','look','margin','panels'])
export const wide=id=>PACKED.has(id)?'/tpl/'+id+'/pc.webp':'/originals/thumbs/'+id+'.webp'
export const frontCard=id=>({id,name:CARDS[id].name,type:CARDS[id].type,img:wide(id)})
const seat=id=>typeof id==='string'&&Object.hasOwn(CARDS,id)
export const fairFront=(word,ids)=>FRONT.some(x=>x[0]===word)&&Array.isArray(ids)&&ids.length===FRONT_SEATS&&ids.every(seat)&&new Set(ids).size===ids.length
// 저장된 값에 지금은 없는 견본이 섞여 있으면 그 업종의 기본 견본으로 채운다.
export const mendFront=saved=>FRONT.map(([word,,base])=>{
 const keep=[...new Set(Array.isArray(saved?.[word])?saved[word]:[])].filter(seat).slice(0,FRONT_SEATS)
 for(const x of base)if(keep.length<FRONT_SEATS&&!keep.includes(x))keep.push(x)
 return {word,cards:keep.map(frontCard)}
})
