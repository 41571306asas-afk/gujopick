// samples/<id>/index.html 로 올리는 견본 목록. 여기에 한 줄 적으면 갤러리, 카테고리, 바로 고쳐 보기, 견본 개수가 함께 따라온다.
// 편집 묶음은 originals/config.mjs 에 같은 이름으로 적고  node originals/pack.mjs  를 실행한다. 대표 사진은 samples/<id>/card.webp.
// home 은 studio/site/trade.mjs 가 알아듣는 업종 이름, groups 는 studio/showcase.mjs 의 카테고리.
export const MADE=[
 {id:'flower',name:'모아꽃',category:'꽃집',headline:'오늘은 튤립 몇 송이 꽂을까요',sub:'꽃을 끌어다 다발을 만들어 보세요',desc:'꽃을 끌어다 놓으면 다발에 꽂히고 영수증에 값이 찍힙니다. 픽업과 배달 날짜를 고르고 카드 문구까지 적어 보세요.',accent:'#c81e2c',photoAlt:'크라프트 포장 꽃다발 둘레에 놓인 튤립과 해바라기',structureLabel:'꽃다발 만들기형 구조',home:'꽃집',groups:['shop']},
 {id:'engrave',name:'새겨드림',category:'각인 · 주문제작',headline:'이름만 적으세요. 벌써 새겨졌어요',sub:'적는 대로 제품에 새겨지는 주문서',desc:'이름을 적으면 지갑, 도마, 물병에 바로 새겨집니다. 글씨체와 수량을 바꿔 보고 할인된 금액까지 확인해 보세요.',accent:'#17493c',photoAlt:'이름을 새긴 황토색 가죽 카드지갑',structureLabel:'적는 대로 새겨지는 구조',home:'각인 주문제작',groups:['shop']},
 {id:'snap',name:'긴오후',category:'스냅 · 웨딩 사진관',headline:'오늘 하루를 벽에 걸어요',sub:'사진이 벽처럼 흐르는 사진관',desc:'기울어진 사진 벽이 위아래로 흐릅니다. 마음에 드는 사진을 눌러 크게 보고, 달력에서 비어 있는 날을 골라 보세요.',accent:'#8a6a4a',photoAlt:'비스듬히 흐르는 웨딩 사진 벽',structureLabel:'사진 벽 흐름형 구조',home:'웨딩 사진관',groups:['photo']},
 // --- 아래는 참고 사이트 묶음 ---
 {id:"table",name:"오늘반상",category:"음식 쇼핑몰",headline:"오늘 저녁, 한 상 골라 담기",sub:"국, 메인, 반찬을 골라 차리는 밥상",desc:"큰 카드를 넘겨 오늘의 메뉴를 보고, 국과 메인과 반찬을 골라 한 상을 차립니다. 담은 음식은 장바구니에서 배송비까지 바로 계산됩니다.",accent:"#d92b1f",photoAlt:"비빔밥과 반찬이 담긴 큰 카드와 음식 분류",structureLabel:"밥상 차리기형 구조",home:"반찬가게",groups:["shop", "food"]},
 {id:"classes",name:"배움서랍",category:"온라인 강의",headline:"하루 20분이면 언제 끝날까요",sub:"시간을 정하면 완강일이 나오는 강의",desc:"배우고 싶은 것을 적으면 강의가 바로 추려지고, 하루에 쓸 시간을 정하면 강의마다 끝나는 날짜가 나옵니다. 커리큘럼과 수강료도 눌러 확인해 보세요.",accent:"#1f4fff",photoAlt:"검색칸 아래 놓인 강의 사진들",structureLabel:"완강일 계산형 구조",home:"온라인 강의",groups:["edu"]},
 {id:"night",name:"밤공방클래스",category:"클래스 · VOD 강의",headline:"불 끄고 보는 밤 열 시 수업",sub:"차례를 누르면 장면이 바뀌는 클래스",desc:"첫 화면에서 수업 차례를 누르면 그 장면이 크게 바뀝니다. 분야별 순위를 넘겨 보고, 여러 강의를 묶으면 할인된 금액이 바로 나옵니다.",accent:"#ff4b33",photoAlt:"어두운 화면에 크게 뜬 수업 장면과 차례",structureLabel:"수업 미리보기형 구조",home:"온라인 강의",groups:["edu"]},
 {id:"tutor",name:"나란히과외",category:"학원 · 온라인 과외",headline:"막힌 그 줄부터 같이 풀어요",sub:"빨간 펜 풀이가 눈앞에서 써지는 학원",desc:"공책 위에서 학생이 멈춘 줄을 선생님이 빨간 펜으로 이어 풉니다. 학년과 과목, 일주일 횟수를 고르면 시간표와 수업료가 바로 나옵니다.",accent:"#0c6b4f",photoAlt:"모눈 공책에 적힌 수학 풀이와 빨간 펜 첨삭",structureLabel:"손글씨 풀이형 구조",home:"학원",groups:["edu"]},
 {id:"works",name:"모아출고",category:"회사 · 물류 대행",headline:"주문은 받으세요, 포장은 저희가",sub:"출고 현황판이 넘어가는 물류 회사",desc:"공항 안내판처럼 글자가 넘어가는 출고 현황판으로 하루의 흐름을 보여 줍니다. 한 달 택배 수를 움직이면 비용과 아끼는 시간이 계산됩니다.",accent:"#ffb000",photoAlt:"검은 출고 현황판에 노란 글자로 뜬 주문 상태",structureLabel:"출고 현황판형 구조",home:"물류",groups:["site", "lead"]},
 {id:"grocer",name:"야식당번",category:"간편식 쇼핑몰",headline:"오늘 뭐 먹지? 당겨서 정하기",sub:"손잡이를 당기면 야식이 정해지는 쇼핑몰",desc:"손잡이를 당기면 세 칸이 돌다가 오늘의 야식이 정해집니다. 마감까지 남은 시간과 할인 가격을 보고 바로 담아 보세요.",accent:"#ffd60a",photoAlt:"노란 바탕 위 세 칸짜리 메뉴 뽑기와 손잡이",structureLabel:"메뉴 뽑기형 구조",home:"밀키트",groups:["shop", "food"]}
]
