# 원본 화면 견본의 편집 기능

갤러리에 올라간 견본은 모두 고객이 직접 고칠 수 있어야 합니다. 편집 기능이 없는 견본이 하나라도 있으면 사이트 빌드가 멈춥니다(`originals/covered.mjs`).

## 새 시안을 등록할 때

1. 시안 파일을 평소처럼 저장소에 넣고 갤러리에 등록합니다.
2. `originals/config.mjs`의 `LIST`에 한 줄을 더합니다. `file`, `title`, `category`만 있어도 됩니다.
   ```js
   'my-shop':{file:'my-shop/index.html',title:'견본 이름',category:'업종',brand:{shop:['견본 상호']}},
   ```
3. `node originals/pack.mjs`를 실행합니다. 글자, 사진, 목록, 금액, 색을 원본 코드에서 찾아 `originals/dist/<id>.json`을 만듭니다. 시안의 코드는 바뀌지 않습니다.
4. 바뀐 `originals/` 파일을 시안과 함께 올립니다. 시안을 나중에 고쳤을 때도 3번을 다시 실행합니다. 어긋나 있으면 빌드가 멈추고 안내가 나옵니다.

섹션을 조합하는 새 구조 견본은 `templates/`에 등록하면 편집 기능이 자동으로 붙습니다.

배경색 고르기는 `:root`의 `--bg` 하나로 바탕을 칠하면 자동으로 붙습니다. 바탕색을 다른 이름이나 고정 색으로 쓰는 시안은 `studio/site/paper.mjs`에 자리를 적고, 3D나 영상이 바탕까지 이어진 시안은 같은 파일의 `WHOLE`에 적습니다. 빠지면 `tests/paper.mjs`가 빌드를 멈춥니다.

글꼴, 크기와 자리 옮기기, 구역 순서는 새 견본에도 저절로 붙습니다. 구역 순서는 큰 구역이 한 부모 안에 위아래로 놓여 있을 때 나옵니다. 옆으로 넘기는 견본은 순서가 고정됩니다. `python3 qa/extra.py my-shop`과 `python3 qa/move.py my-shop`으로 확인합니다.

## 확인

```
GP_PUBLIC=<빌드 결과 폴더> node --no-warnings qa/maker-server.mjs 4173
python3 qa/originals.py my-shop      # 만들기, 문구, 목록, 사진, 색, 게시, 손님 화면, 문의함
node --no-warnings originals/test.mjs
```

견본 고르기 화면의 그림은 `qa/originals-server.mjs`를 켠 뒤 `python3 originals/thumbs.py my-shop`으로 만듭니다.
스크립트가 덮어써서 고쳐도 보이지 않는 글자는 `python3 originals/trace.py my-shop`이 찾아 편집 칸에서 뺍니다.

## 3D 입체 견본

- 원본 코드와 카메라, 조명, 움직임은 그대로 두고 글자, 사진, 3D에 들어가는 값만 바꿉니다. 설정에 `d3:1`을 적습니다.
- 필름은 업종마다 한 벌만 만들어 함께 씁니다(`originals/static/velora/device`). 고객별로 새로 만들지 않습니다.
- 제품은 고객이 올린 사진 한 장으로 만듭니다. 목록 설정에 `laptop:1`을 적으면 편집기에 "노트북 사진으로 3D 만들기"가 나옵니다. 계산은 고객 브라우저에서 하므로 비용이 없습니다.
- `velora/make.mjs`는 슈퍼카 원본에서 자동차용과 전자제품용 두 벌을, `dealer/make.mjs`는 중고차 전시관의 고객용 한 벌을 만듭니다.
- 3D 모델 출처 문구는 지우지 않습니다(`keep`).

## 지키는 것

- 고객 화면은 만들 때의 묶음을 계속 씁니다. `originals/static`의 `order-*`, `showroom-*` 옛 파일은 지우지 않습니다.
- 고객 문서에는 바뀐 값만 저장하고, 견본에 없는 자리와 모양이 다른 값은 서버가 버립니다. 고객이 넣은 코드는 글자로만 나옵니다.

## 결제하는 디자인
상품, 이용권, 숙소처럼 손님이 돈을 내는 디자인은 결제까지 이어져야 합니다. `shop/README.md` 의 "새 디자인을 등록할 때"를 따라 주세요.
