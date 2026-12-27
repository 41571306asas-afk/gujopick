# 구조픽 신규 디자인 13종 · 검토용

기준 35902bc94932305c4c71bed9809dba7354794bd2. 운영 목록이나 고객 문서를 바꾸지 않는 독립 실행형 패키지 생성기입니다. 다른 담당자는 이 폴더를 수정하지 않습니다.

저장소 루트에서 Node 22 이상과 설치된 의존성, Python Playwright 및 Chromium으로 실행합니다.

```sh
node sample-packs/gpt/build.mjs
# 출력 마지막 줄의 Review root를 아래 경로로 사용
D=.gp-review-XXXXXX
python sample-packs/gpt/check.py "$D"
node sample-packs/gpt/offline.mjs "$D" Gujopick-13.html
```

브라우저를 직접 지정할 때는 CHROMIUM에 실행 파일 경로를 지정합니다. 생성한 임시 디렉터리와 출력 HTML은 커밋하지 않습니다. check.py에서 PC 및 모바일 썸네일을 작성합니다. preview/index.html은 견본 비교용입니다.

- collection.mjs에 원본 참조 주소, 예시 상호, 항목, 질문, 사진 키, 섹션 순서가 있습니다. gp-terrace는 GDWEB 28968(더샵 일산센트로)을 참고했습니다. gp-rest는 더스파 하스타의 바디 프로그램을 참고했습니다.
- layouts.mjs와 build.mjs가 임시 복사본에만 templates/<id> 규격의 manifest, schema, defaults, styles, 업종 예시와 STYLES를 추가합니다. templates/pack.mjs와 studio/site의 compose, renderPage, runtime을 재사용합니다. 예시 상호와 가격은 고객 데이터에 넣지 않습니다. 공개 설정은 false입니다.
- samples1~6.tar의 기존 이미지와 templates/media를 사용합니다. 신규 등록 사진은 sample로 제한합니다. 마사지 3종과 분양 1종은 타이포와 도형 중심이며 실사 미선정 상태입니다.
- 테스트는 공통 레이아웃과 선택 문의를 대상으로 합니다. 상담은 전송하지 않습니다. 실제 결제, 고객 도메인, 상용 배포는 하지 않습니다.
- 통합 시 업종 매칭과 실제 고객용 기본값을 검토합니다. 예시 업종을 전역에 통째로 덮어쓰지 않습니다. 지점 검색, 예약 가능 시간, 타입별 평면도 등 전용 기능과 각 견본 상세 QA는 별도 작업입니다. 공개 카탈로그, 카드, 직접 제작 연결, 배포는 통합 단계에서 처리합니다.
