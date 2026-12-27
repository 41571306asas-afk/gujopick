# 자동 제작 틀 (슈퍼카 견본)

원본 견본 코드에 고객 데이터를 끼워 고객 홈페이지를 만듭니다. 유료 API와 외부 패키지를 쓰지 않습니다.

```
node auto/build.mjs auto/clients/it49.json public/auto/it49 public/assets/index-e56e1dsf.js
```

- `build.mjs`: 원본 번들에서 슈퍼카 견본을 꺼내 글자 96곳, 필름 3편, 사진 6곳, 3D 1곳을 바꿉니다. 빠진 자리, 바뀐 원본, 원래 업종의 말이 남은 경우에는 만들지 않고 멈춥니다.
- `supercar.slots.json`: 바꿀 수 있는 글자 자리 96곳의 원본 문구
- `product3d.js`: 고객 사진을 입힌 3D 노트북. 조명, 바닥, 카메라는 원본 코드를 씁니다.
- `clients/it49.json`, `clients/it49/`: 전자마켓 데이터와 사진, 필름

사이트 전체 빌드(`node build.mjs`)가 위 명령을 실행하므로, 이 브랜치의 프리뷰 주소 `/auto/it49/`에서 결과를 볼 수 있습니다.

## 필름과 제품 사진 다시 만들기

`studio/`에 렌더러와 원본 사진이 있습니다. Python(numpy, OpenCV, Pillow), g++(AVX2), ffmpeg가 필요합니다.

```
cd auto/studio
g++ -O3 -march=native -ffast-math -fopenmp -o render/pt render/pt.cpp
python3 rect.py                      # 사진 속 화면과 키보드 면을 정면으로 펴기
python3 render/stage.py              # 배경과 바닥
python3 render/city.py               # 기판 도시
python3 render/film.py A l 97 2       # A 기판, B 제품, C 검수 / l PC, p 휴대폰 / 프레임 수 / 간격
python3 render/film.py B l 159
python3 render/film.py C l 179
python3 render/stills.py 44           # 제품 카드 사진 -> out/
python3 encode.py Al 4 ../clients/it49/film1.mp4 ../clients/it49/poster1.jpg 25   # 4: 사이 프레임을 채움
python3 encode.py Bl 1 ../clients/it49/film2.mp4 ../clients/it49/poster2.jpg 23
```

- `photo2laptop.py`는 제품 윤곽을 자동으로 찾습니다. 시험한 네 장 중 세 장만 맞았고, 이번 결과물은 `rect.py`에 손으로 다듬은 좌표를 썼습니다.
- 상판 뒷면은 사진이 없어 무늬 없는 면으로 표현했습니다.
- B와 C는 사이 프레임까지 모두 렌더링합니다. 광학 흐름으로 채우면 제품 가장자리와 격자가 일그러집니다.
- 2코어 CPU에서 프레임당 약 9~13초가 걸립니다. 고객 제품 필름(B)은 PC와 휴대폰을 합쳐 약 55분입니다.
