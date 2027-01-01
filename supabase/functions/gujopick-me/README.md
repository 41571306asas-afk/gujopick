# gujopick-me

운영 서버의 전체 코드는 `pickme.ts` 하나다. 2026-12-30(v35)부터 Supabase에는 이 저장소의 정해진 커밋을 불러오는 한 줄만 올린다.

배포: ① 바꾼 `pickme.ts`를 GitHub에 올린다. ② Supabase `gujopick-me`의 `index.ts`를 아래 한 줄로 배포한다. 커밋 번호는 40자리 전체를 쓰고, `verify_jwt`는 끈다. ③ `/api/me`에 `{op:'read',h:'gujo'}`를 보내 확인한다. 되돌릴 때는 예전 커밋 번호로 다시 배포한다. 이 주소는 배포하는 순간에만 읽는다(Supabase가 코드를 한 묶음으로 만들어 보관한다). 저장소를 비공개로 바꾸면 새로 배포할 때 이 주소를 읽지 못하므로, 그때부터는 `pickme.ts`, `look.ts`, `artwork.ts` 내용을 그대로 올린다.

```ts
import "https://raw.githubusercontent.com/41571306asas-afk/gujopick/<커밋>/supabase/functions/gujopick-me/pickme.ts"
```

- `look.ts`: `style.look` 검사. 연출(`act`)과 연출 설정(`set`)을 포함한다.
- `artwork.ts`: 스티커와 배경 자리 검사.
- 프리미엄 이용권: DB의 `gp_me_premium`(`db/me-premium-20261228.sql`)을 `mine`, `read`, `premium`에서 부른다.
