# 구조픽 업무 흐름 프리뷰

이 브랜치는 운영 전환 전 검증용이다. 실제 개인정보, 입금, 실결제 키를 쓰지 않는다. 프리뷰 계정과 운영 계정은 분리한다. 고객 가입은 /menu-photo#/auth 에서 임의의 고유한 @example.invalid 이메일과 별도 시험 암호를 쓴다. 관리자는 테스트 DB에서 승인된 계정만 사용한다. 비회원 사이트 시안은 접수한 브라우저에서 한 시간 동안 확인한다.

- /menu-photo#/studio 에서 사진을 접수하고 /menu-photo#/admin 에서 원본과 잔액, 결제 예정액을 확인한다. 무통장은 시험 입금 확인 버튼으로만 처리한다. 완성본을 올리고 완료 처리한 후 /menu-photo#/my 에서 확인한다. 원본과 결과는 Vercel이 권한 확인 후 제공한다. 완성본은 장당 2.5 MB까지다.
- /order.html 신청은 프리뷰에서 시험 저장소로만 전달한다. 신청 업종과 상호를 활용한 두 가지 예시 배치를 제공한다. 기존 회원 시스템의 관리자 통계 탭과 별개로 신청별 성적표를 관리한다.
- /@demo 에서 ME 단건 결제 시험 화면으로 진입한다. ME 실제 판매자 자료와 정산, 기존 Stripe 구독 및 웹훅은 건드리지 않는다. TOSS_CLIENT_KEY, TOSS_SECRET_KEY는 동일 가맹점의 테스트 모드 결제창 키만 쓴다. 운영 가맹점이 연결되지 않은 경우 카드 버튼을 노출하지 않는다.
- 성적표는 직접 입력과 Google 가져오기를 구별한다. GP_GSC_SITES는 접수번호와 검색 속성의 서버 매핑이다. GP_GSC_ID, GP_GSC_SECRET, GP_GSC_REFRESH_TOKEN은 읽기 권한이 있는 OAuth 연결이 필요하다. 빈 결과로 기존 값을 덮어쓰지 않는다.
- node studio/check.mjs, node build.mjs, node seo/check.mjs, node seo/regression.mjs, node guide/test.mjs 로 검사한다. 로컬 독립 테스트 시 GP_TEST_DB에 임시 SQLite 경로를 지정한다. 실제 배포는 SQLite를 사용하지 않는다.
- 운영에 그대로 병합하지 않는다. preview.sql은 시험 전용이다. 운영은 별도의 저장소, 회원 연동 검증, 사용자별 주문 분할, 비공개 파일 스토리지와 보존 기간, 정산 및 환불 처리, 결제사 검증과 계정별 접근 검사가 필요하다. 테스트 데이터는 운영으로 복사하지 않는다.
