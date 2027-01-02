# 영업 링크와 인센티브

영업 링크로 들어온 고객을 직원에게 연결하고, 본사이트 결제가 확인되면 인센티브를 장부에 적고, 매월 20일 0시 5분(한국시간)에 정산서를 만든다. 송금은 하지 않는다.

| 파일 | 하는 일 |
|---|---|
| `db/sales.sql` | 표, 결제 감지, 적립, 환불, 정산, 직원·관리자 권한. 2026-12-28 운영 DB에 적용했다(마이그레이션 `gp_sales_links_incentive`). 고칠 때는 새 SQL 파일을 추가한다 |
| `db/sales_requests.sql` | ‘제작 신청’ 단계. 회원이 낸 신청서, 접수번호로 연결한 신청, 가입 전 신청을 직원별로 센다. 조회 함수만 바꾼다 |
| `db/staff.sql` | 여러 직원. TM 업체, 활동 이력, 문자 기록을 담당 직원별로 나누고 직원 추가, 담당 변경, 로그인 코드를 대표만 쓰게 한다 |
| `db/partners.sql` | 파트너. 등록, 전용 링크, 결제별 적립(30%, 한 기간 10건 이상이면 모두 40%), 넘긴 홈페이지 적립, 원천징수, 세무 자료. 파트너는 `gp.tm_staff` 에 `P0001` 꼴로 들어가고 직원 화면에는 나오지 않는다 |
| `db/partners_rollback.sql` | 파트너 되돌리기. `db/staff_rollback.sql` 보다 먼저 실행한다. 파트너 장부가 있으면 멈춘다 |
| `db/staff_rollback.sql` → `db/sales_requests_rollback.sql` → `db/sales_rollback.sql` | 되돌리기. 이 순서로 실행한다 |
| `supabase/functions/gp-sales` | 서버 함수. 배포할 때 다른 함수처럼 verify_jwt 를 끈다 |
| `partner/my.html`, `my.js`, `my.css` | 파트너 본인 화면(`/partner/my`). 등록, 내 링크, 결제별 적립, 정산 |
| `sales/report.mjs` | 유입·결제 보고서 엑셀(사람별, 손님별, 주문·결제). 화면(`/sales.html#report`, 파트너와 직원을 눌렀을 때의 ‘주문·결제’)과 같은 자료(`gp.partner_report`)를 쓴다 |
| `sales/tax.mjs` | 세무사에게 줄 엑셀. 그 달(해)에 실제로 보낸 파트너 정산과 직원 인센티브를 사람마다 모은다 |
| `sales/source.mjs` | 링크를 어디에서 눌렀는지 판별. 링크 끝 글자(`/r/코드-k` 카카오톡, `-m` 문자, `-i` 인스타그램 등) → 유입 사이트 → 앱 이름 순서 |
| `sales/server.mjs` | `/r/코드` 접속, 가입 후 담당자 연결, 화면 요청 |
| `public/sales.html`, `sales.js` | 직원 화면과 대표 화면(로그인한 사람에 따라 달라진다) |
| `admin/nav.js` | 대표 전용 화면이 함께 쓰는 메뉴와, 고객과 함께 쓰는 화면을 대표가 볼 때의 모양 |
| `admin/home.js` | 관리자 대시보드. 사장님 관리페이지(`studio/site/app/desk.mjs`)와 같은 틀이고, 자료는 읽기만 한다 |
| `admin/panel.css`, `admin/install.mjs` | 관리자(`#/admin`) 모양과 설치. 빌드할 때 `public/admin-nav.js`, `public/admin-home.js`, `public/admin-panel.css` 를 만든다 |
| `sales/sample.mjs` | 프리뷰 배포용 예시. 프리뷰는 운영 DB에 연결하지 않는다. 대표 화면은 `/sales.html?as=owner` |

