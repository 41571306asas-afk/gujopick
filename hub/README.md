# 웹플랫폼

손님, 입점 업체, 운영자(산 사장님)가 각자 휴대폰으로 쓰는 플랫폼을 990,000원에 판다. 소개와 만들기는 `/platform`, 견본은 `/platform/demo`, 산 플랫폼은 `/app/주소` 또는 사장님의 도메인에서 열린다.

| 파일 | 하는 일 |
|---|---|
| `app/core.js` | 거래 엔진. 권한, 순서, 금액, 수수료, 재고, 예약을 모두 여기서 정한다. 견본(브라우저)과 서버가 같은 파일을 쓴다 |
| `app/kinds.js` | 여섯 플랫폼의 차이. 묻는 말, 순서, 색, 받는 일 |
| `app/regions.js` | 전국 시군구 |
| `app/place.js` | 지역 고르기. 1 시·도 → 2 시·군·구. 지역을 고르는 칸은 모두 이것을 쓴다(긴 목록 하나로 만들지 않는다) |
| `app/*.js`, `app/app.css` | 화면. `user` 손님, `desk` 업체, `boss` 운영자, `live` 가입과 알림, `legal` 약관 |
| `app/seed.js`, `app/demo.js`, `app/local.js` | 견본에서만 쓰는 예시 자료 |
| `server.mjs`, `api/hub.js` | 요청 하나하나가 누구의 것인지 확인하고 엔진을 부른다. 가입, 사진, 파일, 알림 |
| `social.mjs` | 카카오, 네이버, 구글 로그인. 키는 `shop/social.mjs` 와 함께 쓴다. 무료로 여는 동안에는 구조픽 공통 키로만 로그인되고, 구매한 뒤에는 주인이 설정에서 넣은 키가 먼저다(없으면 공통 키). 사장님 도메인에서도 된다: 회사에서는 언제나 `gujo.me/login/…` 로 돌아오고, 거기서 2분짜리 표(`hold`)를 들고 도메인으로 가서 로그인을 시작한 브라우저일 때만 받는다(`hand`) |
| `store.mjs`, `db/hub.sql`, `supabase/functions/gp-hub` | 저장소. 읽은 뒤에 아무도 바꾸지 않았을 때만 한꺼번에 쓴다 |
| `pay.mjs` | 공통 결제 화면(`public/buy.html`), 금요일 정산, 환불, 도메인 |
| `make.mjs` | 만들기와 구매. 주문은 고객 홈페이지와 같은 장부에 들어간다 |
| `daily.mjs` | 매일 0시 5분 정리: 지난 요청 닫기, 저절로 확정, 매달 초 수수료 청구 |
| `page.mjs` | 첫 HTML, 검색과 공유용 제목과 사진, 보안 머리글. 배포가 바뀌는 순간 화면 파일이 없으면 스스로 다시 연다(`HEAL`) |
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
4. 고객 도메인 서버는 Vercel 프로젝트 `gujopick-sites`(Root Directory `customer-host`)다. `main` 에 올릴 때 이 폴더가 바뀌었을 때만 새로 배포된다(`customer-host/vercel.json` 의 `ignoreCommand`). 배포 보호는 `Standard Protection` 이어야 한다. `All Deployments` 면 손님에게 Vercel 로그인 화면이 나온다

## 켜고 끄는 값 (Vercel 환경변수)
| 이름 | 하는 일 | 없을 때 |
|---|---|---|
| `NTS_SERVICE_KEY` | 입점 신청 때 국세청에 사업자번호, 대표자, 개업일을 확인한다. 공공데이터포털 ‘국세청_사업자등록정보 진위확인 및 상태조회 서비스’의 일반 인증키(Decoding) | 번호 형식만 보고 운영자가 서류로 확인 |
| `GP_MAIL_DAY` | 하루 안내 메일 한도. 80%를 쓰면 `GP_ALERT_MAIL`(기본 hello@gujopick.com)로 알린다 | 80통 |
| `GP_SITES_TOKEN`, `GP_SITES_PROJECT`, `GP_SITES_TEAM` | 사장님 도메인 연결. `customer-host` 를 따로 배포한 프로젝트와 그 열쇠 | 화면에서 도메인 연결을 보여 주지 않는다 |
| `CRON_SECRET` | 매일 도는 작업의 확인값 | `studio/cron.mjs` 가 정해진 시각에 한 번만 돌린다 |

## 베끼기 막기
`guard/` 를 본다. 배포할 때 화면 코드를 한 파일로 묶고 이름을 줄인다. 실제 플랫폼에 나가는 파일에는 거래 규칙(`makeCore`)과 예시 자료가 들어가지 않는다.
