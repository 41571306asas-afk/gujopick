/* 구조픽 ME 시안: 업종마다 "사진이 먼저"와 "정보가 먼저" 두 구조를 만든다.
   사진과 메뉴 이름은 예시라서, 그대로 공개하려고 하면 편집기가 한 번 물어본다.
   가격, 영업시간, 경력, 후기처럼 사실이어야 하는 내용은 지어내지 않는다. */
(()=>{
const A=n=>'/assets/'+n+'.jpg'
const packs={
 creator:{chip:'크리에이터',name:'서하린',job:'크리에이터',tags:'일상, 여행, 기록',bio:'좋아하는 장면을 기록하고 나눠요.\n협업 제안은 편하게 남겨 주세요.',
  photos:['/assets/harin-main-2ddb8d63.jpg',A('insta-latte-h0jc65fv'),A('cine-alley-n01a0my2'),A('insta-dessert-xnmrh7vv'),A('cine-night-7c49ff8m')],hero2:'/assets/harin-main-2ddb8d63.jpg',
  main:['inquiry','궁금한 점 남기기','질문도 응원도 편하게 남겨 주세요.','하고 싶은 말을 적어 주세요.'],head:'함께 만들고 싶은 이야기가 있다면',
  menu:['함께할 수 있는 일',[['사진과 짧은 영상','제품과 공간을 제 시선으로 담아요'],['방문 리뷰','직접 가 보고 느낀 점을 전해요'],['행사 참여','현장 분위기를 실시간으로 나눠요']]],
  steps:['이렇게 진행해요',[['제안 남기기','원하는 작업과 일정을 적어 주세요.'],['내용 맞추기','방향과 조건을 함께 정해요.'],['작업하고 올리기','확인을 거쳐 올려요.']]],
  faq:[['제안하면 언제 답이 오나요?','확인하는 대로 남겨 주신 연락처로 답을 드려요.'],['어떤 채널에 올리나요?','제안 내용에 맞춰 함께 정해요.']],a:[0,2,7],b:[12,1,15]},
 cafe:{chip:'카페·식당',name:'구름커피',job:'카페',tags:'커피, 디저트, 동네카페',bio:'천천히 머물기 좋은 동네 카페예요.\n오늘도 따뜻하게 준비해 둘게요.',
  photos:[A('cafe-main-nq5npgc7'),A('insta-latte-h0jc65fv'),A('cafe-space-7hs6xd2a'),A('insta-cake-53rp2a1c'),A('bakery-croissant-j1sd2tmm')],hero2:A('cafe-space-7hs6xd2a'),
  main:['inquiry','단체 주문 문의','필요한 날짜와 수량을 알려 주세요.','날짜, 메뉴, 수량을 적어 주세요.'],head:'오늘은 어떤 메뉴로 할까요?',
  menu:['대표 메뉴',[['라테','고소한 원두에 부드러운 우유'],['핸드드립','그날 고른 원두로 천천히'],['수제 디저트','커피와 잘 어울리는 한 조각']]],
  steps:['단체 주문은 이렇게',[['문의 남기기','날짜와 수량을 적어 주세요.'],['내용 확인','가능한 메뉴와 금액을 알려 드려요.'],['매장에서 받기','약속한 시간에 준비해 둘게요.']]],
  faq:[['자리 예약이 되나요?','방문 전에 문의로 남겨 주시면 확인해 드려요.'],['포장도 되나요?','네, 모든 메뉴를 포장할 수 있어요.']],a:[8,0,3],b:[11,9,2]},
 food:{chip:'',name:'온기식당',job:'음식점',tags:'한식, 점심, 저녁',bio:'제철 재료로 매일 새로 준비해요.\n편하게 한 끼 드시고 가세요.',
  photos:[A('rest-galbi-09wjg911'),A('rest-main-0h76fjj8'),A('rest-space-9vea7kp1'),A('rest-bibimbap-c2w2msma'),A('rest-japchae-22b8ccnz')],hero2:A('rest-space-9vea7kp1'),
  main:['reservation','자리 예약하기','날짜와 인원을 골라 주세요.','인원과 원하는 자리를 적어 주세요.'],head:'오늘 저녁, 자리 비워 둘까요?',
  menu:['대표 메뉴',[['양념갈비','직접 재운 양념으로 구워요'],['비빔밥','그날 들어온 나물로 만들어요'],['잡채','주문받고 바로 볶아 드려요']]],
  steps:['예약은 이렇게',[['날짜 고르기','원하는 날짜와 시간을 골라 주세요.'],['확인 연락','자리를 확인하고 연락드려요.'],['방문하기','시간에 맞춰 준비해 둘게요.']]],
  faq:[['단체 예약이 되나요?','인원을 적어 남겨 주시면 확인해 드려요.'],['포장 주문이 되나요?','문의로 메뉴를 남겨 주세요.']],a:[8,0,3],b:[1,9,2]},
 beauty:{chip:'미용·네일',name:'오월살롱',job:'헤어숍',tags:'커트, 펌, 염색',bio:'손질이 쉬운 머리를 함께 찾아요.\n편하게 상담부터 받아 보세요.',
  photos:[A('hair-cut-4byh40tt'),A('hair-detail-epv93bds'),A('hair-perm-p757t2ak'),A('hair-dye-8h70wskf'),A('hair-space-q5ezzqpz')],hero2:A('hair-space-q5ezzqpz'),
  main:['reservation','시술 예약하기','날짜와 시간을 골라 주세요.','원하는 시술을 적어 주세요.'],head:'다음 머리, 같이 골라 볼까요?',
  menu:['시술 안내',[['커트','얼굴형과 모발에 맞춰 다듬어요'],['펌','손질하기 쉬운 웨이브로'],['염색','피부 톤에 맞는 색을 골라요']]],
  steps:['예약은 이렇게',[['날짜 고르기','원하는 날짜와 시간을 골라 주세요.'],['확인 연락','시술 시간을 확인하고 연락드려요.'],['방문하기','상담 후 바로 시작해요.']]],
  faq:[['예약을 바꿀 수 있나요?','방문 전에 연락 주시면 바꿔 드려요.'],['상담만 받아도 되나요?','네, 문의로 먼저 남겨 주세요.']],a:[3,0,12],b:[8,1,2]},
 nail:{chip:'',name:'오월네일',job:'네일숍',tags:'젤네일, 케어, 아트',bio:'매일 보는 손이 더 예뻐지도록.\n편한 디자인부터 함께 골라요.',
  photos:[A('nail-french-9zk3cq97'),A('nail-main-a0zp1pey'),A('nail-space-cy66q32t'),A('nail-gel-r3mhqasb'),A('nail-detail-35z8k4s7')],hero2:A('nail-space-cy66q32t'),
  main:['reservation','시술 예약하기','날짜와 시간을 골라 주세요.','원하는 디자인을 적어 주세요.'],head:'이번 달 손끝은 어떤 색으로?',
  menu:['시술 안내',[['젤 네일','깔끔하게 오래가는 한 가지 색'],['프렌치','단정한 손끝을 원할 때'],['손 케어','큐티클 정리와 보습']]],
  steps:['예약은 이렇게',[['날짜 고르기','원하는 날짜와 시간을 골라 주세요.'],['확인 연락','디자인을 확인하고 연락드려요.'],['방문하기','편하게 앉아 계시면 돼요.']]],
  faq:[['디자인을 가져가도 되나요?','네, 사진을 보여 주시면 맞춰 드려요.'],['제거도 되나요?','예약할 때 함께 적어 주세요.']],a:[3,14,0],b:[12,8,1]},
 photo:{chip:'사진·촬영',name:'스튜디오 결',job:'포토그래퍼',tags:'프로필, 공간, 필름',bio:'자연스러운 표정을 기다렸다 담아요.\n촬영 전에 편하게 이야기 나눠요.',
  photos:[A('cine-courtyard-gd7k8pw9'),A('hair-main-f5w61w1r'),A('cafe-space-7hs6xd2a'),A('cine-interior-g86798hy'),A('cine-alley-n01a0my2')],hero2:A('hair-main-f5w61w1r'),
  main:['reservation','촬영 문의하기','원하는 날짜를 골라 주세요.','촬영 종류와 장소를 적어 주세요.'],head:'어떤 장면을 남기고 싶으세요?',
  menu:['촬영 안내',[['프로필 촬영','한 사람을 천천히 담아요'],['공간 촬영','가게와 작업실의 분위기 그대로'],['제품 촬영','쓰임이 보이는 사진으로']]],
  steps:['촬영은 이렇게',[['문의 남기기','날짜와 촬영 종류를 적어 주세요.'],['미리 이야기하기','장소와 분위기를 함께 정해요.'],['촬영하고 전달','고른 사진을 정리해 보내 드려요.']]],
  faq:[['장소를 추천해 주시나요?','원하는 분위기를 듣고 함께 골라요.'],['날짜를 바꿀 수 있나요?','촬영 전에 연락 주시면 조정해요.']],a:[13,6,2],b:[0,8,1]},
 class:{chip:'요가·필라테스',name:'하루필라테스',job:'필라테스',tags:'필라테스, 자세, 스트레칭',bio:'처음이어도 천천히 따라올 수 있어요.\n내 몸에 맞게 시작해요.',
  photos:[A('pilates-main-h7pve6ta'),A('pilates-private-wpgpsv0g'),A('pilates-space-zdczcq7m'),A('pilates-group-4dxtq8p8'),A('gym-stretch-mwv3hfbk')],hero2:A('pilates-space-zdczcq7m'),
  main:['reservation','체험 수업 신청','날짜와 시간을 골라 주세요.','운동 경험이 있으면 적어 주세요.'],head:'첫 수업, 가볍게 시작해요',
  menu:['수업 안내',[['1:1 수업','내 몸 상태에 맞춰 진행해요'],['2:1 수업','친구와 함께 배워요'],['그룹 수업','시간을 정해 꾸준히']]],
  steps:['시작은 이렇게',[['체험 신청','원하는 날짜를 골라 주세요.'],['상담하기','몸 상태와 목표를 이야기해요.'],['수업 시작','맞는 수업을 골라 시작해요.']]],
  faq:[['운동을 처음 해도 되나요?','네, 기초 동작부터 알려 드려요.'],['준비물이 있나요?','편한 옷이면 충분해요.']],a:[14,0,5],b:[11,1,8]},
 lesson:{chip:'학원·레슨',name:'하루학원',job:'학원',tags:'수업, 레슨, 상담',bio:'처음 배워도 하나씩 차근차근 알려 드려요.\n상담부터 편하게 받아 보세요.',
  photos:[A('company-main-12kq77e2'),A('company-detail-3ymygvrh'),A('company-space-9wryx396'),A('cafe-space-7hs6xd2a')],hero2:A('company-detail-3ymygvrh'),
  main:['reservation','상담 · 체험 수업 신청','원하는 날짜와 시간을 골라 주세요.','배우는 분의 나이와 경험을 적어 주세요.'],head:'첫 수업, 부담 없이 들어 보세요',
  menu:['수업 안내',[['1:1 수업','배우는 속도에 맞춰 진행해요'],['소그룹 수업','비슷한 단계끼리 함께 배워요'],['체험 수업','먼저 들어 보고 정하세요']]],
  steps:['시작은 이렇게',[['상담 신청','원하는 날짜와 배우고 싶은 것을 적어 주세요.'],['수준 확인','지금 단계와 목표를 함께 봐요.'],['수업 시작','맞는 반을 골라 시작해요.']]],
  faq:[['처음 배우는데 괜찮나요?','네, 기초부터 차근차근 알려 드려요.'],['상담만 받아도 되나요?','네, 편하게 신청해 주세요.']],a:[18,0,13],b:[1,11,8]},
 sport:{chip:'운동·도장',name:'하루운동',job:'운동',tags:'운동, 체력, 건강',bio:'처음이어도 기본 동작부터 알려 드려요.\n꾸준히 할 수 있게 함께할게요.',
  photos:[A('gym-main-gvragqwr'),A('gym-space-4nm1n1y3'),A('gym-stretch-mwv3hfbk'),A('gym-pt-ck87r9ss')],hero2:A('gym-space-4nm1n1y3'),
  main:['reservation','체험 수업 신청','날짜와 시간을 골라 주세요.','운동 경험이 있으면 적어 주세요.'],head:'오늘부터 몸을 움직여 볼까요?',
  menu:['수업 안내',[['1:1 수업','자세를 하나씩 봐 드려요'],['그룹 수업','함께 배우며 꾸준히 해요'],['체험 수업','먼저 해 보고 정하세요']]],
  steps:['시작은 이렇게',[['체험 신청','원하는 날짜를 골라 주세요.'],['상담하기','몸 상태와 목표를 이야기해요.'],['수업 시작','맞는 수업을 골라 시작해요.']]],
  faq:[['운동을 처음 해도 되나요?','네, 기초 동작부터 알려 드려요.'],['준비물이 있나요?','신청할 때 함께 안내해 드려요.']],a:[13,0,2],b:[18,1,11]},
 craft:{chip:'공방·클래스',name:'하루공방',job:'공방',tags:'원데이클래스, 취미, 체험',bio:'손으로 직접 만드는 시간을 함께해요.\n처음이어도 하나씩 알려 드려요.',
  photos:[A('cine-interior-g86798hy'),A('cafe-space-7hs6xd2a'),A('store-parcel-5zyqm880'),A('company-space-9wryx396')],hero2:A('cafe-space-7hs6xd2a'),
  main:['reservation','클래스 예약하기','날짜와 인원을 골라 주세요.','만들고 싶은 것을 적어 주세요.'],head:'오늘은 무엇을 만들어 볼까요?',
  menu:['클래스 안내',[['원데이 클래스','하루에 한 점을 완성해요'],['정규 수업','단계별로 천천히 배워요'],['단체 체험','인원에 맞춰 준비해요']]],
  steps:['예약은 이렇게',[['날짜 고르기','원하는 날짜와 인원을 적어 주세요.'],['확인 연락','재료와 준비할 것을 알려 드려요.'],['만들기','편하게 오시면 준비해 둘게요.']]],
  faq:[['손재주가 없어도 되나요?','네, 처음부터 하나씩 알려 드려요.'],['재료를 가져가야 하나요?','신청할 때 함께 안내해 드려요.']],a:[8,6,0],b:[11,9,15]},
 sea:{chip:'',name:'바다식당',job:'횟집',tags:'회, 초밥, 저녁',bio:'그날 들어온 재료로 준비해요.\n편하게 한 끼 드시고 가세요.',
  photos:['/menu-examples/sushi-after-gbcc1gs3.jpg',A('rest-main-0h76fjj8'),A('rest-space-9vea7kp1'),A('cine-interior-g86798hy')],hero2:A('rest-main-0h76fjj8'),
  main:['reservation','자리 예약하기','날짜와 인원을 골라 주세요.','인원과 원하는 자리를 적어 주세요.'],head:'오늘 저녁, 자리 비워 둘까요?',
  menu:['대표 메뉴',[['모둠회','그날 들어온 것으로 준비해요'],['초밥','주문받고 바로 쥐어 드려요'],['매운탕','식사 마무리로 권해 드려요']]],
  steps:['예약은 이렇게',[['날짜 고르기','원하는 날짜와 시간을 골라 주세요.'],['확인 연락','자리를 확인하고 연락드려요.'],['방문하기','시간에 맞춰 준비해 둘게요.']]],
  faq:[['단체 예약이 되나요?','인원을 적어 남겨 주시면 확인해 드려요.'],['포장 주문이 되나요?','문의로 메뉴를 남겨 주세요.']],a:[13,0,6],b:[1,8,2]},
 dish:{chip:'',name:'하루식탁',job:'음식점',tags:'식사, 포장, 단체',bio:'주문받고 바로 만들어 드려요.\n편하게 들러 주세요.',
  photos:[A('rest-main-0h76fjj8'),A('rest-space-9vea7kp1'),A('bar-space-d0dcxjc9'),A('cine-interior-g86798hy')],hero2:A('rest-space-9vea7kp1'),
  main:['inquiry','예약 · 포장 문의','날짜와 인원, 메뉴를 알려 주세요.','날짜, 인원, 메뉴를 적어 주세요.'],head:'오늘은 어떤 메뉴로 할까요?',
  menu:['메뉴 안내',[['대표 메뉴','가장 많이 찾으시는 메뉴예요'],['세트 메뉴','여럿이 나누기 좋게 담아요'],['포장 메뉴','시간에 맞춰 준비해 드려요']]],
  steps:['주문은 이렇게',[['문의 남기기','날짜와 인원, 메뉴를 적어 주세요.'],['내용 확인','가능한 시간을 알려 드려요.'],['방문하거나 받기','시간에 맞춰 준비해 둘게요.']]],
  faq:[['단체 예약이 되나요?','인원을 적어 남겨 주시면 확인해 드려요.'],['포장도 되나요?','문의로 메뉴를 남겨 주세요.']],a:[13,0,9],b:[1,8,11]},
 shop:{chip:'쇼핑·판매',name:'모노상점',job:'온라인 판매',tags:'소품, 선물, 신상품',bio:'오래 쓰고 싶은 물건만 골라요.\n궁금한 점은 편하게 물어보세요.',
  photos:[A('detail-product-3zb5n3sz'),A('store-parcel-5zyqm880'),A('insta-cake-53rp2a1c'),A('insta-tray-mzr97erv'),A('store-delivery-hjjhs7rg')],hero2:A('store-parcel-5zyqm880'),
  main:['inquiry','상품 문의하기','상품 이름과 수량을 알려 주세요.','상품과 수량을 적어 주세요.'],head:'이번 주에 새로 들어왔어요',
  menu:['이번 주 상품',[['새로 나온 상품','가장 먼저 소개해요'],['다시 들어온 상품','기다리신 분이 많았어요'],['선물 포장','받는 분께 바로 보내요']]],
  steps:['주문은 이렇게',[['상품 고르기','마음에 드는 상품을 골라 주세요.'],['문의 남기기','수량과 받는 곳을 적어 주세요.'],['확인하고 보내기','금액을 안내하고 보내 드려요.']]],
  faq:[['언제 받을 수 있나요?','주문을 확인한 뒤 날짜를 알려 드려요.'],['교환이 되나요?','받은 상태를 문의로 남겨 주세요.']],a:[9,0,15],b:[1,12,8]},
 office:{chip:'상담·전문직',name:'김도윤',job:'컨설턴트',tags:'상담, 컨설팅, 비교',bio:'어려운 내용을 쉽게 풀어 설명해요.\n궁금한 것부터 편하게 물어보세요.',
  photos:[A('company-ceo-z2hvhc5k'),A('company-main-12kq77e2'),A('company-space-9wryx396'),A('company-detail-3ymygvrh')],hero2:A('company-ceo-z2hvhc5k'),
  main:['application','상담 신청하기','연락받을 시간을 알려 주세요.','상담하고 싶은 내용을 적어 주세요.'],head:'무엇부터 해야 할지 모르겠다면',
  menu:['도와드리는 일',[['첫 상담','상황을 듣고 방향을 잡아요'],['비교와 정리','선택지를 한눈에 정리해요'],['진행 도움','끝날 때까지 함께 챙겨요']]],
  steps:['상담은 이렇게',[['신청하기','연락처와 내용을 남겨 주세요.'],['통화하기','상황을 자세히 들어요.'],['방향 정하기','필요한 것만 골라 안내해요.']]],
  faq:[['상담은 어떻게 하나요?','전화나 방문 중 편한 방법으로 해요.'],['무엇을 준비하면 되나요?','지금 상황만 알려 주셔도 충분해요.']],a:[0,13,6],b:[1,0,8]},
 store:{chip:'동네 가게',name:'하나가게',job:'동네 가게',tags:'가게소식, 문의, 방문',bio:'찾아와 주셔서 고마워요.\n궁금한 점은 편하게 물어보세요.',
  photos:[A('cafe-space-7hs6xd2a'),A('store-parcel-5zyqm880'),A('insta-tray-mzr97erv'),A('company-detail-3ymygvrh')],hero2:A('company-space-9wryx396'),
  main:['inquiry','문의 남기기','필요한 것을 편하게 적어 주세요.','원하는 내용과 날짜를 적어 주세요.'],head:'무엇을 도와드릴까요?',
  menu:['이런 걸 해 드려요',[['가장 많이 찾으세요','처음 오신 분께 먼저 권해 드려요'],['맞춤으로 준비해요','원하는 내용을 듣고 준비해요'],['미리 예약하기','날짜를 정하면 준비해 둘게요']]],
  steps:['이용은 이렇게',[['문의 남기기','필요한 내용과 날짜를 적어 주세요.'],['내용 확인','가능한지 확인하고 안내해 드려요.'],['방문하거나 받기','약속한 날에 준비해 둘게요.']]],
  faq:[['바로 방문해도 되나요?','미리 연락 주시면 기다리지 않아요.'],['가격은 어떻게 되나요?','원하는 내용을 남겨 주시면 안내해 드려요.']],a:[0,13,3],b:[1,8,12]},
 car:{chip:'자동차·공간',name:'포지 개러지',job:'자동차 정비',tags:'정비, 세차, 점검',bio:'차 상태를 먼저 보여 드리고 시작해요.\n필요한 만큼만 안내해요.',
  photos:[A('car-main-9c1afxw0'),A('car-detail-4nm5bmmw'),A('car-genesis-5wcek6tc'),A('car-tesla-8hynrcb2')],hero2:A('car-detail-4nm5bmmw'),
  main:['reservation','방문 예약하기','날짜와 시간을 골라 주세요.','차종과 증상을 적어 주세요.'],head:'차에서 이상한 소리가 난다면',
  menu:['작업 안내',[['기본 점검','소모품과 상태를 확인해요'],['정비','원인을 설명하고 진행해요'],['실내외 관리','깨끗하게 정리해 드려요']]],
  steps:['예약은 이렇게',[['날짜 고르기','차종과 증상을 함께 적어 주세요.'],['상태 확인','차를 보고 금액을 먼저 안내해요.'],['작업하기','동의하신 부분만 진행해요.']]],
  faq:[['바로 방문해도 되나요?','예약하고 오시면 기다리지 않아요.'],['견적만 받아도 되나요?','네, 상태를 보고 안내해 드려요.']],a:[13,2,10],b:[0,1,11]},
 stay:{chip:'',name:'물낯 스테이',job:'숙소',tags:'독채, 주말, 쉼',bio:'조용히 쉬었다 가는 하룻밤.\n오시는 날에 맞춰 준비해 둘게요.',
  photos:[A('cine-courtyard-gd7k8pw9'),A('cine-interior-g86798hy'),A('cine-gate-fjm68bd4'),A('cine-alley-n01a0my2')],hero2:A('cine-interior-g86798hy'),
  main:['reservation','날짜 문의하기','머무실 날짜를 골라 주세요.','인원과 도착 시간을 적어 주세요.'],head:'이번 주말, 쉬어 갈래요?',
  menu:['머무는 동안',[['독채 이용','한 팀만 머물러요'],['바비큐','미리 말씀해 주세요'],['늦은 도착','도착 시간을 알려 주세요']]],
  steps:['예약은 이렇게',[['날짜 고르기','머무실 날짜와 인원을 적어 주세요.'],['확인 연락','가능한지 확인하고 안내해요.'],['편하게 오기','오시는 길을 보내 드려요.']]],
  faq:[['몇 명까지 머물 수 있나요?','인원을 적어 주시면 확인해 드려요.'],['반려동물도 되나요?','문의할 때 함께 적어 주세요.']],a:[7,2,6],b:[8,0,11]}
}
const words=[['creator','크리에이터 인플루언서 유튜버 틱톡커 블로거 작가 일러스트 디자이너 모델 배우 가수 아이돌 스트리머 개발자 기획자 프리랜서 에디터 여행 학생 댄서'],['store','꽃집 플라워 화원 꽃 서점 책방 문구 반찬 정육 과일 농장 농산물 수산 건어물 떡집 안경 열쇠 철물 세탁 빨래방 청소 이사 용달 설비 인테리어 시공 수리 간판 인쇄 약국 병원 의원 치과 한의원 애견 강아지 반려 펫 동물 유치원 어린이집 타로 사주 점집 신점 독서실 스터디카페 노래방 피시방 pc방 가게 매장'],['nail','네일 손톱 패디'],['stay','펜션 숙소 스테이 민박 호텔 게스트하우스 파티룸 공간대여 캠핑 글램핑 풀빌라'],['food','식당 음식 맛집 한식 고기 국밥 족발 보쌈 곱창 고깃 구이 갈비 삼겹 냉면'],['sea','일식 횟집 초밥 스시 오마카세 이자카야 해산물 조개 장어 참치 물회 생선회'],['dish','분식 중식 양식 치킨 피자 버거 술집 주점 포차 배달 떡볶이 김밥 칵테일 펍 호프 파스타 레스토랑 국수 라멘 마라 도시락 샐러드 뷔페 와인바'],['car','자동차 정비 세차 카센터 랩핑 디테일링 중고차 렌트 타이어 오토바이 바이크 썬팅'],['photo','사진 포토 촬영 스튜디오 스냅 웨딩 영상'],['class','요가 필라테스 스트레칭 명상'],['sport','운동 헬스 트레이너 PT 태권도 유도 검도 합기도 주짓수 복싱 수영 골프 테니스 배드민턴 클라이밍 댄스 발레 크로스핏 체육관'],['craft','공방 도예 도자기 목공 공예 뜨개 자수 캔들 원데이클래스'],['lesson','학원 교육 과외 레슨 강사 클래스 어학 영어 수학 논술 코딩 피아노 보컬 음악 미술 공부방 교습소'],['beauty','미용 헤어 살롱 메이크업 왁싱 속눈썹 피부 뷰티 바버 이발 두피 에스테틱 반영구 타투 마사지'],['cafe','카페 커피 베이커리 빵 디저트 케이크 바리스타 도넛 와플 마카롱 젤라또 아이스크림 찻집 티룸 로스터리'],['shop','쇼핑 판매 스토어 마켓 옷 의류 패션 공구 공동구매 소품 상점 옷가게 전자제품 주얼리 액세서리 신발 가방 가구 화장품 잡화 휴대폰'],['office','상담 세무 변호사 법무 노무 보험 부동산 컨설 회계 마케팅 대행 설계사 중개 소상공인 홈페이지 웹사이트 제작 디자인 광고 홍보 브랜딩 인테리어 시공 청소 이사 수리 설치 회사 기업 업체 서비스'],['creator','크리에이터 유튜버 인플루언서 블로거 작가 디자이너 일러스트 개발자 모델 배우 가수 프리랜서']]
function find(job){const j=String(job||'').toLowerCase().replace(/\s/g,'');if(!j)return '';let best='',n=0;for(const [k,w] of words)for(const x of w.split(' '))if(j.includes(x.toLowerCase())&&x.length>n){best=k;n=x.length}return best}
// 이름 아래 '협업 제안' 단추에 쓰는 문의 블록의 내용. 사업자만 받으면 회사 이름과 번호를 꼭 묻는다
const offerData=who=>({description:'함께하고 싶은 작업을 알려 주세요.',question:'제안 내용과 일정을 적어 주세요.',thanks:'제안해 주셔서 고마워요. 확인하고 연락드릴게요.',options:[],extra:who==='biz'?['회사(브랜드) 이름','사업자등록번호']:[]})
const names={inquiry:'문의',reservation:'예약',application:'신청'}
/* v: 0 사진이 먼저, 1 정보가 먼저 / turn: 몇 번째 다시 보기인지 */
function make(key,v,turn,me,unit){
 const p=packs[key]||packs.store,u=(k,o)=>unit(k,o),job=me.job||p.job
 const lead=u(p.main[0],{label:p.main[1],data:{description:p.main[2],question:p.main[3],options:[]}})
 const menu=u('menuList',{label:p.menu[0],data:{label:p.menu[0],items:p.menu[1].map(([label,body])=>({label,price:'',body}))}})
 menu.data.items.forEach(x=>x.price='문의')
 const steps=u('steps',{label:p.steps[0],data:{label:p.steps[0],items:p.steps[1].map(([label,body])=>({label,body}))}})
 const faq=u('faq',{label:'자주 묻는 질문',data:{label:'자주 묻는 질문',items:p.faq.map(([question,answer])=>({question,answer}))}})
 const map=me.city?[u('location',{label:'오시는 길',data:{label:'오시는 길',address:me.city,mode:'네이버 지도'}})]:[]
 const ig=me.ig?[u('social')]:[]
 const ask=names[p.main[0]],n=turn%3,mine=me.photo,photo=mine||(v?p.hero2:p.photos[0])
 const gallery=(v?[...p.photos].reverse():p.photos.slice(mine?0:1)).filter(x=>x!==photo).slice(0,v?3:4)
 // 구조 여섯 가지. 다시 볼 때마다 색만이 아니라 순서와 얼굴 사진 자리도 바뀐다
 const emblem=[
  [['로고와 인사말로 여는 구조','square','left','title about lead menu gallery'],['로고 아래 '+p.menu[0]+' 구조','square','center','about menu lead gallery'],['로고와 갤러리 구조','round','center','about gallery lead menu']],
  [[ask+'부터 받는 구조','round','center','about lead menu steps faq'],['이름을 크게 쓴 구조','text','left','title menu lead faq about'],['순서를 알려 주는 구조','square','center','title steps lead menu faq']]
 ][v][n]
 const plan=me.logo?emblem:v?[
  ['정보가 먼저 보이는 구조','cover','left','title about lead menu steps gallery faq'],
  [p.menu[0]+'부터 보이는 구조','round','center','about menu lead faq gallery'],
  [ask+'부터 받는 구조','square','center','title lead steps menu faq about']
 ][n]:[
  ['사진이 먼저 보이는 구조','full','center','about gallery lead menu'],
  ['갤러리로 이어지는 구조','full','center','gallery menu about lead'],
  ['사진 아래 바로 '+ask+'받는 구조','cover','center','lead gallery about steps']
 ][n]
 const part={title:[()=>u('title',{label:p.head}),'인사말'],about:[()=>u('about'),'소개'],gallery:[()=>u('gallery'),'갤러리'],lead:[()=>lead,ask],menu:[()=>menu,p.menu[0]],steps:[()=>steps,'순서'],faq:[()=>faq,'질문']}
 const order=plan[3].split(' '),deal=me.offer?u('inquiry',{label:'협업 제안',data:offerData('all')}):null
 return {
  key,title:plan[0],flow:[...(me.logo?[plan[1]==='text'?'이름':'로고']:v?[]:[plan[1]==='full'?'큰 사진':'표지 사진']),...order.map(k=>part[k][1])].slice(0,5),
  look:(v?p.b:p.a)[n],emblem:me.logo?v*3+n:-1,hero:plan[1],grid:v?'strip':['mosaic','2','stack'][n],align:plan[2],
  doc:{theme:'mag',name:me.name||p.name,en:'',job,city:me.city||'',bio:p.bio,tags:p.tags,ig:me.ig||'',photo,gallery,links:[],blocks:[...order.map(k=>part[k][0]()),...map,...ig,...(deal?[deal]:[])],config:{}},deal:deal?.id
 }
}
const all=Object.values(packs),sampleMenu=new Set(all.flatMap(p=>p.menu[1].map(m=>m[0]))),samplePhoto=new Set(all.flatMap(p=>[...p.photos,p.hero2]))
window.GP_ME_DRAFTS={offerData,packs,find,make,sampleMenu,samplePhoto}
})()
