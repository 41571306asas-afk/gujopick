# gujopick-me

운영 서버의 전체 코드는 Supabase에 있고, 이 폴더에는 화면과 짝이 맞아야 하는 검사 부분만 둔다.

- `look.ts`: `style.look` 검사. 연출(`act`)과 연출 설정(`set`)을 포함한다.
- `artwork.ts`: 스티커와 배경 자리 검사.
- 프리미엄 이용권: DB의 `gp_me_premium`(`db/me-premium-20261228.sql`)을 `mine`, `read`, `premium`에서 부른다.
- 요금 스위치: 같은 함수의 `rates`(누구나), `state`·`switch`(총관리자)를 `rates`, `premium`에서 부른다(`db/me-plans-20261228.sql`).
