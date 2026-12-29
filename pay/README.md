# 카드 결제 (페이플)

홈페이지 만들기의 결제 단추와 주문서(`/checkout.html`)에서 홈페이지·메뉴 사진 주문을 카드로 결제하고, 월 관리를 매달 자동으로 결제한다. 결제가 확인되면 기존 ‘입금 확인’, ‘한 달 연장’, ‘환불 확정’ 처리를 그대로 태우므로 직원 인센티브도 따로 연결할 것이 없다. 구조픽 ME와 고객 쇼핑몰 주문은 다루지 않는다(`db/checkout.sql`).

| 파일 | 하는 일 |
|---|---|
| `pay/payple.mjs` | 페이플 통신. 승인, 정기결제, 취소, 거래내역, 카드 등록 확인과 해지 |
| `pay/engine.mjs` | 결제 한 건의 진행. 금액 대조, 잠금, 결과가 불확실할 때 확인, 취소, 매일 아침 대조 |
| `pay/ledger.mjs` | 결과를 주문에 적는 규칙과 자동결제 일정 |
| `pay/mock.mjs` | 모의 페이플. 프리뷰에 테스트 키가 없을 때와 시험에서만 쓴다 |
| `api/pay.js`, `public/pay.js` | 요청 처리와 화면 |

고객 홈페이지에서 손님이 하는 결제는 `shop/README.md` 에 있다.

## 켜는 방법 (Vercel 환경변수)
`PAYPLE_CST_ID`, `PAYPLE_CUST_KEY`, `PAYPLE_CLIENT_KEY`, `PAYPLE_REFUND_KEY`, `PAYPLE_REFERER`(페이플에 등록한 주소, 비우면 `https://gujo.me`)와 `PAYPLE_MODE`.
- Preview: `PAYPLE_MODE=test` 와 테스트 키. 카드는 실제로 승인됐다가 24시간 안에 자동 취소되고 전액 취소만 된다. 키가 없으면 모의 결제창이 열린다.
- Production: `PAYPLE_MODE=live` 와 라이브 키가 모두 있어야 켜진다. 하나라도 없거나 테스트 키면 꺼져 있고 기존 계좌이체 안내만 보인다.
- 페이플 파트너 관리자의 기본정보에 웹훅 주소 `https://gujo.me/api/pay?hook=1` 을 넣는다. 안 넣어도 매일 10시(한국시간) 대조에서 맞춘다.
- 키는 소스, 채팅, 문서에 적지 않는다.
- 결제창 스크립트는 공식 예제대로 jQuery 다음에 부른다. 처음 켤 때는 실제 카드로 한 번 결제하고 취소까지 확인한다.

## 지킬 것
- 금액은 항상 서버의 주문에서 읽는다. 결제창이나 알림이 보낸 금액은 대조에만 쓴다.
- 응답을 받지 못한 승인·취소는 실패로 처리하지 않는다. `engine.resolve` 가 페이플 거래내역으로 확인한 뒤 정한다.
- 알림(웹훅) 내용은 믿지 않는다. 주문번호만 꺼내 거래내역을 다시 조회한다.
- 빌링키는 비공개 문서 한 곳에만 둔다. 주문, 화면, 기록에 남기지 않는다.

## 시험
- `node --no-warnings pay/test.mjs` 중복 결제, 금액 조작, 응답 유실, 취소, 자동결제, 권한
- `node pay/sales-dump.mjs` 결과를 `tests/pay_sales.sql` 에 넣어 인센티브 장부 확인 (로컬 PostgreSQL)
- `qa/pay-server.mjs` 를 띄우고 `python3 qa/pay-flow.py` 화면 확인
