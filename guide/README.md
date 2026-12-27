# 구조픽 가이드

공개 페이지는 /insights 아래에 유지한다. 공개 저장소의 seo/articles.json에는 공개 가능한 원고만 넣는다. 자료 수집과 원고 검토는 관리자 전용 컴퓨터의 독립된 저장소 복제본에서 실행한다. 검토 파일은 공개 저장소, public, 빌드 로그, CI 아티팩트에 올리지 않는다.

- Node 22 이상, curl, git, tar, npm ci. node guide/manage.mjs collect 로 수집. 선택적으로 GUIDE_AI=yes, GUIDE_MODEL 및 OPENAI_API_KEY를 별도 비밀 설정에 지정한 경우만 유료 원고 생성을 하루 최대 3회 시도한다. 거절되거나 불명확한 자료는 보류한다. 실제 사실 대조는 편집자의 책임이다.
- node guide/manage.mjs review 로 같은 컴퓨터에서 http://127.0.0.1:4876 을 연다. 공용 PC나 포트 공유는 사용하지 않는다. 기사별로 원문을 열고 국가, 적용일, 이미지 권리, 가격, 근거를 검토한 다음 한국 시간으로 예약한다. 저장이나 보류는 승인을 해제한다.
- node guide/manage.mjs publish 는 기본적으로 발행 대상만 출력한다. 승인한 글만 하루 세 편까지 발행한다. 전용 복제본의 체크아웃 브랜치와 GUIDE_BRANCH가 같아야 하며 GUIDE_PUBLISH=approved 가 필요하다. main은 별도 운영 승인 뒤에만 GUIDE_PRODUCTION=approved 설정 가능. git push는 빌드·SEO·회귀 검사 이후 실행한다. Vercel 성공 여부는 별도 확인한다. 원격 변경이나 전송 실패 시 작업을 멈추고 브랜치와 원격 기록을 대조한다. 실패한 커밋은 정상 반영 여부를 확인하기 전 중복 전송하지 않는다.
- node guide/manage.mjs daemon 은 로컬 검토 화면과 한국 시간 오전 9시 이후 하루 한 번 수집, 15분 간격 예약 확인을 함께 실행한다. 외부 스케줄러를 쓴다면 daemon 대신 자동화 호스트에서 매일 09시 collect, 15분 간격 publish를 같은 전용 복제본에서 예약할 수 있다. 또는 tick으로 두 단계를 한 번에 실행한다. 중단하려면 GUIDE_PUBLISH를 해제한다. 작업 중 강제 종료로 .guide-lock이 남으면 실행 중인 작업과 마지막 커밋을 확인한 뒤 빈 락 디렉터리를 정리한다. 현재 운영 활성화 없음.
- 인기 순서는 권한 있는 집계 환경에서 psql -XAt -v ON_ERROR_STOP=1 -f guide/trends.sql 로 얻은 JSON을 guide/popular.json에 넣고 빌드한다. 최근 30일의 첫 가이드 유입 일별 방문자 합계가 5 이상인 상위 세 글만 사용한다. 순위가 없으면 추천으로 표시한다. 외부 캠페인값이 있으면 그 값을 우선한다. 구매 성과는 기존 비공개 search_funnel 집계에서 guide- 접두사로 확인한다.
- node guide/test.mjs 와 npm run build, node seo/check.mjs, node seo/regression.mjs 로 확인한다.
