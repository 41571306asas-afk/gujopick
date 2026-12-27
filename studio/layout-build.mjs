// Same components, assets and CSS as the catalogue. Fail builds on upstream drift.
export function compileLayout(source,bind){
 let bundle=source.slice(0,source.lastIndexOf('var Xg=document.querySelector("[data-generated-space-root]")'))
 bundle=bundle.replace('window.websiteActions(Rp,FR,()=>Jt)','{}')
 if(!bundle.includes('function yR(')||!source.includes('var Xg=document.querySelector'))throw Error('catalogue entry missing')
 function edit(start,end,fn){
  const a=bundle.indexOf('function '+start+'('),b=bundle.indexOf('function '+end+'(',a)
  if(a<0||b<=a)throw Error(start+' template missing')
  const x=bundle.slice(a,b)
  bundle=bundle.slice(0,a)+fn(x)+bundle.slice(b)
 }
 function copy(x,values){
  for(const [from,to] of Object.entries(values)){
   if(!x.includes(JSON.stringify(from)))throw Error('Updated sample: '+from)
   x=x.replaceAll(JSON.stringify(from),()=>to.startsWith('@')?to.slice(1):JSON.stringify(to))
  }
  return x
 }
 edit('xt','Tt',()=> 'function xt(){return gpTop()}')
 edit('Tt','yt',()=> 'function Tt(){return gpSocial()}')
 edit('Nt','In',x=>x.replace('"전화 · 카카오톡 상담"','gpCompany.phone'))
 edit('In','Di',x=>x.replace('()=>p(!0)','gpCall').replace('()=>p(!0)','gpSecond'))
 edit('jt','Vt',x=>x.replace('"구조픽 견본 미리보기 · 가상의 가게 예시입니다."','gpLegal').replace('"내 가게도 이렇게 만들기"','gpAction'))
 edit('RR','UR',x=>copy(x.replace(/let r=\[.*?;return c\("div"/s,'let r=e.gallery,a=e.team;return c("div"'),{
 '겨울 시즌 룩북 공개 · 첫 방문 커트 20% 할인':'@gpCompany.hours||gpCompany.industry','룩북':'@gpCollection','디자이너':'담당자','시술 가격':'@e.menuTitle','상담 예약':'@gpAction','2026 WINTER LOOKBOOK':'@gpCompany.industry','상담 먼저 하고 자릅니다':'@e.headline','룩북 보기':'@gpCollection+" 보기"','상담 예약하기':'@gpAction','LOOKBOOK':'COLLECTION','2026 겨울 컬렉션':'@gpCollection','마음에 드는 스타일을 캡처해서 예약할 때 보여주세요. 모발 상태에 맞춰 가능한 범위부터 설명드립니다.':'@e.menuSub','이 스타일로 상담하기':'@gpAction','머리보다 먼저,':'@gpCompany.shop','이야기를 듣습니다':'@gpCompany.industry','DESIGNERS':'CONTACT','누구에게 받을지 먼저 고르세요':'담당자 소개','디자이너마다 잘하는 시술이 다릅니다. 예약할 때 디자이너를 지정하실 수 있습니다.':'@gpCompany.hours'
 }))
 edit('UR','PR',x=>copy(x.replace(/o=\[\{title:.*?;return c\("div"/s,'o=e.quote.steps;return c("div"').replaceAll(' 디자인 골라서 예약하기',' 상담하기').replaceAll(' 디자인 고르기',' 선택'),{
 '디자인 고르기':'@gpCollection','예약 안내':'상담 안내','예약하기':'@gpAction','디자인으로 시작하는 네일 예약':'@gpCompany.industry','고른 디자인 그대로,':'@e.headline','손끝에 올려드립니다.':'@gpCompany.shop','원하는 네일 디자인과 날짜를 고르면, 가격까지 확인하고 바로 예약할 수 있어요. ':'@e.sub','이 디자인으로 예약하기':'@gpAction','고른 디자인 · ':'선택 · ','이달의 디자인':'@gpCollection','디자인 선택':'선택','예약 방법':'상담 방법','사진으로 고르고, 가격까지 확인하고.':'@e.menuTitle','네일 디자인 탐색부터 예약까지, 사진 한 장으로 끝납니다.':'@e.menuSub','디자인 · 가격표':'@e.menuTitle','이달의 디자인, 먼저 구경하세요':'@gpCollection','1인샵 예약제':'@gpCompany.industry','한 분씩, 온전히':'@gpCompany.shop','집중하는 시간':'@gpCompany.hours'
 }))
 edit('PR','wR',x=>copy(x.replace(/o=\[\{year:.*?;return c\("div"/s,'o=e.quote.steps.map((v,j)=>({year:"0"+(j+1),text:v.title+" · "+v.desc})),l=e.menu.map(v=>v.price);return c("div"').replace(/\[\["새벽 4:00".*?\]\]\.map/s,'e.features.map(v=>[v.title,v.desc]).map').replaceAll('대표 빵 컬렉션 ','상품 ').replaceAll('대표 빵 컬렉션','컬렉션').replaceAll('빵 예약','상담').replaceAll('빵 이야기','브랜드 이야기'),{
 '오늘의 빵':'@gpCollection','SINCE 1998 · 분당':'@gpCompany.industry','아침에 구운 빵만 팝니다':'@e.headline','SODAM COLLECTION':'COLLECTION','소담 컬렉션':'@gpCollection','오랜 시간 사랑받아 온 대표 빵들입니다. 순위를 눌러 한 가지씩 살펴보세요.':'@e.menuSub','오늘의 빵 현황':'@gpCompany.industry','지금 남아 있는 빵':'@e.menuTitle','품절된 빵은 전화로 예약하시면 내일 따로 빼 둡니다.':'@e.menuSub','빵이 나오는 시간':'이용 안내','하루가 이렇게 흘러갑니다':'@gpCompany.hours||gpCompany.shop','연혁':'상담 방법','걸어온 길':'@gpAction'
 }))
 edit('vR','WR',x=>copy(x.replace('src:np','src:e.photo').replace(/let r=\[.*?;return c\("div"/s,'let r=[...new Set(e.menu.map(v=>v.group))],[a,n]=V(r[0]),o=e.menu.filter(l=>l.group===a);return c("div"'),{
 '자리 예약하기':'@gpAction','예약':'상담','합정 · ':'@gpCompany.industry+" · "','오늘의 추천':'@gpCollection','취향을 말씀해 주시면,':'@gpCompany.shop','메뉴에 없는 잔도 만듭니다':'@e.headline','오렌지 껍질을 올린 올드패션드 칵테일 잔':'@e.photoAlt','대표 메뉴 · 올드패션드 ':'@e.menu[0].name','16,000원':'@e.menu[0].price','바 좌석 8석, 테이블 3개. 열여덟 석뿐이라 밤이 조용합니다.':'@e.sub','오늘 밤의 메뉴':'@e.menuTitle','메뉴에 없는 칵테일도 재료가 있으면 만들어 드립니다. 바텐더에게 물어보세요.':'@e.menuSub','미성년자는 출입할 수 없습니다. 신분증을 지참해 주세요.':'@gpCompany.hours'
 }))
 return '(()=>{'+bundle+'\n'+bind+'\n})();'
}