## 지킬 것
- 인센티브율, 직원 연락처는 소스에 적지 않는다. 적용한 뒤 대표 화면의 기준 설정에서 넣는다.
- 적립은 `gp.sales_take` 가 읽는 결제만 한다. 새 결제 수단(PG 등)을 붙이면 여기에 추가한다. ME와 고객 쇼핑몰 거래는 넣지 않는다.
- 장부(`gp.sales_ledger`), 지급 기록, 변경 기록은 고치거나 지울 수 없다. 바로잡을 때는 새 줄을 추가한다.
- 유입 경로는 이름, 사이트 주소(host), 휴대폰·PC 구분만 남긴다. 전체 주소, 검색어, IP는 저장하지 않는다. 남기는 항목을 늘리면 `build.mjs` 의 개인정보처리방침 문구도 고친다.
- 직원이 볼 수 있는 범위는 로그인한 사번으로 DB가 정한다. 화면이나 요청에 다른 사번을 넣어도 쓰지 않는다. 메뉴를 숨기는 것으로 대신하지 않는다.
- 원천징수율은 `gp.sales_tax` 에 시행일과 함께 넣는다.
- 파트너에게 적립하는 것은 회원이 직접 만들어 결제한 홈페이지와 웹플랫폼뿐이다(`gp.sales_payment.way`). 본인 결제, 이미 회원이던 손님, 대행 주문, 월 구독은 적립하지 않는다. 결제 한 건은 한 사람에게만 간다: 넘긴 파트너 → 링크로 데려온 사람 순서.
- 비율과 기준 건수는 `gp.partner_rule` 에 시행일과 함께 넣고, 화면 문구(`partner/build.mjs` 의 `PARTNER`, `partner/my.js` 의 정산 조건)도 함께 고친다.
- 주민등록번호는 어디에도 저장하지 않는다. 파트너에게는 링크 손님의 상호 첫 글자만 보인다.
- 송금은 대표가 은행에서 한다. 화면의 ‘보냈어요’는 기록만 남긴다.

## 시험
- `sh tests/sales.sh` 유입 경로 판별, 장부 규칙, 권한, 정산, 동시 결제, 제작 신청, 여러 직원, 되돌리기 (로컬 PostgreSQL)
- `qa/sales-server.mjs` 를 띄우고 `python3 qa/sales-flow.py` 링크 클릭부터 지급까지, 두 직원이 서로의 자료를 못 보는지까지 화면으로 확인. DB는 `tests/sales-base.sql`, `studio/live.sql`, `db/tm.sql`, `tests/tm-vault.sql`, `db/tm_solapi.sql`, `db/tm_gateway_target.sql`, `db/sales.sql`, `db/sales_requests.sql`, `db/staff.sql` 순서로 만든다
- `qa/whole-server.mjs` 를 띄우고 `python3 qa/whole-flow.py` 파트너, 사장님, 가게 손님, 구조픽 네 사람의 입장에서 홈페이지 넘기기, 공개, 문의, 입금 확인, 적립, 환불, 보고서까지. 운영과 같은 저장 함수를 쓴다(`studio/docs.sql` 도 적용)
- `qa/partner-flow.py` 파트너 등록, 승인, 링크, 10건 경계, 환불, 정산서, 지급, 세무 엑셀, 종료까지 화면으로 확인. DB는 위 순서에 `db/partners.sql` 을 더한다

## 운영 적용
2026-12-28 대표 승인으로 DB, `gp-sales` 함수, main 순서로 적용했다. 같은 날 `db/sales_requests.sql`(마이그레이션 `gp_sales_requests_stage`), `db/staff.sql`(`gp_tm_multi_staff`)도 적용했다. 되돌릴 때는 main 을 먼저 되돌리고 장부를 내려받은 뒤 `db/sales_rollback.sql` 을 실행한다.

파트너는 `db/partners.sql` 을 운영 DB에 먼저 적용하고 main 을 올린다(서버 함수 배포는 필요 없다). 되돌릴 때는 main 을 먼저 되돌린 뒤 `db/partners_rollback.sql` 을 실행한다.
