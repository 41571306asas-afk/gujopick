# 영업 링크와 인센티브

영업 링크로 들어온 고객을 직원에게 연결하고, 본사이트 결제가 확인되면 인센티브를 장부에 적고, 매월 20일 0시 5분(한국시간)에 정산서를 만든다. 송금은 하지 않는다.

| 파일 | 하는 일 |
|---|---|
| `db/sales.sql` | 표, 결제 감지, 적립, 환불, 정산, 직원·관리자 권한. **운영 DB에 아직 적용하지 않았다** |
| `db/sales_rollback.sql` | 되돌리기 |
| `supabase/functions/gp-sales` | 서버 함수. 배포할 때 다른 함수처럼 verify_jwt 를 끈다 |
| `sales/server.mjs` | `/r/코드` 접속, 가입 후 담당자 연결, 화면 요청 |
| `public/sales.html`, `sales.js` | 직원 화면과 대표 화면(로그인한 사람에 따라 달라진다) |
| `sales/sample.mjs` | 프리뷰 배포용 예시. 프리뷰는 운영 DB에 연결하지 않는다. 대표 화면은 `/sales.html?as=owner` |

## 지킬 것
- 인센티브율, 직원 연락처는 소스에 적지 않는다. 적용한 뒤 대표 화면의 기준 설정에서 넣는다.
- 적립은 `gp.sales_take` 가 읽는 결제만 한다. 새 결제 수단(PG 등)을 붙이면 여기에 추가한다. ME와 고객 쇼핑몰 거래는 넣지 않는다.
- 장부(`gp.sales_ledger`), 지급 기록, 변경 기록은 고치거나 지울 수 없다. 바로잡을 때는 새 줄을 추가한다.
- 원천징수율은 `gp.sales_tax` 에 시행일과 함께 넣는다.

## 시험
- `sh tests/sales.sh` 장부 규칙, 권한, 정산, 동시 결제, 되돌리기 (로컬 PostgreSQL)
- `qa/sales-server.mjs` 를 띄우고 `python3 qa/sales-flow.py` 링크 클릭부터 지급까지 화면으로 확인

## 적용 순서 (대표 승인 후)
1. `db/sales.sql` 적용 2. `gp-sales` 함수 배포 3. main 배포 4. 대표 화면에서 인센티브율 등록과 링크 발급
