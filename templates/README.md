# 홈페이지 견본 패키지

디자인은 견본이, 내용은 고객 문서가 갖습니다. 같은 견본에 어떤 업종이든 적용할 수 있고, 고객 문서에는 코드가 들어가지 않습니다.

## 폴더

```
templates/
  industries.json        업종 팩: 문구, 기본 품목, 문의 양식, 기본 사진 자리
  media/                 실제 사진과 media.json (출처, 이용 조건, 정식 화면 사용 여부)
  registry.mjs           자동 생성. 직접 고치지 않음
  <견본 id>/
    manifest.json        이름, 카테고리, 추천 업종, 썸네일, 필수 항목, 이미지 규격
    schema.json          섹션별 고객 편집 권한 (move, hide, remove, text, image, variant)
    defaults.json        섹션 구성, 기본 문구, 메뉴, 색, 글꼴
    styles/<버전>.css     디자인. 배포한 버전은 바꾸지 않음
    preview/             pc.webp, mobile.webp
    components/ assets/  특수 견본에서만 사용
```

`package.schema.json`으로 편집기에서 자동 완성을 쓸 수 있습니다. `pack.mjs`가 블록 등록부에 맞춰 다시 만듭니다.

지금 있는 견본

| id | 이름 | 구조 |
|---|---|---|
| gauge | 오늘의 값 | 품목을 고르면 옵션별 금액이 나오는 견적 우선형 |
| fork | 두 갈래 | 상품이 흐르고 큰 버튼 두 개로 나뉘는 구조 |
| mall | 새로고침 | 배너, 바로가기, 상품 카드, 시세판의 쇼핑몰형 |
| class | 첫 수업 | 과정 카드, 눌러서 고르는 상담, 빠른 메뉴 |
| wave | 물결 | 지점 버튼, 물결 배너, 둥근 카드 |
| towns | 동네마다 | 흑백 화보와 지역별 매장 카드 |
| look | 하얀 룩북 | 가운데 로고, 화보, 반반 소개 |
| margin | 여백 | 왼쪽 세로 줄, 겹쳐 넘어가는 큰 사진 |
| panels | 한 장씩 | 화면 가득한 사진과 세로 메뉴 |
| slip | 두번째전원 | 전표형. 고객 목록에서 내림 |

`base/`는 여러 스타일이 이어 쓰는 바탕입니다. CSS 첫 줄에 `/* @base base@1.0.0 */`처럼 적으면 앞에 붙습니다.

스타일마다 그릴 수 있는 섹션 모양은 `blocks.mjs`의 `STYLES`에 적습니다. 편집기, 관리자 화면, 등록 검사가 같은 목록을 씁니다.

## 견본을 추가하는 세 가지 방법

1. **관리자 화면** (`/maker-admin.html`): 기존 견본을 복제해 섹션, 문구, 권한, 사진을 바꾸고 배포합니다. 개발자가 필요 없습니다.
2. **패키지 가져오기**: `manifest`, `schema`, `defaults`를 담은 JSON을 올립니다. 승인된 섹션과 스타일만 쓸 수 있고 HTML, 스크립트, 모르는 항목이 있으면 거부합니다.
3. **저장소 등록** (새 디자인 코드가 필요한 견본): 폴더를 만들고 `node templates/pack.mjs`를 실행한 뒤 코드 검수를 거쳐 배포합니다. 새 섹션 모양은 `studio/site/blocks.mjs`에 variant로 추가하고, 새 스타일은 `STYLES`에 쓸 수 있는 모양을 적습니다.

## 버전

- 고객 홈페이지는 만들 때의 내용을 복사해 갖고, 스타일은 `mall@1.0.0`처럼 버전을 고정해 씁니다. 견본을 고치거나 지워도 바뀌지 않습니다.
- 운영에 배포한 뒤 `node templates/pack.mjs --release`를 실행하면 해당 버전이 `releases.json`에 잠깁니다. 잠긴 버전의 내용이 바뀌면 빌드가 멈춥니다.

## 사진

`media.json`의 `scope`가 `customer`면 정식 운영 화면에도 쓰고, `sample`이면 견본과 무료 체험에만 씁니다. 다른 매장의 내부 사진과 얼굴이 식별되는 사진은 `customer`로 두지 않습니다. 이름이 `cut-`으로 시작하는 사진은 실제 제품 사진에서 배경만 지운 것입니다.

## 확인

```
node templates/pack.mjs --check
node --no-warnings studio/site/test.mjs
node --no-warnings qa/maker-server.mjs 4173   # 다른 창에서: python3 qa/maker.py
```

## 운영에 켜는 순서

1. `studio/docs.sql` 적용
2. `studio/gateway.ts` 배포 (Supabase 함수 이름 `gp-studio-live`)
3. main 반영
4. 고객 도메인을 연결하려면 `customer-host` 배포와 `GP_SITES_*` 환경변수
5. 사진 30일, 문의 90일 자동 정리를 켜려면 환경변수 `CRON_SECRET`

급히 끌 때는 환경변수 `GP_TEMPLATES=disabled` 를 넣고 다시 배포합니다. 작성한 내용은 남습니다.
