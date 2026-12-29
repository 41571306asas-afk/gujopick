# 고객 홈페이지 결제

고객이 만든 홈페이지에서 손님이 로그인 없이 상품, 이용권, 숙소를 결제한다. 구조픽이 받아서 수수료를 빼고 매주 금요일에 판매자별로 정산한다.

| 파일 | 하는 일 |
|---|---|
| `studio/site/pay-offers.mjs` | 디자인마다 무엇을 얼마에 파는지. 화면이 보낸 금액은 믿지 않고 공개된 문서에서 다시 구한다 |
| `studio/site/pay-hooks.mjs` | 견본의 주문 단추를 `/buy.html` 로 잇는 자리. 원본과 편집 묶음은 고치지 않고 화면을 내보낼 때 끼워 넣는다 |
| `studio/site/pay-clean.mjs` | 문서에 저장하는 결제 설정(`doc.pay`) 정리 |
| `shop/orders.mjs` | 주문, 재고, 예약 날짜, 취소, 배송, 구매 확정, 금요일 정산 |
| `shop/fees.mjs` | 구조픽 수수료 구간과 정산 계산 |
| `shop/samples.mjs` | 빌드할 때 견본 보기 화면에도 결제 화면을 잇는다(보기용, 저장하지 않음) |
| `api/shop.js`, `public/buy.html`, `public/buy.js` | 요청 처리와 손님 화면 |
| `studio/site/app/desk.mjs` | 사장님 관리페이지 `#/desk/홈페이지`(홈, 주문, 상품과 재고, 예약 달력, 문의, 매출과 정산, 방문, 설정). 예전 주소 `#/shop/홈페이지`도 열린다. 숫자는 `shop/desk.mjs`가 한 번에 모은다 |
| `studio/site/app/shop.mjs` | 대표 정산 `#/settle`, 수정 화면의 결제 설정 |

카드 승인과 취소는 `pay/engine.mjs` 를 함께 쓴다. 켜는 방법은 `pay/README.md` 와 같다.

## 카드 결제가 열리는 조건 (운영)
페이플 라이브 키가 있고, 정식 운영 중인 홈페이지이고, 판매자가 정산 계좌를 넣었을 때. 하나라도 빠지면 주문만 접수한다(`asked`).

## 새 디자인을 등록할 때
1. 손님이 돈을 내는 디자인이면 `pay-offers.mjs` 의 `SPEC` 에 상품 자리와 금액 규칙을 적는다.
2. `pay-hooks.mjs` 의 `HOOK` 에 주문 단추 자리를 적는다. 단추 글자는 `VIEW` 에 적는다.
3. `node --no-warnings shop/test.mjs` 가 통과하고, `qa/shop-walk.py` 로 화면 금액과 결제 금액이 같은지 본다. 자리가 바뀌면 빌드가 멈춘다.

## 지킬 것
- 결제 기능 전에 게시한 홈페이지는 주인이 다시 게시할 때까지 문의로 둔다(`sealed`).
- 법으로 통신판매가 막힌 업종은 `SHUT` 에 두고 켤 수 없게 한다.
- 정산 계좌는 대표 화면에만 전체가 보인다. 판매자 화면에는 뒷자리만 보인다.
- 송금은 대표가 직접 하고 `보냈습니다` 를 누른다. 자동 송금은 페이플 정산지급대행 계약과 고정 IP가 있어야 한다.
- 결제하지 않은 주문의 개인정보는 2일(접수만 받은 주문은 90일) 뒤 지운다.

## 시험
- `node --no-warnings shop/test.mjs`
- `node --no-warnings qa/maker-server.mjs 4173` 을 띄우고 `python3 qa/shop-walk.py http://localhost:4173 site`, `python3 qa/shop-ops.py http://localhost:4173`
