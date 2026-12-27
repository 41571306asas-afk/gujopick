# 구조픽 검색 검수

Node 22 이상에서 `npm ci && npm run build && node seo/check.mjs && node seo/regression.mjs`로 검증한다. ME는 실제 화면 렌더러를 빌드 시에도 실행한다. 템플릿 필터와 미리보기는 브라우저에서 다시 연결된다. 메인 번들이 바뀌면 빌드는 치환 위치가 사라지는 즉시 실패한다.

## 공개 정보와 날짜

공개 승인 후에만 빌드 환경에서 GP_PUBLIC_BUSINESS=yes 로 설정한다. GP_BUSINESS_JSON은 name, owner, number(000-00-00000 형식), social(선택, 공식 HTTPS 주소 배열)을 담은 JSON이다. 공개할 값만 입력한다. 기본 빌드는 이 정보를 출력하지 않는다.

날짜를 모르면 lastmod를 생략한다. 본문을 변경하면 `GP_RECORD_DATES=yes npm run build`로 해시를 갱신한다. `node seo/mark-dates.mjs YYYY-MM-DD /변경한경로`로 실제 수정한 페이지만 지정한 뒤 다시 빌드한다. 날짜가 기록된 문서도 해시가 달라지면 이전 날짜를 내보내지 않는다.

## 수집과 승인

`node seo/collect.mjs`로 공식 피드 3개에서 후보를 수집한다. 실행 환경에 curl이 필요하다. review-queue.json은 공개 경로 밖에 유지한다. 동일한 작업 폴더에서 정기 실행할 수 있다. 후보별 원문, 날짜, 국내 적용 여부, 기존 글 중복, 직접 확인한 사례를 검토한다. 자동 수집은 본문 사실 검증을 대신하지 않는다. seo/articles.json에 검토한 글을 넣고 승인된 항목만 approved로 표시한다. 임의의 피드 원문이나 고객 정보는 커밋하지 않는다. 검수용 글도 운영 반영 전 확인한다.

## 전환 보고

기존 상담 접수 증빙과 방문 기록을 활용한다. 첫 유입 경로를 같은 탭에서 30분간 유지한다. 운영 DB에는 별도 승인 후에만 conversion.sql을 적용한다. 결제사나 회계에서 확인된 거래를 JSON 배열로 내보낸 뒤 신뢰할 수 있는 관리자 환경에서 `node seo/import-payments.mjs < payments.json`으로 검토용 SQL을 만든다. 거래 식별자 external_id, 신청 번호 request_id(내부 숫자 ID), 시간대가 명시된 paid_at, 원 단위 amount_krw, 누적 환불액 refunded_krw만 사용한다. 같은 ID를 재수입해도 이중 계상하지 않는다. 계약이나 작업 완료 상태는 결제가 아니다. 확인된 거래에 한해 관리자 DB에서 적용한 후 booth_private.search_funnel을 조회한다. 결제가 발생한 날이 아니라 방문 및 신청일 기준이다. 판매자별 ME 거래와 플랫폼 제작 대금은 구분한다.

## 운영 전송

`node seo/indexnow.mjs`는 전송하지 않는다. 운영 승인과 배포가 끝난 뒤 해당 운영 빌드에서만 `VERCEL_ENV=production node seo/indexnow.mjs --send`를 실행한다. 키와 원격 사이트맵, 변경 페이지가 로컬과 일치할 때만 요청한다. indexnow-state.json을 다음 실행까지 보존한다. 전송 성공과 실제 색인은 별도다.

## 로컬 재현

DB 테스트는 별도 개발 환경에 `npm install --no-save --package-lock=false @electric-sql/pglite@0.6.4`를 설치한 뒤 `node seo/test-db.mjs && node seo/test-import.mjs`로 실행한다. 외부 DB를 쓰지 않는다. 브라우저 전수 검사는 별도 환경에 playwright-core 1.66.1을 설치하고 CHROME_PATH에 Chromium 실행 파일 위치를 지정해 `node seo/browser.mjs public`으로 실행한다. 네트워크 API는 모의 응답으로 처리하며 원격 자산은 요청하지 않는다.
