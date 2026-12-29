# 상담 채팅

정해 둔 답으로 먼저 안내하고, 손님이 부르면 사장님이 상담함(`/talk.html`)에서 이어받아 답한다. 인공지능을 부르지 않는다.

- 손님 화면: `studio/site/bot-view.mjs`. 홈페이지에는 글자 그대로 실리고(`bot.mjs`의 `botTail`), 구조픽 ME는 `/maker/bot-view.mjs`로 불러 쓴다. 다른 파일을 부르면 안 된다.
- 답을 고르는 곳: 실시간 상담은 서버(`studio/talk.mjs`)에서 고른다. 손님이 자동 안내의 글을 지어낼 수 없게 하기 위해서다.
- 들어오는 길: ME는 `/api/talk`, 홈페이지는 문의와 같은 주소(`/lead`, `?lead=`)에 `{talk:{...}}`.
- 장부: `db/talk-20261230.sql`, 되돌리기 `db/talk-20261230-rollback.sql`. 문은 Supabase 함수 `gp-talk`이고 운영 배포의 서명만 받는다.
- 사진: 공개하지 않는 저장소(`R2_FILE_BUCKET`)의 `t/`. 손님은 자기 대화의 열쇠로, 사장님은 로그인으로 본다.
- 보관: 마지막 대화에서 30일, 연락처가 있으면 90일. 매일 `api/studio-retention.js`가 지운다.
- 홈페이지는 `plans.mjs`의 `talk`이 있는 플랜에서만 실시간 상담이 열린다. 자동 안내는 모든 플랜에 있다.
- 시험: `node --no-warnings studio/talk-test.mjs`

배포 순서: 장부 → `gp-talk` 함수 → 사이트.
