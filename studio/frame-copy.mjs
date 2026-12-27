// Text-node positions in each original. Tokens are resolved as plain text only.
export const copySlots=[
 `0 구조픽 _ _ N BRAND 소개 상품 상담 사진 안내 문의 소개 상품 상담 사진 안내 문의 I H _ _ _ D A _ _ a B _ _ _ b C _ _ c 문의하기 G
 43 N I H N I H ABOUT N _ _ _ D T N I _ _ _ _ I _ _ _ 연락처 P _ _ 영업시간 T _ _ 위치 L _ CATALOG G _ J
 82 01 A a _ 분야 I 가격 X 시간 T 문의 P X _ _ 선택
 99 02 B b _ 분야 I 가격 Y 시간 T 문의 P Y _ _ 선택
 116 03 C c _ 분야 I 가격 Z 시간 T 문의 P Z _ _ 선택
 133 GUIDE H _ D 01 A a X 02 B b Y 03 C c Z 04 T L _ 05 Q P _ N I G GALLERY G 사진을_눌러_확대하세요 A B C A B C A B C _ GUIDE 상담_안내 q Q _ D N _ T 영업시간 _ L 위치
 191 CONTACT Q _ J 01 상품_선택 G 02 일정_선택 T 03 조건_확인 J 04 상담 P 상품 희망일 종료일 수량
 213 문의 옵션1 _ 옵션2 _ 옵션3 _ 옵션4 _ 이름 연락처 요청사항 상담 A T 상품 _ 수량 _ 선택 _ 가격 _ Q P GUIDE 이용_안내 _ _ 영업시간은? + T 위치는? + L 취급_항목은? + G 가격은? + J 상담_방법은? + q CONTACT N Q P 상담하기 상품보기 _ N I 소개 상품 상담 사진 문의 안내 F G Q`,
 `0 N N I 일정 상품 사진 옵션 Q _ H _ D 희망일 선택 일정 _ 
 19 희망일 종료일 수량 1 2 3 4 5 초기화 날짜를 선택 하여 문의해 주세요 상품_비교 J G 사진_둘러보기 A B C N I 옵션 J 이용_안내 T L P D Q 선택_정보 G J 가격 _ Q P _ F 일정 _ Q`,
 `0 N I _ 홈 소개 상품 안내 상담 옆으로_넘기기 L I N _ H G _ T 영업시간 P 문의 Q _ 二 / ABOUT N D 01 I J 02 시간 T 03 위치 L 三 / PRODUCTS G D 01 A I _ a X _ 선택 02 B I _ b Y _ 선택 03 C I _ c Z _ 선택 四 / GUIDE H 01 A a 02 B b 03 C c 04 위치 L 05 시간 T 06 문의 P 五 / CONTACT G J 항목 안내 가격 문의 A a X P B b Y P C c Z P
 112 영업시간은? T 상담은? P 위치는? L 가격은? J Q _ 상품 A B C 희망일 종료일 수량 − 1 개 + 옵션 추가1 _ 추가2 _ 추가3 _ 가격 _ 추가 _ 선택 _ 안내 _ 합계 _ Q _ N F`,
 `0 I N 선택 상품 안내 상담 I H _ N D G _ _ _ 상담하기 상품보기 _ SCROLL CONTACT Q _ J 1 상품 A a X B b Y C c Z 2 희망일 날짜 기간 1일 2일 3일 4일 유형 상담 매입 구매 문의 기타 3 옵션 ✓ 추가1 _ ✓ 추가2 _ ✓ 추가3 _ ✓ 추가4 _ ✓ 추가5 _ ✓ 추가6 _ J INFO 상품 _ 옵션 _ 안내 _ 가격 _ Q P PRODUCTS G _ 01 A a I _ _ _ X _ 선택 02 B b I _ _ _ Y _ 선택 03 C c I _ _ _ Z _ 선택 GALLERY N I A B C N INFO 이용_안내 _ 영업시간 T 주소 L 연락처 P 업종 I 휴무 R
 141 N I F`,
 `0 N N I 소개 안내 상품 문의 상담 _ H _ _ _ D I N 상품보기 상담하기 _ _ I _ _ _ T _ _ P N _ _ A B C _ _ ABOUT H _ 01 A a X 02 B _ b Y 03 C c Z 04 Q P T 안내 G _ D 01 A a X I _ _ _ 02 B b Y I _ _ _ 03 C c Z I _ _ _ 04 Q q P T L _ _ PRODUCT G _ J GUIDE N _ D _ _ _ 영업시간 T 위치 L 연락처 P 휴무 R _ _ _ _ _ CONTACT Q _ J 상품 선택 01 희망일 02 수량 기본 _ − 1 개 + 추가 _ − 0 개 + 03 옵션 추가1 _ _ 추가2 _ _ 추가3 _ _ 추가4 _ _ 가격 A X 기간 수량 추가 _ 선택 _ 합계 _ Q P GUIDE H _ 1 _ A a 2 _ B b 3 _ C c 4 _ 문의 P FAQ 이용_안내 Q 위치 L Q 영업시간 T Q 가격 J Q 연락처 P Q 휴무 R N F I _ 문의 전화 상담 위치 L Q`,
 `0 소개 상품 안내 N I 상담 안내 문의 BRAND H _ _ _ D 01 02 03 Scroll ABOUT N I D _ _ _ G _ T _ P _ PRODUCT _ _ G J GUIDE 이용_안내 01 A a X _ 02 B b Y _ 03 C c Z _ GUIDE Q 01 A a 02 B b 03 C c 04 문의 P 05 영업시간 T INFO 이용_안내 주소 L 영업시간 T 휴무 R 가격 J N I P L T F CONTACT 상품 희망일 종료일 선택 _ _ Q 수량 1 2 3 4 5`,
 `0 N I 소개 상품 Q _ H _ _ _ D 영업시간 T 위치 L 연락처 P 휴무 R Scroll ABOUT N _ _ _ D 01 A a _ 분야 I 가격 X 문의 P 02 B b _ 분야 I 가격 Y 문의 P 03 C c _ 분야 I 가격 Z 문의 P PRODUCT G _ _ 옆으로_넘겨보세요 A 01 a _ _ _ _ 가격 X _ 선택 B 02 b _ _ _ _ 가격 Y _ 선택 C 03 c _ _ _ _ 가격 Z _ 선택 _ H _ _ _ ← 01 _ CONTACT Q _ _ J 상품 A B C 희망일 종료일 수량 옵션 추가1 _ 추가2 _ 추가3 _ A X 추가 _ _ 가격 _ Q N I T P F`,
 `0 N I 상품 _ 영업시간 T 문의 P 상품 상담 BRAND _ N _ H 분야 I _ 안내 J _ 주소 L 01 _ _ 01 소개 H _ D a. A a b. B b c. C c 02 상품 G _ J
 45 01 A _ 분야 I _ 시간 T 가격 X _ _ + 01 a 위치 L 문의 P 영업시간 T 선택
 67 02 B _ 분야 I _ 시간 T 가격 Y _ _ + 02 b 위치 L 문의 P 영업시간 T 선택
 89 03 C _ 분야 I _ 시간 T 가격 Z _ _ + 03 c 위치 L 문의 P 영업시간 T 선택
 111 03 안내 H _ 영업시간 T 위치 L 전화 P 휴무 R 가격 J 04 문의 Q _ J 상품 _ A X B Y C Z 희망일 종료일 수량 선택 가격 _ _ 옵션1 _ _ 옵션2 _ _ 옵션3 _ _ 상품 _ _ _ _ 합계 _ Q _ N I D 영업시간 문의 상품 · 안내 · 상담 F`,
 `0 N I _ T N I 상품 안내 상담 사진 정보 문의 I H _ _ _ D _ _ 상담 상품 가격 X _ _ N D _ _ G _ _ T _ _ I _ _ P PRODUCTS G _ J 01 A a I _ _ _ 가격 X _ 선택 02 B b I _ _ _ 가격 Y _ 선택 03 C c I _ _ _ 가격 Z _ 선택 A a B b C c 문의 P 시간 T 위치 L GUIDE H _ _ T N D GALLERY G _ A B C N CONTACT Q _ J 상담 _ 상품 A B C 희망일 종료일 수량 _ − 1 개 + 옵션 추가1 _ _ 추가2 _ _ 추가3 _ _ 안내 가격 _ Q _ GUIDE 이용_안내 영업시간 + T 위치 + L 휴무 + R 가격 + J N I _ F 상품 안내 상담 문의 정보`,
 `0 N I 문의 CONTACT I N _ H _ _ 상품 G _ _ 영업시간 T 가격 J Scroll ABOUT H _ _ D _ _ _ G _ _ T _ _ I _
 35 01 A a 분야 I 가격 X 시간 T 위치 L _ _ _ 선택
 50 02 B b 분야 I 가격 Y 시간 T 위치 L _ _ _ 선택
 65 03 C c 분야 I 가격 Z 시간 T 위치 L _ _ _ 선택
 80 GALLERY G 사진을_눌러_확대하세요 A B C N A B C N INFO _ _ 이용_안내 _ A a X B b Y C c Z 문의 P T CONTACT Q _ J 상담 상품 F _ Q 상담 _ ✕ 상품 A a X B b Y C c Z 날짜 수량 − 1 개 + 옵션 추가1 _ 추가2 _ 추가3 _ 추가4 _ 선택 합계 _ J Q ✕ ‹ − + ›`
]
copySlots.push('0 N . 관심 0 I H _ 좌우로_밀어_상품을_확인하세요 관심_등록 G N D Q 관심_등록_완료',
'0 G N Q H _ D 시간 T N I 소개 가격 X 안내 a 문의 P 장소 L 안내 01 A 02 B 03 C 04 T 05 Q 상담_희망일 ‹ › A X B Y C Z Q L P F 처음부터')
copySlots.push(`0 홈 오시는길 상담 건너뛰기 N H _ G 상품 사진_전환 다시보기 I A a X 상세 상담 J G 안내
 20 A a X J B b Y J C c Z J 문의 P GUIDE Q _ _ T N L _ 상품 _ 가격 J 문의 P T R 
 50 N G _ D 01 A a 02 B b 03 C c 04 Q q N I 시간 T 휴무 R 위치 L 전화 P 가격 J 문의 상담
 80 N _ H D G J A a B b C c 상담 P Q _ 안내 상호 N 업종 I 영업시간 T 사업자번호 F 오시는길 L 상담 Q 홈
 110 오시는길 상담 L P 주소_복사 문의 위치 안내 영업시간 T 휴무 R 위치 L 전화 P 상담 안내 문의 q P Q J 상담 Q 홈 오시는길 상담 N Q
 140 T 상담 P 문의 방문 기타 상품 희망일 시간 모델 연식 수량 내용 연락처 안내 영업시간 T 위치 L 문의 P 가격 J 휴무 R 상담 q A a B b C c N D P F 다시보기`)
