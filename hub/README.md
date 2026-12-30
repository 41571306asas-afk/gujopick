# 웹플랫폼

손님, 입점 업체, 운영자(산 사장님)가 각자 휴대폰으로 쓰는 플랫폼을 990,000원에 판다. 소개와 만들기는 `/platform`, 견본은 `/platform/demo`, 산 플랫폼은 `/app/주소` 또는 사장님의 도메인에서 열린다.

| 파일 | 하는 일 |
|---|---|
| `app/core.js` | 거래 엔진. 권한, 순서, 금액, 수수료, 재고, 예약을 모두 여기서 정한다. 견본(브라우저)과 서버가 같은 파일을 쓴다 |
| `app/kinds.js` | 여섯 플랫폼의 차이. 묻는 말, 순서, 색, 받는 일 |
| `app/regions.js` | 전국 시군구 |
| `app/*.js`, `app/app.css` | 화면. `user` 손님, `desk` 업체, `boss` 운영자, `live` 가입과 알림, `legal` 약관 |
| `app/seed.js`, `app/demo.js`, `app/local.js` | 견본에서만 쓰는 예시 자료 |
| `server.mjs`, `api/hub.js` | 요청 하나하나가 누구의 것인지 확인하고 엔진을 부른다. 가입, 사진, 파일, 알림 |
| `social.mjs` | 카카오, 네이버, 구글 로그인. 키는 `shop/social.mjs` 와 함께 쓴다 |
| `store.mjs`, `db/hub.sql`, `supabase/functions/gp-hub` | 저장소. 읽은 뒤에 아무도 바꾸지 않았을 때만 한꺼번에 쓴다 |
| `pay.mjs` | 공통 결제 화면(`public/buy.html`), 금요일 정산, 환불, 도메인 |
| `make.mjs` | 만들기와 구매. 주문은 고객 홈페이지와 같은 장부에 들어간다 |
| `daily.mjs` | 매일 0시 5분 정리: 지난 요청 닫기, 저절로 확정, 매달 초 수수료 청구 |
| `page.mjs` | 첫 HTML, 검색과 공유용 제목과 사진, 보안 머리글 |
| `site/` | `/platform` 소개 화면 |
| `build.mjs`, `demo.mjs` | 배포할 때 화면을 공개 폴더에 놓는다. 꾸미기가 되지 않는 플랫폼이 있으면 빌드가 멈춘다 |

## 지킬 것
- 새 플랫폼은 `kinds.js` 에 한 덩어리로 더한다. 이름, 색, 문구, 받는 일, 질문, 지역은 운영자 화면의 꾸미기에서 고칠 수 있어야 한다.
- 돈은 반드시 `/buy.html` 로 받는다. 플랫폼마다 결제 화면을 따로 만들지 않는다.
- 무료로 여는 하루 동안에는 결제를 받지 않는다(`holdPay`). 거래만 시험한다.
- 찾을 때 쓰는 칸은 `store.mjs` 의 `KEYS` 에 적는다. 적지 않은 칸으로 찾으면 오류가 난다.
- 화면이 보낸 값은 믿지 않는다. 금액은 저장된 상품과 견적에서 다시 구한다.

## 시험
```
node --no-warnings hub/test.mjs                      엔진. 두 저장소에서 같은 결과인지
node --no-warnings qa/maker-server.mjs 4179 &        시험 서버
node --no-warnings hub/server-test.mjs http://localhost:4179   여러 브라우저로 가입부터 정산까지
```

## 배포 순서
1. `db/hub.sql` 적용, `gp-hub` 함수 배포(verify_jwt 끔, 안에서 Vercel 토큰을 확인한다)
2. 미리보기 배포에서 만들기, 가입, 거래를 확인
3. 운영 배포
4. 도메인을 쓰는 플랫폼이 생기면 `customer-host` 도 배포
