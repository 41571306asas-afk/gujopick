// 처음 열었을 때 보이는 예시 자료. 업체, 이름, 값, 후기는 모두 지어낸 것이다. sample 표시가 붙은 것은 화면에 예시라고 적는다.
const H = 36e5, D = 24 * H, P = n => ({ src: `img/${n}.webp` })
const PEOPLE = [['u1', '김서연'], ['u2', '박진우'], ['u3', '이하은'], ['u4', '최민재'], ['u5', '정유진'], ['u6', '한지우'], ['u7', '윤가람'], ['u8', '장민서']]
export function seed(K, now = Date.now()) {
  const T = { members: {}, vendors: {}, requests: {}, quotes: {}, deals: {}, rooms: {}, reviews: {}, posts: {}, items: {}, carts: {}, notices: {}, reports: {}, msgs: {}, likes: {}, comments: {}, asks: {}, news: {}, bills: {}, biz: {}, conf: {} }
  for (const [id, name] of PEOPLE) T.members[id] = { id, name, phone: '01000000000', scraps: [], at: now - 40 * D }
  T.members.me = { id: 'me', name: '이민지', phone: '01012345678', scraps: [], car: null, at: now }
  let n = 0; const id = p => p + (++n).toString(36)
  const vendor = (id, name, region, fields, photo, years, km, about, tags = [], prices = []) => { T.vendors[id] = { id, owner: '', name, ceo: '', biz: '', phone: '02-000-0000', region, fields: fields === '*' ? K.fields.map(f => f.id) : fields.split(' '), photo: P(photo), years, km, about, tags, prices: prices.map(([field, n, p, size = '']) => ({ id: field + '-' + n.replace(/[^가-힣A-Za-z0-9]/g, '') + size, field, n, p, size })), state: 'ok', at: now - 200 * D, sample: true, seats: 2 } }
  const done = (v, u, field, title, price, stars, t, photo, ago, more = {}) => { const d = id('d'), type = more.item ? (K.gig ? 'gig' : 'goods') : Object.keys(K.flows)[0] === 'goods' ? 'quote' : Object.keys(K.flows)[0]; T.deals[d] = { id: d, type, user: u, vendor: v, title, field, photo: P(photo), price, first: price, fee: Math.round(price * K.fee / 100), step: K.flows[type].length, state: 'done', at: now - (ago + 2) * D, doneAt: now - ago * D, data: {}, log: [], shots: [], sample: true, ...(more.item ? { item: more.item, lines: [{ item: more.item, n: title, p: price, q: 1 }] } : {}) }; const r = id('r'); T.reviews[r] = { id: r, deal: d, user: u, vendor: v, field, item: more.item || '', title, price, gain: more.gain || 0, same: !more.cut, photo: P(photo), stars, t, photos: [], reply: more.reply || '', at: now - ago * D - 3 * H, sample: true } }
  const req = (u, field, a, photo, mins, quotes = [], photos) => { const r = id('q'); T.requests[r] = { id: r, user: u, field, title: K.titleOf(a, K.fields.find(f => f.id === field)), a, photos: (photos || [photo]).filter(Boolean).map(P), region: a.region || '', state: 'open', n: quotes.length, to: '', at: now - mins * 6e4, until: now - mins * 6e4 + 48 * H, sample: true }; for (const [v, price, note, x] of quotes) { const q = id('b'); T.quotes[q] = { id: q, req: r, vendor: v, state: 'sent', price, note, x, at: now - mins * 3e4, edits: 0 } } return r }
  const item = (id, v, field, name, price, was, photos, desc, more = {}) => { T.items[id] = { id, vendor: v, type: K.gig ? 'gig' : 'goods', field, name, price, was, stock: K.gig ? null : more.stock ?? 30, photos: photos.split(' ').map(P), desc, words: more.words || '', at: now - (more.ago || 20) * D, sold: more.sold || 0, until: more.deal ? now + more.deal * H : 0, fit: more.fit, opts: more.opts, packs: more.packs, sample: true } }
  const post = (type, by, title, t, photos, more = {}) => { const p = id('p'); T.posts[p] = { id: p, type, user: by[0] === 'u' ? by : '', vendor: by[0] === 'v' ? by : '', title, t, photos: photos ? photos.split(' ').map(P) : [], field: '', region: '', size: '', car: '', tags: [], comments: [], at: now - (more.ago || 3) * D, sample: true, ...more, likes: PEOPLE.slice(0, more.like || 0).map(p => p[0]) }; return p }
  SEED[K.id]({ T, vendor, done, req, item, post, now, D, H })
  return fit(T)
}
// 엔진(core.js)이 저장하는 모양으로 맞춘다: 숫자는 줄마다 세어 두고, 댓글은 따로, 견적과 후기는 정해진 이름으로
function fit(T) {
  const re = (t, f) => { const o = {}; for (const x of Object.values(T[t] || {})) { x.id = f(x); o[x.id] = x } T[t] = o }
  for (const v of Object.values(T.vendors)) { v.stat = { sum: 0, n: 0, done: 0 }; v.areas = []; v.shipFee = 3000; v.shipFree = 50000 }
  for (const i of Object.values(T.items)) i.stat = { sum: 0, n: 0 }
  for (const d of Object.values(T.deals)) { if (T.vendors[d.vendor]) T.vendors[d.vendor].stat.done++; d.up = d.doneAt || d.at; d.m = new Date((d.doneAt || d.at) + 324e5).toISOString().slice(0, 7) }
  re('reviews', r => r.deal || r.id); for (const r of Object.values(T.reviews)) for (const x of [T.vendors[r.vendor], T.items[r.item]]) if (x) { x.stat.sum += r.stars; x.stat.n++ }
  for (const q of Object.values(T.quotes)) q.user = T.requests[q.req]?.user; re('quotes', q => q.req + '-' + q.vendor)
  T.comments = {}; for (const p of Object.values(T.posts)) { for (const [n, x] of (p.comments || []).entries()) T.comments[p.id + n] = { ...x, id: p.id + n, post: p.id }; p.comments = (p.comments || []).length; p.likes = p.likes?.length || 0; p.tagi = (p.tags || []).map(t => t.item) }
  return T
}
const SEED = {
  worth({ vendor, done, req }) {
    vendor('vme', '두손명품', '서울 송파구', '*', 'bag_black', 12, 6.4, '잠실에서 12년째 명품을 사고 있어요. 보증서가 없어도 봐 드려요.', ['보증서 없어도'])
    vendor('v1', '사계명품', '서울 강남구', '*', 'bag_red', 18, 2.1, '압구정 매장에서 바로 확인하고 그 자리에서 입금해요.', ['당일 입금', '퀵 무료'])
    vendor('v2', '바른감정', '서울 마포구', 'bag wallet shoes etc', 'bag_green', 7, 9.8, '감정사 두 명이 같이 보고 값을 정해요.', ['감정사 두 명'])
    vendor('v3', '시계방 오후', '서울 강남구', 'watch jewel', 'watch_gold', 21, 3.3, '시계와 주얼리만 봐요. 오래된 모델도 값을 알아요.', ['시계 전문'])
    vendor('v4', '명품창고', '경기 성남시', '*', 'bag_green', 9, 17.2, '택배로 보내면 당일에 확인하고 사진으로 알려 드려요.', ['택배 무료'])
    vendor('v5', '오래된장', '서울 성동구', 'bag wear wallet shoes', 'coat', 15, 1.4, '옛날 가방과 옷을 좋아해요. 낡아도 물어보세요.', ['빈티지'])
    done('v1', 'u1', 'bag', '플랩백 미디움 블랙', 3420000, 5, '다섯 곳에서 값을 받았는데 차이가 커서 놀랐어요. 매장 가서 10분 만에 입금받았어요.', 'bag_green', 1, { gain: 410000, reply: '상태가 정말 좋았어요. 감사합니다.' })
    done('v3', 'u2', 'watch', '크로노그래프 42mm 블루', 5160000, 5, '퀵으로 보냈고 부른 값 그대로 들어왔어요.', 'watch_blue', 2, { gain: 620000 })
    done('v2', 'u3', 'bag', '탑핸들백 레드 스몰', 1810000, 5, '모서리 까짐을 미리 적어서 깎이지 않았어요.', 'bag_red', 3, { gain: 230000 })
    done('v3', 'u5', 'jewel', '진주 목걸이 43cm', 760000, 4, '생각보다 조금 낮았지만 설명을 잘해 주셨어요.', 'pearl', 5, { gain: 90000 })
    done('v5', 'u4', 'wear', '카멜 핸드메이드 코트', 340000, 5, '옷은 안 받는 데가 많은데 여기는 바로 봐 주셨어요.', 'coat', 6, { gain: 80000 })
    done('v4', 'u6', 'jewel', '다이아 반지 0.5캐럿', 1280000, 5, '택배로 보내고 당일 저녁에 입금됐어요.', 'ring', 8, { gain: 150000 })
    done('vme', 'u7', 'bag', '보스턴백 블랙', 1890000, 5, '보증서가 없었는데도 제대로 봐 주셨어요.', 'bag_black', 9, { gain: 170000 })
    req('u3', 'bag', { name: '레더 사첼 미니 그레이', state: '거의 새것', bought: '작년', parts: ['보증서', '더스트백'], region: '서울 강남구' }, 'bag_grey', 7, [['v1', 2320000, '보증서가 있어서 높게 불렀어요.', { way: '퀵, 방문, 택배 모두', pay: '확인하고 바로' }], ['v4', 2150000, '', { way: '택배만', pay: '당일' }]], ['bag_grey', 'bag_pink'])
    req('u5', 'wallet', { name: '가죽 반지갑 브라운', state: '쓴 티가 나요', bought: '2~3년 전', parts: [], region: '서울 마포구' }, 'wallet', 22)
    req('u8', 'shoes', { name: '플라워 힐 240', state: '새것', bought: '올해', parts: ['상자', '영수증'], region: '서울 성동구' }, 'heels', 41, [['v5', 98000, '', { way: '방문만', pay: '확인하고 바로' }]])
    req('u2', 'watch', { name: '콤비 데이트 36mm', state: '쓴 티가 나요', bought: '4년 넘음', parts: ['보증서', '상자'], region: '경기 성남시' }, 'watch_gold', 75, [['v3', 11800000, '같은 모델을 어제도 샀어요.', { way: '퀵, 방문, 택배 모두', pay: '확인하고 바로' }]])
    req('u6', 'etc', { name: '웨이페어러 선글라스', state: '거의 새것', bought: '올해', parts: ['상자'], region: '인천 연수구' }, 'sunglass', 118)
    req('u4', 'bag', { name: '라탄 탑핸들백 오렌지', state: '거의 새것', bought: '작년', parts: ['더스트백'], region: '부산 해운대구' }, 'bag_orange', 190, [['v2', 1040000, '', { way: '택배만', pay: '다음 날' }]])
  },
  dent({ vendor, done, req }) {
    const oil = (a, b) => [['oil', '합성유 5W30, 필터까지', a], ['battery', '배터리 80A 교체', b], ['tire', '타이어 한 짝, 17인치', b + 12000]]
    vendor('vme', '바로덴트', '경기 김포시', 'body oil battery tire', 'car_dent', 11, 5.8, '도색 없이 당겨서 펴는 걸 먼저 해 봐요.', ['덴트 전문'], oil(68000, 98000))
    vendor('v1', '형제판금', '서울 강남구', 'body', 'car_sand', 24, 3.2, '형제 둘이 손으로 갈아서 펴요. 24년째 같은 자리예요.', ['손으로 폄', '차 가지러 감'])
    vendor('v2', '광나는집', '서울 마포구', 'body', 'car_polish', 9, 4.1, '한 판을 다 칠하고 광택까지 내요.', ['2년 보증'])
    vendor('v3', '새벽정비', '서울 성동구', 'body oil battery tire', 'bonnet', 6, 7.7, '새벽 6시에 문 열어요. 출근 전에 맡기세요.', ['새벽 6시'], oil(72000, 105000))
    vendor('v4', '타이어 정류장', '인천 연수구', 'oil battery tire', 'tyre', 14, 9.3, '기다리는 동안 끝나요. 휠 얼라인먼트도 봐요.', ['40분 완료'], [['tire', '타이어 한 짝, 17인치', 98000], ['tire', '타이어 한 짝, 19인치', 168000], ['oil', '합성유 5W30, 필터까지', 65000], ['battery', '배터리 80A 교체', 99000]])
    done('v1', 'u2', 'body', '아반떼 2020 뒤 휀다', 280000, 5, '평균보다 싸게 했는데 어디였는지 못 찾겠어요. 사진을 중간중간 올려 주셔서 좋았어요.', 'car_fixed', 1, { gain: 90000 })
    done('v2', 'u4', 'body', 'K5 2022 앞문', 420000, 5, '새 차라 한 판을 다 칠했어요. 색 차이가 없어요.', 'car_polish', 3, { gain: 60000, reply: '색은 햇빛에서 맞춰 봤어요.' })
    done('v3', 'u1', 'body', '모닝 2019 앞범퍼', 160000, 4, '하루 만에 끝났어요. 빌려주는 차는 유료였어요.', 'car_sand', 5, { gain: 40000 })
    done('vme', 'u6', 'body', '쏘렌토 2021 뒷문', 120000, 5, '도색 없이 펴 주셔서 돈이 덜 들었어요.', 'car_dent', 7, { gain: 110000 })
    req('u5', 'body', { panel: ['뒤 휀다 오른쪽'], car: '그랜저 2019', how: '긁혔어요', pay: '내 돈으로', want: ['빌려주는 차'], region: '서울 마포구' }, 'car_scratch', 14, [['v1', 270000, '부분 도색으로 될 것 같아요.', { days: '이틀', rent: '무료', as: '1년' }]])
    req('u7', 'body', { panel: ['뒤 범퍼', '뒤 휀다 왼쪽'], car: '투싼 2022', how: '찌그러졌어요', pay: '보험으로', want: ['차 가지러 와 주세요'], region: '인천 연수구' }, 'car_sand', 52)
  },
  skill({ vendor, done, req, item }) {
    const V = [['vme', '불씨공방', 'logo draw', 'lg_onsot', 6, '식당 로고를 많이 그려요. 간판에 올렸을 때를 먼저 생각해요.', ['간판까지']], ['v1', '굵은선', 'logo', 'lg_bullfit', 9, '굵고 오래 가는 로고를 그려요.', ['답장 빠름']], ['v2', '금박집', 'logo draw', 'lg_hongyeon', 12, '전통 무늬와 한글 로고를 해요.', []], ['v3', '첫화면', 'web', 'wb_table', 7, '작은 가게 홈페이지를 일주일 안에 만들어요.', ['주소 연결까지']], ['v4', '접시빛', 'food shoot', 'fd_sushi_after', 5, '휴대폰으로 찍은 메뉴 사진도 살려 드려요.', ['하루 완성']], ['v5', '컷과 컷', 'video voice', 'video', 8, '가게 소개 영상과 릴스를 편집해요.', []], ['v6', '숫자읽기', 'ads', 'chart', 10, '광고비가 어디로 새는지 찾아 드려요.', []]]
    for (const [i, n, f, p, y, a, t] of V) vendor(i, n, '온라인', f, p, y, 0, a, t)
    const g = (id, v, f, n, ph, desc, b, s, h, more) => item(id, v, f, n, b[0], 0, ph, desc, { ...more, stock: null, packs: [b, s, h].map((x, i) => ({ n: ['기본', '표준', '고급'][i], p: x[0], d: x[1], f: x[2], t: x[3] })) })
    g('g1', 'vme', 'logo', '밥집, 술집 로고 그려 드려요', 'lg_onsot lg_barrel lg_yeou', '가게 이름과 파는 음식, 좋아하는 간판을 알려 주시면 세 가지로 그려 드려요. 고른 하나를 간판, 메뉴판, 배달앱 크기로 다듬어 드립니다.', [150000, 5, 2, '로고 1안, PNG'], [280000, 7, 3, '로고 3안, 원본 파일까지'], [450000, 10, 5, '로고 3안, 간판과 메뉴판 적용까지'], { sold: 14 })
    g('g2', 'v1', 'logo', '헬스장, 운동 브랜드 로고', 'lg_bullfit lg_him id_bullfit', '멀리서 봐도 힘이 느껴지는 로고를 그려요. 옷과 텀블러에 찍었을 때 모습까지 보여 드려요.', [240000, 6, 3, '로고 2안, PNG와 SVG'], [390000, 9, 4, '로고 3안, 원본 파일까지'], [690000, 14, 6, '로고와 옷, 가방 적용까지'], { sold: 22 })
    g('g3', 'v2', 'logo', '한글과 전통 무늬 로고', 'lg_hongyeon lg_taegun lg_limit', '금박과 전통 무늬를 쓰는 로고예요. 중식당, 한식당, 전통주 브랜드에서 많이 찾아요.', [320000, 8, 2, '로고 1안, 금박 시안'], [520000, 12, 3, '로고 2안, 원본 파일까지'], [880000, 20, 5, '로고와 포장지까지'], { sold: 9 })
    g('g4', 'v3', 'web', '작은 가게 홈페이지, 일주일 완성', 'wb_table wb_cupful wb_sunlit', '사진 다섯 장과 전화번호만 주세요. 메뉴, 오시는 길, 예약 단추까지 넣어 드려요.', [290000, 5, 2, '한 장짜리 홈페이지'], [490000, 7, 3, '네 장, 주소 연결까지'], [890000, 14, 5, '예약과 결제 연결까지'], { sold: 31 })
    g('g5', 'v4', 'food', '메뉴 사진 맛있게 고쳐 드려요', 'fd_burger_after fd_burger_before fd_pasta_after', '휴대폰으로 찍은 사진을 보내 주세요. 빛과 색을 고치고 접시 둘레를 정리해요. 없는 재료를 넣지는 않아요.', [29000, 1, 1, '사진 1장'], [99000, 2, 2, '사진 5장'], [180000, 3, 3, '사진 12장'], { sold: 64 })
    g('g6', 'v4', 'food', '배달앱 대표 사진 세트', 'fd_sushi_after fd_cake_after fd_chicken_after', '배달앱 크기에 맞춰 잘라서 드려요.', [59000, 2, 1, '대표 사진 3장'], [119000, 3, 2, '대표 사진 7장'], [210000, 5, 3, '전 메뉴 20장까지'], { sold: 27 })
    g('g7', 'v5', 'video', '가게 소개 릴스 편집', 'video camera mic', '찍어 둔 영상을 보내 주시면 30초로 줄이고 자막과 음악을 넣어요.', [70000, 2, 1, '30초 1편'], [190000, 5, 2, '30초 3편'], [420000, 10, 3, '한 달 8편'], { sold: 18 })
    g('g8', 'v5', 'voice', '매장 안내 방송 녹음', 'mic', '차분한 목소리로 안내 방송과 전화 연결음을 녹음해요.', [40000, 2, 1, '30초 이내'], [80000, 3, 2, '2분 이내'], [150000, 5, 3, '5분 이내, 두 목소리'], { sold: 7 })
    g('g9', 'v6', 'ads', '동네 가게 광고비 점검', 'chart', '지금 쓰는 광고를 같이 보고 빼도 되는 것부터 알려 드려요.', [90000, 3, 1, '점검 보고서'], [250000, 7, 2, '점검과 한 달 계획'], [600000, 30, 4, '한 달 같이 운영'], { sold: 11 })
    g('g10', 'v2', 'draw', '메뉴판에 넣을 그림', 'brush', '붓으로 그린 음식 그림을 스캔해서 드려요.', [60000, 4, 1, '그림 1점'], [160000, 7, 2, '그림 3점'], [380000, 14, 3, '메뉴 전체 10점'], { sold: 5 })
    done('vme', 'u1', 'logo', '밥집, 술집 로고 그려 드려요', 280000, 5, '간판집에 파일을 그대로 넘겼는데 한 번에 됐어요.', 'lg_onsot', 2, { item: 'g1' })
    done('v1', 'u4', 'logo', '헬스장, 운동 브랜드 로고', 390000, 5, '시안 세 개가 다 달라서 고르기 좋았어요.', 'lg_bullfit', 3, { item: 'g2', reply: '운동하는 분들이 좋아하실 거예요.' })
    done('v3', 'u3', 'web', '작은 가게 홈페이지, 일주일 완성', 490000, 5, '엿새 만에 받았고 예약이 바로 들어왔어요.', 'wb_table', 4, { item: 'g4' })
    done('v3', 'u6', 'web', '작은 가게 홈페이지, 일주일 완성', 290000, 4, '사진을 더 드렸어야 했는데 그래도 깔끔해요.', 'wb_cupful', 11, { item: 'g4' })
    done('v4', 'u5', 'food', '메뉴 사진 맛있게 고쳐 드려요', 99000, 5, '없는 재료를 넣지 않고 색만 살려 주셔서 믿음이 가요.', 'fd_burger_after', 1, { item: 'g5' })
    done('v4', 'u7', 'food', '메뉴 사진 맛있게 고쳐 드려요', 29000, 5, '하루도 안 걸렸어요.', 'fd_pasta_after', 6, { item: 'g5' })
    done('v5', 'u2', 'video', '가게 소개 릴스 편집', 190000, 4, '자막 글씨를 한 번 바꿔 달라고 했는데 바로 해 주셨어요.', 'video', 9, { item: 'g7' })
    req('u8', 'logo', { what: '빵집 로고와 봉투', detail: '동네 작은 빵집이에요. 손으로 쓴 느낌이면 좋겠고 봉투에 한 가지 색으로 찍을 거예요.', budget: '30만~50만원', due: '보름 안' }, 'fd_cake_after', 35, [['v1', 390000, '봉투 인쇄용 파일까지 드릴게요.', { days: '일주일', fix: '3번' }]])
  },
  hand({ vendor, done, req, post }) {
    vendor('vme', '반짝청소', '서울 송파구', 'clean', 'spray', 8, 3.1, '두 명이 가서 네 시간 안에 끝내요. 곰팡이 제거도 해요.', ['두 명이 감'])
    vendor('v1', '맑은날 청소', '서울 강남구', 'clean', 'bath', 5, 2.4, '세제 냄새가 남지 않게 마무리해요.', ['아이 있는 집'])
    vendor('v2', '한짐이사', '서울 마포구', 'move', 'boxes', 11, 5.2, '원룸 이사만 천 번 넘게 했어요. 트럭 한 대, 두 사람이 가요.', ['주말 가능'])
    vendor('v3', '벽과 붓', '서울 성동구', 'paint', 'paint', 16, 6.6, '냄새 없는 페인트만 써요.', ['친환경 페인트'])
    vendor('v4', '고침이 아저씨', '서울 송파구', 'fix tap', 'drill', 22, 1.8, '전등 하나 가는 일도 가요. 부품값은 영수증대로 받아요.', ['오늘 가능'])
    vendor('v5', '건반 앞 한 시간', '서울 마포구', 'piano study', 'piano', 7, 4.4, '악보를 못 읽어도 한 달이면 한 곡을 쳐요.', ['처음 배우는 분'])
    vendor('v6', '무릎부터', '경기 성남시', 'pt', 'gym', 9, 8.9, '아픈 데가 있으면 거기부터 봐요.', ['집으로 감'])
    vendor('v7', '숲속 미용실', '경기 고양시', 'pet', 'pet-corgi', 6, 11.3, '한 번에 한 마리만 받아요.', ['예민한 아이'])
    vendor('v8', '담는 사람', '서울 강남구', 'photo', 'camera', 10, 3.8, '돌잔치부터 가게 사진까지 찍어요.', [])
    done('v1', 'u1', 'clean', '입주 청소, 20평대, 아파트', 320000, 5, '창틀까지 깨끗했어요. 끝나고 같이 확인해 주셨어요.', 'bath', 1)
    done('v2', 'u3', 'move', '소형 이사, 원룸 한 칸, 원룸', 180000, 5, '두 시간 만에 끝났어요. 추가 비용 없었어요.', 'boxes', 2)
    done('v4', 'u6', 'tap', '수도, 배관, 아파트', 70000, 5, '부품값 영수증을 보여 주셨어요.', 'tap', 3)
    done('v5', 'u5', 'piano', '피아노, 처음이에요', 160000, 5, '한 달 만에 아이 생일 노래를 쳤어요.', 'piano', 6)
    done('v3', 'u4', 'paint', '도배, 페인트, 10평대, 빌라', 540000, 4, '하루 늦어졌지만 결과는 좋아요.', 'paint', 8)
    done('vme', 'u2', 'clean', '입주 청소, 30평대, 아파트', 410000, 5, '베란다 곰팡이가 다 없어졌어요.', 'spray', 10)
    done('v7', 'u8', 'pet', '강아지 미용, 5~10kg', 65000, 5, '낯가리는 아이인데 잘 봐 주셨어요.', 'pet-towel', 4)
    req('u7', 'clean', { py: '20평대', house: '아파트', when: '일주일 안', region: '서울 송파구' }, null, 18, [['v1', 330000, '창틀과 베란다까지 포함이에요.', { unit: '전체 금액', come: '이번 주' }]])
    req('u4', 'tap', { house: '빌라', leak: '물이 새요', when: '되도록 빨리', region: '서울 송파구' }, 'tap', 43)
    post('case', 'v3', '방 하나, 하루 만에 파란 벽', '초벌 한 번, 마감 두 번 칠했어요. 냄새는 저녁이면 빠져요.', 'paint', { field: 'paint', region: '서울 성동구', price: 280000, like: 5, ago: 2 })
    post('case', 'v4', '물 새던 욕조 수전 바꾸기', '고무 패킹이 삭아서 수전째 바꿨어요. 40분 걸렸어요.', 'tap', { field: 'tap', region: '서울 송파구', price: 90000, like: 3, ago: 4 })
    post('case', 'v2', '원룸 이사, 상자 스무 개', '무거운 책부터 작은 상자에 나눠 담으면 빨라요.', 'boxes', { field: 'move', region: '서울 마포구', price: 180000, like: 2, ago: 7 })
    post('talk', 'u5', '입주 청소는 이사 며칠 전이 좋아요?', '도배가 끝나고 바로 해도 되는지 궁금해요.', '', { ago: 1, like: 2, comments: [{ id: 'c1', user: '', vendor: 'v1', t: '도배 풀이 마르는 이틀 뒤가 좋아요.', at: Date.now() - 6e6 }] })
  },
  room({ vendor, done, req, item, post }) {
    vendor('vme', '느린가구', '경기 고양시', 'whole', 'sofa_tan', 13, 14.2, '소파와 의자를 직접 만들어 팔아요.', ['직접 만듦'])
    vendor('v1', '밤빛조명', '서울 성동구', 'light', 'lamp', 8, 2.7, '조명을 팔고 달아 드려요.', ['설치까지'])
    vendor('v2', '바닥집', '서울 마포구', 'floor wall', 'rm_mono', 17, 5.5, '마루와 도배를 같이 해서 날짜가 짧아요.', ['하자 보증 2년'])
    vendor('v3', '욕실연구소', '서울 송파구', 'bathr', 'bath', 10, 6.1, '욕실만 해요. 이틀이면 끝나요.', ['욕실 전문'])
    vendor('v4', '온벽', '서울 강남구', 'whole wall kitch bathr', 'kitchen', 19, 3.9, '집 전체 공사를 맡아요. 담당자가 끝까지 바뀌지 않아요.', ['담당자 한 명'])
    vendor('v5', '초록트럭', '인천 연수구', 'whole', 'plant', 4, 12.8, '화분과 소품을 트럭에 싣고 다녀요.', [])
    item('i1', 'vme', 'sofa', '벨벳 3인 소파 그린', 890000, 1190000, 'sofa_green', '너비 210cm. 다리는 참나무예요. 커버를 벗겨 빨 수 있어요.', { sold: 41, deal: 9, stock: 7, opts: ['그린', '네이비', '베이지'] })
    item('i2', 'vme', 'sofa', '브라운 가죽 모듈 소파', 1290000, 0, 'sofa_tan', '두 덩이를 붙이거나 떼어 써요. 한 덩이 너비 95cm.', { sold: 28, stock: 12 })
    item('i3', 'vme', 'chair', '단추 장식 암체어', 240000, 320000, 'chair_cream', '앉는 높이 43cm. 좁은 방에도 들어가요.', { sold: 53, deal: 9, stock: 15 })
    item('i4', 'vme', 'chair', '머스터드 라운지 체어', 279000, 0, 'rm_yellow', '팔걸이가 낮아서 책 읽기 좋아요.', { sold: 36 })
    item('i5', 'v1', 'lampx', '스틸 장스탠드', 89000, 129000, 'lamp', '머리가 270도 돌아가요. 전구는 E26.', { sold: 87, deal: 9, stock: 40 })
    item('i6', 'v1', 'lampx', '화이트 펜던트 조명', 119000, 0, 'pendant', '식탁 위 70cm 높이에 달면 예뻐요.', { sold: 44 })
    item('i7', 'v1', 'lampx', '유리 갓 침실 스탠드', 68000, 85000, 'bed_lamp', '밝기를 세 단계로 조절해요.', { sold: 62 })
    item('i8', 'v5', 'green', '미니 하월시아 화분', 18000, 0, 'plant', '한 달에 두 번만 물을 주면 돼요.', { sold: 130, stock: 60 })
    item('i9', 'v5', 'green', '말린 팜파스 다발', 32000, 45000, 'rm_mono', '70cm. 물을 주지 않아도 돼요.', { sold: 71, deal: 9, stock: 22 })
    item('i10', 'vme', 'table', '화이트 원형 테이블 80cm', 159000, 210000, 'table_white', '두 사람이 쓰기 좋은 크기예요.', { sold: 58 })
    item('i11', 'v5', 'fabric', '구스 베개솜 50x70', 39000, 0, 'pillow', '세탁기에 돌려도 뭉치지 않아요.', { sold: 95, stock: 80 })
    post('photo', 'u1', '저녁에 불 하나만 켜 두면', '침대 옆 스탠드를 바꾸고 나서 큰 불을 안 켜요.', 'bed_lamp', { like: 7, ago: 1, py: 9, tags: [{ item: 'i7', x: .7, y: .38 }, { item: 'i11', x: .33, y: .52 }] })
    post('photo', 'u3', '소파 하나로 바뀐 거실', '벽을 비우고 소파만 놨어요.', 'sofa_tan', { like: 6, ago: 2, py: 18, tags: [{ item: 'i2', x: .62, y: .62 }, { item: 'i9', x: .17, y: .3 }] })
    post('photo', 'u5', '노란 의자가 주인공', '중고로 산 줄 아는 분이 많은데 새 거예요.', 'rm_yellow', { like: 8, ago: 3, py: 15, tags: [{ item: 'i4', x: .52, y: .68 }] })
    post('photo', 'u7', '흑백에 풀 한 다발', '색을 줄이니까 정리가 쉬워졌어요.', 'rm_mono', { like: 4, ago: 4, py: 11, tags: [{ item: 'i9', x: .67, y: .47 }, { item: 'i5', x: .87, y: .43 }] })
    post('photo', 'u2', '식탁 위 조명 높이 맞추기', '70cm 위에 달았더니 눈이 안 부셔요.', 'pendant', { like: 5, ago: 5, py: 24, tags: [{ item: 'i6', x: .4, y: .28 }] })
    post('photo', 'u8', '책상 앞을 비웠어요', '모니터 뒤 벽에 아무것도 없는 게 집중이 돼요.', 'rm_desk', { like: 3, ago: 6, py: 10 })
    post('house', 'u4', '24평, 라탄으로 맞춘 거실', '이사하고 석 달 동안 하나씩 채웠어요. 소파와 러그를 먼저 고르고 나머지를 맞췄어요. 거울 두 개가 제일 싸고 제일 티가 나요.', 'rm_rattan rm_shelf', { like: 8, ago: 3, py: 24 })
    post('house', 'u6', '7평 원룸에 책상과 침대 다 넣기', '침대를 창가에서 떼니까 책상 자리가 나왔어요. 수납은 전부 벽으로 올렸어요.', 'rm_bed rm_desk', { like: 6, ago: 6, py: 7 })
    post('house', 'u1', '회색 거실에 식물 더하기', '회색만 있으면 차가워 보여서 화분을 세 군데 뒀어요.', 'rm_grey rm_wall', { like: 5, ago: 9, py: 19, tags: [{ item: 'i8', x: .16, y: .86 }] })
    post('case', 'v3', '하얀 욕실, 이틀 공사', '벽 패널과 세면대, 수전을 바꿨어요. 타일은 그대로 두고 비용을 줄였어요.', 'bath', { field: 'bathr', region: '서울 송파구', price: 3200000, like: 4, ago: 4 })
    post('case', 'v4', '상부장을 하얗게, 주방 리폼', '문짝만 바꾸고 상판을 새로 올렸어요.', 'kitchen', { field: 'kitch', region: '서울 강남구', price: 5400000, like: 6, ago: 7 })
    post('talk', 'u7', '원룸에 3인 소파 괜찮을까요?', '방 폭이 3미터예요. 210cm 소파를 넣으면 답답할까요?', '', { ago: 1, like: 1, comments: [{ id: 'c1', user: 'u3', vendor: '', t: '문 여는 쪽만 비면 괜찮았어요.', at: Date.now() - 9e6 }] })
    done('vme', 'u1', 'sofa', '벨벳 3인 소파 그린', 890000, 5, '색이 사진 그대로예요. 다리 조립은 5분 걸렸어요.', 'sofa_green', 3, { item: 'i1' })
    done('v1', 'u6', 'lampx', '스틸 장스탠드', 89000, 5, '묵직해서 안 흔들려요.', 'lamp', 5, { item: 'i5' })
    done('v5', 'u2', 'green', '미니 하월시아 화분', 18000, 4, '생각보다 작지만 귀여워요.', 'plant', 6, { item: 'i8' })
    done('vme', 'u7', 'chair', '단추 장식 암체어', 240000, 5, '앉으면 폭 감싸요.', 'chair_cream', 8, { item: 'i3' })
    done('v3', 'u8', 'bathr', '아파트 32평 욕실', 3400000, 5, '이틀 만에 끝났고 매일 사진을 보내 주셨어요.', 'bath', 9)
    done('v2', 'u4', 'floor', '빌라 18평 바닥', 2700000, 4, '마루 냄새가 이틀쯤 갔어요. 마감은 깔끔해요.', 'rm_mono', 14)
    req('u5', 'bathr', { house: '아파트', py: 24, living: '살고 있어요', when: '한 달 안', budget: '300만~1,000만원', region: '서울 송파구' }, 'bath', 66)
  },
  car({ vendor, done, req, item, post }) {
    const S = ['경차', '소형', '중형', '대형', 'SUV', '픽업'], pr = (f, n, base, step) => S.map((s, i) => [f, n, Math.round((base + step * i) / 1e4) * 1e4, s])
    vendor('vme', '검은줄무늬', '경기 김포시', 'wrap ppf tint', 'cr_blue', 9, 4.7, '랩핑과 PPF를 해요. 문짝을 떼고 안쪽까지 감아요.', ['안쪽까지'], [...pr('wrap', '무광 전체 랩핑', 1700000, 180000), ...pr('ppf', '앞쪽 PPF', 900000, 90000)])
    vendor('v1', '필름방', '서울 성동구', 'tint ppf', 'cr_bmw', 14, 2.9, '썬팅 농도를 유리마다 다르게 추천해요.', ['당일 완료'], [...pr('tint', '전면과 측후면 썬팅', 380000, 60000), ...pr('ppf', '앞쪽 PPF', 980000, 100000)])
    vendor('v2', '손세차 한 시간', '서울 강남구', 'wash', 'cr_foam', 6, 1.6, '손으로만 닦아요. 유리막 코팅까지 해요.', ['손세차'], [...pr('wash', '손세차와 실내', 45000, 8000), ...pr('wash', '유리막 코팅', 280000, 40000)])
    vendor('v3', '산으로 가는 차', '경기 고양시', 'camp wheel', 'cr_truck', 8, 13.5, '루프탑 텐트와 랙을 달아요. 구조 변경 서류도 도와드려요.', ['서류까지'], [['camp', '루프랙과 텐트 장착', 420000, 'SUV'], ['camp', '루프랙과 텐트 장착', 460000, '픽업'], ['wheel', '오프로드 타이어 네 짝', 1120000, 'SUV'], ['wheel', '오프로드 타이어 네 짝', 1240000, '픽업']])
    vendor('v4', '실내등집', '인천 연수구', 'light seat', 'cr_carbon', 5, 9.9, '문과 대시보드에 실내등을 심어요. 배선이 안 보여요.', [], [...pr('light', '문 네 짝 실내등', 260000, 30000), ...pr('seat', '시트 새로 씌우기', 1500000, 150000)])
    vendor('v5', '동네정비', '서울 마포구', 'care wheel', 'wrench', 20, 5.1, '부품 상자를 보여 드리고 시작해요.', ['부품 확인'], [...pr('care', '엔진오일과 필터', 65000, 9000), ...pr('care', '브레이크 패드 앞', 120000, 15000), ...pr('wheel', '타이어 네 짝 교체', 320000, 70000)])
    post('case', 'vme', '무광 파랑으로 전체 랩핑', '문을 떼고 안쪽까지 감아서 문을 열어도 원래 색이 안 보여요. 사흘 걸렸어요.', 'cr_blue', { field: 'wrap', region: '경기 김포시', car: '스포츠 쿠페', size: '중형', price: 2080000, like: 8, ago: 1 })
    post('case', 'v1', '측면 35, 뒤 15로 나눈 썬팅', '밤에 옆이 안 보이면 위험해서 앞문은 밝게 했어요.', 'cr_bmw', { field: 'tint', region: '서울 성동구', car: '대형 세단', size: '대형', price: 560000, like: 5, ago: 2 })
    post('case', 'v3', '픽업에 루프탑 텐트와 랙', '짐칸 랙 위에 올려서 지붕에 무리가 안 가요. 구조 변경 승인까지 받았어요.', 'cr_truck', { field: 'camp', region: '경기 고양시', car: '중형 픽업', size: '픽업', price: 2530000, like: 7, ago: 3 })
    post('case', 'v4', '카본 콘솔과 붉은 실내등', '변속기 둘레만 카본으로 바꾸고 문 손잡이에 실내등을 넣었어요.', 'cr_carbon', { field: 'light', region: '인천 연수구', car: '중형 세단', size: '중형', price: 480000, like: 4, ago: 4 })
    post('case', 'v2', '겨울 염화칼슘 씻고 코팅', '하부부터 씻고 유리막을 올렸어요.', 'cr_foam', { field: 'wash', region: '서울 강남구', car: '전기 세단', size: '대형', price: 440000, like: 3, ago: 5 })
    post('case', 'v4', '밝은 가죽으로 시트 전체', '누빔 무늬는 원래 시트와 같은 간격으로 맞췄어요.', 'cr_inner', { field: 'seat', region: '인천 연수구', car: '대형 SUV', size: 'SUV', price: 2100000, like: 6, ago: 7 })
    post('owner', 'u2', '랩핑 석 달 탄 이야기', '세차할 때 고압수만 조심하면 멀쩡해요. 모서리 들뜬 데는 없어요.', 'cr_blue', { car: '스포츠 쿠페', size: '중형', like: 5, ago: 4 })
    post('owner', 'u6', '루프탑 텐트, 연비는 얼마나 떨어질까', '고속도로에서 10쯤 줄었어요. 안 쓸 때는 떼는 게 나아요.', 'cr_forest', { car: '중형 픽업', size: '픽업', like: 4, ago: 8 })
    post('talk', 'u4', '썬팅 농도 추천해 주세요', '밤 운전이 많은데 측면은 얼마가 좋을까요?', '', { ago: 1, like: 1, comments: [{ id: 'c1', user: '', vendor: 'v1', t: '밤 운전이 많으면 앞문은 50 위로 밝게 하세요.', at: Date.now() - 8e6 }] })
    item('i1', 'v3', 'camping', '접이식 트렁크 수납함', 45000, 59000, 'cr_forest', '접으면 5cm예요. 바닥에 미끄럼 방지가 있어요.', { sold: 77, deal: 7, stock: 24 })
    item('i2', 'v2', 'clean', '손세차 거품 세트', 32000, 42000, 'cr_wash', '거품 샴푸, 장갑, 물기 수건이 들어 있어요.', { sold: 118, deal: 7, stock: 50 })
    item('i3', 'v4', 'in', '직물 시트 커버 두 장', 89000, 0, 'cr_seat', '앞자리 두 장이에요. 에어백 자리는 터지게 박음질했어요.', { sold: 34, fit: ['경차', '소형', '중형'] })
    item('i4', 'v3', 'out', '루프 가로바', 168000, 198000, 'cr_roof', '지붕에 레일이 있는 차에만 달려요.', { sold: 21, fit: ['SUV', '픽업'], stock: 9 })
    item('i5', 'v3', 'camping', '짐칸 랙 세트', 640000, 0, 'cr_truck', '픽업 짐칸에 볼트로 달아요.', { sold: 12, fit: ['픽업'], stock: 5 })
    done('vme', 'u2', 'wrap', '무광 전체 랩핑', 2060000, 5, '문 안쪽까지 감아 줘서 티가 안 나요.', 'cr_blue', 5)
    done('v1', 'u4', 'tint', '전면과 측후면 썬팅', 500000, 5, '당일에 끝났고 기포가 없어요.', 'cr_bmw', 6)
    done('v2', 'u7', 'wash', '유리막 코팅', 360000, 5, '비 온 다음 날에도 깨끗해요.', 'cr_foam', 3)
    done('v5', 'u1', 'care', '엔진오일과 필터', 83000, 5, '갈고 난 필터를 보여 주셨어요.', 'wrench', 2)
    done('v3', 'u6', 'camp', '루프랙과 텐트 장착', 460000, 4, '예약이 밀려서 2주 기다렸어요. 결과는 만족해요.', 'cr_truck', 10)
    done('v2', 'u5', 'clean', '손세차 거품 세트', 32000, 5, '거품이 오래 남아요.', 'cr_wash', 4, { item: 'i2' })
    req('u8', 'wrap', { car: '아이오닉 2023', size: '중형', want: '무광 회색으로 전체', budget: '100만~300만원', region: '경기 김포시' }, 'cr_white', 27, [['v1', 2240000, '유리 썬팅과 같이 하면 깎아 드려요.', { days: '사흘', as: '3년' }]])
  }
}
