# 구조픽 네이버 블로그

## 1. 기본 정보

관리 > 기본 설정 > 블로그 정보

| 항목 | 값 |
| --- | --- |
| 블로그명 | 구조픽 &#124; 소상공인 홈페이지 제작 |
| 별명 | 구조픽 |
| 내 블로그 주제 | 비즈니스·경제 |
| 블로그 주소 | 바꾸지 않습니다 |

블로그명 (복사용)

```
구조픽 | 소상공인 홈페이지 제작
```

소개글

```
소상공인 홈페이지를 만드는 구조픽 공식 블로그입니다. 업종만 적으면 견본이 우리 가게 화면으로 바뀌고, 고치는 것까지 0원입니다. 계속 운영할 때만 99,000원을 한 번 냅니다. 홈페이지 견본과 제작 비용, 네이버 플레이스와 검색 이야기를 올립니다. 문의 hello@gujopick.com
```

## 2. 디자인

관리 > 꾸미기 설정에서 바꿉니다. 타이틀과 버튼 다섯 개는 `design/preview-pc.png`와 같아야 합니다. 게시판 목록은 네이버 기본 모양 그대로 둡니다.

![완성 모습](https://raw.githubusercontent.com/41571306asas-afk/gujopick/naver-blog-kit/gujopick/design/preview-pc.png)

| 항목 | 값 |
| --- | --- |
| 레이아웃 | 1단 |
| 스킨 배경 | 이미지 없이 흰색 `#FFFFFF` |
| 타이틀 | 직접등록으로 `design/01-title.png` (966x440), 영역 높이 440, 블로그 제목 표시 끄기 |
| 글자색 / 강조색 | `#111827` / `#1B50D4` |
| 프로필 사진 | `design/02-profile.png` |
| 휴대폰 커버 | `design/03-mobile-cover.png`. 네이버 블로그 앱에서만 바꿀 수 있으니 PC 작업에서는 건너뛰고 보고 |
| 글 끝 배너 | `design/post-end.png`. 글을 쓸 때 맨 아래에 넣고 https://gujo.me 링크를 겁니다 |

## 3. 게시판

관리 > 메뉴·글·동영상 관리 > 블로그에서 이 순서로 만듭니다. 원래 있던 게시판과 글은 지우지 않습니다.

| 순서 | 이름 | 형식 |
| --- | --- | --- |
| 1 | 구조픽 소식 | 블로그형 |
| 2 | 홈페이지 견본 | 앨범형 |
| 3 | 만드는 방법 | 블로그형 |
| 4 | 제작 비용 | 블로그형 |
| 5 | 가게 홍보 팁 | 블로그형 |
| 6 | 구조픽 ME | 블로그형 |

## 4. 바로가기 버튼 다섯 개

꾸미기 설정 > 레이아웃·위젯 설정 > 위젯직접등록에서 아래 코드를 하나씩 등록하고, 타이틀 바로 아래에 1번부터 한 줄로 놓습니다. 그림이 안 보이면 다른 주소로 바꾸지 말고 보고합니다.

**1. 홈페이지 만들기**

```html
<a href="https://gujo.me/maker.html#/new" target="_blank"><img src="https://cdn.jsdelivr.net/gh/41571306asas-afk/gujopick@31df7358da1becb9e4bfc8f7849ca1f50cb7ac3f/gujopick/buttons/w1.png" width="170" border="0"></a>
```

**2. 견본 둘러보기**

```html
<a href="https://gujo.me/examples" target="_blank"><img src="https://cdn.jsdelivr.net/gh/41571306asas-afk/gujopick@31df7358da1becb9e4bfc8f7849ca1f50cb7ac3f/gujopick/buttons/w2.png" width="170" border="0"></a>
```

**3. 가격 보기**

```html
<a href="https://gujo.me/pricing" target="_blank"><img src="https://cdn.jsdelivr.net/gh/41571306asas-afk/gujopick@31df7358da1becb9e4bfc8f7849ca1f50cb7ac3f/gujopick/buttons/w3.png" width="170" border="0"></a>
```

**4. 구조픽 ME**

```html
<a href="https://me.gujo.me" target="_blank"><img src="https://cdn.jsdelivr.net/gh/41571306asas-afk/gujopick@31df7358da1becb9e4bfc8f7849ca1f50cb7ac3f/gujopick/buttons/w4.png" width="170" border="0"></a>
```

**5. 상담 문의**

```html
<a href="https://gujo.me/contact" target="_blank"><img src="https://cdn.jsdelivr.net/gh/41571306asas-afk/gujopick@31df7358da1becb9e4bfc8f7849ca1f50cb7ac3f/gujopick/buttons/w5.png" width="170" border="0"></a>
```

## 5. 글

`posts/1`부터 `posts/5`까지 다섯 편입니다. 폴더마다 `post.txt`(제목, 게시판, 태그, 본문)와 사진이 있습니다.

1. `post번호-0-thumb.png`를 글 맨 위에 넣고 대표 사진으로 정합니다.
2. 본문의 `[사진 파일이름]` 줄에 그 사진을 넣고 그 줄은 지웁니다.
3. `■`로 시작하는 줄은 소제목입니다. `■`를 지우고 소제목 서식을 적용합니다.
4. `post-end.png`에는 https://gujo.me 링크를 겁니다.
5. 지금은 1번 글만 넣어 **임시저장**합니다. 발행은 대표가 직접 하고, 1번 글은 공지사항으로 등록합니다. 나머지는 하루에 한 편씩 올립니다.
