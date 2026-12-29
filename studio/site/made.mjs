// samples/<id>/index.html 로 올리는 견본 목록. 여기에 한 줄 적으면 갤러리, 카테고리, 바로 고쳐 보기, 견본 개수가 함께 따라온다.
// 편집 묶음은 originals/config.mjs 에 같은 이름으로 적고  node originals/pack.mjs  를 실행한다. 대표 사진은 samples/<id>/card.webp.
// home 은 studio/site/trade.mjs 가 알아듣는 업종 이름, groups 는 studio/showcase.mjs 의 카테고리.
export const MADE=[
 {id:'flower',name:'모아꽃',category:'꽃집',headline:'오늘은 튤립 몇 송이 꽂을까요',sub:'꽃을 끌어다 다발을 만들어 보세요',desc:'꽃을 끌어다 놓으면 다발에 꽂히고 영수증에 값이 찍힙니다. 픽업과 배달 날짜를 고르고 카드 문구까지 적어 보세요.',accent:'#c81e2c',photoAlt:'크라프트 포장 꽃다발 둘레에 놓인 튤립과 해바라기',structureLabel:'꽃다발 만들기형 구조',home:'꽃집',groups:['shop']},
 {id:'engrave',name:'새겨드림',category:'각인 · 주문제작',headline:'이름만 적으세요. 벌써 새겨졌어요',sub:'적는 대로 제품에 새겨지는 주문서',desc:'이름을 적으면 지갑, 도마, 물병에 바로 새겨집니다. 글씨체와 수량을 바꿔 보고 할인된 금액까지 확인해 보세요.',accent:'#17493c',photoAlt:'이름을 새긴 황토색 가죽 카드지갑',structureLabel:'적는 대로 새겨지는 구조',home:'각인 주문제작',groups:['shop']},
 {id:'snap',name:'긴오후',category:'스냅 · 웨딩 사진관',headline:'오늘 하루를 벽에 걸어요',sub:'사진이 벽처럼 흐르는 사진관',desc:'기울어진 사진 벽이 위아래로 흐릅니다. 마음에 드는 사진을 눌러 크게 보고, 달력에서 비어 있는 날을 골라 보세요.',accent:'#8a6a4a',photoAlt:'비스듬히 흐르는 웨딩 사진 벽',structureLabel:'사진 벽 흐름형 구조',home:'웨딩 사진관',groups:['photo']}
]
