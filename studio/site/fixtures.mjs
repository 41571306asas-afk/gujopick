// 업종 전환 시험용 가상 업체 5곳. 프리뷰와 테스트에서만 쓴다. 후기는 만들지 않는다.
const base={owner:'시험대표',registration:'0000000000',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'평일 10:00–19:00',closed:'일요일'}
export const fixtures=[
 {id:'phone',industry:'중고 전자제품',info:{...base,shop:'전자마켓',address:'인천 남동구 예술로 149',closed:'주말'},data:{staff:[{name:'담당자 A',role:'스마트폰 매입',desc:'모델별 상태 확인과 견적을 맡습니다.'},{name:'담당자 B',role:'노트북 · 태블릿',desc:'사양 확인과 데이터 초기화를 돕습니다.'}]}},
 {id:'pet',industry:'애견미용실',info:{...base,shop:'몽글살롱',booking:'https://booking.naver.com/'},data:{items:[{name:'부분 미용',group:'기본',price:'15,000원부터',desc:'발, 배, 항문 주변과 얼굴을 정리합니다.'},{name:'목욕',group:'기본',price:'25,000원부터',desc:'귀 세정과 발톱 정리를 함께 합니다.'},{name:'전체 미용',group:'전체',price:'45,000원부터',desc:'털 길이와 모양을 상담한 뒤 진행합니다.'},{name:'가위 컷',group:'전체',price:'70,000원부터',desc:'털 결을 살려 가위로 다듬습니다.'}],staff:[{name:'미용사 A',role:'소형견 · 가위 컷',desc:'겁이 많은 아이를 천천히 돌봅니다.'}]}},
 {id:'hair',industry:'헤어샵',info:{...base,shop:'결 헤어',instagram:'https://www.instagram.com/'},data:{staff:[{name:'디자이너 A',role:'커트 · 펌'},{name:'디자이너 B',role:'컬러'},{name:'디자이너 C',role:'클리닉'}]}},
 {id:'cafe',industry:'카페',info:{...base,shop:'느린오후',hours:'매일 09:00–21:00',closed:'월요일'},data:{items:[{name:'에스프레소',group:'커피',price:'4,000원',desc:'진하게 내린 기본 한 잔입니다.'},{name:'카페라테',group:'커피',price:'5,000원',desc:'스팀 우유를 부드럽게 올립니다.'},{name:'필터 커피',group:'커피',price:'6,500원',desc:'그날의 원두를 여쭤보세요.'},{name:'얼그레이 티',group:'차',price:'5,500원',desc:'따뜻하게 우려 드립니다.'},{name:'바스크 치즈케이크',group:'디저트',price:'7,000원',desc:'하루 한 판씩 굽습니다.'}]}},
 {id:'company',industry:'일반 기업',info:{...base,shop:'정리와실행',email:'hello@example.com'},data:{}}
]
