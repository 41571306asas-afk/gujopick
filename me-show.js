// 구조픽 ME 연출 예시 12장. 가게와 사람은 모두 가상이다
;(()=>{
const A=k=>'/assets/acts/'+k+'.webp',G='https://gujopick.com/'
let n=0;const u=(kind,label,data={})=>({id:'b'+(++n).toString(16).padStart(12,'0'),kind,label,data:{...(label?{label}:{}),...data},hidden:false,...(kind==='link'?{url:data.url||G}:{})})
const net={Instagram:'instagram.com/',YouTube:'youtube.com/',TikTok:'tiktok.com/',X:'x.com/','카카오톡':'pf.kakao.com/','홈페이지':'gujopick.com/'}
const sns=(...a)=>u('sns','',{items:a.map(network=>({network,url:'https://'+net[network]}))})
const links=(...a)=>u('group','',{layout:'목록',items:a.map(([label,k,body])=>({label,url:G,...(body?{body}:{}),...(k?{photo:A(k)}:{})}))})
const menu=(label,...a)=>u('menuList',label,{items:a.map(([label,price,body,k])=>({label,price,...(body?{body}:{}),...(k?{photo:A(k)}:{})}))})
const form=(kind,label,description)=>u(kind,label,{description,question:'',options:[]})
const goods=(label,price,description,k)=>u('goods',label,{description,price,photo:A(k),options:[]})
const hours=(...a)=>u('hours','시간',{body:'',items:a.map(([day,open,close])=>({day,open,close}))})
const place=address=>u('location','오시는 길',{address,mode:'네이버 지도',body:''})
const line=(...a)=>u('timeline','이력',{items:a.map(([when,label,body=''])=>({when,label,body}))})
const doc=(act,name,job,photo,o,blocks)=>({name,en:o.en||'',job,city:'',ig:'',links:[],gallery:(o.gallery||[]).map(A),theme:'mag',tags:'',bio:'',photo:A(photo),config:{title:name+' · 구조픽 ME',summary:job,index:false,ga:'',meta:'',tt:''},style:{font:'sans',shape:'soft',align:'center',size:'md',gap:'normal',grid:'2',position:'center',paper:o.paper||'#ffffff',ink:o.ink||'#111111',pop:o.pop||'#2350f5',extra:{body:'sans',frame:'plain',bg:'paper',motion:'static',mark:'none',markSize:'medium',grain:'none',...(o.logo?{logo:A(o.logo)}:{}),...(o.cut?{cut:A(o.cut)}:{})},look:{act}},blocks})
window.GP_ME_SHOW={
 harin:doc('lock','서하린','카페랑 골목 기록하는 사람','harin',{gallery:['x-drink','x-alley','x-tray'],paper:'#1c1a1b',ink:'#ffffff'},[
  links(['이번 주에 간 카페','x-drink','연남동 골목 끝, 딸기 우유가 진짜예요'],['겨울 골목 지도','x-alley','해 지고 걷기 좋은 길만 골랐어요'],['자주 가는 카페','x-tray']),
  sns('Instagram','YouTube','TikTok'),
  form('inquiry','협업 제안','같이 찍고 싶은 게 있으면 편하게 말해요')]),
 doyun:doc('plan','도윤건축','작은 땅에 집 짓는 사람','p-man',{gallery:['stay-edge','stay-room','teum11'],paper:'#e7e2d8'},[
  u('vcard','김도윤',{org:'도윤건축 대표 건축사',phone:'02-000-0000',email:'hello@gujopick.com'}),
  links(['물가에 놓인 집','stay-edge','대지 52평, 마당을 물로 채웠어요']),
  line(['2026','도윤건축 열다','서촌에 작은 사무소를 냈어요'],['2023','물가에 놓인 집','거실에서 물이 보이는 단층집'],['2019','작은 집 열두 채','열 평부터 스무 평까지']),
  form('inquiry','커피 한잔하면서 상담','땅 주소만 있으면 돼요'),
  place('서울 종로구 서촌'),
  sns('Instagram','홈페이지')]),
 mono:doc('type','모노 클로젯','서울 성수','w_navy',{en:'MONO',gallery:['w_navy','w_dpuffer','w_greenside','w_cable'],paper:'#efeeec'},[
  menu('이번 겨울',['헤비 후디 네이비','79,000원'],['데님 패딩 재킷','148,000원'],['와이드 스웨트 그린','62,000원'],['케이블 니트 크림','89,000원']),
  form('inquiry','사이즈 문의','키와 평소 사이즈를 적어 주세요'),
  sns('Instagram','카카오톡')]),
 bunjive:doc('slot','번자이브','성수동 스매시버거','bj-sign',{logo:'l-bunjive',paper:'#b3121f',ink:'#fff3dc'},[
  menu('버거',['더블 버거','8,900원','','bj-burger'],['치즈 스매시','7,400원','','bj-box'],['포장 버거','7,900원','','bj-bag']),
  menu('마실 것',['콜라','2,500원','','bj-cup']),
  links(['성수점 찾아오기','bj-sign']),
  hours(['매일','11:00','21:30']),
  sns('Instagram','카카오톡')]),
 runday:doc('run','런데이','퇴근하고 한강에서 만나요','runday12',{gallery:['runday00','runday10','runday11','runday02'],paper:'#0c0d0c',ink:'#f4f6ee',pop:'#d4f522'},[
  u('statsBox','',{items:[{metric:'모이는 날',value:'화·목'},{metric:'출발',value:'20:00'},{metric:'거리',value:'5km'},{metric:'모이는 곳',value:'여의도'}]}),
  links(['깃발 앞에서 출발','runday00','서로 이름만 알면 돼요'],['다리 밑에서 물 한 모금','runday11','숨 고르고 다시 가요'],['마지막 언덕','runday10','뒤에서 밀어 드려요']),
  form('application','이번 주 번호표 받기','처음이어도 페이스 맞춰 드려요'),
  sns('Instagram','X','카카오톡')]),
 loopla:doc('scoop','루프라','한 번 더 떠먹는 요거트','lp-cup',{logo:'l-loopla',cut:'c-sundae',paper:'#6d0c2e',ink:'#ffd3e0',pop:'#ffc3d6'},[
  menu('컵 고르기',['체리 루프','6,800원'],['플레인 루프','5,500원'],['두 스쿱 루프','8,200원']),
  links(['가까운 매장','lp-window'],['굿즈 모자','lp-cap'],['선물 박스','lp-box']),
  u('text','다 떠먹으면 체리 하나 더'),
  sns('Instagram','TikTok')]),
 mongreek:doc('fridge','몽그릭','꾸덕한 그릭요거트','mg-tub',{logo:'l-mong',paper:'#f7d95c',ink:'#0c2c8c',pop:'#0c2c8c'},[
  goods('플레인 그릭 450g',12900,'아침에 만들어 바로 보내요','c-tub1'),
  goods('꿀 그릭 450g',13900,'아카시아꿀을 넣었어요','c-tub2'),
  goods('무화과 토핑',4500,'반 갈라 얹기만 하세요','c-fig'),
  links(['매주 받는 정기 배송','mg-box'],['에코백 보러 가기','mg-bag'],['인스타 레시피','mg-sticker']),
  sns('Instagram','YouTube')]),
 janwol:doc('candle','잔월','달이 기울 때까지 여는 와인바','janwol01',{gallery:['janwol00','janwol01','janwol11','janwol02'],paper:'#0d0607',ink:'#ecd3a4',pop:'#ecd3a4'},[
  menu('오늘 여는 병',['하우스 레드','잔 14,000원'],['오렌지 와인','잔 17,000원'],['말린 무화과','9,000원']),
  form('reservation','창가 자리 예약','두 분부터 여섯 분까지'),
  hours(['화-일','18:00','02:00']),
  place('서울 중구 을지로')]),
 gyeolseung:doc('smash','결승태권도','관악구 어린이 태권도','tk-hall',{gallery:['tk-sign','tk-hall','tk-belt'],paper:'#efe6d6',ink:'#15110f',pop:'#c4161c'},[
  form('application','무료 체험 신청','도복은 빌려 드려요'),
  hours(['초등부','15:00','18:00'],['성인부','20:00','21:00']),
  place('서울 관악구'),
  sns('Instagram','카카오톡')]),
 shim:doc('rest','쉼표','잠깐 앉았다 가요','shim',{logo:'l-shim',gallery:['shim','sh-cup','sh-bean'],paper:'#0a2aa0',ink:'#cde6fb',pop:'#cde6fb'},[
  menu('천천히 마시는 것',['오늘의 라테','5,500원'],['필터 커피','6,000원'],['원두 200g','16,000원']),
  u('text','잘 쉬었어요. 이 화면을 보여 주시면 쿠키를 드려요'),
  place('서울 마포구 연남동'),
  sns('Instagram','카카오톡')]),
 meongsalon:doc('pet','멍살롱','겁 많은 강아지도 천천히','pet',{gallery:['pet-tie','pet-bow'],paper:'#e8bd56',ink:'#3b2408',pop:'#2f6fe0'},[
  form('reservation','목욕·미용 예약','처음 오면 십 분 먼저 놀아요'),
  menu('안내',['목욕','30,000원'],['얼굴·발 정리','25,000원'],['전체 미용','60,000원']),
  sns('Instagram','카카오톡')]),
 mulnat:doc('water','물낯','물가에 놓인 집 한 채','stay-dusk-m',{gallery:['stay-day-m','stay-dusk-m','stay-room','stay-edge'],paper:'#1d1a22',ink:'#f5e9df',pop:'#f5e9df'},[
  form('reservation','비어 있는 날 보기','하루 한 팀만 머물러요'),
  u('text','체크인 15시, 체크아웃 11시'),
  place('경기 양평군')]),
 seolhwa:doc('globe','설화한복','눈 오는 날 여는 한복 스냅','p-snow',{gallery:['p-snow'],paper:'#dfe6ee',ink:'#2a2330',pop:'#c9667d'},[
  form('reservation','눈 오는 날 예약','눈 예보가 뜨면 먼저 연락드려요'),
  menu('고르기',['한복 두 시간','35,000원'],['머리 장식','8,000원'],['스냅 스무 장','90,000원']),
  place('서울 종로구 궁 앞'),
  sns('Instagram','카카오톡')]),
 ohunesi:doc('develop','오후네시','빛 좋은 시간에만 찍는 사진관','p-sun',{gallery:['p-sun','x-alley','x-drink','stay-edge'],paper:'#1a0606',ink:'#ffd9cf',pop:'#ff3b22'},[
  u('text','창가에서 네 시'),u('text','집에 가는 길'),u('text','딸기 우유 한 잔'),u('text','물 위의 방'),
  form('reservation','네 시에 만나기','하루 한 팀만 찍어요'),
  menu('촬영',['혼자 한 시간','70,000원'],['둘이 한 시간','110,000원']),
  sns('Instagram','홈페이지')])
}
})()
