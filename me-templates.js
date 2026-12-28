/* 구조픽 ME 예시 템플릿 36종. 실제 고객 사례가 아닌 예시 템플릿이다. */
(function(){
const P={
 harin:'/assets/harin-main-2ddb8d63.jpg',hair:'/assets/hair-main-f5w61w1r.jpg',cafe:'/assets/cafe-space-7hs6xd2a.jpg',latte:'/assets/insta-latte-h0jc65fv.jpg',night:'/assets/cine-night-7c49ff8m.jpg',
 booth:'/booth-sample.webp',solo:'/booth-solo.webp',car:'/forge13-1.webp',car2:'/forge-colors.webp',studio:'/forge-stories.webp',tall:'/forge-tall.webp',
 fashion:'/meimg-0.jpg',fashion2:'/meimg-1.jpg',fashion3:'/meimg-2.jpg',fashion4:'/meimg-3.jpg',
 minjun:'/mini-minjun.webp',yuna:'/mini-yuna.webp',g63:'/g63-open.webp'
};
const CATS=[
 ['profile','프로필 링크','소개와 링크를 한 주소에'],
 ['card','디지털 명함','연락처 저장과 QR 공유'],
 ['landing','랜딩페이지 및 홈페이지','서비스 소개와 신청 접수'],
 ['portfolio','포트폴리오','작업물과 경력을 한눈에'],
 ['brochure','브로슈어 및 팸플릿','행사·상품 안내를 모바일로'],
 ['space','공간 대여 및 예약','공간 소개와 예약 요청'],
 ['groupbuy','공동구매','기간 한정 상품과 주문 요청'],
 ['digital','디지털 파일 및 전자책','자료 소개와 구매 요청'],
 ['invite','모바일 초대장','일정·장소·참석 신청'],
 ['affiliate','제휴 마케팅','광고 고지와 제휴 링크'],
 ['commission','커미션 및 재능 판매','작업 신청과 가격 안내'],
 ['promo','홍보 및 프로모션','이벤트·쿠폰·공지']
];
// [이름, 영문, 직업, 소개, 태그, 사진키, 테마, 배경, 글자, 포인트, 대표문구, 항목1, 항목2, 가격/조건]
const T={
profile:[
 ['서하린','Harin Seo','포토그래퍼','낯선 도시에서 익숙한 장면을 찾아요.\n일상의 빛과 색을 필름에 담습니다.','여행, 필름, 커피','harin','mag','#f7f2e9','#362b27','#9e422a','서울의 하루를 기록합니다','공간 스냅','브랜드 스토리','180,000원부터'],
 ['민준','Minjun','브랜드 디자이너','작은 가게의 첫인상을 설계합니다.\n로고부터 SNS 화면까지 한 번에 정리해요.','로고, 브랜딩, SNS','minjun','minimal','#ffffff','#132542','#2356e7','브랜드의 첫 화면을 만듭니다','로고 상담','SNS 템플릿','49,000원부터'],
 ['유나','Yuna','요가 강사','몸과 마음이 가벼워지는 시간을 안내해요.\n초보자도 편하게 시작할 수 있어요.','요가, 명상, 홈트','yuna','minimal','#f4f5ee','#20332c','#096147','오늘, 내 몸에 집중해요','온라인 클래스','1:1 코칭','월 29,000원부터']],
card:[
 ['김도윤','Doyun Kim','부동산 컨설턴트','서울 서부권 주거 상담을 맡고 있어요.\n조건에 맞는 매물을 솔직하게 비교해 드립니다.','매매, 전세, 상담','studio','minimal','#ffffff','#132542','#2356e7','집 구하기, 혼자 고민하지 마세요','무료 상담','매물 비교표','상담 무료'],
 ['이서연','Seoyeon Lee','보험 설계사','필요한 보장만 남기는 설계를 지향해요.\n기존 보험 점검부터 차근차근 도와드립니다.','보장분석, 상담','cafe','mag','#fff2f4','#492843','#a63360','내 보험, 제대로 알고 계세요?','보장 점검','맞춤 설계','상담 무료'],
 ['박지호','Jiho Park','세무사','개인사업자와 프리랜서의 세금을 정리해요.\n어려운 용어 없이 설명드립니다.','종합소득세, 부가세','tall','minimal','#f8fafc','#16191c','#292c31','세금 신고, 미리 준비하면 쉬워요','기장 상담','신고 대행','월 55,000원부터']],
landing:[
 ['구름커피','Gureum Coffee','스페셜티 카페','매일 아침 직접 볶은 원두로 내립니다.\n조용한 작업 공간과 디저트를 준비했어요.','원두, 디저트, 작업공간','cafe','minimal','#f4efdc','#3c2a1b','#215548','오늘의 커피가 기다려요','시그니처 라테','수제 디저트','5,500원부터'],
 ['포지 스튜디오','Forge Studio','자동차 디테일링','세차부터 랩핑까지 한곳에서.\n차량의 상태를 먼저 확인하고 견적을 안내해요.','세차, 랩핑, 광택','car','night','#0a1118','#eeeeee','#d4ff66','내 차에 새로운 빛을','프리미엄 세차','전체 랩핑','59,000원부터'],
 ['모노 옷장','Mono Closet','패션 셀렉트숍','매주 새로운 코디를 소개해요.\n체형에 맞는 사이즈 상담도 가능해요.','데일리룩, 코디','fashion','mag','#fffdfe','#171321','#262337','옷장에 가지 않아도 옷장이 옵니다','이번 주 코디','사이즈 상담','39,000원부터']],
portfolio:[
 ['한결','Hangyeol','영상 편집자','브랜드 필름과 릴스를 편집합니다.\n첫 3초에 시선을 잡는 구성을 만듭니다.','릴스, 브랜드필름','night','night','#201331','#f6eeff','#dca9fe','멈추게 만드는 영상','릴스 편집','브랜드 필름','29,000원부터'],
 ['채원','Chaewon','일러스트레이터','따뜻한 색감의 일러스트를 그립니다.\n굿즈와 표지 작업을 맡고 있어요.','일러스트, 굿즈','booth','mag','#fff2f4','#492843','#a63360','이야기가 있는 그림','표지 일러스트','굿즈 디자인','150,000원부터'],
 ['태오','Taeo','웹 디자이너','소상공인 홈페이지와 상세페이지를 만듭니다.\n보기 쉽고 신청하기 쉬운 화면을 설계해요.','홈페이지, 상세페이지','studio','minimal','#ffffff','#132542','#2356e7','신청이 늘어나는 화면','홈페이지 제작','상세페이지','99,000원부터']],
brochure:[
 ['봄 전시회','Spring Exhibition','갤러리 안내','봄을 주제로 한 작가 12인의 작품을 소개합니다.\n관람 시간과 오시는 길을 확인하세요.','전시, 갤러리','night','mag','#f7f2e9','#42332e','#b74a30','봄, 빛으로 만나다','전시 소개','관람 안내','무료 관람'],
 ['신제품 런칭','New Launch','제품 팸플릿','새로 나온 제품의 특징과 사용법을 정리했어요.\n사진과 함께 천천히 살펴보세요.','신제품, 사용법','fashion2','minimal','#ffffff','#171321','#2356e7','처음 만나는 새로움','제품 특징','사용 방법','출시 기념가'],
 ['학원 설명회','Open Class','교육 안내','새 학기 커리큘럼과 수업 방식을 안내합니다.\n상담 신청도 이곳에서 받아요.','교육, 상담','latte','minimal','#f4f5ee','#20332c','#096147','새 학기, 방향부터 잡아요','커리큘럼','상담 신청','설명회 무료']],
space:[
 ['연남 스튜디오','Yeonnam Studio','촬영 공간 대여','자연광이 좋은 20평 스튜디오예요.\n제품 촬영과 프로필 촬영에 적합합니다.','촬영, 대여','cafe','mag','#f7f2e9','#362b27','#9e422a','빛이 머무는 공간','시간 대여','종일 대여','시간당 25,000원'],
 ['한옥 독채','Hanok Stay','숙소 예약','도심 속 조용한 한옥 독채예요.\n최대 6명까지 머물 수 있어요.','숙소, 독채','tall','mag','#f4efdc','#3c2a1b','#215548','하룻밤의 쉼','평일 숙박','주말 숙박','120,000원부터'],
 ['루프탑 파티룸','Rooftop Room','파티 공간','생일과 모임을 위한 루프탑 공간이에요.\n음식 반입이 가능해요.','파티, 모임','night','night','#201331','#f6eeff','#dca9fe','밤하늘 아래 우리만의 파티','3시간 대여','종일 대여','80,000원부터']],
groupbuy:[
 ['수제 그래놀라','Granola','공동구매','매주 소량만 구워 보내는 수제 그래놀라예요.\n공동구매 기간에만 할인해요.','건강식, 수제','latte','minimal','#f4efdc','#3c2a1b','#215548','이번 주만 공동구매','오리지널','카카오','19,900원'],
 ['데일리 백','Daily Bag','공동구매','가볍고 튼튼한 데일리 백이에요.\n색상별 수량이 정해져 있어요.','가방, 데일리','fashion3','mag','#fffdfe','#171321','#262337','매일 드는 가방, 제대로','블랙','크림','49,000원'],
 ['홈카페 세트','Home Cafe','공동구매','집에서도 카페처럼 즐기는 세트예요.\n원두와 드리퍼를 함께 보내요.','홈카페, 원두','cafe','mag','#f7f2e9','#362b27','#9e422a','우리 집이 카페가 되는 순간','원두 200g','드리퍼 세트','29,900원']],
digital:[
 ['노션 템플릿','Notion Kit','디지털 상품','프리랜서를 위한 업무 관리 템플릿이에요.\n설치 가이드와 예시를 함께 드려요.','노션, 업무관리','studio','minimal','#ffffff','#132542','#2356e7','일이 정리되는 하루','템플릿 본품','활용 가이드','19,000원'],
 ['사진 보정 프리셋','Preset Pack','디지털 상품','필름 감성 프리셋 12종이에요.\n모바일과 PC 모두 사용할 수 있어요.','프리셋, 사진','hair','mag','#f7f2e9','#42332e','#b74a30','사진에 필름의 결을','프리셋 12종','사용법 영상','14,900원'],
 ['전자책','E-book','디지털 상품','작은 가게 마케팅의 기본을 정리한 전자책이에요.\n바로 적용할 체크리스트 포함.','마케팅, 전자책','tall','minimal','#f8fafc','#16191c','#292c31','작은 가게 마케팅 노트','전자책 본문','체크리스트','24,000원']],
invite:[
 ['지민 ♥ 준호','Jimin & Junho','모바일 청첩장','두 사람이 하나가 되는 날에 초대합니다.\n일정과 오시는 길을 확인해 주세요.','결혼식, 초대','booth','mag','#fff2f4','#492843','#a63360','우리 결혼합니다','예식 안내','오시는 길','참석 신청'],
 ['첫 돌잔치','First Birthday','모바일 초대장','소중한 첫 생일에 초대합니다.\n장소와 시간을 안내해요.','돌잔치, 초대','solo','minimal','#f4f5ee','#20332c','#096147','첫 번째 생일파티','행사 안내','장소 안내','참석 신청'],
 ['전시 오프닝','Opening Night','모바일 초대장','새 전시의 첫날에 초대합니다.\n작가와의 대화 시간도 준비했어요.','전시, 오프닝','night','night','#1c1817','#f4e9de','#ff774f','첫날, 가장 먼저 만나요','오프닝 안내','작가 토크','참석 신청']],
affiliate:[
 ['추천 아이템','Pick Items','제휴 마케팅','직접 써보고 고른 생활 아이템을 소개해요.\n광고·제휴 링크가 포함돼 있어요.','추천, 생활용품','fashion4','minimal','#ffffff','#171321','#2356e7','써보고 고른 것만','이번 주 추천','인기 아이템','제휴 링크'],
 ['여행 준비물','Travel Kit','제휴 마케팅','여행 갈 때 챙기는 준비물을 정리했어요.\n구매 링크는 제휴 링크예요.','여행, 준비물','tall','minimal','#e7fcfa','#07313a','#00636f','가볍게 떠나는 여행','필수 준비물','추천 숙소','제휴 링크'],
 ['홈트 용품','Home Training','제휴 마케팅','집에서 운동할 때 쓰는 용품을 소개해요.\n수수료를 받을 수 있어요.','운동, 홈트','yuna','minimal','#f4f5ee','#20332c','#096147','집이 곧 운동 공간','추천 용품','운동 루틴','제휴 링크']],
commission:[
 ['로고 커미션','Logo Commission','디자인 의뢰','가게와 브랜드 로고를 제작합니다.\n시안 두 가지를 비교해 고를 수 있어요.','로고, 브랜딩','minjun','minimal','#ffffff','#132542','#2356e7','기억에 남는 로고','기본 로고','로고+명함','49,000원부터'],
 ['프로필 촬영','Profile Photo','촬영 의뢰','자연스러운 프로필 사진을 촬영해요.\n보정본과 원본을 함께 드립니다.','프로필, 촬영','hair','mag','#f7f2e9','#362b27','#9e422a','나다운 한 장','기본 촬영','스튜디오 촬영','79,000원부터'],
 ['글쓰기 의뢰','Writing','콘텐츠 제작','블로그와 상세페이지 글을 씁니다.\n읽기 쉽고 검색에 강한 문장을 만들어요.','글쓰기, 블로그','latte','minimal','#f8fafc','#16191c','#292c31','읽히는 글이 팔립니다','블로그 글','상세페이지','30,000원부터']],
promo:[
 ['봄 세일','Spring Sale','프로모션','봄 시즌 전 상품 할인 행사예요.\n기간과 조건을 확인하세요.','세일, 이벤트','fashion','mag','#fff2f4','#492843','#a63360','봄맞이 최대 할인','전 상품 세일','쿠폰 안내','기간 한정'],
 ['신규 오픈','Grand Open','프로모션','새로 문을 연 가게를 소개합니다.\n오픈 기념 혜택을 준비했어요.','오픈, 혜택','cafe','minimal','#f4efdc','#3c2a1b','#215548','드디어 문을 열었어요','오픈 혜택','방문 안내','선착순 증정'],
 ['클래스 모집','Class Open','프로모션','새 클래스 수강생을 모집합니다.\n일정과 수강료를 확인하세요.','클래스, 모집','booth','night','#201331','#f6eeff','#dca9fe','새로운 시작, 함께해요','수업 안내','수강 신청','얼리버드 할인']]
};
let seq=0;
const bid=()=>'b'+(++seq).toString(16).padStart(12,'0');
const blk=(kind,label,data)=>({id:bid(),kind,label:label||'',data:data||{},hidden:false});
const link=(label,url)=>({id:bid(),kind:'link',label,url,hidden:false});
function blocksFor(cat,t){
 const [name,en,job,bio,tags,photo,theme,paper,ink,pop,headline,item1,item2,price]=t;
 const menu=blk('menuList','안내',{label:'안내',items:[{label:item1,price,body:headline+'\n자세한 내용은 문의해 주세요.'},{label:item2,price:'상담 후 안내',body:'상황에 맞춰 가장 알맞은 방법을 제안해요.'}]});
 const faq=blk('faq','자주 묻는 질문',{label:'자주 묻는 질문',items:[{question:'어떻게 신청하나요?',answer:'아래 신청·문의 버튼으로 내용을 남겨 주세요. 확인 후 순서대로 연락드려요.'},{question:'결제는 어떻게 하나요?',answer:'판매자가 안내하는 결제 링크나 방법으로 직접 결제해요. 구조픽은 결제대금을 받지 않아요.'}]});
 const base=[blk('about'),blk('title',headline),blk('text',bio.replace(/\n/g,' ')),menu];
 if(cat==='card')return [blk('about'),blk('vcard',name,{label:name,org:job,phone:'010-0000-0000',email:'hello@example.com',url:'https://gujopick.com/me'}),link('상담 신청하기','https://gujopick.com/me'),faq];
 if(cat==='space')return [...base,blk('reservation','예약 요청',{description:'희망 날짜와 시간을 골라 주세요. 확정 여부는 운영자가 별도로 안내해요.',options:['오전','오후','저녁'],question:'인원과 이용 목적'}),blk('location','오시는 길',{label:'오시는 길',address:'서울특별시',mode:'네이버 지도',body:'정확한 주소는 예약 확정 후 안내해요.'}),faq];
 if(cat==='groupbuy'||cat==='digital')return [...base,blk(cat==='digital'?'digital':'goods',item1,{description:headline+' · '+price,price:parseInt(price.replace(/[^0-9]/g,''))||0,options:[item1,item2]}),blk('countdown','마감까지',{label:'마감까지',date:'2027-12-31T23:59',finish:'마감됐어요'}),faq];
 if(cat==='invite')return [blk('about'),blk('title',headline),blk('calendar','일정 추가',{label:headline,date:'2027-05-15T14:00',end:'2027-05-15T16:00',place:'서울',body:'자세한 장소는 초대장에 적어 주세요.'}),blk('application','참석 신청',{description:'참석 여부를 알려 주세요.',options:['참석','불참'],question:'동행 인원'}),blk('location','오시는 길',{label:'오시는 길',address:'서울특별시',mode:'카카오맵',body:''})];
 if(cat==='affiliate')return [...base,blk('affiliate',item1,{label:item1,url:'https://gujopick.com/me',disclosure:'이 링크는 제휴 링크로, 구매 시 수수료를 받을 수 있어요.'}),blk('notice','안내',{label:'안내',body:'가격과 재고는 판매처에서 다시 확인해 주세요.',url:''}),faq];
 if(cat==='commission')return [...base,blk('steps','진행 과정',{label:'진행 과정',items:[{label:'상담',body:'원하는 결과와 일정을 알려 주세요.'},{label:'시안',body:'방향을 확인하고 작업을 시작해요.'},{label:'완성',body:'수정 후 최종 파일을 전달해요.'}]}),blk('application','작업 신청',{description:'원하는 작업과 일정을 알려 주세요.',options:[item1,item2],question:'작업 내용과 희망 일정'}),faq];
 if(cat==='promo')return [...base,blk('countdown','행사 마감까지',{label:'행사 마감까지',date:'2027-12-31T23:59',finish:'행사가 끝났어요'}),blk('copytext','쿠폰 코드 복사',{label:'쿠폰 코드 복사',body:'GUJOPICK'}),blk('subscribe','새 소식 받기',{description:'다음 행사 소식을 이메일로 받아보세요.'}),faq];
 if(cat==='portfolio')return [blk('about'),blk('gallery'),menu,blk('timeline','경력',{label:'경력',items:[{when:'2024',label:job+' 활동 시작',body:headline},{when:'2026',label:'대표 작업',body:item1+' · '+item2}]}),blk('inquiry','작업 문의',{description:'협업과 의뢰 문의를 받아요.',question:'어떤 작업을 계획하고 계세요?'}),faq];
 if(cat==='brochure')return [...base,blk('list','한눈에 보기',{label:'한눈에 보기',mode:'체크',body:item1+'\n'+item2+'\n'+price}),blk('application','신청하기',{description:'참여 신청을 받아요.',options:[item1,item2],question:'궁금한 점'}),faq];
 if(cat==='landing')return [...base,blk('statsBox','숫자로 보기',{label:'숫자로 보기',items:[{metric:'안내 항목',value:'2가지'},{metric:'시작 가격',value:price}]}),blk('reservation','상담·예약 요청',{description:'희망 일정을 알려 주세요.',options:['오전','오후','저녁'],question:'상담 내용'}),faq];
 return [...base,link('인스타그램에서 보기','https://www.instagram.com/'),blk('inquiry','문의하기',{description:'궁금한 점을 남겨 주세요.',question:'무엇이 궁금하세요?'}),blk('guest','방명록'),faq];
}
const templates=[];
for(const [cat,catName,catDesc] of CATS){
 T[cat].forEach((t,i)=>{
  seq=0;
  const [name,en,job,bio,tags,photoKey,theme,paper,ink,pop,headline,item1,item2,price]=t;
  const photo=P[photoKey];
  const gallery=[photo,P.cafe,P.latte,P.night].filter((v,j,a)=>a.indexOf(v)===j).slice(0,3);
  templates.push({
   id:cat+'-'+(i+1),category:cat,categoryName:catName,categoryDesc:catDesc,
   title:name+' · '+catName,desc:headline+' — '+job+' 예시 템플릿',
   doc:{name,en,job,city:'Seoul, KR',bio,tags,ig:'',photo,gallery,theme,
    style:{font:theme==='night'?'poster':theme==='mag'?'serif':'sans',shape:theme==='minimal'?'pill':'soft',align:theme==='minimal'?'center':'left',size:'md',gap:'normal',grid:'2',position:'center',paper,ink,pop,extra:{body:'sans',frame:'round',bg:'wash',tint:paper,motion:'lift',mark:'star',markSize:'medium'}},
    blocks:blocksFor(cat,t),links:[],config:{title:name+' · 구조픽 ME',summary:headline,index:false,ga:'',meta:'',tt:''}}
  });
 });
}
window.GP_ME_CATEGORIES=CATS.map(([id,name,desc])=>({id,name,desc}));
window.GP_ME_TEMPLATES=templates;
})();
