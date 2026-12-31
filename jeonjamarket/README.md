# 전자마켓 네이버 블로그

## 1. 기본 정보

관리 > 기본 설정 > 블로그 정보

| 항목 | 값 |
| --- | --- |
| 블로그명 | 전자마켓 &#124; 중고 노트북·맥북 매입 |
| 별명 | 전자마켓 |
| 내 블로그 주제 | IT·컴퓨터 |
| 블로그 주소 | 바꾸지 않습니다 |

블로그명 (복사용)

```
전자마켓 | 중고 노트북·맥북 매입
```

소개글

```
중고 노트북과 맥북을 사는 전자마켓 공식 블로그입니다. it49.kr에 모델명을 넣으면 오늘 매입가가 바로 나옵니다. 퀵은 전국 어디든 무료로 받으러 가고, 서울·경기·인천은 당일 출장도 갑니다. 매입을 확정하면 당일 입금이 원칙입니다. 지점은 강남, 수원역, 배곧, 청라, 계양에 있습니다. 상담 0507-1389-0907, 연중무휴 24시간
```

## 2. 디자인

관리 > 꾸미기 설정에서 바꿉니다. 타이틀과 버튼 다섯 개는 `design/preview-pc.png`와 같아야 합니다. 게시판 목록은 네이버 기본 모양 그대로 둡니다.

![완성 모습](https://raw.githubusercontent.com/41571306asas-afk/gujopick/naver-blog-kit/jeonjamarket/design/preview-pc.png)

| 항목 | 값 |
| --- | --- |
| 레이아웃 | 1단 |
| 스킨 배경 | 이미지 없이 흰색 `#FFFFFF` |
| 타이틀 | 직접등록으로 `design/01-title.png` (966x440), 영역 높이 440, 블로그 제목 표시 끄기 |
| 글자색 / 강조색 | `#0E0F11` / `#86D400` |
| 프로필 사진 | `design/02-profile.png` |
| 휴대폰 커버 | `design/03-mobile-cover.png`. 네이버 블로그 앱에서만 바꿀 수 있으니 PC 작업에서는 건너뛰고 보고 |
| 글 끝 배너 | `design/post-end.png`. 글을 쓸 때 맨 아래에 넣고 https://it49.kr 링크를 겁니다 |

로고 규칙: 로고(jeonja market)와 심볼(동그란 j)을 나란히 붙여 쓰지 않습니다. 형광 라임 `#D6FF3D`는 버튼과 배너 바탕에만 쓰고 흰 바탕의 글자색으로는 쓰지 않습니다.

## 3. 게시판

관리 > 메뉴·글·동영상 관리 > 블로그에서 이 순서로 만듭니다. **원래 있던 게시판과 글은 지우거나 옮기지 말고**, 이름이 겹치는 게시판이 있으면 목록을 캡처해 먼저 보고합니다. 블로그를 열면 처음 보이는 대표 게시판은 '노트북 매입'으로 합니다.

| 순서 | 이름 | 형식 | 올릴 글 |
| --- | --- | --- | --- |
| 1 | 전자마켓 소식 | 블로그형 | 영업 안내와 공지 |
| 2 | 노트북 매입 | 블로그형 | 그램, 갤럭시북, 게이밍, 미개봉 |
| 3 | 맥북 매입 | 블로그형 | 맥북에어, 맥북프로, 아이맥 |
| 4 | 휴대폰·태블릿 매입 | 블로그형 | 아이폰, 갤럭시, 아이패드, 워치 |
| 5 | 데스크탑 매입 | 블로그형 | 조립PC, 게임기 |
| 6 | 매입 사례 | 앨범형 | 실제 매입한 제품 사진 |
| 7 | 회사·학교 대량 매입 | 블로그형 | 여러 대를 한 번에 처분할 때 |
| 8 | 팔기 전에 | 블로그형 | 초기화, 모델명 확인, 포장 |

## 4. 바로가기 버튼 다섯 개

꾸미기 설정 > 레이아웃·위젯 설정 > 위젯직접등록에서 아래 코드를 하나씩 등록하고, 타이틀 바로 아래에 1번부터 한 줄로 놓습니다. 그림이 안 보이면 다른 주소로 바꾸지 말고 보고합니다.

**1. 매입가 조회**

```html
<a href="https://it49.kr/bbs/write0.php?bo_table=sell" target="_blank"><img src="https://cdn.jsdelivr.net/gh/41571306asas-afk/gujopick@31df7358da1becb9e4bfc8f7849ca1f50cb7ac3f/jeonjamarket/buttons/w1.png" width="170" border="0"></a>
```

**2. 매입 시세표**

```html
<a href="https://it49.kr/sise/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/41571306asas-afk/gujopick@31df7358da1becb9e4bfc8f7849ca1f50cb7ac3f/jeonjamarket/buttons/w2.png" width="170" border="0"></a>
```

**3. 카톡 상담**

```html
<a href="https://pf.kakao.com/_NfUJj" target="_blank"><img src="https://cdn.jsdelivr.net/gh/41571306asas-afk/gujopick@31df7358da1becb9e4bfc8f7849ca1f50cb7ac3f/jeonjamarket/buttons/w3.png" width="170" border="0"></a>
```

**4. 지점 안내**

```html
<a href="https://it49.kr/bbs/board.php?bo_table=team" target="_blank"><img src="https://cdn.jsdelivr.net/gh/41571306asas-afk/gujopick@31df7358da1becb9e4bfc8f7849ca1f50cb7ac3f/jeonjamarket/buttons/w4.png" width="170" border="0"></a>
```

**5. 매입 사례**

```html
<a href="https://it49.kr/bbs/board.php?bo_table=review" target="_blank"><img src="https://cdn.jsdelivr.net/gh/41571306asas-afk/gujopick@31df7358da1becb9e4bfc8f7849ca1f50cb7ac3f/jeonjamarket/buttons/w5.png" width="170" border="0"></a>
```

## 글

첫 글은 아직 없습니다. 임의로 쓰거나 올리지 않습니다.
