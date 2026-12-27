# 구조픽 견본 32종 연결 문서

작성 2026-12-28. 기준 브랜치 `main` 4d08665.

견본 디자인과 인터랙션은 Claude, 자동화 엔진·편집기·관리자·DB·결제·주소 발급·통합은 Codex가 맡는다. 이 브랜치는 데이터 정의와 문서만 더한다. 견본 원본, 서버 코드, DB, 빌드 설정은 건드리지 않았다.

## 먼저 결정할 것

1. **공통 엔진을 하나로 정하기.** 두 브랜치가 같은 지점(0739e55)에서 갈라져 서로 다른 견본 규격을 만들었다. 비교와 권장안은 [COMPAT.md](COMPAT.md)의 1번.
2. **고유 연출이 있는 견본은 원본 그대로 실행하기.** 지금 엔진은 원본 화면에서 글자와 사진을 갈아 끼우면서 일부 연출과 계산을 지운다. 아래 "연결 방식"이 대안이다.

## 폴더

| 파일 | 내용 |
|---|---|
| `samples/<id>.json` | 견본마다 하나. 바꿀 수 있는 데이터의 현재 값과 원본 위치 |
| `samples/_shop.json` | 의류 6종이 같이 쓰는 쇼핑몰 화면의 문구, 사이즈, 치수표 |
| `samples/_files.json` | 저장소 안 견본 사진과 영상의 크기 |
| `interactions.json` | 고유 인터랙션 70개: 하는 일, 필요한 데이터, 핵심 코드, 제약 |
| [SAMPLES.md](SAMPLES.md) | 32종 요약표. 데이터에서 자동으로 만든다 |
| [COMPAT.md](COMPAT.md) | 기존 두 브랜치와 부딪히는 곳, 공통 시스템에 필요한 변경 |
| `tools/extract.py` | 원본에서 `samples/`를 다시 뽑는다 |
| `tools/check.mjs` | 데이터와 원본이 맞는지, 고유 연출이 남아 있는지 검사 |
| `tools/summary.mjs` | `SAMPLES.md`를 만든다 |

## 견본 데이터 읽는 법

| 항목 | 내용 |
|---|---|
| `source` | 원본 파일. `kind`가 `html`이면 저장소 파일 하나, `component`는 신청 페이지 묶음 안의 화면, `html-in-bundle`은 묶음 안에 문자열로 든 HTML, `app`은 3D 전시관 |
| `business` | 원본에서 찾은 사업자 정보. 비어 있는 항목은 원본에 자리가 없다는 뜻이다 |
| `theme`, `palette` | 색 변수와 자주 쓰는 색값. 의류 6종은 `--sb`(배경)와 `--sa`(강조)만 정하면 `wear/theme.js`의 `GPT.set(배경, 강조)`가 나머지 색을 맞춘다 |
| `text` | 문구. `key`는 고정 이름, `at`은 원본 위치(CSS 경로). `ui: true`는 단추나 메뉴. `used: false`는 데이터에는 있지만 화면에 나오지 않는 문구라 편집기에 띄우지 않는다 |
| `fixedText` | 화면 코드 안에 박힌 문구. 고객이 바꾸려면 밖으로 빼야 한다. `hidden`은 화면 낭독용 |
| `images` | `mobile`, `pc`는 실제 표시 크기(412px, 1440px 화면에서 잰 값). `replace`가 `set`이면 묶음째 교체, `fixed`면 고객 교체 불가, 없으면 한 장씩 교체 가능. `src`의 `${i}`는 번호가 붙는 파일 |
| `videos` | 영상과 세로·가로 파일 |
| `collections` | 상품, 객실, 매물, 후기 같은 목록. `rows`는 현재 값, `columns`는 이름 없는 배열의 칸 설명, `alsoInHtml`은 같은 이름이 HTML에도 따로 적힌 횟수 |
| `rules` | 계산에 쓰는 숫자(주말 요금, 인원 추가, 옵션). 코드 안에 흩어져 있다 |
| `interactions` | 고유 인터랙션. `needs`는 필요한 데이터, `code`는 사라지면 안 되는 핵심 코드, `limits`는 제약 |

`max`는 현재 글자 수의 1.25배로 계산한 제안값이다. 긴 글자를 넣어 화면을 확인한 값이 아니다.

`rows`의 상품, 가격, 후기, 사업자 정보는 모두 예시다. **고객 사이트에 그대로 내보내지 않는다.** 고객이 입력하지 않은 후기, 평점, 수상, 재고, 대기 번호는 숨긴다.

## 연결 방식 (제안)

견본 HTML을 고쳐 쓰지 않고 그대로 띄우고, 고객 데이터만 앞에 넣는다.

```html
<script type="application/json" id="gp-content">{ "v": 1, "sample": "bike", ... }</script>
```

```json
{
  "v": 1,
  "sample": "bike",
  "business": {"shop": "", "owner": "", "registration": "", "phone": "", "address": "", "hours": "", "closed": "", "kakao": ""},
  "theme": {"background": "#ffffff", "accent": "#c4281a"},
  "text": {"hero.title": "시동부터\n걸어 보세요"},
  "images": {"check.image6": {"src": "/image/abc", "alt": ""}},
  "lists": {"BIKES": []},
  "rules": {},
  "hide": ["reviews"]
}
```

- `text`, `images`, `lists`의 이름은 `samples/<id>.json`의 `key`와 같다.
- 값이 없으면 견본 기본값을 쓴다. `gp-content`가 아예 없으면 지금 견본과 똑같이 보인다.
- 견본은 이 데이터를 글자로만 넣고 HTML로 해석하지 않는다.
- 저장, 권한, 게시, 결제, 접수는 전부 공통 시스템이 맡는다. 견본은 읽기만 한다.
- 주문, 예약, 문의 단추는 견본이 `gp:action` 이벤트로 알리고 공통 시스템이 처리한다.

```js
dispatchEvent(new CustomEvent('gp:action', {detail: {type: 'order' | 'booking' | 'inquiry' | 'call', items: [], form: {}}}))
```

**견본 쪽에서 할 일(Claude):** 32종이 `gp-content`를 읽고 `gp:action`을 보내도록 고친다. 규격이 확정되면 시작한다. 이 브랜치에는 들어 있지 않다.

**공통 시스템에서 할 일(Codex):** COMPAT.md의 3번.

## 검사

```
node design/tools/check.mjs
node design/tools/check.mjs --built public
node design/tools/check.mjs --page 만든파일.html --sample bike
```

마지막 줄은 엔진이 만든 고객 페이지에 고유 연출의 핵심 코드가 남아 있는지 본다. 코드가 있는지만 보는 검사라서, 화면이 실제로 움직이는지는 브라우저로 따로 확인해야 한다.

화면형 견본의 묶음 파일 이름(`index-….js`)은 빌드할 때마다 바뀔 수 있다. 검사 도구는 내용을 보고 찾는다.

원본을 고친 뒤에는 `node build.mjs`, `python3 design/tools/extract.py`, `node design/tools/summary.mjs` 순서로 데이터를 다시 만든다.