export const counts=[278,62,154,144,211,100,138,178,160,155,14,44,178]
export function slotsFor(i){
 const out=[]
 for(const line of copySlots[i].split('\n')){
  const [offset,...words]=line.trim().split(/\s+/)
  words.forEach((v,j)=>out[+offset+j]=v)
 }
 return out
}
copySlots.push(
 '0 전시관 G 매장 _ 전화 메뉴 _ 전시관 G 둘러보기 준비_중 G _ 검색 정렬 필터 _ _ _ _ _ _ _ _ 검색결과가_없습니다 초기화 방문안내 뒤로 이전 다음 안내 _ _',
 `0 /// N G 비교 서비스 사진 가격 Q N / I ▶_재생 SCROLL 01_/_ABOUT N I D J G 02_/_PICK YOUR CHOICE. N / G J 가격_안내 03_/_COMPARE A B 사진을_좌우로_비교하세요 A B 04_/_SERVICES THE LIST. J 05_/_DETAILS IN DETAIL. 06_/_SELECTED THE GALLERY. D N 닫기 J 07_/_INFO PLAN YOUR_VISIT.
 50 G 분류 I I I 선택 _ PRICE J Q 08_/_NOTES MORE INFO. D ← → 09_/_LOCATION VISIT N L T 길찾기 10_/_FAQ GOOD_TO KNOW. 취급_분야 I 전화번호 P 영업시간 T 휴무 R 위치 L 11_/_CONTACT GET_IN TOUCH. q 선택_변경 희망일 문의시간 Q 12_/_VISIT VISIT N N L T J P I Q F TOP`,
 `0 N . 사진 G 방문 Q _ _ I N _ _ _ Q 더보기 G I 항목 A _ 가격 X _ 문의 P _ 영업시간 T _ 01 02 N Scroll A _ I a X _ 가격 J B _ I b Y _ 가격 J N 사진 보기 사진을_넘겨보세요 _ _ _ _ _ _ _ _ 01 A A a Drag 좌우로_넘기기 _ 01 02 03 04 A _ X N ABOUT D Lineup G N J 01 / G N 03 _ D
 89 01 I A a X 가격 T 영업시간 P 문의 X _ Q 02 I B b Y 가격 T 영업시간 P 문의 Y _ Q 03 I C c Z 가격 T 영업시간 P 문의 Z _ Q
 128 01 _ _ _ _ INFO N H D 업종 I 주소 L 전화 P 방문안내 N T R 위치 L _ 운영 T R 문의 P 상담 q J .
 160 CONTACT N q Q 항목 G J _ _ _ _ _ _ G A B C 시간 T T T 희망일 Q _ _ _ N . F 사진 G 방문 Q`)
counts.push(33,105,193)
